"use client";

import { useId } from "react";
import { cn } from "@/lib/utils/cn";
import {
  nicheStyle,
  stylesFor,
  styleById,
  type SiteStyle,
  type StyleChoice,
} from "./styles";
import { nicheInfo, PALETTES } from "./templates";

/** Faixa com as cores do estilo (fundo, principal, destaque, texto). */
export function StyleSwatch({
  style,
  className,
}: {
  style: SiteStyle;
  className?: string;
}) {
  const c = PALETTES[style.palette]?.colors;
  if (!c) return null;
  return (
    <span
      aria-hidden="true"
      className={cn("flex overflow-hidden", className)}
      style={{ background: c.bg }}
    >
      <span className="m-1.5 flex flex-1 items-end gap-1">
        <span
          className="h-full w-2/5"
          style={{
            background: c.primary,
            borderRadius: style.radius === "none" ? 0 : 3,
          }}
        />
        <span
          className="h-3/5 flex-1"
          style={{
            background: c.accent,
            borderRadius: style.radius === "none" ? 0 : 3,
          }}
        />
        <span
          className="h-2/5 flex-1"
          style={{
            background: c.text,
            borderRadius: style.radius === "none" ? 0 : 3,
          }}
        />
      </span>
    </span>
  );
}

function Spark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7L4.5 10.9 10.1 9z" />
      <path d="M19 3v3M17.5 4.5h3" />
    </svg>
  );
}

/**
 * Estilo da geração: a IA escolhe pelo nicho (padrão), um Estilo FORGE ou livre.
 * `square` segue o editor (cantos retos); o padrão segue a plataforma (cantos redondos).
 */
export function StylePicker({
  niche,
  value,
  onChange,
  square = false,
  legend = "Estilo do site",
  className,
  legendClassName = "text-[0.8125rem] text-ink-300",
}: {
  niche: string | null;
  value: StyleChoice;
  onChange: (v: StyleChoice) => void;
  square?: boolean;
  legend?: string;
  className?: string;
  legendClassName?: string;
}) {
  const name = useId();
  const list = stylesFor(niche);
  const best = nicheStyle(niche).id;
  const main = list.filter((x) => x.recommended).map((x) => x.style);
  const others = list.filter((x) => !x.recommended).map((x) => x.style);
  const label = nicheInfo(niche).label;
  const chosen = styleById(value);
  const r = square ? "rounded-none" : "rounded-2xl";
  const tile = square ? "rounded-none" : "rounded-xl";

  const option = (
    v: StyleChoice,
    title: string,
    sub: string | null,
    visual: React.ReactNode,
    badge?: string,
  ) => (
    <label
      key={v}
      className={cn(
        "option-3d group relative flex min-w-0 cursor-pointer flex-col gap-2 p-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal",
        r,
      )}
    >
      <input
        type="radio"
        name={name}
        value={v}
        checked={value === v}
        onChange={() => onChange(v)}
        className="sr-only"
      />
      <span className={cn("relative block h-12 overflow-hidden shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]", tile)}>
        {visual}
        {value === v && (
          <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 grid size-5 place-items-center rounded-full bg-signal text-[#04170c] shadow-[0_0_0_2px_rgb(4_23_12/0.8),0_0_10px_rgb(45_255_133/0.6)]">
            <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3.5 8.5 3 3 6-7" />
            </svg>
          </span>
        )}
      </span>
      <span className="min-w-0 px-0.5 pb-0.5">
        <span
          className={cn(
            "block truncate text-[0.8125rem] font-medium",
            value === v ? "text-ink-50" : "text-ink-200",
          )}
        >
          {title}
        </span>
        {sub && (
          <span className="block truncate text-[0.6875rem] text-ink-400">
            {sub}
          </span>
        )}
      </span>
      {badge && (
        <span className="absolute top-3.5 right-3.5 rounded-full bg-void/80 px-1.5 py-0.5 text-[0.625rem] font-medium text-signal">
          {badge}
        </span>
      )}
    </label>
  );

  return (
    <fieldset className={className}>
      <legend className={legendClassName}>{legend}</legend>
      <div className="@container">
        <div className="mt-3 grid grid-cols-2 gap-2.5 @md:grid-cols-3 @3xl:grid-cols-5">
          {option(
            "auto",
            "A IA escolhe",
            "pelo nicho e pelas notas",
            <span className="grid size-full place-items-center bg-[linear-gradient(120deg,rgb(18_120_66/0.45),rgb(10_14_12/0.9))] text-signal">
              <Spark />
            </span>,
          )}
          {main.map((s) =>
            option(
              s.id,
              s.name,
              null,
              <StyleSwatch style={s} className="size-full" />,
              s.id === best ? "indicado" : undefined,
            ),
          )}
          {option(
            "livre",
            "Livre",
            "cores só deste site",
            <span className="block size-full bg-[conic-gradient(from_200deg,#d9b08c,#8f2d2a,#2d5a8f,#5f8f2d,#d9b08c)] opacity-80" />,
          )}
        </div>
        {others.length > 0 && (
          <details
            className="group/more mt-2"
            open={others.some((s) => s.id === value) || undefined}
          >
            <summary className="mt-1 inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full py-1.5 text-[0.75rem] text-ink-300 transition-colors hover:text-signal [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="text-signal transition-transform group-open/more:rotate-45">+</span>
              <span className="group-open/more:hidden">
                Mais estilos ({others.length})
              </span>
              <span className="hidden group-open/more:inline">
                Menos estilos
              </span>
            </summary>
            <div className="mt-1 grid grid-cols-2 gap-2.5 @md:grid-cols-3 @3xl:grid-cols-5">
              {others.map((s) =>
                option(
                  s.id,
                  s.name,
                  null,
                  <StyleSwatch style={s} className="size-full" />,
                ),
              )}
            </div>
          </details>
        )}
      </div>
      <p
        aria-live="polite"
        className="mt-2 text-[0.75rem] leading-relaxed text-ink-400"
      >
        {value === "livre"
          ? "A IA cria uma paleta, fontes e formas só para este site."
          : chosen
            ? chosen.mood
            : `A IA compara os estilos feitos para ${label.toLowerCase()} com o que você pedir e conta por que escolheu.`}
      </p>
    </fieldset>
  );
}
