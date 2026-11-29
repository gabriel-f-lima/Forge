"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { NewSiteBrief } from "./NewSiteBrief";
import { removeProject, useProjects } from "./store";

const date = (ms: number) => (ms ? new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "");

/** Projetos criados a partir da prospecção (salvos neste aparelho). */
export function ProjectsBoard({ openId }: { openId: string | null }) {
  const projects = useProjects();
  if (!projects) return <div className="mt-10 h-40 md:mt-12" />;

  if (!projects.length) {
    return (
      <section className="mt-10 flex flex-col items-start gap-5 border border-ink-700 bg-ink-950 p-6 md:mt-12 md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <h2 className="text-lg font-medium text-ink-50">Nenhum projeto ainda</h2>
          <p className="mt-2 max-w-md text-[0.9375rem] leading-relaxed text-ink-300">
            Escolha uma empresa na Prospecção e toque em <span className="text-ink-50">Começar a produzir</span>: ela aparece
            aqui com o briefing pronto.
          </p>
        </div>
        <Button href={routes.prospect} arrow>
          Ir para a prospecção
        </Button>
      </section>
    );
  }

  const open = projects.find((p) => p.id === openId) ?? projects[0];
  const remove = (id: string, name: string) => {
    if (window.confirm(`Remover o projeto "${name}" deste aparelho?`)) removeProject(id);
  };

  return (
    <>
      <NewSiteBrief brief={open.brief} />

      <section aria-labelledby="seus-projetos" className="mt-10">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="seus-projetos" className="label-sys text-ink-400">
            Seus projetos · {projects.length}
          </h2>
          <span className="text-xs text-ink-500">Salvos neste aparelho</span>
        </div>
        <ul className="grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-2">
          {projects.map((p) => {
            const on = p.id === open.id;
            return (
              <li key={p.id} className={cn("flex items-center gap-3 bg-ink-950 p-4 md:p-5", on && "bg-ink-900")}>
                <Link
                  href={`${routes.projects}?projeto=${encodeURIComponent(p.id)}`}
                  aria-current={on ? "true" : undefined}
                  className="group min-w-0 flex-1"
                >
                  <span className={cn("block truncate text-[0.9375rem] font-medium group-hover:text-signal", on ? "text-signal" : "text-ink-50")}>
                    {p.brief.empresa}
                  </span>
                  <span className="mt-1 block truncate text-[0.8125rem] text-ink-500">
                    {[p.brief.tipo, date(p.createdAt)].filter(Boolean).join(" · ")}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => remove(p.id, p.brief.empresa)}
                  className="shrink-0 px-2 py-1 text-[0.75rem] text-ink-500 transition-colors hover:text-danger"
                >
                  Remover
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
