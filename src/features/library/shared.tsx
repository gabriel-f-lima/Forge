import Link from "next/link";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { MatrixMeter } from "@/components/matrix/MatrixMeter";
import { categories, formats, levels, technologies, tools, type LevelId } from "@/content/taxonomy";
import { cn } from "@/lib/utils/cn";
import type { LibraryIndexEntry } from "@/types/library";
import { FavoriteButton } from "./doc/DocActions";

export const docHref = (slug: string) => `/biblioteca/${slug}`;

/** Nível em quadrados: ■□□ iniciante · ■■□ intermediário · ■■■ avançado. */
export function LevelIndicator({ level, withLabel = true }: { level: LevelId; withLabel?: boolean }) {
  const rank = levels[level].rank;
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className="flex gap-[2px]">
        {[1, 2, 3].map((n) => (
          <i key={n} className={cn("block size-[5px] rounded-[1.5px]", n <= rank ? "bg-ink-100" : "bg-ink-700")} />
        ))}
      </span>
      {withLabel ? levels[level].label : <span className="sr-only">{levels[level].label}</span>}
    </span>
  );
}

export function Popularity({ value }: { value: number }) {
  const bars = Math.max(1, Math.round(value / 20));
  return (
    <span className="inline-flex items-end gap-[2px]" title="Popularidade" aria-label={`Popularidade ${bars} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={cn("block w-[3px] rounded-full", n <= bars ? "bg-signal" : "bg-ink-700")} style={{ height: 3 + n * 2 }} />
      ))}
    </span>
  );
}

export function StatusTag({ status }: { status: LibraryIndexEntry["status"] }) {
  if (status === "publicado") return null;
  return <span className="inline-flex h-6 items-center rounded-full bg-white/[0.06] px-2.5 text-[0.6875rem] font-medium text-ink-400">Em produção</span>;
}

/** Cartão do catálogo: placa com relevo; o de "Comece por aqui" é maior e tem o brilho verde. */
export function DocRow({ entry, featured = false, badge }: { entry: LibraryIndexEntry; featured?: boolean; badge?: "aberto" | "assinantes" }) {
  const cat = categories[entry.category];
  const pending = entry.status !== "publicado";
  return (
    <article
      className={cn(
        "group relative min-w-0 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-px",
        featured ? "card-3d tint-green rounded-[26px] hover:border-signal/30" : "row-3d rounded-[22px] hover:border-signal/30",
      )}
    >
      <Link href={docHref(entry.slug)} className="absolute inset-0 z-0 rounded-[inherit]" aria-label={entry.title} />
      <div className={cn("pointer-events-none relative grid gap-x-4 gap-y-3 sm:grid-cols-[auto_1fr_auto]", featured ? "p-5 md:p-7" : "p-4 md:p-5")}>
        <span aria-hidden="true" className={cn("tile-3d hidden sm:grid", featured ? "size-14 rounded-2xl" : "size-11 rounded-xl")}>
          <MatrixGlyph glyph={cat.glyph} cell={featured ? 4 : 3} gap={1} hover />
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-[0.6875rem] font-medium">
            <span className={cn("inline-flex h-6 items-center rounded-full px-2.5", pending ? "bg-white/[0.06] text-ink-300" : "bg-signal/12 text-signal")}>{formats[entry.format].label}</span>
            <span className="inline-flex h-6 items-center rounded-full bg-white/[0.06] px-2.5 text-ink-300">{cat.label}</span>
            <StatusTag status={entry.status} />
            {badge === "aberto" && <span className="inline-flex h-6 items-center rounded-full bg-signal/12 px-2.5 text-signal">Aberto</span>}
            {badge === "assinantes" && <span className="inline-flex h-6 items-center rounded-full bg-white/[0.06] px-2.5 text-ink-300">Assinantes</span>}
            {entry.hasPlayground && <span className="inline-flex h-6 items-center rounded-full border border-white/10 px-2.5 text-ink-300">Playground</span>}
          </p>
          <h3
            className={cn(
              "font-headline mt-3 transition-colors group-hover:text-signal",
              featured ? "text-[clamp(1.5rem,2.6vw,2.1rem)]" : "text-[1.1875rem] md:text-[1.3125rem]",
              pending ? "text-ink-300" : "text-ink-50",
            )}
          >
            {entry.title}
          </h3>
          <p className={cn("mt-1.5 max-w-2xl leading-relaxed text-pretty text-ink-300", featured ? "text-[0.9375rem]" : "text-sm")}>{entry.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.75rem] text-ink-400">
            <LevelIndicator level={entry.level} />
            <span className="tabular-nums">{entry.minutes} min</span>
            <span className="inline-flex items-center gap-2">
              <MatrixMeter total={5} value={entry.complexity} size={5} gap={2} animated={false} />
              <span className="sr-only">Complexidade {entry.complexity} de 5</span>
            </span>
            <span className="hidden truncate text-ink-400 md:inline">
              {[...entry.technologies.slice(0, 3).map((t) => technologies[t].label), ...entry.tools.slice(0, 1).map((t) => tools[t].label)].join(" · ")}
            </span>
          </div>
        </div>
        <div className="pointer-events-auto absolute top-4 right-4 flex items-center gap-3 sm:static sm:flex-col sm:items-end sm:justify-between">
          <FavoriteButton slug={entry.slug} compact />
          <Popularity value={entry.popularity} />
        </div>
      </div>
    </article>
  );
}
