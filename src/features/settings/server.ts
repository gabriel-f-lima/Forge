import { createClient } from "@/lib/supabase/server";
import type { BillingStatusData } from "@/features/billing/BillingStatus";
import type { Ticket } from "./types";

export type { Ticket, TicketTopic } from "./types";

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc(fn, args ?? {});
  return error ? null : ((data as T) ?? null);
}

export interface SignInRow {
  current: boolean;
  /** Ainda conectada? null quando o banco não deixa conferir. */
  active: boolean | null;
  user_agent: string | null;
  ip: string | null;
  method: "email" | "google";
  created_at: string;
}
export interface SessionsData {
  available: boolean;
  /** Outros aparelhos conectados (null quando o banco não deixa conferir). */
  others: number | null;
  signins: SignInRow[];
  last_sign_in_at: string | null;
}
export const getSessions = () => rpc<SessionsData>("settings_sessions");

export interface NotifyPrefs {
  sale_paid: boolean;
  charge_overdue: boolean;
  devices: number;
}
export const getNotifyPrefs = () => rpc<NotifyPrefs>("notify_prefs_get");

export interface Usage {
  prospect: { used: number; quota: number };
  agent_today: { used: number; limit: number };
  labs_today: { used: number; limit: number };
  sites: {
    plan: string | null;
    sites_per_day: number;
    sites_today: number;
    sites_total: number;
    max_sites: number;
    published_total: number;
    max_published: number;
    images_total: number;
    max_images: number;
    hosting_package: string | null;
  };
  month: { sites_created: number; agent_messages: number; lab_runs: number; charges: number };
}
export interface Receipt {
  payment: string;
  product: string;
  method: "card" | "pix";
  cents: number;
  paid_at: string;
  refunded: boolean;
}
export interface Withdrawal {
  blocked: boolean;
  pending: boolean;
  orders: { order: string; product: string; method: "card" | "pix"; cents: number; deadline: string }[];
}
export interface SettingsPlan {
  status: BillingStatusData | null;
  usage: Usage;
  receipts: Receipt[];
  withdrawal: Withdrawal;
}
export const getSettingsPlan = () => rpc<SettingsPlan>("settings_plan");

export const getTickets = () => rpc<Ticket[]>("support_mine");

export interface AdminTicket extends Ticket {
  browser: string | null;
  name: string | null;
  plan: string | null;
}
export const getAdminTickets = () => rpc<{ open: number; tickets: AdminTicket[] }>("admin_support_list");

export { TOPIC_LABEL } from "./types";
