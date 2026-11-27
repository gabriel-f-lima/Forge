import type { ModuleDefinition, PlanDefinition } from "@/types/forge";

export interface PlanModuleCell {
  id: ModuleDefinition["id"];
  name: string;
  included: boolean;
}

/** Matriz de acesso do plano: um quadrado por módulo, aceso quando incluído. */
export function planModuleMatrix(plan: PlanDefinition, modules: ModuleDefinition[]): PlanModuleCell[] {
  const included = new Set(plan.modules);
  return modules.map((m) => ({ id: m.id, name: m.name, included: included.has(m.id) }));
}

export function formatPlanPrice(plan: PlanDefinition): string {
  if (!plan.price) return "Em breve";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: plan.price.currency }).format(plan.price.monthly);
}
