export type CrmStage = "contato" | "site" | "proposta" | "fechado" | "perdido";

export interface CrmLead {
  id: string;
  name: string;
  contact: string | null;
  phone: string | null;
  niche: string | null;
  place: string | null;
  stage: CrmStage;
  origin: "manual" | "site";
  site_id: string | null;
  site_name: string | null;
  site_slug: string | null;
  site_published: boolean;
  expected_cents: number | null;
  received_cents: number;
  priority: boolean;
  lost_reason: string | null;
  archived: boolean;
  created_at: string;
  stage_changed_at: string;
  open_tasks: number;
  late_tasks: number;
  next_due: string | null;
  notes: number;
}

export interface CrmSite {
  id: string;
  name: string;
  published: boolean;
  lead_id: string | null;
}

export interface CrmBoard {
  today: string;
  leads: CrmLead[];
  sites: CrmSite[];
}

export interface CrmTask {
  id: string;
  title: string;
  due_on: string | null;
  done: boolean;
  created_at: string;
}

export interface CrmNote {
  id: string;
  body: string;
  created_at: string;
}

export type CrmEventKind =
  | "created"
  | "stage"
  | "site_linked"
  | "site_unlinked"
  | "site_published"
  | "charge_paid"
  | "charge_refunded"
  | "task_done"
  | "archived"
  | "restored";

export interface CrmEvent {
  id: number;
  kind: CrmEventKind;
  data: Record<string, unknown>;
  created_at: string;
}

export interface CrmDetail {
  tasks: CrmTask[];
  notes: CrmNote[];
  events: CrmEvent[];
}

export interface CrmSummary {
  today: string;
  open_count: number;
  open_cents: number;
  closed_month: number;
  late: number;
  tasks: { id: string; title: string; due_on: string; lead_id: string; lead_name: string }[];
}

/** Dados do formulário do cartão (texto como a pessoa digitou). */
export interface LeadInput {
  id?: string;
  name: string;
  contact: string;
  phone: string;
  niche: string;
  place: string;
  expected: string;
  site_id: string;
  priority: boolean;
  stage?: CrmStage;
}
