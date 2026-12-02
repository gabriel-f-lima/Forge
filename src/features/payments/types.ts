export interface PayConnection {
  id: string;
  /** full: com a chave (cria cobranças) · watch: só acompanha pelo webhook, sem chave. */
  mode: "full" | "watch";
  key_hint: string | null;
  environment: "production" | "sandbox" | null;
  account_name: string | null;
  webhook: boolean;
  webhook_last_at: string | null;
  pix_ok: boolean | null;
  created_at: string;
}

export interface PayCharge {
  id: string;
  kind: "payment" | "subscription";
  /** manual: venda lançada à mão, feita fora do Asaas. */
  origin: "forge" | "asaas" | "manual";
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
  /** O que a pessoa gastou para entregar (opcional). */
  cost_cents: number | null;
  created_at: string;
}

export interface PayTotals {
  received_month: number;
  received_month_net: number;
  count_month: number;
  cost_month: number;
  costed_month: number;
  manual_month: number;
  pending: number;
  overdue: number;
  mrr: number;
  active_subscriptions: number;
}

export interface PayMonth {
  month: string;
  received: number;
  received_net: number;
  count: number;
  pending: number;
  overdue: number;
}

/** Cobrança em aberto resumida (próximos 30 dias e atrasadas). */
export interface PayDue {
  id: string;
  asaas_id: string;
  customer_name: string | null;
  customer_phone: string | null;
  description: string | null;
  value_cents: number;
  due_date: string;
  billing_type: string;
  invoice_url: string | null;
  subscription_ref: string | null;
}

export interface PayOverview {
  connection: PayConnection | null;
  totals: PayTotals;
  months: PayMonth[];
  upcoming: PayDue[];
  upcoming_total: number;
  late: PayDue[];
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
