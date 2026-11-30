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
