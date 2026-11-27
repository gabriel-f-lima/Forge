import type { CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

interface CornersProps {
  size?: number;
  /** "true": acende no hover do `.group`; "expand": acende e se afasta. */
  hover?: boolean | "expand";
  active?: boolean;
  color?: string;
  className?: string;
}

/** Quatro quadrados nos cantos — a moldura-assinatura de cards e painéis. */
export function Corners({ size = 6, hover = false, active = false, color, className }: CornersProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("corners", className)}
      data-hover={hover === "expand" ? "expand" : hover ? "true" : undefined}
      data-active={active || undefined}
      style={{ "--corner": `${size}px`, ...(color ? { "--corner-color": color } : {}) } as CSSProperties}
    >
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
