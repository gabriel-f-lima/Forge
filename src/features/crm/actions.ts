"use server";

import { parseBrl } from "@/features/payments/format";
import { createClient } from "@/lib/supabase/server";
import type { CrmBoard, CrmDetail, CrmStage, LeadInput } from "./types";

type Fail = { ok: false; error: string };
type WithBoard = { ok: true; board: CrmBoard } | Fail;
type WithDetail = { ok: true; board: CrmBoard; detail: CrmDetail } | Fail;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAGES: CrmStage[] = ["contato", "site", "proposta", "fechado", "perdido"];
const SESSION: Fail = { ok: false, error: "Sua sessão expirou. Entre de novo." };

const ERRORS: Record<string, string> = {
  plan_required: "O funil faz parte dos planos Explorer, Builder e Forge.",
  rate_limited: "Muitas mudanças em pouco tempo. Espere alguns minutos.",
  invalid_name: "Escreva o nome do cliente (até 80 letras).",
  invalid_contact: "O nome do contato passou de 80 letras.",
  invalid_phone: "Telefone com DDD, só números: ex.: (11) 98888-7777.",
  invalid_niche: "O ramo passou de 40 letras.",
  invalid_place: "O bairro/cidade passou de 80 letras.",
  invalid_value: "Valor previsto inválido. Ex.: 1.200,00.",
  invalid_stage: "Etapa inválida.",
  invalid_reason: "O motivo passou de 120 letras.",
  site_not_found: "Esse site não é seu (ou foi apagado).",
  site_taken: "Esse site já está em outro cartão.",
  limit_leads: "Você chegou a 2.000 cartões. Apague os antigos para criar mais.",
  invalid_title: "Escreva a tarefa (até 120 letras).",
  invalid_date: "Data inválida.",
  limit_tasks: "Este cartão já tem 100 tarefas.",
  invalid_note: "A nota precisa ter de 1 a 2.000 letras.",
  limit_notes: "Este cartão já tem 200 notas.",
  not_found: "Esse cartão não existe mais. Atualize a página.",
};
const fail = (message: string | undefined, fallback = "Não deu para salvar agora. Tente de novo."): Fail => {
  const key = Object.keys(ERRORS).find((k) => message?.includes(k));
  return { ok: false, error: key ? ERRORS[key] : fallback };
};

type Db = NonNullable<Awaited<ReturnType<typeof createClient>>>;

async function board(db: Db): Promise<CrmBoard | null> {
  const { data, error } = await db.rpc("crm_board");
  return error || !data ? null : (data as CrmBoard);
}
async function detail(db: Db, id: string): Promise<CrmDetail | null> {
  const { data, error } = await db.rpc("crm_lead", { p_id: id });
  return error || !data ? null : (data as CrmDetail);
}
async function withBoard(db: Db): Promise<WithBoard> {
  const b = await board(db);
  return b ? { ok: true, board: b } : fail(undefined, "Salvou, mas não deu para atualizar a tela. Recarregue a página.");
}
async function withDetail(db: Db, leadId: string): Promise<WithDetail> {
  const [b, d] = await Promise.all([board(db), detail(db, leadId)]);
  return b && d ? { ok: true, board: b, detail: d } : fail(undefined, "Salvou, mas não deu para atualizar a tela. Recarregue a página.");
}
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Cria ou edita um cartão. */
export async function saveLeadAction(input: LeadInput): Promise<(WithBoard & { id?: string }) | Fail> {
  const db = await createClient();
  if (!db) return SESSION;
  const expectedText = str(input.expected, 30);
  const expected = expectedText ? parseBrl(expectedText) : null;
  if (expectedText && (expected === null || expected < 0 || expected > 100_000_000)) return fail("invalid_value");
  const phone = str(input.phone, 30).replace(/\D/g, "");
  if (phone && !/^[0-9]{10,13}$/.test(phone)) return fail("invalid_phone");
  const id = typeof input.id === "string" && UUID.test(input.id) ? input.id : null;
  const site = typeof input.site_id === "string" && UUID.test(input.site_id) ? input.site_id : null;
  const stage = input.stage && STAGES.includes(input.stage) ? input.stage : "contato";
  const { data, error } = await db.rpc("crm_lead_save", {
    p: {
      id,
      name: str(input.name, 120),
      contact: str(input.contact, 120),
      phone,
      niche: str(input.niche, 60),
      place: str(input.place, 120),
      expected_cents: expected,
      site_id: site,
      priority: input.priority === true,
      stage,
    },
  });
  if (error) return fail(error.message);
  const res = await withBoard(db);
  return res.ok ? { ...res, id: data as string } : res;
}

