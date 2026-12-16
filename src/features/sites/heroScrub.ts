/**
 * Vídeo da abertura que anda com a rolagem.
 *
 * `layer` é a camada de fundo da abertura (`[data-hv]`, filha direta da abertura) com a foto parada
 * dentro e os endereços do vídeo em `data-hv-mp4` e `data-hv-webm` (VP9 maior, só em tela larga;
 * no celular o mp4 é mais leve e o aparelho decodifica H.264 no chip).
 *
 * - Só baixa o vídeo depois que a página termina de abrir (evento `load` + momento ocioso).
 * - Quem pede menos movimento no aparelho, economia de dados ou rede 2G fica com a foto parada.
 * - Com o vídeo pronto, a abertura fica presa no topo (sticky) por mais ~1 tela de rolagem e o
 *   vídeo avança junto. O quadro segue a rolagem com suavização (sem pulos nem fila de buscas).
 * - O vídeo vem inteiro para a memória (blob): buscar qualquer quadro fica instantâneo.
 * - Se a pessoa já desceu no meio da abertura quando o vídeo fica pronto, espera ela voltar ao
 *   topo ou sair da abertura: nada pula na tela.
 *
 * Autocontida (sem imports nem nada de fora da função): o .zip exportado leva esta mesma função
 * como <script> (via `toString()`). Devolve a função que desfaz tudo.
 */
export function heroScrub(layer: HTMLElement): () => void {
  const hero = layer.parentElement;
  const section = hero?.parentElement;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  if (!hero || !section || layer.hasAttribute("data-hv-on")) return () => {};
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  if (nav.connection?.saveData || /2g$/.test(nav.connection?.effectiveType ?? "")) return () => {};
  layer.setAttribute("data-hv-on", "");

  // quem rola: a janela ou a área com rolagem mais próxima (a pré-visualização do editor)
  let scroller: HTMLElement | null = null;
  for (let el = section.parentElement; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    const o = getComputedStyle(el).overflowY;
    if (o === "auto" || o === "scroll") {
      scroller = el;
      break;
    }
  }
  const target: HTMLElement | Window = scroller ?? window;
  const viewH = () => (scroller ? scroller.clientHeight : window.innerHeight);
  const viewTop = () => (scroller ? scroller.getBoundingClientRect().top : 0);

  let dead = false;
  let raf = 0;
  let idle = 0;
  let url = "";
  let video: HTMLVideoElement | null = null;
  let spacer: HTMLElement | null = null;
  let extra = 0;
  let width = 0;
  let duration = 0;
  let current = 0;
  let last = 0;

  // quanto já rolou desde o começo da abertura (px): antes de prender, pelo topo da abertura
  const travelled = () => (spacer ? hero.offsetHeight - (spacer.getBoundingClientRect().top - viewTop()) : viewTop() - hero.getBoundingClientRect().top);
  const goal = () => Math.min(1, Math.max(0, travelled() / extra)) * duration;

  const tick = (t: number) => {
    raf = 0;
    if (dead || !video) return;
    const want = goal();
    const dt = last ? Math.min(64, t - last) : 16;
    last = t;
    // suavização: o quadro persegue a rolagem (constante de ~130 ms, igual em 60 e 120 Hz)
    current += (want - current) * (1 - Math.exp(-dt / 130));
    if (Math.abs(want - current) < 0.004) current = want;
    if (!video.seeking && Math.abs(video.currentTime - current) > 0.008) video.currentTime = current;
    if (current !== want || video.seeking) raf = requestAnimationFrame(tick);
    else last = 0;
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const size = () => {
    const w = hero.clientWidth;
    if (w === width) return; // só a barra do navegador do celular mexeu na altura: ignora
    width = w;
    extra = Math.round(viewH() * (w < 768 ? 0.9 : 1.2));
    if (spacer) spacer.style.height = `${extra}px`;
  };

  const pin = () => {
    const before = section.getBoundingClientRect().bottom;
    spacer = document.createElement("div");
    spacer.setAttribute("aria-hidden", "true");
    spacer.setAttribute("data-hv-space", "");
    size();
    spacer.style.height = `${extra}px`;
    hero.after(spacer);
    hero.style.position = "sticky";
    hero.style.top = "0px";
    // já tinha passado da abertura: mantém na tela o que a pessoa estava vendo
    const moved = section.getBoundingClientRect().bottom - before;
    if (moved && before <= viewTop() + 1) target.scrollBy({ top: moved, behavior: "instant" as ScrollBehavior });
    current = goal();
  };

  // espera a pessoa estar no topo da abertura (ou fora dela) para prender sem pulo
  const tryStart = () => {
    if (dead || !video) return;
    const d = viewTop() - hero.getBoundingClientRect().top;
    if (d > 2 && d < hero.offsetHeight) return;
    target.removeEventListener("scroll", tryStart);
    pin();
    const v = video;
    const show = () => {
      v.style.opacity = "1";
      target.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize);
      onScroll();
    };
    if (Math.abs(v.currentTime - current) > 0.01) {
      v.addEventListener("seeked", show, { once: true });
      v.currentTime = current;
    } else show();
  };
  const onResize = () => {
    size();
    onScroll();
  };

  const load = () => {
    if (dead) return;
    const v = document.createElement("video");
    const narrow = hero.clientWidth < 768;
    const vp9 = v.canPlayType('video/webm; codecs="vp9"') !== "";
    const src = (!narrow && vp9 && layer.dataset.hvWebm) || layer.dataset.hvMp4;
    if (!src) return;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("aria-hidden", "true");
    v.setAttribute("disablepictureinpicture", "");
    v.preload = "auto";
    v.tabIndex = -1;
    v.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .6s ease;pointer-events:none";
    fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error("video");
        return r.blob();
      })
      .then(
        (blob) =>
          new Promise<void>((ok, fail) => {
            if (dead) return fail(new Error("dead"));
            url = URL.createObjectURL(blob);
            v.addEventListener("loadeddata", () => ok(), { once: true });
            v.addEventListener("error", () => fail(new Error("video")), { once: true });
            v.src = url;
            layer.appendChild(v);
          }),
      )
      // iPhone: o vídeo só desenha quadros depois de tocar uma vez (sem som, então é permitido)
      .then(() => v.play().then(() => v.pause(), () => undefined))
      .then(() => {
        if (dead) return;
        duration = Math.max(0, (v.duration || 0) - 0.05);
        if (!duration) throw new Error("video");
        video = v;
        target.addEventListener("scroll", tryStart, { passive: true });
        tryStart();
      })
      .catch(() => {
        if (!dead) undo();
      });
  };

  const queue = () => {
    const w = window as Window & { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number };
    idle = w.requestIdleCallback ? w.requestIdleCallback(load, { timeout: 1500 }) : window.setTimeout(load, 200);
  };
  if (document.readyState === "complete") queue();
  else window.addEventListener("load", queue, { once: true });

  const undo = () => {
    dead = true;
    if (raf) cancelAnimationFrame(raf);
    const w = window as Window & { cancelIdleCallback?: (id: number) => void };
    if (idle) (w.cancelIdleCallback ?? window.clearTimeout)(idle);
    window.removeEventListener("load", queue);
    window.removeEventListener("resize", onResize);
    target.removeEventListener("scroll", tryStart);
    target.removeEventListener("scroll", onScroll);
    spacer?.remove();
    hero.style.position = "";
    hero.style.top = "";
    layer.querySelector("video")?.remove();
    if (url) URL.revokeObjectURL(url);
    layer.removeAttribute("data-hv-on");
  };
  return undo;
}
