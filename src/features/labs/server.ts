import type Anthropic from "@anthropic-ai/sdk";
import { AiError, anthropicClient, toAiError, type AiErrorCode } from "@/integrations/anthropic";
import { LAB_MODEL } from "./code";
import type { LabEffort, LabOutput } from "./types";

/** Texto guardado por saída (o banco aceita até ~60 KB por rodada). */
export const MAX_OUTPUT = 4000;

export const LAB_ERRORS: Record<string, string> = {
  not_authenticated: "Entre na sua conta para usar os Laboratórios.",
  plan_required: "Os Laboratórios fazem parte dos planos Explorer, Builder e Forge.",
  limit_reached: "Você usou todas as chamadas do mês. A cota renova no dia 1º.",
  invalid_run: "Pedido inválido. Recarregue a página e tente de novo.",
  too_long: "Texto grande demais (máximo de 8.000 caracteres por campo).",
  not_found: "Rodada não encontrada. Tente de novo.",
};
export const labError = (message: string) => LAB_ERRORS[Object.keys(LAB_ERRORS).find((k) => message.includes(k)) ?? ""] ?? "Não foi possível rodar agora. Tente de novo.";
export const labErrorStatus = (message: string) =>
  message.includes("not_authenticated") ? 401 : message.includes("plan_required") ? 403 : message.includes("limit_reached") ? 429 : 400;

export const AI_LAB_ERRORS: Record<AiErrorCode, string> = {
  ai_not_configured: "A IA ainda não está ligada no servidor.",
  ai_auth: "A IA está indisponível agora. Tente de novo mais tarde.",
  ai_credit: "A IA está indisponível agora. Tente de novo mais tarde.",
  ai_model: "A IA está indisponível agora. Tente de novo mais tarde.",
  ai_rate: "Muitos pedidos à IA agora. Espere um minuto e tente de novo.",
  ai_overloaded: "A IA está sobrecarregada. Tente de novo em instantes.",
  ai_timeout: "A IA demorou demais para responder. Tente de novo.",
  ai_refused: "A IA se recusou a responder esse pedido.",
  ai_truncated: "A resposta ficou grande demais.",
  ai_invalid: "A IA não respondeu.",
  ai_failed: "Não foi possível falar com a IA agora.",
};

export interface LabCall {
  label: string;
  system: string;
  prompt: string;
  /** mostrado na tela junto da saída (amostra do experimento) */
  input?: string;
}

/** Roda as chamadas em paralelo. Cada uma devolve texto ou erro (uma falha não derruba as outras). */
export async function runLabCalls(calls: LabCall[], effort: LabEffort): Promise<LabOutput[]> {
  const client = anthropicClient(60_000);
  if (!client) throw new AiError("ai_not_configured");
  const maxTokens = effort === "high" ? 6000 : 2000;

  return Promise.all(
    calls.map(async (c): Promise<LabOutput> => {
      const started = Date.now();
      const base = { label: c.label, ...(c.input ? { input: c.input } : {}) };
      try {
        let message: Anthropic.Message;
        try {
          message = await client.messages.create({
            model: LAB_MODEL,
            max_tokens: maxTokens,
            ...(c.system.trim() ? { system: c.system } : {}),
            output_config: { effort },
            messages: [{ role: "user", content: c.prompt }],
          });
        } catch (e) {
          throw toAiError(e);
        }
        if (message.stop_reason === "refusal") throw new AiError("ai_refused");
        const text = message.content
          .filter((b): b is Anthropic.TextBlock => b.type === "text")
          .map((b) => b.text)
          .join("")
          .trim();
        if (!text) throw new AiError(message.stop_reason === "max_tokens" ? "ai_truncated" : "ai_invalid");
        const u = message.usage;
        return {
          ...base,
          text: text.slice(0, MAX_OUTPUT),
          tokens_in: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
          tokens_out: u.output_tokens,
          ms: Date.now() - started,
          ...(message.stop_reason === "max_tokens" || text.length > MAX_OUTPUT ? { truncated: true } : {}),
        };
      } catch (e) {
        const code = e instanceof AiError ? e.code : "ai_failed";
        return { ...base, text: "", tokens_in: 0, tokens_out: 0, ms: Date.now() - started, error: AI_LAB_ERRORS[code] };
      }
    }),
  );
}
