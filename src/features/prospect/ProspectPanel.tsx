import { getSession } from "@/auth";
import { isProspectOnly } from "@/data/plans";
import { tomtomConfigured } from "@/integrations/tomtom";
import { createClient } from "@/lib/supabase/server";
import { cacheEnabled } from "./cache";
import { prospectLimits } from "./config";
import { ProspectSearch } from "./ProspectSearch";
import { ProspectTips } from "./ProspectTips";

/** Conteúdo da área de prospecção (o AreaScreen já garante login e plano). */
export async function ProspectPanel() {
  const session = await getSession();
  const limits = session ? prospectLimits(session.access, session.plan) : null;
  if (!session || !limits) return null;

  // planos só de prospecção: sem botão de criar site e sem Agente (o banco também recusa)
  const prospectOnly = !session.isAdmin && isProspectOnly(session.plan);
  const supabase = await createClient();
  if (!supabase || !tomtomConfigured()) {
    return (
      <p className="card-glass mt-14 rounded-[22px] p-5 text-[0.9375rem] text-ink-300 md:mt-20">
        A prospecção está indisponível no momento. Tente novamente mais tarde.
      </p>
    );
  }

  const { data } = await supabase.rpc("prospect_usage_status");
  const usage = { used: Number(data?.used ?? 0), quota: Number(data?.quota ?? 0) };
  // chave pública do mapa (restrita ao domínio no painel da TomTom); só para quem escolhe área no mapa
  const mapKey = limits.mapSelection ? (process.env.TOMTOM_MAP_KEY?.trim() ?? null) : null;
  return (
    <>
      <ProspectSearch limits={limits} initialUsage={usage} mapKey={mapKey || null} cacheOn={cacheEnabled()} userId={session.user.id} sitesIncluded={!prospectOnly} />
      <ProspectTips aiIncluded={!prospectOnly} />
    </>
  );
}
