/**
 * Custo e código para levar o experimento ao seu projeto. Funções puras (servidor e tela).
 * Preços do Claude Haiku 5.5 (pedido até 100 mil tokens): US$ 0,10 por milhão de tokens de
 * entrada e US$ 0,50 por milhão de saída.
 */

export const LAB_MODEL = "claude-haiku-5-5";
const USD_IN = 0.1 / 1_000_000;
const USD_OUT = 0.5 / 1_000_000;
export const USD_BRL = 5.5;

export const costUsd = (tokensIn: number, tokensOut: number) => tokensIn * USD_IN + tokensOut * USD_OUT;

/** "US$ 0,0004 (R$ 0,002)" */
export function costLabel(tokensIn: number, tokensOut: number) {
  const usd = costUsd(tokensIn, tokensOut);
  // valores minúsculos com 2 algarismos significativos (0,000032), em vez de "0,0000"
  const fmt = (v: number, cur: string) => (v > 0 && v < 0.000001 ? `menos de ${cur} 0,000001` : `${cur} ${v >= 0.01 ? v.toFixed(2) : v.toPrecision(2)}`.replace(".", ","));
  return `${fmt(usd, "US$")} (${fmt(usd * USD_BRL, "R$")})`;
}

export type SnippetLang = "ts" | "curl";
export interface SnippetInput {
  system: string;
  prompt: string;
  effort: "low" | "high";
}

/** Código pronto com a mesma chamada do laboratório. A chave fica sempre numa variável de ambiente. */
export function snippet(lang: SnippetLang, input: SnippetInput): string {
  const maxTokens = input.effort === "high" ? 6000 : 2000;
  if (lang === "curl") {
    const body = JSON.stringify({
      model: LAB_MODEL,
      max_tokens: maxTokens,
      system: input.system,
      output_config: { effort: input.effort },
      messages: [{ role: "user", content: input.prompt }],
    });
    return [
      "curl https://api.anthropic.com/v1/messages \\",
      '  -H "x-api-key: $ANTHROPIC_API_KEY" \\',
      '  -H "anthropic-version: 2026-10-21" \\',
      '  -H "content-type: application/json" \\',
      `  -d '${body.replace(/'/g, "'\\''")}'`,
    ].join("\n");
  }
  return [
    'import Anthropic from "@anthropic-ai/sdk";',
    "",
    "// a chave fica no servidor (variável de ambiente), nunca no navegador",
    "const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });",
    "",
    "const message = await client.messages.create({",
    `  model: "${LAB_MODEL}",`,
    `  max_tokens: ${maxTokens},`,
    `  system: ${JSON.stringify(input.system)},`,
    `  output_config: { effort: "${input.effort}" },`,
    `  messages: [{ role: "user", content: ${JSON.stringify(input.prompt)} }],`,
    "});",
    "",
    'const text = message.content.filter((b) => b.type === "text").map((b) => b.text).join("");',
    "console.log(text);",
  ].join("\n");
}
