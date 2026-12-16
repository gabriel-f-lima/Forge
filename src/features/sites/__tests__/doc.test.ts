// node --experimental-strip-types src/features/sites/__tests__/doc.test.ts
import { BODY_FONT_IDS, brPhone, cleanText, FONT_IDS, FONTS, parseSiteDoc, safeUrl } from "../doc.ts";

let pass = 0;
let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) pass++;
  else fail++;
  console.log((cond ? "PASS " : "FAIL ") + msg);
}

const evil = {
  v: 1,
  theme: { colors: { bg: "red;background:url(javascript:alert(1))", primary: "#ABCDEF" }, fontHeading: "comic", radius: "xl" },
  business: { name: "<script>alert(1)</script>", phone: "(19) 99999-0000<b>", email: "x@y", instagram: "@bad handle/../", confirmed: "yes" },
  sections: [
    {
      id: "hero01",
      type: "hero",
      nodes: [
        { id: "tt1aaa", kind: "text", role: "title", text: "Oi\u0000\nmundo", size: 9999, color: "evil" },
        { id: "tt1aaa", kind: "text", role: "body", text: "id repetido" },
        { id: "img1aa", kind: "image", src: "../../etc/passwd", width: -5 },
        { id: "img2bb", kind: "image", src: "https://evil.com/x.png" },
        { id: "img3cc", kind: "image", src: "aaaaaaaa-0000-4000-8000-000000000001/bbbbbbbb-0000-4000-8000-000000000002.webp" },
        { id: "btn1aa", kind: "button", action: "link", target: "javascript:alert(1)", label: "x".repeat(500) },
        { id: "btn2bb", kind: "button", action: "link", target: "exemplo.com.br/promo" },
        { id: "grp1aa", kind: "group", children: [{ id: "deep01", kind: "group", children: [] }, { id: "ch01aa", kind: "text", text: "ok" }] },
        { id: "bad", kind: "html", html: "<img onerror=alert(1)>" },
      ],
    },
    { id: "zz", type: "iframe", nodes: [] },
    ...Array.from({ length: 40 }, (_, i) => ({ id: `sec${String(i).padStart(3, "0")}`, type: "cta", nodes: [] })),
  ],
};

