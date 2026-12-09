"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { cn } from "@/lib/utils/cn";

/**
 * Painel do login: metal verde derretido correndo em dobras (shader WebGL desenhado aqui, sem vídeo),
 * faíscas subindo da forja, moldura chanfrada e frases que giram com barra de progresso.
 * Leve: meia resolução, pausa fora da tela ou com a aba escondida, e um quadro parado para quem
 * prefere menos movimento. Sem WebGL, fica um degradê com a mesma cor.
 */
const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
// altura das dobras: ondas largas torcidas por ruído lento, com vinco (tecido de metal dobrado)
float H(vec2 p, float t) {
  float w = fbm(p * 0.7 + vec2(t * 0.22, -t * 0.15));
  float w2 = fbm(p * 1.1 + vec2(-t * 0.18, t * 0.12) + 1.7 * w);
  float a = p.x * 3.4 + p.y * 5.2 + w * 6.0 + w2 * 3.6 - t * 1.5;
  // dobra com vinco: metade lisa, metade marcada (como tecido de metal dobrado).
  // abs() suavizado: o vinco fica nítido, mas sem quina — a quina virava degraus serrilhados no celular
  float s = sin(a * 0.5);
  float crease = (1.0 - sqrt(s * s + 0.005)) / (1.0 - sqrt(0.005));
  return 0.75 * sin(a) + 0.9 * crease * crease + 0.3 * sin(p.x * -6.0 + p.y * 3.4 + w2 * 5.0 + t * 1.0);
}
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  p += u_mouse * 0.05;
  float t = u_time * 0.16;
  float e = 0.004;
  float h = H(p, t);
  // normal pela diferença: luz de cima à esquerda dá o brilho de metal
  vec2 g = vec2(H(p + vec2(e, 0.0), t) - h, H(p + vec2(0.0, e), t) - h) / e;
  vec3 n = normalize(vec3(-g * 0.085, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.65, 0.6));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 18.0);
  float k = smoothstep(-1.2, 1.4, h);
  vec3 deep = vec3(0.003, 0.012, 0.007);
  vec3 mid = vec3(0.012, 0.17, 0.085);
  vec3 hot = vec3(0.12, 0.88, 0.45);
  vec3 col = mix(deep, mid, k);
  col = mix(col, hot, pow(k, 3.0) * diff);
  col *= 0.35 + 0.9 * diff;
  col += vec3(0.62, 1.0, 0.8) * spec * (0.25 + 0.75 * k);
  float vig = smoothstep(1.5, 0.1, length(p * vec2(0.75, 0.95)));
  col *= 0.4 + 0.6 * vig;
  col += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;
