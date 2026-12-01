import { getSession } from "@/auth";
import { experimentById, missingKeep } from "@/features/labs/experiments";
import { AI_LAB_ERRORS, labError, labErrorStatus, runLabCalls, type LabCall } from "@/features/labs/server";
import type { LabEffort, LabOutput, LabRunResponse, LabUsage } from "@/features/labs/types";
import { sitesContext } from "@/features/sites/server";
import { anthropicConfigured } from "@/integrations/anthropic";
import { json, sameOrigin } from "@/lib/http/same-origin";

const MAX = 8000;
const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * Uma rodada dos Laboratórios (playground ou experimento guiado). O banco confere o plano e
 * desconta as chamadas da cota do dia; se a IA falhar em todas, as chamadas voltam.
 * Experimentos: as amostras e a correção são do servidor (a tela só manda a instrução).
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const raw = await request.text();
  if (raw.length > 30_000) return json(413, { error: "Pedido grande demais." });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "Pedido inválido." });
  }
  const lab = str(body.lab);
  const system = str(body.system).trim();
  const prompt = str(body.prompt).trim();
  const systemB = typeof body.systemB === "string" ? body.systemB.trim() : null;
  if (system.length > MAX || prompt.length > MAX || (systemB?.length ?? 0) > MAX) return json(400, { error: labError("too_long") });

  let calls: LabCall[];
  const experiment = lab === "playground" ? null : experimentById(lab);
  if (lab === "playground") {
    if (!prompt) return json(400, { error: "Escreva a mensagem para a IA." });
    calls = [{ label: systemB !== null ? "A" : "Resposta", system, prompt }];
    if (systemB !== null) calls.push({ label: "B", system: systemB, prompt });
  } else if (experiment) {
    if (!system) return json(400, { error: "Escreva a instrução antes de rodar." });
    const missing = missingKeep(experiment, system);
    if (missing.length) return json(400, { error: `A instrução precisa continuar com: ${missing.join(", ")}.` });
    calls = experiment.samples.map((s) => ({ label: s.label, system, prompt: s.input, input: s.input }));
  } else {
    return json(404, { error: "Experimento não encontrado." });
  }
  if (!anthropicConfigured()) return json(503, { error: AI_LAB_ERRORS.ai_not_configured });

  const [ctx, session] = await Promise.all([sitesContext(), getSession()]);
  if (!ctx || !session) return json(401, { error: labError("not_authenticated") });
  // Forge e admin podem pedir raciocínio profundo no playground; experimentos rodam no modo rápido
  const effort: LabEffort = lab === "playground" && body.effort === "high" && (session.plan === "forge" || session.isAdmin) ? "high" : "low";

  const { data: started, error } = await ctx.supabase.rpc("lab_start", {
    p_lab: lab,
    p_calls: calls.length,
    p_system: system,
    p_prompt: lab === "playground" ? prompt : "",
    p_system_b: systemB,
  });
  if (error) return json(labErrorStatus(error.message), { error: labError(error.message) });
  const runId = String(started.run_id);
  let usage = started.usage as LabUsage;

  let outputs: LabOutput[];
  try {
    outputs = await runLabCalls(calls, effort);
  } catch {
    outputs = calls.map((c) => ({ label: c.label, text: "", tokens_in: 0, tokens_out: 0, ms: 0, error: AI_LAB_ERRORS.ai_not_configured }));
  }

  // nenhuma resposta: devolve as chamadas e avisa
  if (outputs.every((o) => o.error)) {
    const { data: refunded } = await ctx.supabase.rpc("lab_finish", { p_run: runId, p_ok: false, p_result: null, p_passed: null, p_tokens_in: 0, p_tokens_out: 0 });
    return json(502, { error: `${outputs[0].error} A chamada não contou no seu limite.`, usage: (refunded as LabUsage | null) ?? usage });
  }

  let passed: boolean | undefined;
  if (experiment) {
    outputs = outputs.map((o, i) => {
      if (o.error) return { ...o, ok: false, reason: o.error };
      const r = experiment.check(o.text, experiment.samples[i]);
      return { ...o, ok: r.ok, reason: r.reason };
    });
    passed = outputs.every((o) => o.ok);
  }

  const tokensIn = outputs.reduce((s, o) => s + o.tokens_in, 0);
  const tokensOut = outputs.reduce((s, o) => s + o.tokens_out, 0);
  const { data: finished, error: finishError } = await ctx.supabase.rpc("lab_finish", {
    p_run: runId,
    p_ok: true,
    p_result: outputs,
    p_passed: passed ?? null,
    p_tokens_in: tokensIn,
    p_tokens_out: tokensOut,
  });
  if (finishError) console.error("[laboratorios] não fechou a rodada:", finishError.message.slice(0, 200));
  else usage = finished as LabUsage;

  const response: LabRunResponse = { outputs, usage, ...(passed !== undefined ? { passed } : {}) };
  return json(200, response);
}
