/**
 * Lógica do playground de requisição à API de IA: monta o corpo, gera o
 * código equivalente e simula a resposta localmente (nenhuma chamada real
 * é feita — sem chave, sem custo). Formatos espelham a Messages API.
 */

export const MODELS = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" },
] as const;

export type Effort = "padrao" | "low" | "medium" | "high";
export type Scenario = "ok" | "sem-chave" | "limite";

export interface RequestParams {
  model: string;
  system: string;
  message: string;
  maxTokens: number;
  effort: Effort;
}

export interface RequestBody {
  model: string;
  max_tokens: number;
  system?: string;
  output_config?: { effort: Exclude<Effort, "padrao"> };
  messages: { role: "user"; content: string }[];
}

export function buildBody(p: RequestParams): RequestBody {
  const body: RequestBody = { model: p.model, max_tokens: p.maxTokens, messages: [{ role: "user", content: p.message }] };
  if (p.system.trim()) body.system = p.system;
  if (p.effort !== "padrao") body.output_config = { effort: p.effort };
  // ordem estável: model, max_tokens, system, output_config, messages
  return Object.fromEntries(
    (["model", "max_tokens", "system", "output_config", "messages"] as const).filter((k) => body[k] !== undefined).map((k) => [k, body[k]]),
  ) as unknown as RequestBody;
}

const API_VERSION = "2026-10-21";

export function toCurl(body: RequestBody): string {
  const json = JSON.stringify(body, null, 2).replace(/'/g, "'\\''").replace(/\n/g, "\n  ");
  return `curl https://api.anthropic.com/v1/messages \\
  -H "content-type: application/json" \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "anthropic-version: ${API_VERSION}" \\
  -d '${json}'`;
}

function jsLiteral(value: unknown, indent: number): string {
  const pad = "  ".repeat(indent);
  if (Array.isArray(value)) {
    return `[\n${value.map((v) => `${pad}  ${jsLiteral(v, indent + 1)}`).join(",\n")},\n${pad}]`;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value).map(([k, v]) => `${pad}  ${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${jsLiteral(v, indent + 1)}`);
    return `{\n${entries.join(",\n")},\n${pad}}`;
  }
  return JSON.stringify(value);
}

export function toNode(body: RequestBody): string {
  return `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const response = await client.messages.create(${jsLiteral(body, 0)});

for (const block of response.content) {
  if (block.type === "text") console.log(block.text);
}`;
}

function pyLiteral(value: unknown, indent: number): string {
  const pad = "    ".repeat(indent);
  if (Array.isArray(value)) return `[\n${value.map((v) => `${pad}    ${pyLiteral(v, indent + 1)}`).join(",\n")},\n${pad}]`;
  if (value && typeof value === "object") {
    return `{\n${Object.entries(value).map(([k, v]) => `${pad}    ${JSON.stringify(k)}: ${pyLiteral(v, indent + 1)}`).join(",\n")},\n${pad}}`;
  }
  return JSON.stringify(value);
}

export function toPython(body: RequestBody): string {
  const args = Object.entries(body)
    .map(([k, v]) => `    ${k}=${pyLiteral(v, 1)},`)
    .join("\n");
  return `import anthropic

client = anthropic.Anthropic()

response = client.messages.create(
${args}
)

for block in response.content:
    if block.type == "text":
        print(block.text)`;
}

// ───────────────────────────────────────────── simulação

export interface SimulatedResponse {
  status: number;
  statusText: string;
  latencyMs: number;
  headers: Record<string, string>;
  body: unknown;
  text?: string;
}

function id(prefix: string, seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < 24; i++) {
    h = Math.imul(h ^ (h >>> 13), 2246822507);
    out += chars[Math.abs(h) % chars.length];
  }
  return `${prefix}_01${out}`;
}

/** Estimativa grosseira (≈ 4 caracteres por token em textos comuns). */
export function estimateTokens(text: string) {
  return Math.max(1, Math.ceil(text.length / 4));
}

function error(status: number, statusText: string, type: string, message: string, seed: string, headers: Record<string, string> = {}): SimulatedResponse {
  const requestId = id("req", seed);
  return {
    status,
    statusText,
    latencyMs: 180 + (seed.length % 90),
    headers: { "request-id": requestId, ...headers },
    body: { type: "error", error: { type, message }, request_id: requestId },
  };
}

export function simulate(body: RequestBody, scenario: Scenario): SimulatedResponse {
  const seed = JSON.stringify(body) + scenario;
  if (scenario === "sem-chave") return error(401, "Unauthorized", "authentication_error", "invalid x-api-key", seed);
  if (scenario === "limite") return error(429, "Too Many Requests", "rate_limit_error", "Number of requests has exceeded your rate limit.", seed, { "retry-after": "12" });

  const content = body.messages[0]?.content ?? "";
  if (!content.trim()) return error(400, "Bad Request", "invalid_request_error", "messages: text content blocks must be non-empty", seed);
  if (!Number.isInteger(body.max_tokens) || body.max_tokens < 1) return error(400, "Bad Request", "invalid_request_error", "max_tokens: must be a positive integer", seed);

  const snippet = content.length > 90 ? `${content.slice(0, 90)}…` : content;
  const full = `[Simulação] Aqui viria a resposta do ${body.model} para: “${snippet}”. Para receber uma resposta real, copie o código gerado e execute no seu terminal com a sua chave.`;
  const inputTokens = estimateTokens((body.system ?? "") + content) + 8;
  const truncated = body.max_tokens < 120;
  const outputTokens = truncated ? body.max_tokens : estimateTokens(full) + 40;
  const text = truncated ? `${full.slice(0, Math.max(12, body.max_tokens * 2))}` : full;

  const msgId = id("msg", seed);
  return {
    status: 200,
    statusText: "OK",
    latencyMs: 640 + (seed.length % 400),
    headers: { "request-id": id("req", seed), "content-type": "application/json" },
    text,
    body: {
      id: msgId,
      type: "message",
      role: "assistant",
      model: body.model,
      content: [
        { type: "thinking", thinking: "", signature: "EqQBCgIYAhIM…" },
        { type: "text", text },
      ],
      stop_reason: truncated ? "max_tokens" : "end_turn",
      stop_sequence: null,
      stop_details: null,
      usage: { input_tokens: inputTokens, output_tokens: outputTokens },
    },
  };
}
