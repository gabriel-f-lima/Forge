import type Anthropic from "@anthropic-ai/sdk";
import { AGENT_MODEL, AiError, anthropicClient, toAiError } from "@/integrations/anthropic";
import type { ChatTurn } from "./prompt";

/** Executa uma ferramenta pedida pela IA (a entrada vem da IA: quem executa valida). */
export type ToolRunner = (name: string, input: unknown) => Promise<{ ok: boolean; content: string }> | { ok: boolean; content: string };

/** Explorer e Builder: low (rápido). Forge e admin: high (pensa mais antes de responder). */
export type AgentEffort = "low" | "high";

export interface TurnResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
  truncated: boolean;
}

/** Tokens gastos na mensagem, separados pelo preço (vai para a cota do mês, mesmo se a IA falhar no meio). */
export interface TurnSpend {
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
}

/** Rodadas de ferramenta por mensagem; na última a IA só pode responder em texto. */
const MAX_TOOL_ROUNDS = 2;

/** Teto de tokens por chamada (o pensamento conta aqui). */
export const AGENT_MAX_TOKENS = { low: 4000, high: 8000 } as const;

/**
 * Uma resposta do agente, em streaming. Roda as ferramentas que a IA pedir (com limite)
 * e devolve o texto final com o consumo de tokens. Erros viram AiError.
 */
export async function runAgentTurn(input: {
  system: Anthropic.TextBlockParam[];
  history: ChatTurn[];
  effort: AgentEffort;
  tools: Anthropic.Tool[];
  runTool: ToolRunner;
  onText: (delta: string) => void;
  onTool: (name: string) => void;
  /** Somado a cada chamada; quem chama registra no banco no fim (deu certo ou não). */
  spend?: TurnSpend;
}): Promise<TurnResult> {
  const client = anthropicClient(180_000);
  if (!client) throw new AiError("ai_not_configured");

  // a última pergunta marca o fim do trecho em cache (o histórico fica mais barato na próxima)
  const messages: Anthropic.MessageParam[] = input.history.map((t, i) =>
    i === input.history.length - 1 ? { role: t.role, content: [{ type: "text", text: t.content, cache_control: { type: "ephemeral" } }] } : { role: t.role, content: t.content },
  );
  let text = "";
  let tokensIn = 0;
  let tokensOut = 0;

  for (let round = 0; ; round++) {
    const stream = client.messages.stream({
      model: AGENT_MODEL,
      max_tokens: AGENT_MAX_TOKENS[input.effort],
      system: input.system,
      ...(input.tools.length ? { tools: input.tools, ...(round >= MAX_TOOL_ROUNDS ? { tool_choice: { type: "none" as const } } : {}) } : {}),
      output_config: { effort: input.effort },
      messages,
    });
    let firstDelta = true;
    stream.on("text", (delta) => {
      // texto depois de uma ferramenta começa em outro parágrafo
      if (firstDelta && text) {
        text += "\n\n";
        input.onText("\n\n");
      }
      firstDelta = false;
      text += delta;
      input.onText(delta);
    });

    let message: Anthropic.Message;
    try {
      message = await stream.finalMessage();
    } catch (e) {
      throw toAiError(e);
    }
    const u = message.usage;
    tokensIn += u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
    tokensOut += u.output_tokens;
    if (input.spend) {
      input.spend.input += u.input_tokens;
      input.spend.cacheWrite += u.cache_creation_input_tokens ?? 0;
      input.spend.cacheRead += u.cache_read_input_tokens ?? 0;
      input.spend.output += u.output_tokens;
    }

    // recusa pode cortar o texto no meio: nada desta resposta é aproveitado
    if (message.stop_reason === "refusal") throw new AiError("ai_refused");
    const uses = message.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (message.stop_reason === "max_tokens") {
      // ferramenta com entrada cortada nunca roda; texto cortado é entregue com aviso
      if (uses.length || !text.trim()) throw new AiError("ai_truncated");
      return { text, tokensIn, tokensOut, truncated: true };
    }
    if (message.stop_reason !== "tool_use" || uses.length === 0) {
      if (!text.trim()) throw new AiError("ai_invalid");
      return { text, tokensIn, tokensOut, truncated: false };
    }

    messages.push({ role: "assistant", content: message.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const use of uses) {
      input.onTool(use.name);
      let result: { ok: boolean; content: string };
      try {
        result = await input.runTool(use.name, use.input);
      } catch {
        result = { ok: false, content: "A ferramenta falhou. Responda sem ela." };
      }
      results.push({ type: "tool_result", tool_use_id: use.id, content: result.content, is_error: !result.ok });
    }
    messages.push({ role: "user", content: results });
  }
}
