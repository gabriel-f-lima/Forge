import type { AffiliateSummary } from "@/features/affiliates/AffiliateDashboard";
import type { SocialNetwork } from "@/features/affiliates/config";
import { createClient } from "@/lib/supabase/server";

type Status = "active" | "suspended" | "banned";
export type Payout = { id: string; amount_cents: number; paid_at: string };

export interface AdminAffiliateRow extends AffiliateSummary {
  user_id: string;
  code: string;
  full_name: string;
  status: Status;
  phone: string;
  email: string;
  pix_type: string;
  pix_key: string;
  created_at: string;
  revenue_cents: number;
  payout: Payout | null;
}

export interface AdminAffiliates {
  period: string;
  current_period: string;
  next_period: string;
  origins: { dono_30d: number; affiliates_30d: number };
  finance: { net_30d: number; refunded_30d: number; commissions_30d: number };
  affiliates: AdminAffiliateRow[];
}

export interface AdminAffiliateDetail {
  user_id: string;
  code: string;
  full_name: string;
  status: Status;
  phone: string;
  email: string;
  pix_type: string;
  pix_key: string;
  social_network: SocialNetwork;
  social_url: string;
  terms_version: string;
  accepted_at: string;
  created_at: string;
  account_email: string | null;
  summary: AffiliateSummary;
  commissions: {
    kind: "commission" | "reversal";
    rate: number;
    /** lucro usado no cálculo (líquido − custo do plano − parte dos custos fixos) */
    base_cents: number;
    net_cents: number;
    plan_cost_cents: number;
    fixed_share_cents: number;
    amount_cents: number;
    plan: string;
    paid_at: string;
    available_at: string;
    paid: boolean;
    in_hold: boolean;
  }[];
  payouts: { id: string; period: string; amount_cents: number; paid_at: string; pix_key: string; pix_type: string }[];
  events: { action: string; detail: Record<string, unknown>; created_at: string }[];
}

export const PERIOD = /^\d{4}-\d{2}-(01|15)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Lista para o repasse (`period` inválido ou futuro demais: cai no repasse atual). O banco exige admin com 2 fatores. */
export async function getAdminAffiliates(period: string | null): Promise<AdminAffiliates | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const valid = period && PERIOD.test(period) ? period : null;
  let res = await supabase.rpc("admin_affiliates", valid ? { period: valid } : {});
  if (res.error && valid) res = await supabase.rpc("admin_affiliates", {});
  return res.error ? null : (res.data as AdminAffiliates);
}

export async function getAdminAffiliate(id: string): Promise<AdminAffiliateDetail | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const res = await supabase?.rpc("admin_affiliate_detail", { aff: id });
  return res && !res.error ? (res.data as AdminAffiliateDetail) : null;
}

/** Total a pagar: só afiliados ativos, ainda não pagos e com saldo positivo (centavos inteiros). */
export const payable = (rows: AdminAffiliateRow[]) =>
  rows.reduce((sum, a) => (a.status === "active" && !a.payout && a.due_cents > 0 ? sum + a.due_cents : sum), 0);

export const statusLabel: Record<Status, string> = { active: "Ativo", suspended: "Suspenso", banned: "Encerrado" };

/** Link do WhatsApp com mensagem pronta (telefone já vem como 55DDDNÚMERO). */
export function whatsappLink(phone: string, text: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

/** Custos usados no cálculo do lucro (base da comissão). Valores em centavos. */
export interface AffiliateCosts {
  /** explorer e os planos de prospecção podem faltar se as migrações deles ainda não rodaram */
  plan_costs: { explorer?: number; builder: number; forge: number; prospect_basic?: number; prospect_pro?: number };
  fixed_items: { name: string; cents: number }[];
  fixed_total: number;
  payers_31d: number;
  fixed_share_now: number;
  updated_at: string;
  updated_by: string | null;
}

export async function getAffiliateCosts(): Promise<AffiliateCosts | null> {
  const supabase = await createClient();
  const res = await supabase?.rpc("admin_affiliate_costs");
  return res && !res.error ? (res.data as AffiliateCosts) : null;
}
