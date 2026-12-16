import { createElement } from "react";
import { FONTS, type SiteDoc } from "../doc";
import { heroScrub } from "../heroScrub";
import { SiteView } from "../SiteView";

/**
 * Site estático para hospedar por conta própria (Vercel, Cloudflare Pages…):
 * index.html + estilos.css + as fontes usadas + as fotos, num .zip montado no
 * navegador. Sai igual ao site publicado (sem textos de exemplo nem seções ocultas).
 */

const IMAGES = "imagens/";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Nomes reais das famílias das duas fontes do site (as variáveis CSS do next/font). */
function usedFamilies(doc: SiteDoc): Set<string> {
  const el = document.querySelector(".site-view") ?? document.documentElement;
  const out = new Set<string>();
  for (const id of [doc.theme.fontHeading, doc.theme.fontBody]) {
    const variable = /var\((--[\w-]+)\)/.exec(FONTS[id].stack)?.[1];
    if (!variable) continue;
    for (const f of getComputedStyle(el).getPropertyValue(variable).split(",")) out.add(f.replace(/["']/g, "").trim());
  }
  return out;
}

async function collectCss(doc: SiteDoc): Promise<{ css: string; fonts: { name: string; url: string }[] }> {
  const families = usedFamilies(doc);
  const fonts: { name: string; url: string }[] = [];
  let css = "";
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // folha de outro domínio
    }
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSFontFaceRule) {
        const family = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
        if (!families.has(family)) continue; // só as fontes que o site usa
        css += `${rule.cssText.replace(/url\((['"]?)([^'")]+)\1\)/g, (_m, _q, url: string) => {
          const absolute = new URL(url, sheet.href ?? location.href).href;
          const name = `fontes/${fonts.length + 1}-${absolute.split("/").pop()!.split("?")[0]}`;
          fonts.push({ name, url: absolute });
          return `url(${name})`;
        })}\n`;
      } else css += `${rule.cssText}\n`;
    }
  }
  return { css, fonts };
}

// ── .zip sem compressão (fotos e fontes já são comprimidas) ──
const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zip(files: { name: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // nomes em UTF-8
    local.setUint16(8, 0, true); // sem compressão
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, f.data.length, true);
    local.setUint32(22, f.data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, f.data);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint16(10, 0, true);
    dir.setUint16(12, time, true);
    dir.setUint16(14, date, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, f.data.length, true);
    dir.setUint32(24, f.data.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), name);
    offset += 30 + name.length + f.data.length;
  }
  const size = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)].map((p) => p.slice().buffer as ArrayBuffer), { type: "application/zip" });
}

const README = `Site exportado pela FORGE (site estático: HTML, CSS, fontes e fotos).

Vercel
  1. Descompacte esta pasta.
  2. Dentro dela, rode: npx vercel deploy --prod
  Documentação: https://vercel.com/docs/cli/deploy

Cloudflare Pages
  1. No painel da Cloudflare: Workers & Pages > Criar > Pages > Envio direto (Direct Upload).
  2. Envie este .zip (ou a pasta descompactada).
  Documentação: https://developers.cloudflare.com/pages/get-started/direct-upload/

Para atualizar o site, baixe de novo na FORGE e publique outra vez.
`;

/** `animate`: o plano do dono tem animações (o CSS delas já vai no estilos.css). */
export async function buildSiteZip(doc: SiteDoc, imageBase: string, animate = false): Promise<Blob> {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const markup = renderToStaticMarkup(createElement(SiteView, { doc, imageBase: IMAGES, animate }));
  const { css, fonts } = await collectCss(doc);
  const enc = new TextEncoder();
  const files: { name: string; data: Uint8Array }[] = [];
  const fetchBytes = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error("download");
    return new Uint8Array(await res.arrayBuffer());
  };
  for (const f of fonts) files.push({ name: f.name, data: await fetchBytes(f.url) });
  // fotos e o vídeo da abertura (data-hv-mp4 / data-hv-webm)
  const images = [...new Set([...markup.matchAll(/(?:src|data-hv-mp4|data-hv-webm)="imagens\/([^"]+)"/g)].map((m) => m[1]))];
  for (const path of images) files.push({ name: IMAGES + path, data: await fetchBytes(imageBase + path) });

  const hero = doc.sections.find((s) => s.type === "hero" && !s.hidden);
  const subtitle = hero?.nodes.find((n) => n.kind === "text" && n.role === "subtitle" && !n.draft);
  const html = `<!doctype html>
<html lang="pt-BR" class="${escapeHtml(document.documentElement.className)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(doc.business.name)}</title>
${subtitle?.kind === "text" ? `<meta name="description" content="${escapeHtml(subtitle.text.slice(0, 160))}">\n` : ""}<meta name="theme-color" content="${doc.theme.colors.bg}">
<link rel="stylesheet" href="estilos.css">
</head>
<body style="margin:0;background:${doc.theme.colors.bg}">
${markup}
${animate && markup.includes("data-hv=") ? `<script>(function(){var run=${heroScrub.toString()};document.querySelectorAll("[data-hv]").forEach(function(el){run(el)})})();</script>\n` : ""}</body>
</html>
`;
  files.unshift({ name: "index.html", data: enc.encode(html) }, { name: "estilos.css", data: enc.encode(css) }, { name: "LEIA-ME.txt", data: enc.encode(README) });
  return zip(files);
}
