export interface PayConnection {
  id: string;
  key_hint: string;
  environment: "production" | "sandbox";
  account_name: string | null;
  webhook: boolean;
  webhook_last_at: string | null;
  pix_ok: boolean | null;
  created_at: string;
}

export interface PayCharge {
  id: string;
  kind: "payment" | "subscription";
  origin: "forge" | "asaas";
  asaas_id: string;
  subscription_ref: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  description: string | null;
  billing_type: string;
  value_cents: number;
  net_cents: number | null;
  due_date: string | null;
  status: string;
  invoice_url: string | null;
  site_id: string | null;
  site_name: string | null;
  paid_on: string | null;
  created_at: string;
}

export interface PayTotals {
  received_month: number;
  received_month_net: number;
  pending: number;
  overdue: number;
  mrr: number;
  active_subscriptions: number;
}

export interface PayMonth {
  month: string;
  received: number;
  pending: number;
  overdue: number;
}

export interface PayOverview {
  connection: PayConnection | null;
  totals: PayTotals;
  months: PayMonth[];
  charges: PayCharge[];
  sites: { id: string; name: string }[];
}

export interface PaySummary {
  connected: boolean;
  totals: PayTotals;
}

export type ActionResult = { ok: true } | { ok: false; error: string };

export type ConnectState = { ok: true; webhook: boolean; pix: boolean | null } | { ok: false; error: string } | null;

export interface CreatedCharge {
  monthly: boolean;
  billingType: "PIX" | "CREDIT_CARD";
  cents: number;
  name: string;
  description: string;
  dueDate: string;
  invoiceUrl: string | null;
  pix: { payload: string; image: string | null } | null;
  whatsapp: string | null;
  message: string | null;
}
export type ChargeState = { ok: true; charge: CreatedCharge; at: number } | { ok: false; error: string; field?: string } | null;
