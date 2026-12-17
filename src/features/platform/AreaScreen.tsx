import { redirect } from "next/navigation";
import { checkAreaAccess, getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { Button } from "@/components/ui/Button";
import { getArea } from "@/config/areas";
import { navGroupOf } from "@/config/navigation";
import { routes } from "@/config/site";
import { accessLabels } from "@/domain/access";
import { statusLabels } from "@/domain/areas";
import { cn } from "@/lib/utils/cn";
import type { AreaId } from "@/types/forge";

interface AreaScreenProps {
  areaId: AreaId;
  children?: React.ReactNode;
  /** Cabeçalho enxuto para áreas cuja ferramenta já está pronta. */
  compact?: boolean;
  /** A própria ferramenta traz o título (h1); a tela só cuida do acesso. */
  bare?: boolean;
  /** Ferramenta que aproveita a tela toda (mapa): sem largura travada e com menos margem em cima. */
  wide?: boolean;
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="eyebrow inline-flex items-center gap-3 text-signal">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_14px_2px_rgb(45_255_133/0.7)]" />
      {children}
    </p>
  );
}

/**
 * Tela padrão de uma área da plataforma: cabeçalho (grupo, título e resumo) e a ferramenta.
 * Áreas em construção mostram status e o que está planejado.
 * Autorização no servidor: visitante vai para o login; plano insuficiente
 * nunca recebe o conteúdo da área (`children`).
 */
export async function AreaScreen({ areaId, children, compact = false, bare = false, wide = false }: AreaScreenProps) {
  const area = getArea(areaId);
  const session = await getSession();
  const access = checkAreaAccess(area, session);
  if (!access.allowed && access.reason === "unauthenticated") redirect(signInPath(area.href));
  const group = navGroupOf(area.id) ?? "FORGE";
  const full = !(compact && access.allowed);
  const roomy = wide && !full;

  return (
    <div className={cn("relative isolate px-(--gutter) py-8 md:py-12 lg:py-14", roomy && "lg:py-8 2xl:px-10")}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_70%_at_30%_0%,rgb(12_90_50/0.32),transparent_75%)]" />
      <div className={cn("mx-auto", roomy ? "max-w-[120rem]" : "max-w-6xl")}>
        {bare && access.allowed ? null : !full ? (
          <header className="flex items-end justify-between gap-6">
            <div className="min-w-0">
              <Eyebrow>{group}</Eyebrow>
              <h1 className="font-headline mt-4 text-[clamp(2.1rem,4.2vw,3.25rem)] text-ink-50">{area.title}</h1>
              <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-pretty text-ink-300">{area.summary}</p>
            </div>
          </header>
        ) : (
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <Eyebrow>{group}</Eyebrow>
              <h1 className="font-headline mt-6 text-[clamp(2.6rem,6vw,4.75rem)] text-ink-50">{area.title}</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-ink-300">{area.summary}</p>
              <ul className="mt-8 flex flex-wrap gap-2 text-[0.8125rem]">
                <li className="chip-3d inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-ink-100">
                  <span aria-hidden="true" className={cn("size-1.5 rounded-full", area.status === "available" ? "bg-signal" : "bg-warn")} />
                  {statusLabels[area.status]}
                </li>
                <li className="chip-3d inline-flex h-8 items-center rounded-full px-3.5 text-ink-100">
                  {area.access === "member" || area.access === "public" ? "Incluído na conta" : `Plano ${accessLabels[area.access]} ou superior`}
                </li>
              </ul>
            </div>

            {/* com ferramenta pronta, a ilustração sai do caminho no celular */}
            <div className={cn("relative lg:col-span-5", Boolean(children) && access.allowed && "hidden lg:block")}>
              <div className="card-3d relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[28px]">
                <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_45%,rgb(45_255_133/0.18),transparent_70%)]" />
                <div aria-hidden="true" className="bg-lines absolute inset-0 opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_50%,#000,transparent)]" />
                <span className="tile-3d relative size-24 rounded-[28px]">
                  <AreaIcon name={area.id} size={44} />
                </span>
                <p className="absolute bottom-4 left-5 font-mono text-[0.6875rem] text-ink-400">forgebuild.com.br{area.href}</p>
              </div>
            </div>
          </div>
        )}

        {access.allowed ? (
          children
        ) : session?.adminPending ? (
          <div className="card-3d mt-12 flex flex-col items-start gap-5 rounded-[28px] border-warn/30 p-6 [--tint:255_201_77] md:mt-16 md:flex-row md:items-center md:justify-between md:p-8">
            <div className="flex items-start gap-4">
              <span className="tile-3d size-11 shrink-0 rounded-2xl">
                <AreaIcon name="admin" size={20} />
              </span>
              <p className="max-w-md text-[0.9375rem] leading-relaxed text-ink-300">
                Você é admin, mas o acesso total vale por 12 horas depois do código do app autenticador. Confirme o código para liberar esta área
                (sem plano, a conta fica como uma conta comum até lá).
              </p>
            </div>
            <Button href={routes.admin} arrow>
              Confirmar o código
            </Button>
          </div>
        ) : (
          <div className="panel-forge mt-12 flex flex-col items-start gap-5 rounded-[28px] p-6 md:mt-16 md:flex-row md:items-center md:justify-between md:p-8">
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/15 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]">
                <AreaIcon name="planos" size={20} />
              </span>
              <p className="max-w-md text-[0.9375rem] leading-relaxed text-[#d7ffe8]/90">
                Esta área faz parte dos planos a partir do <span className="font-medium text-white">{accessLabels[area.access]}</span>. Assine para liberar agora,
                com 7 dias para desistir.
              </p>
            </div>
            <Button href={routes.plans} arrow>
              Ver planos
            </Button>
          </div>
        )}

        {area.planned.length > 0 && (
          <section aria-labelledby="planejado" className="mt-14 md:mt-20">
            <h2 id="planejado" className="eyebrow mb-5 text-ink-400">
              Planejado para esta área
            </h2>
            <ol className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
              {area.planned.map((item, i) => (
                <li key={item} className="card-3d flex flex-col gap-6 rounded-[22px] p-5 md:p-6">
                  <span aria-hidden="true" className="step-3d size-8 rounded-xl text-[0.75rem]">
                    {i + 1}
                  </span>
                  <p className="text-[0.9375rem] leading-snug text-ink-100">{item}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
