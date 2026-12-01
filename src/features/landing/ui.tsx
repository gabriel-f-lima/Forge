import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

type Tone = "primary" | "glass" | "dark";

const TONE_VARIANT = { primary: "primary", glass: "secondary", dark: "dark" } as const;

/** Chamada principal do site: o botão FORGE (placa chanfrada + seta de pixels). */
export function CtaLink({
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
  return (
    <Button href={href} variant={TONE_VARIANT[tone]} size={size} arrow={arrow} className={className}>
      {children}
    </Button>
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
