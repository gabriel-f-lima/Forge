"use client";

import { useMemo } from "react";
import { MatrixField } from "@/components/matrix/MatrixField";
import { formGlyph, shapeFrom } from "@/lib/matrix/forms";
import { glyphs, type GlyphId } from "@/lib/matrix/glyphs";

/** O glifo da área ampliado na malha, montando-se ao abrir a tela. */
export function AreaGlyphField({ glyph }: { glyph: GlyphId }) {
  const shape = useMemo(
    () => shapeFrom(formGlyph(glyphs[glyph]), (g) => ({ x: 3, y: 3, w: g.cols - 6, h: g.rows - 6 })),
    [glyph],
  );
  return (
    <div className="absolute inset-0">
      <MatrixField
        key={glyph}
        preset="stage"
        shape={shape}
        transition={{ duration: 1400, order: "radial" }}
      />
    </div>
  );
}
