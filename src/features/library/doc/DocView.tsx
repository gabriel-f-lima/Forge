import Link from "next/link";
import { MatrixMeter } from "@/components/matrix/MatrixMeter";
import { RichText } from "@/components/content/RichText";
import { PixelArrow } from "@/components/ui/PixelArrow";
import { categories, formats, phases, tools, type PhaseId } from "@/content/taxonomy";
import { cn } from "@/lib/utils/cn";
import { pad } from "@/lib/utils/format";
import type { DocLink, LibraryDoc, LibraryIndexEntry } from "@/types/library";
import { BlockRenderer } from "../blocks/BlockRenderer";
import { VideoNote } from "../blocks/static";
import { playgroundAnchor } from "../playgrounds/anchor";
import { DocRow, docHref, LevelIndicator, StatusTag } from "../shared";
import { DocActions } from "./DocActions";
import { DocToc, type TocItem } from "./DocToc";
import { FinalChecklist } from "./FinalChecklist";

interface DocViewProps {
  doc: LibraryDoc;
  /** Metadados dos documentos citados em `next` e dos relacionados. */
  linked: LibraryIndexEntry[];
  related: LibraryIndexEntry[];
  /** Mostra "Perguntar ao Agente" (quem tem acesso ao Agente FORGE). */
  askAgent?: boolean;
}

const PHASE_ORDER: PhaseId[] = ["ler", "entender", "experimentar", "aplicar"];

function SectionHeading({ id, index, title, phase }: { id: string; index: number; title: string; phase?: PhaseId }) {
  return (
    <header className="mb-6 flex items-center justify-between gap-4">
      <h2 id={`${id}-titulo`} className="flex items-center gap-3.5">
        <span aria-hidden="true" className="step-3d size-9 rounded-xl text-[0.8125rem]">
          {pad(index)}
        </span>
        <span className="font-headline text-[clamp(1.5rem,2.6vw,2rem)] text-ink-50">{title}</span>
      </h2>
      {phase && <span className="inline-flex h-7 shrink-0 items-center rounded-full bg-white/[0.06] px-3 text-[0.75rem] text-ink-300">{phases[phase].label}</span>}
    </header>
  );
}

