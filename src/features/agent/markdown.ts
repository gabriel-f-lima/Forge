/**
 * Markdown das respostas do agente, em blocos simples. Nada vira HTML direto: a tela
 * monta elementos React a partir destes blocos (texto da IA nunca é HTML).
 * Módulo puro: testável.
 */

export type Block =
  | { type: "heading"; level: 2 | 3 | 4; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; lang: string; text: string }
  | { type: "list"; ordered: boolean; start: number; items: { text: string; depth: number; checked: boolean | null }[] }
  | { type: "quote"; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "rule" };

export type Inline =
  | { type: "text"; text: string }
  | { type: "code"; text: string }
  | { type: "strong"; children: Inline[] }
  | { type: "em"; children: Inline[] }
  | { type: "link"; href: string; external: boolean; children: Inline[] };

const LIST = /^(\s*)([-*+]|\d{1,3}[.)])\s+(.*)$/;
const TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

export function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  const special = (line: string, next?: string) =>
    /^```/.test(line) || /^#{1,6}\s/.test(line) || LIST.test(line) || /^>/.test(line) || /^(-{3,}|\*{3,}|_{3,})\s*$/.test(line) || (/^\s*\|/.test(line) && next !== undefined && TABLE_SEP.test(next));

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^```\s*([\w+#.-]*)/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++; // fecha (ou fim do texto, se ainda está chegando)
      blocks.push({ type: "code", lang: fence[1].slice(0, 20), text: body.join("\n") });
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      blocks.push({ type: "heading", level: Math.min(4, Math.max(2, heading[1].length)) as 2 | 3 | 4, text: heading[2].replace(/\s#+\s*$/, "") });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push({ type: "rule" });
      i++;
      continue;
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]).slice(0, head.length));
      blocks.push({ type: "table", head, rows });
      continue;
    }
    if (/^>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^>/.test(lines[i])) body.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push({ type: "quote", text: body.join("\n") });
      continue;
    }
    const first = line.match(LIST);
    if (first) {
      const ordered = /\d/.test(first[2]);
      const items: { text: string; depth: number; checked: boolean | null }[] = [];
      while (i < lines.length) {
        const m = lines[i].match(LIST);
        if (m) {
          const box = m[3].match(/^\[([ xX])\]\s+(.*)$/);
          items.push({ depth: Math.min(2, Math.floor(m[1].replace(/\t/g, "  ").length / 2)), checked: box ? box[1] !== " " : null, text: box ? box[2] : m[3] });
          i++;
        } else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) {
          items[items.length - 1].text += ` ${lines[i].trim()}`; // continuação do item
          i++;
        } else break;
      }
      blocks.push({ type: "list", ordered, start: ordered ? parseInt(first[2], 10) || 1 : 1, items });
      continue;
    }
    const body: string[] = [];
    while (i < lines.length && lines[i].trim() && !special(lines[i], lines[i + 1])) body.push(lines[i++]);
    if (!body.length) body.push(lines[i++]); // linha que parecia especial mas não fechou um bloco
    blocks.push({ type: "paragraph", text: body.join("\n") });
  }
  return blocks;
}

/** Só caminhos internos ("/algo", nunca "//") ou https. Qualquer outra coisa vira texto. */
export function safeHref(url: string): { href: string; external: boolean } | null {
  const u = url.trim();
  if (/^\/(?!\/)[^\s\\]*$/.test(u)) return { href: u, external: false };
  if (/^https:\/\/[^\s\\]+$/i.test(u)) {
    try {
      const parsed = new URL(u);
      return parsed.protocol === "https:" && parsed.hostname.includes(".") ? { href: parsed.href, external: true } : null;
    } catch {
      return null;
    }
  }
  return null;
}

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+?\*\*)|(\[[^\]\n]+\]\([^)\s]+\))|(https:\/\/[^\s<>()[\]]*[^\s<>()[\].,;:!?'"*_])|(\*[^*\s][^*\n]*?\*)|(\b_[^_\s][^_\n]*?_\b)/g;

export function parseInline(text: string, depth = 0): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ type: "text", text: text.slice(last, at) });
    const [token] = m;
    if (m[1]) out.push({ type: "code", text: token.slice(1, -1) });
    else if (m[2]) out.push({ type: "strong", children: depth < 3 ? parseInline(token.slice(2, -2), depth + 1) : [{ type: "text", text: token.slice(2, -2) }] });
    else if (m[3]) {
      const [, label, url] = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/) ?? [];
      const safe = safeHref(url ?? "");
      const children = depth < 3 ? parseInline(label ?? "", depth + 1) : [{ type: "text" as const, text: label ?? "" }];
      out.push(safe ? { type: "link", ...safe, children } : { type: "text", text: label ?? token });
    } else if (m[4]) {
      const safe = safeHref(token);
      out.push(safe ? { type: "link", ...safe, children: [{ type: "text", text: token }] } : { type: "text", text: token });
    } else {
      out.push({ type: "em", children: depth < 3 ? parseInline(token.slice(1, -1), depth + 1) : [{ type: "text", text: token.slice(1, -1) }] });
    }
    last = at + token.length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}
