/**
 * Roteiro do simulador de ciclo de agente (tool use). Os formatos seguem a
 * Messages API: o modelo pede uma ferramenta (`tool_use`), o seu código a
 * executa e devolve um `tool_result`, e o ciclo continua até `end_turn`.
 */

export type LoopActor = "codigo" | "api" | "ferramenta";

export interface LoopStep {
  id: string;
  actor: LoopActor;
  title: string;
  explain: string;
  /** JSON exibido no passo (requisição, resposta ou resultado da ferramenta). */
  payload: unknown;
  payloadLabel: string;
  /** Pilha de mensagens após este passo (para visualizar o histórico crescendo). */
  stack: ("user" | "assistant" | "tool_result")[];
}

const tool = {
  name: "consultar_pedido",
  description: "Consulta o status de entrega de um pedido pelo código (ex.: PED-2041).",
  input_schema: {
    type: "object",
    properties: { pedido_id: { type: "string", description: "Código do pedido, no formato PED-0000" } },
    required: ["pedido_id"],
  },
};

const question = "Meu pedido PED-2041 já foi enviado?";
const toolUse = { type: "tool_use", id: "toolu_01A09q90qw90lq917835lq9", name: "consultar_pedido", input: { pedido_id: "PED-2041" } };
const thinking = { type: "thinking", thinking: "", signature: "EqQBCgIYAhIM…" };

export function buildLoop(failing: boolean): LoopStep[] {
  const result = failing ? "Pedido não encontrado no sistema." : JSON.stringify({ status: "enviado", transportadora: "Correios", previsao_entrega: "28/11" });
  const toolResult = failing
    ? { type: "tool_result", tool_use_id: toolUse.id, content: result, is_error: true }
    : { type: "tool_result", tool_use_id: toolUse.id, content: result };
  const finalText = failing
    ? "Não encontrei o pedido PED-2041. Você pode conferir o código no e-mail de confirmação da compra?"
    : "Sim! O pedido PED-2041 foi enviado pelos Correios e a previsão de entrega é 28/11.";

  return [
    {
      id: "pedido",
      actor: "codigo",
      title: "Seu código envia a pergunta e as ferramentas",
      explain: "A requisição leva a mensagem do usuário e a lista de ferramentas disponíveis, cada uma com nome, descrição e o esquema da entrada. O modelo decide sozinho se precisa de alguma.",
      payloadLabel: "POST /v1/messages",
      payload: { model: "claude-opus-5-5", max_tokens: 16000, tools: [tool], messages: [{ role: "user", content: question }] },
      stack: ["user"],
    },
    {
      id: "tool-use",
      actor: "api",
      title: "O modelo pede uma ferramenta",
      explain: "Em vez de responder, o modelo devolve `stop_reason: \"tool_use\"` e um bloco `tool_use` com o nome da ferramenta e a entrada já preenchida. O modelo não executa nada: quem executa é o seu código.",
      payloadLabel: "Resposta 200",
      payload: { id: "msg_01Aq9w938a90dw8q", type: "message", role: "assistant", content: [thinking, toolUse], stop_reason: "tool_use", usage: { input_tokens: 412, output_tokens: 61 } },
      stack: ["user", "assistant"],
    },
    {
      id: "executa",
      actor: "ferramenta",
      title: "Seu código executa a ferramenta",
      explain: failing
        ? "A consulta falha: o pedido não existe. Em vez de interromper o programa, você devolve o erro ao modelo para que ele decida o que fazer."
        : "Você lê `name` e `input` do bloco `tool_use`, chama a função correspondente (aqui, uma consulta ao banco de pedidos) e obtém o resultado.",
      payloadLabel: `consultar_pedido("PED-2041")`,
      payload: failing ? { erro: result } : JSON.parse(result),
      stack: ["user", "assistant"],
    },
    {
      id: "devolve",
      actor: "codigo",
      title: "Seu código devolve o resultado",
      explain: failing
        ? "O resultado volta com `is_error: true`. O histórico inclui a resposta anterior do modelo (com o `tool_use`) e uma nova mensagem `user` com o `tool_result` correspondente ao mesmo id."
        : "Você reenvia a conversa inteira: a resposta anterior do modelo (com o `tool_use`) e uma nova mensagem `user` contendo o `tool_result`, ligado ao pedido pelo mesmo `tool_use_id`.",
      payloadLabel: "POST /v1/messages",
      payload: {
        model: "claude-opus-5-5",
        max_tokens: 16000,
        tools: [{ name: tool.name, "...": "..." }],
        messages: [
          { role: "user", content: question },
          { role: "assistant", content: [thinking, toolUse] },
          { role: "user", content: [toolResult] },
        ],
      },
      stack: ["user", "assistant", "tool_result"],
    },
    {
      id: "final",
      actor: "api",
      title: "O modelo responde ao usuário",
      explain: "Com o resultado em mãos, o modelo escreve a resposta final e devolve `stop_reason: \"end_turn\"`. É o sinal para o seu código sair do ciclo e mostrar o texto ao usuário.",
      payloadLabel: "Resposta 200",
      payload: { id: "msg_01Bz7c2k4m8n0p2r", type: "message", role: "assistant", content: [thinking, { type: "text", text: finalText }], stop_reason: "end_turn", usage: { input_tokens: 498, output_tokens: 38 } },
      stack: ["user", "assistant", "tool_result", "assistant"],
    },
  ];
}
