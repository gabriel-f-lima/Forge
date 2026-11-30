import type { PlanDefinition } from "@/types/forge";

const brl = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export function formatPlanPrice(plan: PlanDefinition): string {
  return plan.price ? brl(plan.price.monthly) : "Em breve";
}

/** Preço anterior (riscado), quando houver. */
export function formatPlanWas(plan: PlanDefinition): string | null {
  return plan.price?.was ? brl(plan.price.was) : null;
}
