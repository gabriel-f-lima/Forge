import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** Seta diagonal das chamadas (traço limpo). */
export function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn("size-4", className)}>
      <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Tone = "primary" | "glass" | "dark";

const TONES: Record<Tone, { pill: string; dot: string }> = {
  primary: {
    pill: "bg-signal text-void shadow-[0_0_0_1px_rgb(45_255_133/0.35),0_18px_60px_-18px_rgb(45_255_133/0.65)] hover:bg-signal-bright",
    dot: "bg-void text-signal",
  },
  glass: { pill: "border border-white/12 bg-white/[0.04] text-ink-50 backdrop-blur-md hover:border-white/25 hover:bg-white/[0.07]", dot: "bg-white/10 text-ink-50" },
  dark: { pill: "bg-void text-ink-50 hover:bg-ink-900", dot: "bg-signal text-void" },
};

/** Chamada em pílula com o círculo da seta (gira no hover). */
export function PillLink({
  href,
  children,
  tone = "primary",
  size = "md",
  className,
  arrow = true,
}: {
  href: string;
  children: ReactNode;
  tone?: Tone;
  size?: "sm" | "md" | "lg";
  className?: string;
  arrow?: boolean;
}) {
  const t = TONES[tone];
  const sizes = {
    sm: { pill: "h-10 gap-3 pl-4 pr-1 text-[0.8125rem]", dot: "size-8" },
    md: { pill: "h-13 gap-4 pl-6 pr-1.5 text-[0.9375rem]", dot: "size-10" },
    lg: { pill: "h-15 gap-5 pl-7 pr-2 text-base", dot: "size-11" },
  }[size];
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center justify-between rounded-full font-semibold tracking-tight transition-[background-color,border-color,box-shadow] duration-300",
        sizes.pill,
        !arrow && "pr-6",
        t.pill,
        className,
      )}
    >
      <span>{children}</span>
      {arrow && (
        <span className={cn("grid shrink-0 place-items-center rounded-full transition-transform duration-500 ease-(--ease-forge) group-hover:rotate-45", sizes.dot, t.dot)}>
          <ArrowUpRight />
        </span>
      )}
    </Link>
  );
}

/** Rótulo de seção: ponto aceso + caixa alta espaçada. */
export function Eyebrow({ children, className, light = false }: { children: ReactNode; className?: string; light?: boolean }) {
  return (
    <p className={cn("eyebrow inline-flex items-center gap-3", light ? "text-signal-deep" : "text-signal", className)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", light ? "bg-signal-deep" : "bg-signal shadow-[0_0_14px_2px_rgb(45_255_133/0.7)]")} />
      {children}
    </p>
  );
}

/** Cabeçalho de seção: rótulo, título grande e texto de apoio. */
export function SectionHead({
  eyebrow,
  title,
  text,
  align = "center",
  light = false,
  id,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  text?: ReactNode;
  align?: "center" | "left";
  light?: boolean;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-6", align === "center" ? "mx-auto max-w-4xl justify-items-center text-center" : "max-w-3xl", className)}>
      <Eyebrow light={light}>{eyebrow}</Eyebrow>
      <h2 id={id} className={cn("font-headline text-[clamp(2.4rem,5.6vw,4.75rem)] text-balance", light ? "text-void" : "text-ink-50")}>
        {title}
      </h2>
      {text && <p className={cn("max-w-2xl text-[1.0625rem] leading-relaxed text-pretty md:text-lg", light ? "text-ink-600" : "text-ink-300")}>{text}</p>}
    </div>
  );
}

/** Moldura de navegador para prévias do produto. */
export function BrowserFrame({ url, children, className }: { url: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-[22px] border border-white/10 bg-ink-950 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(255_255_255/0.03)]", className)}>
      <div className="flex items-center gap-3 border-b border-white/8 bg-ink-900/90 px-4 py-2.5">
        <span aria-hidden="true" className="flex gap-1.5">
          <i className="block size-2.5 rounded-full bg-white/15" />
          <i className="block size-2.5 rounded-full bg-white/15" />
          <i className="block size-2.5 rounded-full bg-white/15" />
        </span>
        <span className="mx-auto flex min-w-0 items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 font-mono text-[0.6875rem] text-ink-300">
          <svg viewBox="0 0 12 12" aria-hidden="true" className="size-2.5 shrink-0 text-signal">
            <path d="M3 5V4a3 3 0 0 1 6 0v1m-7 0h8v6H2z" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
          <span className="truncate">{url}</span>
        </span>
        <span aria-hidden="true" className="w-[42px]" />
      </div>
      {children}
    </div>
  );
}
