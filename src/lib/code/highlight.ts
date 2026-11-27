import type { CodeLanguage } from "@/types/library";

/**
 * Realce de sintaxe mínimo, sem dependências — roda igual no servidor e no
 * cliente (inclusive para código gerado ao vivo pelos playgrounds).
 */
export type TokenKind = "plain" | "comment" | "string" | "keyword" | "number" | "key" | "variable" | "flag" | "fn" | "punct";
export interface Token {
  kind: TokenKind;
  value: string;
}

type Rule = [TokenKind, RegExp];

const JS_KEYWORDS =
  "async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|false|finally|for|from|function|if|import|in|instanceof|let|new|null|of|return|switch|this|throw|true|try|type|typeof|undefined|var|void|while|interface";
const PY_KEYWORDS =
  "and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield|print";

const rules: Record<CodeLanguage, Rule[]> = {
  json: [
    ["key", /"(?:[^"\\]|\\.)*"(?=\s*:)/y],
    ["string", /"(?:[^"\\]|\\.)*"/y],
    ["number", /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y],
    ["keyword", /\b(?:true|false|null)\b/y],
    ["punct", /[{}[\],:]/y],
  ],
  bash: [
    ["comment", /#[^\n]*/y],
    ["string", /'[^']*'/y],
    ["string", /"(?:[^"\\]|\\.)*"/y],
    ["variable", /\$\{?[A-Za-z_][A-Za-z0-9_]*\}?/y],
    ["flag", /(?<=\s)--?[A-Za-z][\w-]*/y],
    ["keyword", /\b(?:export|echo|curl|npm|npx|pip|python|python3|node|cd|mkdir|source|set)\b/y],
  ],
  powershell: [
    ["comment", /#[^\n]*/y],
    ["string", /"(?:[^"`]|`.)*"/y],
    ["string", /'[^']*'/y],
    ["variable", /\$[A-Za-z_:][\w:]*/y],
    ["flag", /(?<=\s)-[A-Za-z][\w-]*/y],
  ],
  typescript: [
    ["comment", /\/\/[^\n]*/y],
    ["comment", /\/\*[\s\S]*?\*\//y],
    ["string", /`(?:[^`\\]|\\.)*`/y],
    ["string", /"(?:[^"\\]|\\.)*"/y],
    ["string", /'(?:[^'\\]|\\.)*'/y],
    ["keyword", new RegExp(`\\b(?:${JS_KEYWORDS})\\b`, "y")],
    ["number", /\b\d+(?:_\d+)*(?:\.\d+)?\b/y],
    ["fn", /\b[A-Za-z_$][\w$]*(?=\s*\()/y],
    ["key", /\b[A-Za-z_$][\w$]*(?=\s*:)/y],
  ],
  javascript: [],
  python: [
    ["comment", /#[^\n]*/y],
    ["string", /"""[\s\S]*?"""/y],
    ["string", /[fr]?"(?:[^"\\]|\\.)*"/y],
    ["string", /[fr]?'(?:[^'\\]|\\.)*'/y],
    ["keyword", new RegExp(`\\b(?:${PY_KEYWORDS})\\b`, "y")],
    ["number", /\b\d+(?:_\d+)*(?:\.\d+)?\b/y],
    ["fn", /\b[A-Za-z_][\w]*(?=\s*\()/y],
    ["key", /\b[A-Za-z_][\w]*(?==[^=])/y],
  ],
  sql: [
    ["comment", /--[^\n]*/y],
    ["string", /'(?:[^']|'')*'/y],
    ["keyword", /\b(?:select|from|where|create|table|policy|on|for|to|using|with|check|alter|enable|row|level|security|insert|update|delete|into|values|references|primary|key|default|not|null|and|or|as|uuid|text|timestamptz|now|returns|function|grant|authenticated|anon|public|all|drop|if|exists|bigint|generated|always|identity|cascade|true|false)\b/iy],
    ["fn", /\b[a-z_][\w.]*(?=\s*\()/iy],
    ["number", /\b\d+\b/y],
  ],
  env: [
    ["comment", /#[^\n]*/y],
    ["key", /^[A-Za-z_][A-Za-z0-9_]*(?==)/my],
    ["string", /(?<==)[^\n]*/y],
  ],
  text: [],
};
rules.javascript = rules.typescript;

export function tokenize(code: string, language: CodeLanguage): Token[] {
  const list = rules[language];
  if (!list.length) return [{ kind: "plain", value: code }];
  const out: Token[] = [];
  let plain = "";
  let i = 0;
  const flush = () => {
    if (plain) out.push({ kind: "plain", value: plain });
    plain = "";
  };
  outer: while (i < code.length) {
    for (const [kind, re] of list) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m.index === i && m[0].length > 0) {
        flush();
        out.push({ kind, value: m[0] });
        i += m[0].length;
        continue outer;
      }
    }
    // avança um identificador inteiro de uma vez (evita casar palavras-chave dentro de nomes)
    const word = /[A-Za-z0-9_$]+/y;
    word.lastIndex = i;
    const w = word.exec(code);
    if (w && w.index === i) {
      plain += w[0];
      i += w[0].length;
    } else {
      plain += code[i];
      i++;
    }
  }
  flush();
  return out;
}

/** Divide tokens em linhas (preserva tokens que atravessam quebras). */
export function tokenizeLines(code: string, language: CodeLanguage): Token[][] {
  const lines: Token[][] = [[]];
  for (const tk of tokenize(code, language)) {
    const parts = tk.value.split("\n");
    parts.forEach((part, idx) => {
      if (idx > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ kind: tk.kind, value: part });
    });
  }
  return lines;
}

export const tokenClass: Record<TokenKind, string> = {
  plain: "text-ink-100",
  comment: "text-ink-500 italic",
  string: "text-signal-bright",
  keyword: "text-signal",
  number: "text-[#ffc94d]",
  key: "text-[#9ccfff]",
  variable: "text-[#ffc94d]",
  flag: "text-[#9ccfff]",
  fn: "text-ink-50",
  punct: "text-ink-400",
};
