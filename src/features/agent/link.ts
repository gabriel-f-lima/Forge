/** Tamanho máximo do texto que outra área pode deixar pronto na caixa do Agente. */
export const AGENT_PREFILL_MAX = 2000;

/**
 * Link para o Agente com a caixa já preenchida. A pessoa revisa e envia: o texto nunca é
 * enviado sozinho (um link de fora não gasta mensagens de ninguém).
 */
export const agentHref = (question: string) => `/agente?pergunta=${encodeURIComponent(question.trim().slice(0, AGENT_PREFILL_MAX))}`;
