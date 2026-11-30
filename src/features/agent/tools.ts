/**
 * Ferramentas do Agente FORGE. Por ora, uma: recomendar_stack, que roda o mesmo motor
 * do Stack Builder (determinístico, sem acesso a dados de ninguém).
 * Módulo puro: sem servidor, testável.
 */
import type Anthropic from "@anthropic-ai/sdk";
import { BUDGETS, FEATURES, MARKETS, OBJECTIVES, SCALES, SKILLS } from "../stack/catalog.ts";
import { parseAnswers, recommend, toMarkdown, toQuery } from "../stack/engine.ts";

const ids = (list: readonly { id: string }[]) => list.map((x) => x.id);

export const STACK_TOOL: Anthropic.Tool = {
  name: "recomendar_stack",
  description:
    "Recomenda a stack (ferramentas por camada), custo mensal estimado em reais, complexidade, prazo e roteiro para um projeto, usando o motor do Stack Builder da FORGE. Use quando pedirem ferramentas, tecnologias, arquitetura ou quanto custa manter um projeto.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      objective: { type: "string", enum: ids(OBJECTIVES), description: "O que será construído." },
      features: { type: "array", items: { type: "string", enum: ids(FEATURES) }, description: "Recursos necessários (pode ser vazio)." },
      scale: { type: "string", enum: ids(SCALES), description: "mvp: até 100 usuários; growing: até 10 mil; scale: mais de 10 mil." },
      skill: { type: "string", enum: ids(SKILLS), description: "nocode: não programa; beginner: programa com ajuda da IA; dev: programa no dia a dia." },
      budget: { type: "string", enum: ids(BUDGETS), description: "Orçamento mensal: zero, low (até R$ 150), medium (até R$ 600), high (sem teto)." },
      market: { type: "string", enum: ids(MARKETS), description: "br: vende no Brasil (Pix, boleto); global: exterior." },
    },
    required: ["objective", "features", "scale", "skill", "budget", "market"],
    additionalProperties: false,
  },
};

/** Executa uma ferramenta pedida pela IA. A entrada vem da IA: é validada aqui de novo. */
export function runTool(name: string, input: unknown): { ok: boolean; content: string } {
  if (name !== STACK_TOOL.name || !input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, content: "Ferramenta ou entrada inválida." };
  }
  const raw = input as Record<string, unknown>;
  const valid = (key: string, list: readonly { id: string }[]) => typeof raw[key] === "string" && ids(list).includes(raw[key] as string);
  if (!valid("objective", OBJECTIVES) || !Array.isArray(raw.features)) return { ok: false, content: "Entrada inválida: informe objective e features." };
  const answers = parseAnswers(raw);
  const result = recommend(answers);
  return { ok: true, content: `${toMarkdown(answers, result)}\n\nResultado completo e interativo: /stack-builder?${toQuery(answers)}` };
}

export const SITE_TOOL: Anthropic.Tool = {
  name: "ler_site",
  description:
    "Lê os textos de um dos sites da pessoa na FORGE (seções, títulos, textos, botões, nome e horário do negócio). Use para revisar o texto, sugerir melhorias ou escrever proposta e mensagens sobre aquele site. Informe o nome como aparece na lista de sites do contexto.",
  strict: true,
  input_schema: {
    type: "object",
    properties: { site: { type: "string", description: "Nome do site, como aparece na lista de sites da pessoa." } },
    required: ["site"],
    additionalProperties: false,
  },
};

const SECTION_LABEL: Record<string, string> = {
  hero: "Abertura",
  about: "Sobre",
  features: "Diferenciais",
  menu: "Cardápio/serviços",
  gallery: "Galeria",
  testimonials: "Depoimentos",
  contact: "Contato",
  cta: "Chamada final",
  footer: "Rodapé",
};

/** Textos de um site em formato legível para a IA (sem fotos, cores nem contatos do negócio). */
export function siteText(site: { name: string; niche: string | null; doc: unknown }, max = 8000): string {
  const doc = (site.doc ?? {}) as { business?: Record<string, unknown>; sections?: unknown[] };
  const str = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
  const lines = [`Site: ${str(site.name)}${site.niche ? ` (nicho: ${str(site.niche)})` : ""}`];
  const b = doc.business ?? {};
  if (str(b.name)) lines.push(`Negócio: ${str(b.name)}${str(b.hours) ? ` · horário: ${str(b.hours)}` : ""} · dados ${b.confirmed === true ? "confirmados com o dono" : "ainda não confirmados com o dono"}`);
  const leaf = (n: Record<string, unknown>): string | null => {
    if (n.kind === "text" && str(n.text)) return `${n.draft ? "(exemplo) " : ""}${str(n.text)}`;
    if (n.kind === "button" && str(n.label)) return `[botão] ${str(n.label)}`;
    if (n.kind === "image" && str(n.alt)) return `[foto] ${str(n.alt)}`;
    return null;
  };
  for (const raw of Array.isArray(doc.sections) ? doc.sections : []) {
    const sec = (raw ?? {}) as { type?: unknown; hidden?: unknown; nodes?: unknown[] };
    const parts: string[] = [];
    for (const node of Array.isArray(sec.nodes) ? sec.nodes : []) {
      const n = (node ?? {}) as Record<string, unknown>;
      const children = n.kind === "group" && Array.isArray(n.children) ? n.children : [n];
      for (const c of children) {
        const t = leaf((c ?? {}) as Record<string, unknown>);
        if (t) parts.push(`- ${t}`);
      }
    }
    if (!parts.length) continue;
    lines.push("", `## ${SECTION_LABEL[str(sec.type)] ?? (str(sec.type) || "Seção")}${sec.hidden === true ? " (oculta)" : ""}`, ...parts);
  }
  const text = lines.join("\n");
  return text.length > max ? `${text.slice(0, max)}\n…(cortado)` : text;
}

/** Acha o site pelo nome (exato, sem diferenciar maiúsculas; senão, um único que contenha o texto). */
export function findSite<T extends { name: string }>(sites: T[], query: unknown): T | null {
  const q = typeof query === "string" ? query.trim().toLocaleLowerCase("pt-BR") : "";
  if (!q) return null;
  const exact = sites.filter((s) => s.name.trim().toLocaleLowerCase("pt-BR") === q);
  if (exact.length === 1) return exact[0];
  const partial = sites.filter((s) => s.name.toLocaleLowerCase("pt-BR").includes(q));
  return partial.length === 1 ? partial[0] : null;
}
