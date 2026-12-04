/**
 * Ferramentas do Agente FORGE: recomendar_stack (o mesmo motor do Stack Builder,
 * determinístico), ler_site (textos de um site da própria pessoa) e preparar_site
 * (formulário de Novo site preenchido com o estilo escolhido; não cria nada sozinho).
 * Módulo puro: sem servidor, testável.
 */
import type Anthropic from "@anthropic-ai/sdk";
import { prospectCategories } from "../prospect/config.ts";
import { nicheStyle, SITE_STYLES, styleById } from "../sites/styles.ts";
import {
  BUDGETS,
  FEATURES,
  MARKETS,
  OBJECTIVES,
  SCALES,
  SKILLS,
} from "../stack/catalog.ts";
import {
  parseAnswers,
  recommend,
  toMarkdown,
  toQuery,
} from "../stack/engine.ts";

const ids = (list: readonly { id: string }[]) => list.map((x) => x.id);

export const STACK_TOOL: Anthropic.Tool = {
  name: "recomendar_stack",
  description:
    "Recomenda a stack (ferramentas por camada), custo mensal estimado em reais, complexidade, prazo e roteiro para um projeto, usando o motor do Stack Builder da FORGE. Use quando pedirem ferramentas, tecnologias, arquitetura ou quanto custa manter um projeto.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      objective: {
        type: "string",
        enum: ids(OBJECTIVES),
        description: "O que será construído.",
      },
      features: {
        type: "array",
        items: { type: "string", enum: ids(FEATURES) },
        description: "Recursos necessários (pode ser vazio).",
      },
      scale: {
        type: "string",
        enum: ids(SCALES),
        description:
          "mvp: até 100 usuários; growing: até 10 mil; scale: mais de 10 mil.",
      },
      skill: {
        type: "string",
        enum: ids(SKILLS),
        description:
          "nocode: não programa; beginner: programa com ajuda da IA; dev: programa no dia a dia.",
      },
      budget: {
        type: "string",
        enum: ids(BUDGETS),
        description:
          "Orçamento mensal: zero, low (até R$ 150), medium (até R$ 600), high (sem teto).",
      },
      market: {
        type: "string",
        enum: ids(MARKETS),
        description: "br: vende no Brasil (Pix, boleto); global: exterior.",
      },
    },
    required: ["objective", "features", "scale", "skill", "budget", "market"],
    additionalProperties: false,
  },
};

const NICHE_IDS = prospectCategories.map((c) => c.id);

export const NEW_SITE_TOOL: Anthropic.Tool = {
  name: "preparar_site",
  description:
    "Prepara um site novo na FORGE com o Estilo FORGE que você escolher para o nicho e o pedido. Devolve um link que abre o formulário de Novo site já preenchido (nome, nicho, estilo e notas). Não cria nada sozinho: a pessoa confere e toca em Criar site, e a IA da FORGE monta o site com esse estilo. Use quando pedirem para criar, montar ou fazer o site de um negócio.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      nome: {
        type: "string",
        description:
          "Nome do negócio, como a pessoa escreveu (até 120 caracteres).",
      },
      nicho: {
        type: "string",
        enum: [...NICHE_IDS, "outro"],
        description:
          "Tipo do negócio na lista da FORGE; outro se nenhum servir.",
      },
      estilo: {
        type: "string",
        enum: SITE_STYLES.map((x) => x.id),
        description:
          "O Estilo FORGE que mais combina com o nicho e com o que a pessoa pediu.",
      },
      motivo: {
        type: "string",
        description: "Por que esse estilo, em uma frase curta.",
      },
      notas: {
        type: "string",
        description:
          "Direção de arte curta e específica para a IA que monta o site (até 300 caracteres): o que a pessoa pediu de visual e tom mais o mundo de referência, o material ou cor do negócio e a ação principal que você sugere. Sem telefone, endereço ou outros dados pessoais.",
      },
    },
    required: ["nome", "nicho", "estilo", "motivo", "notas"],
    additionalProperties: false,
  },
};

const line = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u001f<>]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max)
    : "";

/** Link do formulário de Novo site preenchido. Valida tudo de novo (a entrada vem da IA). */
export function prepareSite(input: unknown): { ok: boolean; content: string } {
  const raw = (
    input && typeof input === "object" && !Array.isArray(input) ? input : {}
  ) as Record<string, unknown>;
  const name = line(raw.nome, 120);
  if (name.length < 2)
    return {
      ok: false,
      content: "Entrada inválida: informe o nome do negócio.",
    };
  const niche = NICHE_IDS.includes(raw.nicho as string)
    ? (raw.nicho as string)
    : "";
  const style = styleById(raw.estilo) ?? nicheStyle(niche || null);
  const notes = line(raw.notas, 300);
  const q = new URLSearchParams({
    novo: "1",
    nome: name,
    ...(niche ? { nicho: niche } : {}),
    estilo: style.id,
    ...(notes ? { notas: notes } : {}),
    de: "agente",
  });
  const label =
    prospectCategories.find((c) => c.id === niche)?.label ??
    "outro tipo de negócio";
  return {
    ok: true,
    content: [
      `Formulário pronto: [Conferir e criar o site “${name}”](/projetos?${q}#novo-site)`,
      `Estilo: ${style.name}. ${style.mood}`,
      `Nicho: ${label}.${notes ? ` Notas: ${notes}` : ""}`,
      "Nada foi criado ainda: a pessoa abre o link, confere, toca em Criar site e a IA monta o site com esse estilo (conta no limite de sites do dia). Mostre o link exatamente como está e diga em 1 frase por que escolheu o estilo.",
    ].join("\n"),
  };
}

