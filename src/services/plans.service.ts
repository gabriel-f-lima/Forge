import { plans } from "@/data/plans";
import type { PlanDefinition } from "@/types/forge";

export async function getPlans(): Promise<PlanDefinition[]> {
  return plans;
}
