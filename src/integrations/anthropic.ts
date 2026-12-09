import Anthropic from "@anthropic-ai/sdk";

/**
 * Claude (só no servidor; chave ANTHROPIC_API_KEY). Respostas em JSON com esquema
 * (saída estruturada) e erros traduzidos em códigos que a tela sabe explicar.
 */
export const SITE_MODEL = "claude-haiku-5-5";
/** Modelo dos sites no plano Forge (e no admin): escreve melhor, custa mais. */
export const SITE_MODEL_PRO = "claude-opus-5-5";
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";
/** Agente FORGE: mesmo modelo em todos os planos; muda o quanto ele pensa (effort). */
export const AGENT_MODEL = "claude-haiku-5-5";
const key = () => process.env.ANTHROPIC_API_KEY?.trim() || null;
export const anthropicConfigured = () => Boolean(key());

/** Cliente do SDK (null sem chave). ANTHROPIC_BASE_URL só existe nos testes (servidor falso local). */
export function anthropicClient(timeout = 120_000): Anthropic | null {
  const apiKey = key();
  return apiKey ? new Anthropic({ apiKey, baseURL: process.env.ANTHROPIC_BASE_URL?.trim() || undefined, timeout, maxRetries: 1 }) : null;
}

export type AiErrorCode =
  | "ai_not_configured"
  | "ai_auth"
  | "ai_credit"
  | "ai_model"
  | "ai_rate"
  | "ai_overloaded"
  | "ai_timeout"
  | "ai_refused"
  | "ai_truncated"
  | "ai_invalid"
  | "ai_failed";

export class AiError extends Error {
  constructor(public code: AiErrorCode) {
    super(code);
  }
}

/** Traduz erros do SDK em códigos (o detalhe vai para o log do servidor, sem a chave). */
export function toAiError(e: unknown): AiError {
  if (e instanceof AiError) return e;
  const log = (code: AiErrorCode) => {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error(`[ia] ${code}`, status ?? "", e instanceof Error ? e.message.slice(0, 300) : "");
    return new AiError(code);
  };
  if (e instanceof Anthropic.APIConnectionTimeoutError) return log("ai_timeout");
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return log("ai_auth");
  if (e instanceof Anthropic.NotFoundError) return log("ai_model");
  if (e instanceof Anthropic.RateLimitError) return log("ai_rate");
  if (e instanceof Anthropic.BadRequestError) return log(/credit balance|billing/i.test(e.message) ? "ai_credit" : "ai_failed");
  if (e instanceof Anthropic.InternalServerError) return log("ai_overloaded");
  if (e instanceof Anthropic.APIError && e.status === 529) return log("ai_overloaded");
  return log("ai_failed");
}

/** Uma chamada com saída em JSON validada pelo esquema. Devolve o objeto (validar de novo no chamador). */
export async function claudeJson(input: {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  effort: Effort;
  model?: string;
  maxTokens?: number;
}): Promise<unknown> {
  // Effort alto pensa mais: o pensamento conta no max_tokens e demora, então sobe o teto e o tempo limite.
  const deep = input.effort === "xhigh" || input.effort === "max";
  const client = anthropicClient(deep ? 300_000 : input.effort === "high" || input.effort === "medium" ? 180_000 : 120_000);
  if (!client) throw new AiError("ai_not_configured");
  let response: Anthropic.Message;
  try {
    response = await client.messages.create({
      model: input.model ?? SITE_MODEL,
      max_tokens: input.maxTokens ?? (deep ? 32000 : 16000),
      system: input.system,
      output_config: { effort: input.effort, format: { type: "json_schema", schema: input.schema } },
      messages: [{ role: "user", content: input.user }],
    });
  } catch (e) {
    throw toAiError(e);
  }
  if (response.stop_reason === "refusal") throw new AiError("ai_refused");
  if (response.stop_reason === "max_tokens") throw new AiError("ai_truncated");
  const text = response.content.find((b) => b.type === "text");
  try {
    return JSON.parse(text?.type === "text" ? text.text : "");
  } catch {
    throw new AiError("ai_invalid");
  }
}