/** Executa uma ferramenta pedida pela IA. A entrada vem da IA: é validada aqui de novo. */
export function runTool(
  name: string,
  input: unknown,
): { ok: boolean; content: string } {
  if (name === NEW_SITE_TOOL.name) return prepareSite(input);
  if (
    name !== STACK_TOOL.name ||
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    return { ok: false, content: "Ferramenta ou entrada inválida." };
  }
  const raw = input as Record<string, unknown>;
  const valid = (key: string, list: readonly { id: string }[]) =>
    typeof raw[key] === "string" && ids(list).includes(raw[key] as string);
  if (!valid("objective", OBJECTIVES) || !Array.isArray(raw.features))
    return {
      ok: false,
      content: "Entrada inválida: informe objective e features.",
    };
  const answers = parseAnswers(raw);
  const result = recommend(answers);
  return {
    ok: true,
    content: `${toMarkdown(answers, result)}\n\nResultado completo e interativo: /stack-builder?${toQuery(answers)}`,
  };
}

export const SITE_TOOL: Anthropic.Tool = {
  name: "ler_site",
  description:
    "Lê os textos de um dos sites da pessoa na FORGE (seções, títulos, textos, botões, nome e horário do negócio). Use para revisar o texto, sugerir melhorias ou escrever proposta e mensagens sobre aquele site. Informe o nome como aparece na lista de sites do contexto.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      site: {
        type: "string",
        description: "Nome do site, como aparece na lista de sites da pessoa.",
      },
    },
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
export function siteText(
  site: { name: string; niche: string | null; doc: unknown },
  max = 8000,
): string {
  const doc = (site.doc ?? {}) as {
    business?: Record<string, unknown>;
    sections?: unknown[];
  };
  const str = (v: unknown) =>
    typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
  const lines = [
    `Site: ${str(site.name)}${site.niche ? ` (nicho: ${str(site.niche)})` : ""}`,
  ];
  const b = doc.business ?? {};
  if (str(b.name))
    lines.push(
      `Negócio: ${str(b.name)}${str(b.hours) ? ` · horário: ${str(b.hours)}` : ""} · dados ${b.confirmed === true ? "confirmados com o dono" : "ainda não confirmados com o dono"}`,
    );
  const leaf = (n: Record<string, unknown>): string | null => {
    if (n.kind === "text" && str(n.text))
      return `${n.draft ? "(exemplo) " : ""}${str(n.text)}`;
    if (n.kind === "button" && str(n.label)) return `[botão] ${str(n.label)}`;
    if (n.kind === "image" && str(n.alt)) return `[foto] ${str(n.alt)}`;
    return null;
  };
  for (const raw of Array.isArray(doc.sections) ? doc.sections : []) {
    const sec = (raw ?? {}) as {
      type?: unknown;
      hidden?: unknown;
      nodes?: unknown[];
    };
    const parts: string[] = [];
    for (const node of Array.isArray(sec.nodes) ? sec.nodes : []) {
      const n = (node ?? {}) as Record<string, unknown>;
      const children =
        n.kind === "group" && Array.isArray(n.children) ? n.children : [n];
      for (const c of children) {
        const t = leaf((c ?? {}) as Record<string, unknown>);
        if (t) parts.push(`- ${t}`);
      }
    }
    if (!parts.length) continue;
    lines.push(
      "",
      `## ${SECTION_LABEL[str(sec.type)] ?? (str(sec.type) || "Seção")}${sec.hidden === true ? " (oculta)" : ""}`,
      ...parts,
    );
  }
  const text = lines.join("\n");
  return text.length > max ? `${text.slice(0, max)}\n…(cortado)` : text;
}

/** Acha o site pelo nome (exato, sem diferenciar maiúsculas; senão, um único que contenha o texto). */
export function findSite<T extends { name: string }>(
  sites: T[],
  query: unknown,
): T | null {
  const q =
    typeof query === "string" ? query.trim().toLocaleLowerCase("pt-BR") : "";
  if (!q) return null;
  const exact = sites.filter(
    (s) => s.name.trim().toLocaleLowerCase("pt-BR") === q,
  );
  if (exact.length === 1) return exact[0];
  const partial = sites.filter((s) =>
    s.name.toLocaleLowerCase("pt-BR").includes(q),
  );
  return partial.length === 1 ? partial[0] : null;
}
