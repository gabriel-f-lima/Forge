import { SectionLabel } from "@/components/ui/SectionLabel";
import { phases, type PhaseId } from "@/content/taxonomy";

interface LibraryHeaderProps {
  index: string;
  label: string;
  title: [string, string];
  description: string;
  stats: { total: number; published: number; playgrounds: number };
}

const ORDER: PhaseId[] = ["ler", "entender", "experimentar", "aplicar"];

/** Cabeçalho do catálogo com a filosofia da Biblioteca. */
export function LibraryHeader({ index, label, title, description, stats }: LibraryHeaderProps) {
  return (
    <header className="grid grid-cols-1 gap-10 border-b border-ink-700 pb-10 lg:grid-cols-12 lg:items-end lg:pb-12">
      <div className="lg:col-span-7">
        <SectionLabel index={index}>{label}</SectionLabel>
        <h1 className="font-display mt-6 text-[clamp(2rem,4.6vw,4.5rem)] leading-[0.95] text-ink-50">
          {title[0]}
          <br />
          <span className="text-ink-400">{title[1]}</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-ink-300 md:text-lg">{description}</p>
      </div>
      <div className="lg:col-span-5">
        <div className="border border-ink-700 bg-ink-950">
          <ol className="grid grid-cols-2 sm:grid-cols-4" aria-label="Filosofia da Biblioteca">
            {ORDER.map((p, i) => (
              <li key={p} className="relative border-ink-700 px-3 py-4 odd:border-r max-sm:[&:nth-child(-n+2)]:border-b sm:border-r sm:last:border-r-0">
                <span aria-hidden="true" className="mb-3 flex gap-[3px]">
                  {ORDER.map((_, j) => (
                    <i key={j} className={j <= i ? "block size-[5px] bg-signal" : "block size-[5px] bg-ink-700"} />
                  ))}
                </span>
                <span className="block text-[0.8125rem] font-medium text-ink-50">{phases[p].label}</span>
              </li>
            ))}
          </ol>
          <p className="border-t border-ink-700 px-3 py-2.5 font-mono text-[0.6875rem] text-ink-500">
            <span className="text-ink-500 line-through decoration-ink-500">assistir → decorar → repetir</span>
          </p>
          <dl className="grid grid-cols-3 border-t border-ink-700">
            {[
              [stats.published, "publicados"],
              [stats.total - stats.published, "em produção"],
              [stats.playgrounds, "playgrounds"],
            ].map(([v, l]) => (
              <div key={l} className="border-r border-ink-700 px-3 py-3 last:border-r-0">
                <dt className="sr-only">{l}</dt>
                <dd>
                  <span className="font-display block text-2xl text-ink-50">{v}</span>
                  <span className="label-sys text-[0.5rem] text-ink-500">{l}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </header>
  );
}
