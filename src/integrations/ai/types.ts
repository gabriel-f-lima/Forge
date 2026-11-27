/**
 * Contrato para provedores de modelos de linguagem usados pelo Agente FORGE
 * e pelos Laboratórios. Nenhuma implementação é feita nesta etapa — o tipo
 * existe para que as próximas features dependam de uma interface, não de um SDK.
 */
export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AICompletionRequest {
  messages: AIMessage[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AICompletionResponse {
  content: string;
  usage?: { inputTokens: number; outputTokens: number };
}

export interface AIProvider {
  readonly id: string;
  complete(request: AICompletionRequest): Promise<AICompletionResponse>;
}
