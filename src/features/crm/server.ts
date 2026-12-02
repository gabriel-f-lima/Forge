import { createClient } from "@/lib/supabase/server";
import type { CrmBoard, CrmSummary } from "./types";

/** Quadro do funil. null: migração não aplicada ou sem acesso. */
export async function getCrmBoard(): Promise<CrmBoard | null> {
  const db = await createClient();
  const res = await db?.rpc("crm_board");
  return res && !res.error && res.data && Array.isArray((res.data as CrmBoard).leads) ? (res.data as CrmBoard) : null;
}

/** Resumo para o Painel (null quando o funil não está disponível). */
export async function getCrmSummary(): Promise<CrmSummary | null> {
  const db = await createClient();
  const res = await db?.rpc("crm_summary");
  return res && !res.error && res.data ? (res.data as CrmSummary) : null;
}
