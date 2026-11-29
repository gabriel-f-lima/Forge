import Link from "next/link";
import { Corners } from "@/components/matrix/Corners";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { Button } from "@/components/ui/Button";
import { getArea } from "@/config/areas";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { AreaId } from "@/types/forge";

const shortcuts: AreaId[] = ["biblioteca", "projetos", "prospeccao", "stack-builder", "agente", "ferramentas"];

/** Estado inicial do painel: nenhum projeto ainda + atalhos para os módulos. */
export function WorkspaceOverview() {
  return (
    <section aria-labelledby="espaco" className="mt-14 grid grid-cols-1 gap-6 md:mt-20 lg:grid-cols-12">
      <div className="relative flex flex-col justify-between gap-10 border border-ink-700 bg-ink-950 p-6 md:p-8 lg:col-span-5">
        <Corners size={5} />
        <div>
          <h2 id="espaco" className="label-sys text-ink-400">
            Seus projetos · 0
          </h2>
          <div aria-hidden="true" className="mt-8 grid w-fit grid-cols-6 gap-1.5">
            {Array.from({ length: 18 }, (_, i) => (
              <i key={i} className={cn("block size-3 border border-dashed", i === 7 ? "border-signal bg-signal-ghost" : "border-ink-600")} />
            ))}
          </div>
          <p className="font-display mt-8 text-2xl text-ink-50">Nenhum projeto ainda.</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-400">
            Comece escolhendo o que você quer construir. A FORGE sugere o caminho, as etapas e os módulos.
          </p>
        </div>
        <Button href={routes.buildSelector} arrow className="self-start">
          Escolher o que construir
        </Button>
      </div>

      <div className="lg:col-span-7">
        <p className="label-sys mb-4 text-ink-400">Atalhos</p>
        <ul className="grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 sm:grid-cols-3">
          {shortcuts.map((id) => {
            const a = getArea(id);
            return (
              <li key={id} className="bg-void">
                <Link href={a.href} className="group flex h-full flex-col justify-between gap-8 p-4 transition-colors hover:bg-ink-950 md:p-5">
                  <span className="flex items-start justify-between">
                    <MatrixGlyph glyph={a.glyph} cell={4} gap={1} hover />
                    <span className="font-mono text-[0.625rem] text-ink-500">{pad(a.index)}</span>
                  </span>
                  <span className="text-[0.9375rem] text-ink-100 transition-colors group-hover:text-signal">{a.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
