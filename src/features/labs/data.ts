import { createClient } from "@/lib/supabase/server";
import type { LabOverview } from "./types";

/** Uso de hoje, experimentos concluídos e últimas rodadas (o banco exige plano). */
export async function getLabOverview(): Promise<LabOverview | null> {
  const supabase = await createClient();
  const res = await supabase?.rpc("lab_overview");
  return res && !res.error ? (res.data as LabOverview) : null;
}
