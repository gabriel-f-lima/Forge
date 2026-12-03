import Image from "next/image";
import { RichText } from "@/components/content/RichText";
import { cn } from "@/lib/utils/cn";
import type { Block, Rich, VideoRef } from "@/types/library";

type Of<T extends Block["type"]> = Extract<Block, { type: T }>;

export function Paragraph({ text }: { text: Rich }) {
  return (
    <p className="my-4 text-[0.9375rem] leading-[1.8] text-pretty text-ink-200 md:text-base">
      <RichText text={text} />
    </p>
  );
}

export function Heading({ text }: { text: string }) {
  return (
    <h3 className="mt-10 mb-3 flex items-center gap-3 text-lg font-semibold text-ink-50">
      <i aria-hidden="true" className="block size-1.5 bg-signal rounded-full" />
      {text}
    </h3>
  );
}

export function List({ ordered, items }: Of<"list">) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className="my-4 space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink-200">
          {ordered ? (
            <span className="mt-[0.15rem] w-5 shrink-0 font-mono text-[0.75rem] text-signal">{String(i + 1).padStart(2, "0")}</span>
          ) : (
            <i aria-hidden="true" className="mt-[0.6rem] block size-1.5 shrink-0 bg-ink-400 rounded-full" />
          )}
          <span>
            <RichText text={item} />
          </span>
        </li>
      ))}
    </Tag>
  );
}

const calloutTone = {
  info: { bar: "bg-ink-300", label: "Nota", text: "text-ink-300" },
  tip: { bar: "bg-signal", label: "Dica", text: "text-signal" },
  warning: { bar: "bg-warn", label: "Atenção", text: "text-warn" },
  danger: { bar: "bg-danger", label: "Cuidado", text: "text-danger" },
};

export function Callout({ tone, title, text }: Of<"callout">) {
  const t = calloutTone[tone];
  return (
    <aside className="relative my-6 doc-box py-4 pr-4 pl-6">
      <span aria-hidden="true" className={cn("absolute top-0 bottom-0 left-0 w-1", t.bar)} />
      <p className={cn("mb-1.5 text-[0.75rem] font-medium", t.text)}>{title ?? t.label}</p>
      <p className="text-[0.875rem] leading-relaxed text-ink-200">
        <RichText text={text} />
      </p>
    </aside>
  );
}

export function TableBlock({ columns, rows, highlightColumn, caption }: Of<"table">) {
  return (
    <figure className="my-6">
      <div className="overflow-x-auto rounded-2xl border border-white/[0.08]">
        <table className="w-full min-w-[34rem] border-collapse text-left text-[0.8125rem]">
          <thead>
            <tr className="bg-ink-950">
              {columns.map((c, i) => (
                <th
                  key={i}
                  scope="col"
                  className={cn(
                    "border-b border-white/[0.06] px-4 py-3 text-[0.75rem] font-normal font-medium",
                    i === highlightColumn ? "text-signal" : "text-ink-400",
                  )}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-white/[0.05] last:border-b-0">
                {r.map((cell, j) => (
                  <td key={j} className={cn("px-4 py-3 align-top leading-relaxed", j === highlightColumn ? "bg-signal/[0.04] text-ink-50" : j === 0 ? "text-ink-100" : "text-ink-300")}>
                    <RichText text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && (
        <figcaption className="mt-3 text-[0.8125rem] leading-relaxed text-ink-400">
          <RichText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}

export function Definitions({ items }: Of<"definitions">) {
  return (
    <dl className="my-6 grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] sm:grid-cols-2">
      {items.map((d) => (
        <div key={d.term} className="bg-ink-950 p-4">
          <dt className="font-mono text-[0.75rem] text-signal">{d.term}</dt>
          <dd className="mt-1.5 text-[0.8125rem] leading-relaxed text-ink-300">
            <RichText text={d.text} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ImageBlock({ src, alt, width, height, caption }: Of<"image">) {
  return (
    <figure className="my-6">
      <div className="doc-box overflow-hidden">
        <Image src={src} alt={alt} width={width} height={height} className="h-auto w-full" sizes="(min-width: 1024px) 760px, 100vw" />
      </div>
      {caption && (
        <figcaption className="mt-3 text-[0.8125rem] text-ink-400">
          <RichText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}

/** Vídeo como complemento — nunca como requisito para concluir o conteúdo. */
export function VideoNote({ video }: { video: VideoRef }) {
  const ready = !!video.src;
  return (
    <aside className="my-6 grid doc-box overflow-hidden sm:grid-cols-[12rem_1fr]" aria-label={`${video.title} — ${video.duration}`}>
      {ready ? (
        <video controls preload="none" poster={video.poster} className="aspect-video w-full bg-void sm:col-span-2">
          <source src={video.src ?? undefined} />
        </video>
      ) : (
        <div aria-hidden="true" className="bg-matrix relative flex aspect-video items-center justify-center bg-void [--m-color:rgb(185_193_188/0.12)] [--m-size:10px] sm:aspect-auto">
          <span className="grid grid-cols-3 gap-[3px]">
            {[1, 0, 0, 1, 1, 0, 1, 0, 0].map((on, i) => (
              <i key={i} className={cn("block size-2 rounded-full", on ? "bg-ink-400" : "bg-transparent")} />
            ))}
          </span>
        </div>
      )}
      <div className={cn("flex flex-col justify-center gap-2 p-4", ready && "sm:col-span-2")}>
        <p className="flex flex-wrap items-center gap-2 text-[0.75rem] text-ink-400 font-medium">
          <span className="text-ink-200">
            {video.title} — {video.duration}
          </span>
          {!ready && <span className="bg-ink-800 px-1.5 py-px text-ink-400">em produção</span>}
        </p>
        <p className="text-[0.8125rem] leading-relaxed text-ink-400">
          Complemento opcional. Tudo o que estará no vídeo já está no texto — você conclui o conteúdo sem assisti-lo.
        </p>
      </div>
    </aside>
  );
}
