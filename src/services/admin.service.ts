import { createClient } from "@/lib/supabase/server";

export interface AdminOverview {
  users_total: number;
  users_7d: number;
  users_30d: number;
  active_7d: number;
  providers: Record<string, number>;
  signups_daily: { day: string; count: number }[];
  subscriptions: { plan: string; status: string; count: number }[];
  deletions_pending: number;
  recent_users: {
    email: string;
    provider: string;
    created_at: string;
    last_sign_in_at: string | null;
    plan: string | null;
    deletion_pending: boolean;
  }[];
}

/**
 * Panorama do painel administrativo. A função `admin_overview()` confere no
 * banco se quem chama é admin — a checagem da página não é a única barreira.
 */
export async function getAdminOverview(): Promise<AdminOverview | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("admin_overview");
  return error ? null : (data as AdminOverview);
}
