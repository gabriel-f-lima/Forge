import Link from "next/link";
import { cn } from "@/lib/utils/cn";

/**
 * Marca FORGE: um "F" de 3x3 quadrados com o núcleo aceso em verde.
 * No hover, as células se reorganizam brevemente — a marca está sempre sendo construída.
 */
const MARK: { x: number; y: number; core?: boolean }[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 1, core: true },
  { x: 0, y: 2 },
];

export function LogoMark({ className, size = 20 }: { className?: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 13 13"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("shrink-0", className)}
      shapeRendering="crispEdges"
    >
      {MARK.map(({ x, y, core }) => (
        <rect
          key={`${x}${y}`}
          x={x * 4.5}
          y={y * 4.5}
          width={4}
          height={4}
          className={cn(
            "transition-transform duration-500 ease-(--ease-forge)",
            core ? "fill-signal" : "fill-ink-50",
            x === 2 && "group-hover:translate-x-[-4.5px] group-hover:translate-y-[9px]",
          )}
        />
      ))}
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    // sem pré-carregar: na própria página inicial, baixaria a página inteira de novo
    <Link href={href} prefetch={false} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="FORGE — início">
      <LogoMark />
      <span className="font-display-wide text-[1.05rem] leading-none tracking-[0.06em] text-ink-50">FORGE</span>
    </Link>
  );
}
