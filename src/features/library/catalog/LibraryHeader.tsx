import { phases, type PhaseId } from "@/content/taxonomy";
import { StatCard } from "@/features/platform/ui";

const ORDER: PhaseId[] = ["ler", "entender", "experimentar", "aplicar"];
const PHASE_HINT: Record<PhaseId, string> = {
  ler: "o porquê, em linguagem simples",
  entender: "diagramas e código comentado",
  experimentar: "playground direto no navegador",
  aplicar: "checklist para levar ao projeto",
};

/** Números da Biblioteca e o jeito de estudar (ler → entender → experimentar → aplicar), com relevo. */
export function LibraryHeader({ stats }: { stats: { total: number; published: number; playgrounds: number } }) {
  const pending = stats.total - stats.published;
  return (
    <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard icon="biblioteca" label="Conteúdos publicados" value={stats.published} hint={pending > 0 ? `${pending} em produção` : "todos com exemplo prático"} />
      <StatCard icon="laboratorios" label="Playgrounds" value={stats.playgrounds} hint="teste sem instalar nada" tint="tint-mint" />
      <section aria-label="Como cada conteúdo funciona" className="card-3d tint-mint col-span-2 flex flex-col gap-4 rounded-[22px] p-4 sm:rounded-[24px] sm:p-5">
        <p className="text-[0.8125rem] text-ink-300">Como cada conteúdo funciona</p>
        <ol className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {ORDER.map((p, i) => (
            <li key={p} className="flex min-w-0 items-start gap-2.5 sm:flex-col sm:gap-2">
              <span aria-hidden="true" className="step-3d size-7 rounded-lg text-[0.75rem]" data-done={i === 0 || undefined}>
                {phases[p].index}
              </span>
              <span className="min-w-0">
                <span className="block text-[0.875rem] font-medium text-ink-50">{phases[p].label}</span>
                <span className="block text-[0.75rem] leading-snug text-ink-400">{PHASE_HINT[p]}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
