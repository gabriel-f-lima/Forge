import type { PlanDefinition } from "@/types/forge";

export function formatPlanPrice(plan: PlanDefinition): string {
  if (!plan.price) return "Em breve";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: plan.price.currency }).format(plan.price.monthly);
}