export async function moveLeadAction(id: string, stage: CrmStage, reason?: string): Promise<WithBoard> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(id) || !STAGES.includes(stage)) return fail("invalid_stage");
  const { error } = await db.rpc("crm_lead_move", { p_id: id, p_stage: stage, p_reason: str(reason, 200) || null });
  return error ? fail(error.message) : withBoard(db);
}

export async function archiveLeadAction(id: string, archive: boolean): Promise<WithBoard> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(id)) return fail("not_found");
  const { error } = await db.rpc("crm_lead_archive", { p_id: id, p_archive: archive === true });
  return error ? fail(error.message) : withBoard(db);
}

export async function deleteLeadAction(id: string): Promise<WithBoard> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(id)) return fail("not_found");
  const { error } = await db.rpc("crm_lead_delete", { p_id: id });
  return error ? fail(error.message, "Não deu para apagar agora.") : withBoard(db);
}

/** Cria cartões para os sites que ainda não estão no funil. */
export async function importSitesAction(): Promise<(WithBoard & { count?: number }) | Fail> {
  const db = await createClient();
  if (!db) return SESSION;
  const { data, error } = await db.rpc("crm_import_sites");
  if (error) return fail(error.message);
  const res = await withBoard(db);
  return res.ok ? { ...res, count: Number(data) || 0 } : res;
}

export async function leadDetailAction(id: string): Promise<{ ok: true; detail: CrmDetail } | Fail> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(id)) return fail("not_found");
  const d = await detail(db, id);
  return d ? { ok: true, detail: d } : fail("not_found");
}

export async function addTaskAction(leadId: string, title: string, due: string): Promise<WithDetail> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(leadId)) return fail("not_found");
  const day = typeof due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : null;
  if (due && !day) return fail("invalid_date");
  const { error } = await db.rpc("crm_task_add", { p_lead: leadId, p_title: str(title, 200), p_due: day });
  return error ? fail(error.message) : withDetail(db, leadId);
}

export async function taskDoneAction(taskId: string, leadId: string, done: boolean): Promise<WithDetail> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(taskId) || !UUID.test(leadId)) return fail("not_found");
  const { error } = await db.rpc("crm_task_done", { p_task: taskId, p_done: done === true });
  return error ? fail(error.message) : withDetail(db, leadId);
}

export async function deleteTaskAction(taskId: string, leadId: string): Promise<WithDetail> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(taskId) || !UUID.test(leadId)) return fail("not_found");
  const { error } = await db.rpc("crm_task_delete", { p_task: taskId });
  return error ? fail(error.message, "Não deu para apagar agora.") : withDetail(db, leadId);
}

export async function addNoteAction(leadId: string, body: string): Promise<WithDetail> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(leadId)) return fail("not_found");
  const { error } = await db.rpc("crm_note_add", { p_lead: leadId, p_body: typeof body === "string" ? body.slice(0, 2100) : "" });
  return error ? fail(error.message) : withDetail(db, leadId);
}

export async function deleteNoteAction(noteId: string, leadId: string): Promise<WithDetail> {
  const db = await createClient();
  if (!db) return SESSION;
  if (!UUID.test(noteId) || !UUID.test(leadId)) return fail("not_found");
  const { error } = await db.rpc("crm_note_delete", { p_note: noteId });
  return error ? fail(error.message, "Não deu para apagar agora.") : withDetail(db, leadId);
}
