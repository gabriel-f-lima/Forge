import type { CSSProperties } from "react";
import { glyphs, type GlyphId } from "@/lib/matrix/glyphs";
import { cn } from "@/lib/utils/cn";

interface MatrixGlyphProps {
  glyph: GlyphId;
  /** Lado de cada célula em px. */
  cell?: number;
  gap?: number;
  active?: boolean;
  /** Acende ao passar o mouse sobre o ancestral `.group`. */
  hover?: boolean;
  className?: string;
}

/**
 * Ícone de quadrados renderizado em DOM (nítido em qualquer densidade).
 * As células acendem em sequência a partir do centro.
 */
export function MatrixGlyph({ glyph, cell = 4, gap = 2, active = false, hover = false, className }: MatrixGlyphProps) {
  const rows = glyphs[glyph];
  const cols = rows[0].length;
  const cx = (cols - 1) / 2;
  const cy = (rows.length - 1) / 2;

  return (
    <span
      aria-hidden="true"
      className={cn("glyph shrink-0", className)}
      data-active={active}
      data-hover={hover}
      style={{ "--g-cols": cols, "--g-cell": `${cell}px`, "--g-gap": `${gap}px` } as CSSProperties}
    >
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (
          <i
            key={`${x}-${y}`}
            data-c={c}
            style={{ "--d": Math.round(Math.abs(x - cx) + Math.abs(y - cy)) } as CSSProperties}
          />
        )),
      )}
    </span>
  );
}
