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
    <header className="mb-6 flex items-end justify-between gap-4 border-b border-ink-700 pb-4">
      <h2 id={`${id}-titulo`} className="flex items-baseline gap-4">
        <span className="font-mono text-[0.75rem] text-signal">{pad(index)}</span>
        <span className="font-display text-[clamp(1.6rem,3vw,2.25rem)] leading-none text-ink-50">{title}</span>
      </h2>
      {phase && <span className="label-sys shrink-0 text-[0.5625rem] text-ink-500">{phases[phase].label}</span>}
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
    <article className="px-(--gutter) pt-6 pb-16 md:pt-10 lg:pb-24">
      <div className="mx-auto max-w-[72rem]">
        {/* cabeçalho */}
        <header className="border-b border-ink-700 pb-8 md:pb-10">
          <nav aria-label="Trilha" className="label-sys flex flex-wrap items-center gap-2 text-[0.5625rem] text-ink-500">
            <Link href="/biblioteca" className="hover:text-ink-50">
              Biblioteca
            </Link>
            <span aria-hidden="true">/</span>
            <Link href={`/biblioteca?categoria=${doc.category}`} className="hover:text-ink-50">
              {cat.label}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-signal">{formats[doc.format].label}</span>
            <StatusTag status={doc.status} />
          </nav>
          <h1 className="font-display mt-5 max-w-4xl text-[clamp(2.1rem,5vw,4.25rem)] leading-[0.95] text-balance text-ink-50">{doc.title}</h1>
          <p className="mt-5 max-w-3xl text-[1.0625rem] leading-relaxed text-pretty text-ink-300 md:text-lg">{doc.description}</p>

          <dl className="mt-8 grid grid-cols-2 border-t border-l border-ink-700 sm:grid-cols-4">
            {[
              ["Nível", <LevelIndicator key="l" level={doc.level} />],
              ["Tempo estimado", <span key="t" className="font-mono">{doc.minutes} min</span>],
              ["Complexidade", <MatrixMeter key="c" total={5} value={doc.complexity} size={6} gap={2} label={`Complexidade ${doc.complexity} de 5`} />],
              ["Atualizado", <time key="u" dateTime={doc.updatedAt} className="font-mono">{new Date(`${doc.updatedAt}T12:00:00`).toLocaleDateString("pt-BR")}</time>],
            ].map(([label, value]) => (
              <div key={label as string} className="border-r border-b border-ink-700 px-4 py-3">
                <dt className="label-sys text-[0.5rem] text-ink-500">{label}</dt>
                <dd className="mt-1.5 flex h-5 items-center text-[0.8125rem] text-ink-100">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Ler → Entender → Experimentar → Aplicar */}
          <ol className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Etapas cobertas por este conteúdo">
            {PHASE_ORDER.map((p, i) => {
              const on = covered.has(p);
              const target = p === "ler" ? "visao-geral" : doc.sections.find((s) => s.phase === p)?.id;
              return (
                <li key={p} className="flex items-center gap-2">
                  {target && on ? (
                    <a href={`#${target}`} className="label-sys flex items-center gap-2 text-[0.5625rem] text-ink-100 hover:text-signal">
                      <i aria-hidden="true" className="block size-1.5 bg-signal" />
                      {phases[p].label}
                    </a>
                  ) : (
                    <span className="label-sys flex items-center gap-2 text-[0.5625rem] text-ink-600">
                      <i aria-hidden="true" className="block size-1.5 bg-ink-700" />
                      {phases[p].label}
                    </span>
                  )}
                  {i < PHASE_ORDER.length - 1 && <span aria-hidden="true" className="text-ink-600">→</span>}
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

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_15rem] lg:pt-12 xl:gap-16">
          <div className="min-w-0">
            {doc.status === "em-producao" ? (
              <PlannedBody doc={doc} related={related} />
            ) : (
              <>
                {/* visão geral */}
                <section id="visao-geral" aria-labelledby="visao-geral-titulo" className="scroll-mt-28">
                  <SectionHeading id="visao-geral" index={++n} title="Visão geral" phase="ler" />
                  {doc.video && <VideoNote video={doc.video} />}
                  <div className="grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-2">
                    <div className="bg-ink-950 p-5 md:row-span-2">
                      <h3 className="label-sys mb-4 text-[0.5625rem] text-signal">O que você vai aprender</h3>
                      <ul className="space-y-3">
                        {doc.learn.map((l) => (
                          <li key={l} className="flex gap-3 text-[0.875rem] leading-relaxed text-ink-100">
                            <i aria-hidden="true" className="mt-[0.5rem] block size-1.5 shrink-0 bg-signal" />
                            {l}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-ink-950 p-5">
                      <h3 className="label-sys mb-4 text-[0.5625rem] text-ink-400">Pré-requisitos</h3>
                      <ul className="space-y-2.5">
                        {doc.prerequisites.map((p, i) => (
                          <li key={i} className="flex gap-3 text-[0.8125rem] leading-relaxed text-ink-300">
                            <span className="font-mono text-[0.6875rem] text-ink-500">{pad(i + 1)}</span>
                            <span>
                              <RichText text={p} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-ink-950 p-5">
                      <h3 className="label-sys mb-4 text-[0.5625rem] text-ink-400">Ferramentas necessárias</h3>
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
                                  className="group inline-flex h-8 items-center gap-2 border border-ink-600 px-2.5 text-[0.75rem] text-ink-100 transition-colors hover:border-signal hover:text-signal"
                                >
                                  {tool.label}
                                  <PixelArrow diagonal className="size-2" />
                                  <span className="sr-only">— documentação (abre em nova aba)</span>
                                </a>
                              ) : (
                                <span className="inline-flex h-8 items-center border border-ink-700 px-2.5 text-[0.75rem] text-ink-300">{tool.label}</span>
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
                    <div className="border-t border-ink-700">
                      {doc.mistakes.map((m) => (
                        <details key={m.title} className="group border-b border-ink-700">
                          <summary className="flex cursor-pointer list-none items-center gap-4 py-4 [&::-webkit-details-marker]:hidden">
                            <i aria-hidden="true" className="block size-2 shrink-0 bg-danger/80 transition-colors group-open:bg-signal" />
                            <span className="flex-1 text-[0.9375rem] font-medium text-ink-50">{m.title}</span>
                            <span aria-hidden="true" className="font-mono text-ink-500 transition-transform group-open:rotate-45">
                              +
                            </span>
                          </summary>
                          <div className="grid gap-4 pb-6 pl-6 md:grid-cols-[10rem_1fr] md:gap-x-8">
                            {m.symptom && (
                              <>
                                <p className="label-sys pt-0.5 text-[0.5625rem] text-ink-500">Sintoma</p>
                                <p className="text-[0.875rem] leading-relaxed text-ink-300">
                                  <RichText text={m.symptom} />
                                </p>
                              </>
                            )}
                            <p className="label-sys pt-0.5 text-[0.5625rem] text-ink-500">Causa</p>
                            <p className="text-[0.875rem] leading-relaxed text-ink-300">
                              <RichText text={m.cause} />
                            </p>
                            <p className="label-sys pt-1 text-[0.5625rem] text-signal">Solução</p>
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
                    <ol className="grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 sm:grid-cols-2">
                      {doc.bestPractices.map((b, i) => (
                        <li key={i} className="flex gap-4 bg-ink-950 p-4">
                          <span className="font-mono text-[0.6875rem] text-signal">{pad(i + 1)}</span>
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
                    <ul className="border-t border-ink-700">
                      {doc.next.map((l, i) => {
                        const r = resolveLink(l);
                        return (
                          <li key={i} className="border-b border-ink-700">
                            <Link href={r.href} className="group grid gap-1 py-5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6">
                              <span>
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-xl text-ink-50 transition-colors group-hover:text-signal">{r.title}</span>
                                  {r.entry && <StatusTag status={r.entry.status} />}
                                </span>
                                <span className="mt-1 block text-[0.875rem] text-ink-400">
                                  <RichText text={l.text} />
                                </span>
                              </span>
                              <PixelArrow className="hidden size-3 text-ink-500 transition-transform group-hover:translate-x-1 group-hover:text-signal sm:block" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {doc.resources.length > 0 && (
                  <section aria-label="Documentação oficial" className="mt-12">
                    <p className="label-sys mb-3 text-[0.5625rem] text-ink-500">Documentação oficial</p>
                    <ul className="flex flex-wrap gap-2">
                      {doc.resources.map((r) => (
                        <li key={r.url}>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-2 border border-ink-700 px-3 text-[0.75rem] text-ink-300 transition-colors hover:border-ink-500 hover:text-ink-50"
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
      <div className={cn("border border-dashed border-ink-600 p-6 md:p-8")}>
        <p className="label-sys flex items-center gap-2 text-[0.5625rem] text-warn">
          <i aria-hidden="true" className="block size-1.5 bg-warn" />
          Conteúdo em produção
        </p>
        <p className="mt-3 max-w-xl text-[0.9375rem] leading-relaxed text-ink-300">
          Este conteúdo já está catalogado e tem roteiro definido. Ele será publicado com passo a passo completo, exemplos,
          erros comuns e checklist.
        </p>
        <h2 className="label-sys mt-8 mb-4 text-[0.5625rem] text-ink-400">Roteiro — o que você vai aprender</h2>
        <ol className="space-y-3">
          {doc.learn.map((l, i) => (
            <li key={l} className="flex gap-4 text-[0.9375rem] text-ink-100">
              <span className="font-mono text-[0.75rem] text-ink-500">{pad(i + 1)}</span>
              {l}
            </li>
          ))}
        </ol>
      </div>
      {related.length > 0 && (
        <section className="mt-12" aria-labelledby="enquanto-isso">
          <h2 id="enquanto-isso" className="label-sys mb-2 text-[0.5625rem] text-ink-400">
            Enquanto isso
          </h2>
          <div className="border-t border-ink-700">
            {related.map((e) => (
              <DocRow key={e.slug} entry={e} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
