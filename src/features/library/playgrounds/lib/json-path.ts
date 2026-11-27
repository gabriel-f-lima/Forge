/**
 * Resolução de caminhos em JSON (notação de ponto e colchetes), usada pelo
 * extrator de campos. Pura e sem eval: executa com segurança no navegador.
 *   data.customer.email · data.items[0].name · data["chave com espaço"]
 */

export type Segment = string | number;

export function parsePath(path: string): Segment[] | null {
  const out: Segment[] = [];
  const re = /([A-Za-z_$][\w$-]*)|\[(\d+)\]|\["([^"]*)"\]|\['([^']*)'\]|(\.)/y;
  let i = 0;
  let expectKey = true;
  const src = path.trim();
  if (!src) return null;
  while (i < src.length) {
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) return null;
    if (m[5]) {
      if (expectKey) return null;
      expectKey = true;
    } else if (m[1] !== undefined) {
      if (!expectKey) return null;
      out.push(m[1]);
      expectKey = false;
    } else if (m[2] !== undefined) {
      out.push(Number(m[2]));
      expectKey = false;
    } else {
      out.push(m[3] ?? m[4] ?? "");
      expectKey = false;
    }
    i = re.lastIndex;
  }
  return expectKey ? null : out;
}

export type Resolution =
  | { ok: true; value: unknown }
  | { ok: false; reason: "sintaxe" }
  | { ok: false; reason: "ausente"; at: string }
  | { ok: false; reason: "tipo"; at: string; expected: "lista" | "objeto" };

export function resolvePath(data: unknown, path: string): Resolution {
  const segments = parsePath(path);
  if (!segments) return { ok: false, reason: "sintaxe" };
  let current: unknown = data;
  let walked = "";
  for (const seg of segments) {
    const label = typeof seg === "number" ? `${walked}[${seg}]` : walked ? `${walked}.${seg}` : seg;
    if (typeof seg === "number") {
      if (!Array.isArray(current)) return { ok: false, reason: "tipo", at: walked || "(raiz)", expected: "lista" };
      if (seg >= current.length) return { ok: false, reason: "ausente", at: label };
      current = current[seg];
    } else {
      if (current === null || typeof current !== "object" || Array.isArray(current)) {
        return { ok: false, reason: "tipo", at: walked || "(raiz)", expected: "objeto" };
      }
      if (!(seg in current)) return { ok: false, reason: "ausente", at: label };
      current = (current as Record<string, unknown>)[seg];
    }
    walked = label;
  }
  return { ok: true, value: current };
}

const IDENT = /^[A-Za-z_$][\w$]*$/;

export function toJsAccess(path: string, root = "payload"): string {
  const segs = parsePath(path);
  if (!segs) return "—";
  return root + segs.map((s) => (typeof s === "number" ? `?.[${s}]` : IDENT.test(s) ? `?.${s}` : `?.[${JSON.stringify(s)}]`)).join("");
}

export function toPythonAccess(path: string, root = "payload"): string {
  const segs = parsePath(path);
  if (!segs) return "—";
  return root + segs.map((s) => `[${typeof s === "number" ? s : JSON.stringify(s)}]`).join("");
}

export function toN8nExpression(path: string, insideBody: boolean): string {
  const segs = parsePath(path);
  if (!segs) return "—";
  const tail = segs.map((s, i) => (typeof s === "number" ? `[${s}]` : IDENT.test(s) ? `${i === 0 ? "" : "."}${s}` : `[${JSON.stringify(s)}]`)).join("");
  const base = insideBody ? "$json.body" : "$json";
  return `{{ ${base}${tail.startsWith("[") ? "" : "."}${tail} }}`;
}

/** Converte "position N" das mensagens de erro do JSON.parse em linha/coluna. */
export function describeJsonError(source: string, err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  const pos = /position (\d+)/.exec(message);
  if (!pos) return message;
  const index = Number(pos[1]);
  const before = source.slice(0, index);
  const line = before.split("\n").length;
  const col = index - before.lastIndexOf("\n");
  return `JSON inválido na linha ${line}, coluna ${col}.`;
}
