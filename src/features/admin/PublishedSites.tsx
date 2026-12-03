import { LIST, ROW } from "@/components/ui/ListRow";
import { Panel } from "@/features/platform/ui";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils/cn";

interface PublishedSite {
  slug: string;
  name: string;
  owner: string;
  published_at: string;
}

const when = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const COLS = "md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,0.8fr)]";

/**
 * Sites no ar, só para consulta (o painel não executa ações importantes). Para tirar um
 * site denunciado do ar, use o SQL descrito no README (seção Sites → Moderação).
 */
export async function PublishedSites() {
  const supabase = await createClient();
  const { data, error } = (await supabase?.rpc("admin_published_sites")) ?? { data: null, error: null };
  const sites = (data ?? []) as PublishedSite[];
  return (
    <Panel title={`Sites publicados${sites.length ? ` · ${sites.length}` : ""}`} id="publicados" className="mt-6">
      {error ? (
        <p className="text-sm text-ink-400">Rode o SQL dos sites no Supabase para ver esta lista.</p>
      ) : sites.length === 0 ? (
        <p className="text-sm text-ink-400">Nenhum site publicado.</p>
      ) : (
        <>
          <div aria-hidden="true" className={cn("mb-2 hidden gap-4 px-4 text-[0.75rem] text-ink-500 md:grid", COLS)}>
            {["Site", "Endereço", "Dono", "Publicado"].map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
          <ul className={LIST}>
            {sites.map((s) => (
              <li key={s.slug} className={cn(ROW, "grid gap-1 md:items-center md:gap-4", COLS)}>
                <span className="min-w-0 truncate text-[0.9375rem] text-ink-50">{s.name}</span>
                <a href={`/sites/${s.slug}`} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-[0.8125rem] text-signal underline-offset-2 hover:underline md:text-[0.875rem]">
                  /sites/{s.slug}
                </a>
                <span className="min-w-0 truncate text-[0.8125rem] text-ink-300 md:text-[0.875rem]">{s.owner}</span>
                <span className="text-[0.8125rem] text-ink-400 tabular-nums">{when.format(new Date(s.published_at))}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