const d = parseSiteDoc(evil)!;
ok(d !== null, "documento malformado é normalizado (não quebra)");
ok(parseSiteDoc({ v: 2 }) === null && parseSiteDoc("x") === null && parseSiteDoc(null) === null, "não-documentos são recusados");
ok(d.theme.colors.bg === "#faf6f0" && d.theme.colors.primary === "#abcdef", "cor com CSS injetado volta ao padrão; hexadecimal válido passa");
ok(d.theme.fontHeading === "fraunces" && d.theme.radius === "md" && d.theme.buttons === "block", "fonte, raio e botão fora da lista voltam ao padrão");
const legacy = parseSiteDoc({ v: 1, theme: { fontHeading: "elegant", fontBody: "sans" }, sections: [{ id: "hero02", type: "hero", variant: "b", nodes: [] }, { id: "abou02", type: "about", variant: "a", nodes: [] }, { id: "menu02", type: "menu", variant: "zz", nodes: [] }] })!;
ok(legacy.theme.fontHeading === "playfair" && legacy.theme.fontBody === "inter", "fontes das versões anteriores são convertidas");
const oldBtn = (b: string) => parseSiteDoc({ v: 1, theme: { buttons: b }, sections: [] })!.theme.buttons;
ok(oldBtn("pill") === "offset" && oldBtn("rounded") === "block" && oldBtn("square") === "block" && oldBtn("line") === "line" && oldBtn("constructor") === "block", "botões das versões anteriores (pílula, arredondado, reto) viram as formas novas");
ok(legacy.sections[0].variant === "split-left" && legacy.sections[1].variant === "split-right" && legacy.sections[2].variant === "list", "layouts antigos (a/b) são convertidos; desconhecido vira o padrão");
const imersiva = parseSiteDoc({ v: 1, sections: [{ id: "hero03", type: "hero", variant: "immersive", nodes: [] }, { id: "abou03", type: "about", variant: "immersive", nodes: [] }] })!;
ok(imersiva.sections[0].variant === "immersive" && imersiva.sections[1].variant !== "immersive", "abertura imersiva é aceita só na abertura");
ok(d.business.name === "<script>alert(1)</script>", "nome fica como texto (o React escapa ao exibir)");
ok(d.business.phone === "(19) 99999-0000" && d.business.email === "" && d.business.instagram === "badhandle..", "telefone, e-mail e Instagram limpos");
ok(d.business.confirmed === false, "confirmação só vale com true de verdade");
ok(d.sections.length <= 30 && !d.sections.some((x) => x.id === "zz"), "no máximo 30 seções; tipo desconhecido descartado");
const nodes = d.sections[0].nodes;
const title = nodes.find((n) => n.id === "tt1aaa");
ok(title?.kind === "text" && title.text === "Oi mundo" && title.size === 96 && title.color === "text", "texto sem caracteres de controle, tamanho no limite, cor válida");
ok(nodes.filter((n) => n.id === "tt1aaa").length === 1, "id repetido é descartado");
const imgs = nodes.filter((n) => n.kind === "image");
ok(imgs.length === 3 && imgs[0].kind === "image" && imgs[0].src === null && imgs[1].kind === "image" && imgs[1].src === null, "imagem com caminho forjado ou URL externa fica vazia");
ok(imgs[2].kind === "image" && imgs[2].src !== null, "caminho do nosso armazenamento é aceito");
ok(imgs[0].kind === "image" && imgs[0].width === 20, "largura livre fica dentro do limite");
const b1 = nodes.find((n) => n.id === "btn1aa");
ok(b1?.kind === "button" && b1.target === "" && b1.label.length === 60, "link javascript: é removido; rótulo limitado");
const b2 = nodes.find((n) => n.id === "btn2bb");
ok(b2?.kind === "button" && b2.target === "https://exemplo.com.br/promo", "link sem protocolo vira https");
const g = nodes.find((n) => n.id === "grp1aa");
ok(g?.kind === "group" && g.children.length === 1, "grupo dentro de grupo não é aceito");
ok(!nodes.some((n) => n.id === "bad"), "tipo de nó desconhecido (html) é descartado");
ok(safeUrl("javascript:alert(1)") === null && safeUrl("data:text/html,x") === null && safeUrl("ftp://x") === null && safeUrl("https://semponto") === null, "safeUrl só aceita http(s) com domínio");
ok(cleanText("a\u0007b\n\n\n\nc", 100, true) === "ab\n\nc", "texto multilinha limpo");
ok(brPhone("(19) 99999-0000") === "5519999990000" && brPhone("123") === null, "telefone vira formato internacional");

// animações do tema
ok(parseSiteDoc({ v: 1 })!.theme.motion === "none", "site antigo (sem o campo) fica sem animação");
ok(parseSiteDoc({ v: 1, theme: { motion: "lively" } })!.theme.motion === "lively" && parseSiteDoc({ v: 1, theme: { motion: "soft" } })!.theme.motion === "soft", "níveis de animação válidos passam");
ok(parseSiteDoc({ v: 1, theme: { motion: "url(javascript:alert(1))" } })!.theme.motion === "none", "nível de animação fora da lista volta para nenhuma");

// fontes de título marcantes
ok(parseSiteDoc({ v: 1, theme: { fontHeading: "anton", fontBody: "inter" } })!.theme.fontHeading === "anton", "fonte de impacto aceita nos títulos");
ok(parseSiteDoc({ v: 1, theme: { fontHeading: "fraunces", fontBody: "pacifico" } })!.theme.fontBody === "inter", "fonte desenhada no texto corrido volta para a neutra");
ok(BODY_FONT_IDS.every((id) => FONTS[id].kind === "serif" || FONTS[id].kind === "sans") && !BODY_FONT_IDS.includes("lobster") && BODY_FONT_IDS.includes("lora"), "textos só com fontes de leitura");
ok(FONT_IDS.filter((id) => FONTS[id].kind === "script").every((id) => FONTS[id].tracking === "0em"), "fontes manuscritas sem espaçamento entre letras (letras ligadas)");
ok(FONT_IDS.every((id) => /^var\(--(sf|font)-[a-z]+\)/.test(FONTS[id].stack)), "toda fonte aponta para um arquivo hospedado aqui");

console.log(`\n${pass} passaram, ${fail} falharam`);
if (fail) process.exit(1);
