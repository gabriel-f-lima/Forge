import { createClient } from "@/lib/supabase/server";
import { DEMO_ALLOWED, parseSnapshot, sampleSnapshot, type DemoSnapshot } from "./data";

/**
 * Busca da vitrine. Guardada na memória do servidor por 10 minutos: visitas seguidas não
 * consultam o banco toda vez (e nunca chamam a TomTom).
 */
const TTL = 10 * 60 * 1000;
let memo: { at: number; value: DemoSnapshot } | null = null;

export async function getDemoSnapshot(): Promise<DemoSnapshot> {
  if (memo && Date.now() - memo.at < TTL) return memo.value;
  const supabase = await createClient();
  let value: DemoSnapshot | null = null;
  if (supabase) {
    const { data, error } = await supabase.rpc("prospect_demo", { allowed: DEMO_ALLOWED });
    if (!error) value = parseSnapshot(data);
  }
  // o exemplo ilustrativo não fica na memória: a primeira busca boa no cache já aparece
  if (!value) return sampleSnapshot();
  memo = { at: Date.now(), value };
  return value;
}

/** Depois que o admin fixa outra busca, a próxima visita já mostra a nova. */
export async function forgetDemoSnapshot() {
  memo = null;
}