/** Teto de pixels desenhados por quadro (~1 megapixel): leve em qualquer celular. */
const MAX_PIXELS = 1_000_000;
const VERT = `attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

/** Desenha o metal no canvas. Se o WebGL faltar, o canvas fica transparente e o degradê de trás aparece. */
function useMolten(canvas: React.RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const gl = el.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
    if (!gl) return;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram()!;
    if (!vs || !fs) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");

    // movimento reduzido no aparelho: o metal corre mais devagar (e a 30 quadros), mas não congela
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const speed = calm ? 0.4 : 1;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let raf = 0;
    let visible = true;
    let last = 0;
    const start = performance.now();

    const resize = () => {
      // resolução pelo tamanho: painel pequeno (celular) desenha com a densidade da tela, senão
      // fica pixelado; painel grande fica num teto de pixels e nunca abaixo de meia resolução
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const area = Math.max(1, el.clientWidth * el.clientHeight);
      const scale = Math.min(dpr, Math.max(dpr * 0.5, Math.sqrt(MAX_PIXELS / area)));
      const w = Math.max(1, Math.round(el.clientWidth * scale));
      const h = Math.max(1, Math.round(el.clientHeight * scale));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const draw = (now: number) => {
      resize();
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      gl.uniform2f(uRes, el.width, el.height);
      gl.uniform1f(uTime, 14 + ((now - start) / 1000) * speed);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      if (!calm || now - last >= 32) {
        last = now;
        draw(now);
      }
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) play();
    });
    io.observe(el);
    const onVis = () => !document.hidden && visible && play();
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouse.ty = -((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", play);
    play();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", play);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [canvas]);
}

const SLIDES = [
  { k: "01", title: "Encontre quem precisa de site", text: "A prospecção mostra os negócios perto de você que ainda não estão na internet." },
  { k: "02", title: "Construa em minutos", text: "A IA monta o site inteiro; você ajusta clicando direto na página e publica." },
  { k: "03", title: "Receba direto na sua conta", text: "Cobranças pelo seu Asaas, com Pix, cartão, mensalidade e gráfico de vendas." },
];
const SPARKS = [
  { x: 12, d: 0, t: 4.2, dx: 18 },
  { x: 24, d: 1.6, t: 3.6, dx: -14 },
  { x: 37, d: 0.8, t: 4.8, dx: 22 },
  { x: 51, d: 2.4, t: 3.9, dx: -20 },
  { x: 63, d: 1.1, t: 4.4, dx: 12 },
  { x: 74, d: 3.0, t: 3.4, dx: -10 },
  { x: 86, d: 0.4, t: 4.6, dx: 16 },
  { x: 45, d: 3.6, t: 5.0, dx: 8 },
];

function useClock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const fmt = () => new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date());
    const first = setTimeout(() => setNow(fmt()), 0);
    const t = setInterval(() => setNow(fmt()), 20_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  return now;
}

export function MoltenPanel({ protectedBy, compact = false }: { protectedBy: boolean; compact?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useMolten(canvas);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const clock = useClock();

  return (
    <div
      data-paused={paused || undefined}
      className={cn("group/panel relative isolate h-full min-h-0 overflow-clip bg-[#020503]", compact ? "rounded-[28px]" : "rounded-[34px]")}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      {/* metal derretido */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[radial-gradient(70%_60%_at_70%_30%,#0f6b3a,transparent_70%),radial-gradient(60%_50%_at_20%_90%,#0a4a29,transparent_70%),#020503]"
      />
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {/* textura e leitura do texto */}
      <div aria-hidden="true" className="grain absolute inset-0 -z-[5]" />
      <div aria-hidden="true" className="absolute inset-0 -z-[5] bg-[radial-gradient(60%_45%_at_50%_50%,rgb(2_5_3/0.62),transparent_75%)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-[5] bg-[linear-gradient(180deg,rgb(2_5_3/0.35),transparent_30%,transparent_70%,rgb(2_5_3/0.6))]" />

      {/* faíscas da forja */}
      {!compact && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-[4] h-1/2">
          {SPARKS.map((s, i) => (
            <span
              key={i}
              className="spark absolute bottom-6 size-[3px] rounded-full bg-[#b9ffd6] shadow-[0_0_10px_2px_rgb(45_255_133/0.8)]"
              style={{ left: `${s.x}%`, "--spark-delay": `${s.d}s`, "--spark-time": `${s.t}s`, "--spark-x": `${s.dx}px` } as React.CSSProperties}
            />
          ))}
        </div>
      )}

      {/* moldura chanfrada com marcas de régua */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-3 size-[calc(100%-1.5rem)] md:inset-4 md:size-[calc(100%-2rem)]" preserveAspectRatio="none" viewBox="0 0 100 100">
        <path d="M4 0 H96 L100 4 V96 L96 100 H4 L0 96 V4 Z" fill="none" stroke="rgb(255 255 255 / 0.16)" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
      </svg>
      {!compact && (
        <>
          <div aria-hidden="true" className="absolute top-7 right-8 left-8 flex items-center justify-between font-mono text-[0.625rem] tracking-[0.22em] text-white/55 uppercase">
            <span className="flex items-center gap-2">
              <LogoMark size={12} /> FORGE / Acesso
            </span>
            <span suppressHydrationWarning>{clock ? `São Paulo ${clock}` : "São Paulo"}</span>
          </div>
          <div aria-hidden="true" className="absolute right-8 bottom-7 left-8 flex items-center justify-between font-mono text-[0.625rem] tracking-[0.22em] text-white/55 uppercase">
            <span className="flex items-center gap-2">
              <span className="relative size-1.5">
                <span className="live-ping absolute inset-0 rounded-full bg-signal" />
                <span className="absolute inset-0 rounded-full bg-signal" />
              </span>
              Login sem senha
            </span>
            <span>{protectedBy ? "Protegido pela Cloudflare" : "Código de uso único"}</span>
          </div>
        </>
      )}

      {/* texto */}
      <div className={cn("relative flex h-full flex-col justify-center", compact ? "px-6 py-7" : "px-10 py-24 xl:px-16 short:py-16 shorter:py-12")}>
        <p className="rise-in font-mono text-[0.6875rem] tracking-[0.24em] text-[#9dffc6]/80 uppercase" style={{ "--rise-delay": "200ms" } as React.CSSProperties}>
          Sistema de construção
        </p>
        <h2
          className={cn("rise-in mt-4 font-headline text-white [text-shadow:0_8px_40px_rgb(0_0_0/0.45)]", compact ? "text-[2rem]" : "text-[clamp(2.8rem,5.2vw,4.8rem)] short:text-[clamp(2.6rem,4.6vw,4.2rem)] shorter:text-[clamp(2.4rem,4vw,3.6rem)]")}
          style={{ "--rise-delay": "320ms" } as React.CSSProperties}
        >
          A forja
          <br />
          <span className="[font-stretch:118%] text-gradient-signal">continua acesa.</span>
        </h2>
        {!compact && (
          <div className="rise-in mt-10 grid max-w-md gap-5 short:mt-7 shorter:mt-5" style={{ "--rise-delay": "460ms" } as React.CSSProperties}>
            <div aria-live="polite" className="grid min-h-[5.5rem] content-start gap-1.5">
              <p key={slide} className="rise-in flex items-baseline gap-3 text-[1.0625rem] font-semibold text-white">
                <span className="font-mono text-[0.75rem] text-[#9dffc6]/70">{SLIDES[slide].k}</span>
                {SLIDES[slide].title}
              </p>
              <p key={`t${slide}`} className="rise-in text-[0.9375rem] leading-relaxed text-white/70" style={{ "--rise-delay": "80ms" } as React.CSSProperties}>
                {SLIDES[slide].text}
              </p>
            </div>
            <div className="flex gap-2" role="tablist" aria-label="O que dá para fazer na FORGE">
              {SLIDES.map((s, i) => (
                <button
                  key={s.k}
                  type="button"
                  role="tab"
                  aria-selected={slide === i}
                  aria-label={s.title}
                  onClick={() => setSlide(i)}
                  className="group relative h-6 flex-1"
                >
                  <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/15 transition-colors group-hover:bg-white/25">
                    {i < slide && <span className="absolute inset-0 bg-white/60" />}
                    {i === slide && (
                      <span
                        key={slide}
                        onAnimationEnd={() => setSlide((n) => (n + 1) % SLIDES.length)}
                        className="slide-bar absolute inset-0 origin-left bg-gradient-to-r from-signal to-[#b9ffd6]"
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
