import Link from "next/link";
import { redirect } from "next/navigation";
import { checkAreaAccess, getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { Corners } from "@/components/matrix/Corners";
import { MatrixMeter } from "@/components/matrix/MatrixMeter";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { getArea } from "@/config/areas";
import { routes } from "@/config/site";
import { modules } from "@/data/modules";
import { accessLabels } from "@/domain/access";
import { areasByModule, statusLabels } from "@/domain/areas";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { AreaId } from "@/types/forge";
import { AreaGlyphField } from "./AreaGlyphField";

interface AreaScreenProps {
  areaId: AreaId;
  children?: React.ReactNode;
  /** Cabeçalho enxuto para áreas cuja ferramenta já está pronta. */
  compact?: boolean;
}

/**
 * Tela padrão de uma área da plataforma enquanto ela é construída.
 * Mostra identidade, status, requisito de acesso e o que está planejado.
 * Quando a feature existir, a página da rota passa a renderizar a feature.
 * Autorização no servidor: visitante vai para o login; plano insuficiente
 * nunca recebe o conteúdo da área (`children`).
 */
export async function AreaScreen({ areaId, children, compact = false }: AreaScreenProps) {
  const area = getArea(areaId);
  const session = await getSession();
  const access = checkAreaAccess(area, session);
  if (!access.allowed && access.reason === "unauthenticated") redirect(signInPath(area.href));
  const mod = modules.find((m) => m.id === area.module);
  const siblings = mod ? areasByModule(mod.id).filter((a) => a.id !== area.id) : [];
  const related = mod ? mod.connects.map((id) => modules.find((m) => m.id === id)).filter(Boolean) : [];

  return (
    <div className="px-(--gutter) py-8 md:py-12 lg:py-14">
      <div className="mx-auto max-w-6xl">
        {compact && access.allowed ? (
          <header>
            <SectionLabel index={`A.${pad(area.index)}`}>{mod ? `${mod.name} · ${mod.label}` : "FORGE"}</SectionLabel>
            <h1 className="font-display mt-5 text-4xl text-ink-50 md:text-5xl">{area.title}</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-pretty text-ink-300">{area.summary}</p>
          </header>
        ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <SectionLabel index={`A.${pad(area.index)}`}>{mod ? `${mod.name} · ${mod.label}` : "FORGE"}</SectionLabel>
            <h1 className="font-display mt-6 text-display-lg text-ink-50">{area.title}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-ink-300">{area.summary}</p>

            <dl className="mt-10 grid grid-cols-2 border-t border-l border-ink-700 sm:grid-cols-3">
              <div className="border-r border-b border-ink-700 p-4">
                <dt className="label-sys text-[0.625rem] text-ink-500">Status</dt>
                <dd className="mt-2 flex items-center gap-2 text-sm text-ink-100">
                  <i aria-hidden="true" className="block size-1.5 bg-warn" />
                  {statusLabels[area.status]}
                </dd>
              </div>
              <div className="border-r border-b border-ink-700 p-4">
                <dt className="label-sys text-[0.625rem] text-ink-500">Acesso</dt>
                <dd className="mt-2 text-sm text-ink-100">
                  {accessLabels[area.access]}
                  {!access.allowed && <span className="ml-2 text-ink-500">· requer plano</span>}
                </dd>
              </div>
              <div className="col-span-2 border-r border-b border-ink-700 p-4 sm:col-span-1">
                <dt className="label-sys text-[0.625rem] text-ink-500">Construção</dt>
                <dd className="mt-2.5">
                  <MatrixMeter total={10} value={area.status === "available" ? 10 : 3} size={7} gap={2} label="Progresso de construção" />
                </dd>
              </div>
            </dl>
          </div>

          {/* com ferramenta pronta, o glifo sai do caminho no celular */}
          <div
            className={cn(
              "relative aspect-square border border-ink-700 bg-ink-950 sm:aspect-[4/3] lg:col-span-5 lg:aspect-auto lg:min-h-80",
              Boolean(children) && access.allowed && "hidden lg:block",
            )}
          >
            <Corners size={6} active />
            <AreaGlyphField glyph={area.glyph} />
            <p className="label-sys absolute bottom-3 left-4 text-[0.5625rem] text-ink-500">{area.href}</p>
          </div>
        </div>
        )}

        {access.allowed ? (
          children
        ) : (
          <div className="mt-14 flex flex-col items-start gap-5 border border-ink-700 bg-ink-950 p-6 md:mt-20 md:flex-row md:items-center md:justify-between md:p-8">
            <p className="max-w-md text-[0.9375rem] leading-relaxed text-ink-300">
              Esta área faz parte do plano <span className="text-ink-50">{accessLabels[area.access]}</span>.
            </p>
            <Button href={routes.plans} arrow>
              Ver planos
            </Button>
          </div>
        )}

        {area.planned.length > 0 && (
          <section aria-labelledby="planejado" className="mt-14 md:mt-20">
            <h2 id="planejado" className="label-sys mb-5 text-ink-400">
              Planejado para esta área
            </h2>
            <ol className="grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-3">
              {area.planned.map((item, i) => (
                <li key={item} className="flex flex-col gap-8 bg-void p-5 md:p-6">
                  <span className="font-mono text-[0.6875rem] text-ink-500">{pad(i + 1)}</span>
                  <p className="text-[0.9375rem] leading-snug text-ink-100">{item}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {(siblings.length > 0 || related.length > 0) && (
          <section aria-labelledby="conexoes" className="mt-14 grid grid-cols-1 gap-10 md:mt-20 md:grid-cols-2">
            {siblings.length > 0 && (
              <div>
                <h2 id="conexoes" className="label-sys mb-4 text-ink-400">
                  No mesmo módulo
                </h2>
                <ul className="border-t border-ink-700">
                  {siblings.map((s) => (
                    <li key={s.id} className="border-b border-ink-700">
                      <Link href={s.href} className="group flex items-center justify-between gap-4 py-3.5">
                        <span className="flex items-baseline gap-3">
                          <span className="font-mono text-[0.625rem] text-ink-500">{pad(s.index)}</span>
                          <span className="text-ink-100 transition-colors group-hover:text-signal">{s.title}</span>
                        </span>
                        <PixelArrow className="size-2.5 text-ink-500 transition-transform group-hover:translate-x-1 group-hover:text-signal" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {related.length > 0 && (
              <div>
                <h2 className="label-sys mb-4 text-ink-400">Conecta com</h2>
                <ul className="flex flex-wrap gap-2">
                  {related.map((m) => m && <li key={m.id}><Tag tone="outline">{m.name}</Tag></li>)}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
