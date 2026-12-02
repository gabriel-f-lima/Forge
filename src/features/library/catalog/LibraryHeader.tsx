import { SectionLabel } from "@/components/ui/SectionLabel";
import { phases, type PhaseId } from "@/content/taxonomy";

interface LibraryHeaderProps {
  label: string;
  title: [string, string];
  description: string;
  stats: { total: number; published: number; playgrounds: number };
}

const ORDER: PhaseId[] = ["ler", "entender", "experimentar", "aplicar"];

/** Cabeçalho do catálogo com a filosofia da Biblioteca. */
export function LibraryHeader({ label, title, description, stats }: LibraryHeaderProps) {
  return (
    <header className="grid grid-cols-1 gap-10 border-b border-white/[0.06] pb-10 lg:grid-cols-12 lg:items-end lg:pb-12">
      <div className="lg:col-span-7">
        <SectionLabel>{label}</SectionLabel>
        <h1 className="font-headline mt-5 text-[clamp(2.25rem,4.6vw,3.75rem)] text-ink-50">
          {title[0]}
          <br />
          <span className="text-ink-400">{title[1]}</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-ink-300 md:text-lg">{description}</p>
      </div>
      <div className="lg:col-span-5">
        <div className="card-glass overflow-hidden rounded-[24px]">
          <ol className="grid grid-cols-2 sm:grid-cols-4" aria-label="Filosofia da Biblioteca">
            {ORDER.map((p, i) => (
              <li key={p} className="relative border-white/[0.06] px-4 py-4 odd:border-r max-sm:[&:nth-child(-n+2)]:border-b sm:border-r sm:last:border-r-0">
                <span aria-hidden="true" className="mb-3 flex gap-[3px]">
                  {ORDER.map((_, j) => (
                    <i key={j} className={j <= i ? "block size-[5px] rounded-full bg-signal" : "block size-[5px] rounded-full bg-white/10"} />
                  ))}
                </span>
                <span className="block text-[0.8125rem] font-medium text-ink-50">{phases[p].label}</span>
              </li>
            ))}
          </ol>
          <p className="border-t border-white/[0.06] px-4 py-2.5 font-mono text-[0.6875rem] text-ink-400">
            <span className="text-ink-400 line-through decoration-ink-500">assistir → decorar → repetir</span>
          </p>
          <dl className="grid grid-cols-3 border-t border-white/[0.06]">
            {[
              [stats.published, "publicados"],
              [stats.total - stats.published, "em produção"],
              [stats.playgrounds, "playgrounds"],
            ].map(([v, l]) => (
              <div key={l} className="border-r border-white/[0.06] px-4 py-3 last:border-r-0">
                <dt className="sr-only">{l}</dt>
                <dd>
                  <span className="font-headline block text-[1.75rem] text-ink-50">{v}</span>
                  <span className="label-sys text-[0.625rem] text-ink-400">{l}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </header>
  );
}
