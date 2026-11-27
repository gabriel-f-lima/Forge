import type { AIProvider } from "./types";

export type { AIProvider, AICompletionRequest, AICompletionResponse, AIMessage } from "./types";

/**
 * Registro de provedores de IA. Será usado no servidor (route handlers /
 * server actions) quando o Agente FORGE for especificado.
 */
const registry = new Map<string, AIProvider>();

export function registerAIProvider(provider: AIProvider) {
  registry.set(provider.id, provider);
}

export function getAIProvider(id?: string): AIProvider {
  const provider = id ? registry.get(id) : registry.values().next().value;
  if (!provider) throw new Error("Nenhum provedor de IA configurado.");
  return provider;
}
