"use client";

import { useEffect, useMemo, useState } from "react";
import { MatrixField } from "@/components/matrix/MatrixField";
import { formGlyph, formWord, shapeFrom, type Form } from "@/lib/matrix/forms";
import { glyphs } from "@/lib/matrix/glyphs";
import type { MatrixConfig } from "@/lib/matrix/types";

/** A IA do plano e as três ferramentas, montadas em blocos uma após a outra. */
const sequence: Form[] = [formWord("5.0"), formGlyph(glyphs.spark), formGlyph(glyphs.site), formGlyph(glyphs.prospect)];
const STEP_MS = 3200;

const config: Partial<MatrixConfig> = {
  cell: 7,
  gap: 2,
  breakpoints: [],
  baseAlpha: 0.08,
  ambient: { density: 1.6, signalRatio: 0.55, intensity: [0.15, 0.6], clusters: 0.1 },
  pointer: { radius: 80, intensity: 0.6 },
  ripple: true,
  packets: { count: 3, speed: 18, turnChance: 0.08 },
  boot: { duration: 1200, origin: "top" },
};

/** Faixa viva do plano Forge: faíscas, pacotes e formas que se montam e se desfazem. */
export function ForgePlanField() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setStep((n) => (n + 1) % sequence.length);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, []);

  const shape = useMemo(() => shapeFrom(sequence[step], (g) => ({ x: 2, y: 2, w: g.cols - 4, h: g.rows - 4 })), [step]);

  return (
    <MatrixField
      preset="stage"
      config={config}
      shape={shape}
      transition={{ duration: 900, order: step % 2 ? "radial" : "sweep-x", dissolve: "random", flash: true }}
    />
  );
}