/** Documento completo da Biblioteca, renderizado a partir do esquema de conteúdo. */
export function DocView({ doc, linked, related, askAgent = false }: DocViewProps) {
  const cat = categories[doc.category];
  const firstPlayground = doc.sections.flatMap((s) => s.blocks).find((b) => b.type === "playground");
  const anchor = firstPlayground && firstPlayground.type === "playground" ? playgroundAnchor(firstPlayground.playground) : undefined;
  const docsTool = doc.tools.map((t) => tools[t]).find((t) => "docs" in t);
  const covered = new Set<PhaseId>(["ler", ...doc.sections.map((s) => s.phase)]);

  let n = 0;
  const toc: TocItem[] = [
    { id: "visao-geral", title: "Visão geral", phase: "ler" },
    ...doc.sections.map((s) => ({ id: s.id, title: s.title, phase: s.phase })),
    ...(doc.mistakes.length ? [{ id: "erros-comuns", title: "Erros comuns e soluções" }] : []),
    ...(doc.bestPractices.length ? [{ id: "boas-praticas", title: "Boas práticas" }] : []),
    ...(doc.checklist.length ? [{ id: "checklist", title: "Checklist final" }] : []),
    ...(doc.next.length ? [{ id: "proximos-passos", title: "Próximos passos" }] : []),
  ];

  const resolveLink = (l: DocLink) => {
    const entry = l.slug ? linked.find((e) => e.slug === l.slug) : undefined;
    return { href: entry ? docHref(entry.slug) : (l.href ?? "#"), title: entry?.title ?? l.label ?? "", entry };
  };

  return (
    <article className="relative isolate px-(--gutter) pt-8 pb-16 md:pt-12 lg:pb-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_70%_at_30%_0%,rgb(12_90_50/0.32),transparent_75%)]" />
      <div className="mx-auto max-w-6xl">
        {/* cabeçalho */}
        <header className="pb-8 md:pb-10">
          <nav aria-label="Trilha" className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-400">
            <Link href="/biblioteca" className="hover:text-ink-50">
              Biblioteca
            </Link>
            <span aria-hidden="true">/</span>
            <Link href={`/biblioteca?categoria=${doc.category}`} className="hover:text-ink-50">
              {cat.label}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="inline-flex h-6 items-center rounded-full bg-signal/12 px-2.5 text-[0.6875rem] font-medium text-signal">{formats[doc.format].label}</span>
            <StatusTag status={doc.status} />
          </nav>
          <h1 className="font-headline mt-5 max-w-4xl text-[clamp(2.1rem,4.4vw,3.5rem)] text-balance text-ink-50">{doc.title}</h1>
          <p className="mt-4 max-w-3xl text-[1.0625rem] leading-relaxed text-pretty text-ink-300">{doc.description}</p>

          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Nível", <LevelIndicator key="l" level={doc.level} />],
              ["Tempo estimado", <span key="t" className="tabular-nums">{doc.minutes} min</span>],
              ["Complexidade", <MatrixMeter key="c" total={5} value={doc.complexity} size={6} gap={2} label={`Complexidade ${doc.complexity} de 5`} />],
              ["Atualizado", <time key="u" dateTime={doc.updatedAt} className="tabular-nums">{new Date(`${doc.updatedAt}T12:00:00`).toLocaleDateString("pt-BR")}</time>],
            ].map(([label, value]) => (
              <div key={label as string} className="row-3d rounded-2xl px-4 py-3">
                <dt className="text-[0.75rem] text-ink-400">{label}</dt>
                <dd className="mt-1.5 flex h-5 items-center text-[0.875rem] font-medium text-ink-50">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Ler → Entender → Experimentar → Aplicar */}
          <ol className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Etapas cobertas por este conteúdo">
            {PHASE_ORDER.map((p, i) => {
              const on = covered.has(p);
              const target = p === "ler" ? "visao-geral" : doc.sections.find((s) => s.phase === p)?.id;
              return (
                <li key={p} className="flex items-center gap-2">
                  {target && on ? (
                    <a href={`#${target}`} data-on className="chip-3d flex h-8 items-center gap-2 rounded-full px-3 text-[0.75rem]">
                      <i aria-hidden="true" className="block size-1.5 rounded-full bg-signal" />
                      {phases[p].label}
                    </a>
                  ) : (
                    <span className="flex h-8 items-center gap-2 rounded-full border border-white/[0.06] px-3 text-[0.75rem] text-ink-500">
                      <i aria-hidden="true" className="block size-1.5 rounded-full bg-ink-700" />
                      {phases[p].label}
                    </span>
                  )}
                  {i < PHASE_ORDER.length - 1 && <span aria-hidden="true" className="text-ink-500">→</span>}
                </li>
              );
            })}
          </ol>

          {doc.status === "publicado" && (
            <div className="mt-8">
              <DocActions slug={doc.slug} title={doc.title} askAgent={askAgent} playgroundAnchor={anchor} docsUrl={doc.resources[0]?.url ?? (docsTool && "docs" in docsTool ? docsTool.docs : undefined)} />
            </div>
          )}
        </header>

        {doc.status === "publicado" && (
          <div className="contents">
            <span className="block h-6 lg:hidden" aria-hidden="true" />
            <DocToc items={toc} variant="mobile" />
          </div>
        )}

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_15rem] lg:pt-6 xl:gap-12">
          <div className="min-w-0">
            {doc.status === "em-producao" ? (
              <PlannedBody doc={doc} related={related} />
            ) : (
              <>
                {/* visão geral */}
                <section id="visao-geral" aria-labelledby="visao-geral-titulo" className="scroll-mt-28">
                  <SectionHeading id="visao-geral" index={++n} title="Visão geral" phase="ler" />
                  {doc.video && <VideoNote video={doc.video} />}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="card-3d tint-green rounded-[24px] p-5 md:row-span-2 md:p-6">
                      <h3 className="mb-4 text-[0.9375rem] font-semibold text-ink-50">O que você vai aprender</h3>
                      <ul className="space-y-3">
                        {doc.learn.map((l) => (
                          <li key={l} className="flex gap-3 text-[0.875rem] leading-relaxed text-ink-100">
                            <i aria-hidden="true" className="mt-[0.5rem] block size-1.5 shrink-0 rounded-full bg-signal shadow-[0_0_8px_rgb(45_255_133/0.7)]" />
                            {l}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="card-3d rounded-[24px] p-5">
                      <h3 className="mb-3 text-[0.9375rem] font-semibold text-ink-50">Pré-requisitos</h3>
                      <ul className="space-y-2.5">
                        {doc.prerequisites.map((p, i) => (
                          <li key={i} className="flex gap-3 text-[0.8125rem] leading-relaxed text-ink-300">
                            <span className="pt-px text-[0.75rem] text-signal tabular-nums">{pad(i + 1)}</span>
                            <span>
                              <RichText text={p} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="card-3d rounded-[24px] p-5">
                      <h3 className="mb-3 text-[0.9375rem] font-semibold text-ink-50">Ferramentas necessárias</h3>
                      <ul className="flex flex-wrap gap-2">
                        {doc.tools.map((t) => {
                          const tool = tools[t];
                          return (
                            <li key={t}>
                              {"docs" in tool ? (
                                <a
                                  href={tool.docs}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="chip-3d group inline-flex h-8 items-center gap-2 rounded-full px-3 text-[0.75rem] text-ink-100 hover:text-signal"
                                >
                                  {tool.label}
                                  <PixelArrow diagonal className="size-2" />
                                  <span className="sr-only">— documentação (abre em nova aba)</span>
                                </a>
                              ) : (
                                <span className="inline-flex h-8 items-center rounded-full bg-white/[0.06] px-3 text-[0.75rem] text-ink-300">{tool.label}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </section>

                {doc.sections.map((s) => (
                  <section key={s.id} id={s.id} aria-labelledby={`${s.id}-titulo`} className="mt-16 scroll-mt-28 md:mt-20">
                    <SectionHeading id={s.id} index={++n} title={s.title} phase={s.phase} />
                    <BlockRenderer blocks={s.blocks} scope={`${doc.slug}:${s.id}`} />
                  </section>
                ))}

                {doc.mistakes.length > 0 && (
                  <section id="erros-comuns" aria-labelledby="erros-comuns-titulo" className="mt-16 scroll-mt-28 md:mt-20">
                    <SectionHeading id="erros-comuns" index={++n} title="Erros comuns e soluções" />
                    <div className="grid gap-2">
                      {doc.mistakes.map((m) => (
                        <details key={m.title} className="group row-3d rounded-2xl px-4">
                          <summary className="flex cursor-pointer list-none items-center gap-4 py-4 [&::-webkit-details-marker]:hidden">
                            <i aria-hidden="true" className="block size-2 shrink-0 rounded-full bg-danger/80 transition-colors group-open:bg-signal" />
                            <span className="flex-1 text-[0.9375rem] font-medium text-ink-50">{m.title}</span>
                            <span aria-hidden="true" className="grid size-7 place-items-center rounded-lg bg-white/[0.05] text-ink-300 transition-transform group-open:rotate-45">
                              +
                            </span>
                          </summary>
                          <div className="grid gap-4 pb-5 pl-6 md:grid-cols-[8rem_1fr] md:gap-x-6">
                            {m.symptom && (
                              <>
                                <p className="pt-0.5 text-[0.75rem] font-medium text-ink-400">Sintoma</p>
                                <p className="text-[0.875rem] leading-relaxed text-ink-300">
                                  <RichText text={m.symptom} />
                                </p>
                              </>
                            )}
                            <p className="pt-0.5 text-[0.75rem] font-medium text-ink-400">Causa</p>
                            <p className="text-[0.875rem] leading-relaxed text-ink-300">
                              <RichText text={m.cause} />
                            </p>
                            <p className="pt-1 text-[0.75rem] font-medium text-signal">Solução</p>
                            <div className="-my-4 min-w-0">
                              <BlockRenderer blocks={m.solution} />
                            </div>
                          </div>
                        </details>
                      ))}
                    </div>
                  </section>
                )}

                {doc.bestPractices.length > 0 && (
                  <section id="boas-praticas" aria-labelledby="boas-praticas-titulo" className="mt-16 scroll-mt-28 md:mt-20">
                    <SectionHeading id="boas-praticas" index={++n} title="Boas práticas" />
                    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {doc.bestPractices.map((b, i) => (
                        <li key={i} className="row-3d flex gap-3.5 rounded-2xl p-4">
                          <span aria-hidden="true" className="step-3d size-7 rounded-lg text-[0.75rem]">
                            {i + 1}
                          </span>
                          <span className="text-[0.875rem] leading-relaxed text-ink-200">
                            <RichText text={b} />
                          </span>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                {doc.checklist.length > 0 && (
                  <section id="checklist" aria-labelledby="checklist-titulo" className="mt-16 scroll-mt-28 md:mt-20">
                    <SectionHeading id="checklist" index={++n} title="Checklist final" />
                    <FinalChecklist slug={doc.slug} items={doc.checklist} />
                  </section>
                )}

                {doc.next.length > 0 && (
                  <section id="proximos-passos" aria-labelledby="proximos-passos-titulo" className="mt-16 scroll-mt-28 md:mt-20">
                    <SectionHeading id="proximos-passos" index={++n} title="Próximos passos" />
                    <ul className="grid gap-2">
                      {doc.next.map((l, i) => {
                        const r = resolveLink(l);
                        return (
                          <li key={i}>
                            <Link href={r.href} className="row-3d group grid gap-1 rounded-2xl px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6 md:px-5">
                              <span>
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="font-headline text-[1.1875rem] text-ink-50 transition-colors group-hover:text-signal">{r.title}</span>
                                  {r.entry && <StatusTag status={r.entry.status} />}
                                </span>
                                <span className="mt-1 block text-[0.875rem] text-ink-400">
                                  <RichText text={l.text} />
                                </span>
                              </span>
                              <PixelArrow className="hidden size-3 text-ink-400 transition-transform group-hover:translate-x-1 group-hover:text-signal sm:block" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {doc.resources.length > 0 && (
                  <section aria-label="Documentação oficial" className="mt-12">
                    <p className="mb-3 text-[0.8125rem] font-medium text-ink-300">Documentação oficial</p>
                    <ul className="flex flex-wrap gap-2">
                      {doc.resources.map((r) => (
                        <li key={r.url}>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="chip-3d inline-flex h-8 items-center gap-2 rounded-full px-3 text-[0.75rem] text-ink-200 hover:text-ink-50"
                          >
                            {r.label}
                            <PixelArrow diagonal className="size-2" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </div>

          <aside className="hidden lg:block">{doc.status === "publicado" && <DocToc items={toc} variant="desktop" />}</aside>
        </div>
      </div>
    </article>
  );
}

function PlannedBody({ doc, related }: { doc: LibraryDoc; related: LibraryIndexEntry[] }) {
  return (
    <div>
      <div className={cn("card-3d rounded-[24px] p-6 [--tint:255_201_77] md:p-8")}>
        <p className="inline-flex h-7 items-center gap-2 rounded-full bg-warn/12 px-3 text-[0.75rem] font-medium text-warn">
          <i aria-hidden="true" className="block size-1.5 rounded-full bg-warn" />
          Conteúdo em produção
        </p>
        <p className="mt-3 max-w-xl text-[0.9375rem] leading-relaxed text-ink-300">
          Este conteúdo já está catalogado e tem roteiro definido. Ele será publicado com passo a passo completo, exemplos,
          erros comuns e checklist.
        </p>
        <h2 className="mt-7 mb-4 text-[0.9375rem] font-semibold text-ink-50">Roteiro — o que você vai aprender</h2>
        <ol className="space-y-3">
          {doc.learn.map((l, i) => (
            <li key={l} className="flex gap-4 text-[0.9375rem] text-ink-100">
              <span className="text-[0.75rem] text-signal tabular-nums">{pad(i + 1)}</span>
              {l}
            </li>
          ))}
        </ol>
      </div>
      {related.length > 0 && (
        <section className="mt-12" aria-labelledby="enquanto-isso">
          <h2 id="enquanto-isso" className="mb-3 text-[1.125rem] font-semibold text-ink-50">
            Enquanto isso
          </h2>
          <div className="grid gap-3">
            {related.map((e) => (
              <DocRow key={e.slug} entry={e} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
