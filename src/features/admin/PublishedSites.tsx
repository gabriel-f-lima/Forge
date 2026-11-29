import { createClient } from "@/lib/supabase/server";
import { UnpublishButton } from "./UnpublishButton";

interface PublishedSite {
  slug: string;
  name: string;
  owner: string;
  published_at: string;
}

const when = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

/** Sites no ar (moderação de denúncias). A função do banco só responde para admin. */
export async function PublishedSites() {
  const supabase = await createClient();
  const { data, error } = (await supabase?.rpc("admin_published_sites")) ?? { data: null, error: null };
  const sites = (data ?? []) as PublishedSite[];
  return (
    <section aria-labelledby="publicados" className="mt-6 border border-ink-700 bg-ink-950">
      <h2 id="publicados" className="label-sys p-5 pb-0 text-ink-400">
        Sites publicados
      </h2>
      {error ? (
        <p className="p-5 text-sm text-ink-500">Rode o SQL dos sites no Supabase para ver esta lista.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="label-sys text-[0.625rem] text-ink-500">
                {["Site", "Endereço", "Dono", "Publicado", ""].map((h) => (
                  <th key={h} className="px-5 py-3 font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => (
                <tr key={s.slug} className="border-t border-ink-800">
                  <td className="max-w-[14rem] truncate px-5 py-3 text-ink-100">{s.name}</td>
                  <td className="px-5 py-3">
                    <a href={`/sites/${s.slug}`} target="_blank" rel="noopener noreferrer" className="text-signal underline underline-offset-2">
                      /sites/{s.slug}
                    </a>
                  </td>
                  <td className="max-w-[14rem] truncate px-5 py-3 text-ink-300">{s.owner}</td>
                  <td className="px-5 py-3 font-mono text-[0.8125rem] text-ink-300">{when.format(new Date(s.published_at))}</td>
                  <td className="px-5 py-3 text-right">
                    <UnpublishButton slug={s.slug} />
                  </td>
                </tr>
              ))}
              {sites.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-ink-500">
                    Nenhum site publicado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
