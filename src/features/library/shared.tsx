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
          <i key={n} className={cn("block size-[5px]", n <= rank ? "bg-ink-100" : "bg-ink-700")} />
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
        <i key={n} className={cn("block w-[3px]", n <= bars ? "bg-signal" : "bg-ink-700")} style={{ height: 3 + n * 2 }} />
      ))}
    </span>
  );
}

export function StatusTag({ status }: { status: LibraryIndexEntry["status"] }) {
  if (status === "publicado") return null;
  return <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.625rem] font-medium text-ink-400">Em produção</span>;
}

/** Linha do catálogo: índice técnico, não um card genérico. */
export function DocRow({ entry, featured = false, badge }: { entry: LibraryIndexEntry; featured?: boolean; badge?: "aberto" | "assinantes" }) {
  const cat = categories[entry.category];
  const pending = entry.status !== "publicado";
  return (
    <article className={cn("group relative border-b border-ink-700 transition-colors hover:bg-ink-950", featured && "bg-ink-950")}>
      <Link href={docHref(entry.slug)} className="absolute inset-0 z-0" aria-label={entry.title} />
      <div className={cn("pointer-events-none relative grid gap-x-5 gap-y-3 py-5 sm:grid-cols-[auto_1fr_auto] md:py-6", featured && "md:py-8")}>
        <span className="hidden pt-1 sm:block" aria-hidden="true">
          <MatrixGlyph glyph={cat.glyph} cell={featured ? 5 : 3} gap={1} hover />
        </span>
        <div className="min-w-0">
          <p className="label-sys flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.625rem] text-ink-400">
            <span className={pending ? "text-ink-400" : "text-signal"}>{formats[entry.format].label}</span>
            <span aria-hidden="true">·</span>
            <span>{cat.label}</span>
            <StatusTag status={entry.status} />
            {badge === "aberto" && <span className="label-sys bg-signal-ghost px-1.5 py-0.5 text-[0.625rem] text-signal">Aberto</span>}
            {badge === "assinantes" && <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.625rem] font-medium text-ink-300">Assinantes</span>}
            {entry.hasPlayground && <span className="text-ink-300">· playground</span>}
          </p>
          <h3
            className={cn(
              "font-display mt-2 leading-[1.05] transition-colors group-hover:text-signal",
              featured ? "text-[clamp(1.6rem,3vw,2.4rem)]" : "text-[1.3rem] md:text-[1.45rem]",
              pending ? "text-ink-300" : "text-ink-50",
            )}
          >
            {entry.title}
          </h3>
          <p className={cn("mt-2 max-w-2xl leading-relaxed text-ink-400", featured ? "text-[0.9375rem]" : "text-sm")}>{entry.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.75rem] text-ink-400">
            <LevelIndicator level={entry.level} />
            <span className="font-mono">{entry.minutes} min</span>
            <span className="inline-flex items-center gap-2">
              <MatrixMeter total={5} value={entry.complexity} size={5} gap={2} animated={false} />
              <span className="sr-only">Complexidade {entry.complexity} de 5</span>
            </span>
            <span className="hidden truncate font-mono text-[0.6875rem] text-ink-400 md:inline">
              {[...entry.technologies.slice(0, 3).map((t) => technologies[t].label), ...entry.tools.slice(0, 1).map((t) => tools[t].label)].join(" · ")}
            </span>
          </div>
        </div>
        <div className="pointer-events-auto absolute top-4 right-0 flex items-center gap-3 sm:static sm:flex-col sm:items-end sm:justify-between">
          <FavoriteButton slug={entry.slug} compact />
          <Popularity value={entry.popularity} />
        </div>
      </div>
    </article>
  );
}
