"use client";

import { useCallback, useEffect, useRef } from "react";
import { MatrixField, type MatrixFieldHandle } from "@/components/matrix/MatrixField";
import { Button } from "@/components/ui/Button";
import { Reveal, RevealWords } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { routes } from "@/config/site";
import { formWord } from "@/lib/matrix/forms";
import { useScrollProgress } from "@/lib/hooks/useScrollProgress";
import { MatrixPainter } from "@/lib/matrix/painter";
import type { ShapeFactory } from "@/lib/matrix/types";
import { cellRect } from "./regions";

const word = formWord("FORGE");

/**
 * Encerramento: conforme o scroll avança, os quadrados se juntam
 * e constroem a assinatura FORGE na base da seção.
 */
export function FinalCta() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasWrap = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const matrix = useRef<MatrixFieldHandle>(null);

  const shape = useCallback<ShapeFactory>((g) => {
    const canvas = canvasWrap.current;
    const content = contentRef.current;
    if (!canvas || !content) return null;
    const c = cellRect(g, canvas, content);
    const y = Math.max(c.y1 + 3, 0);
    const h = g.rows - 2 - y;
    if (h < 7) return null;
    const p = new MatrixPainter(g.cols, g.rows);
    word(p, { x: 2, y, w: g.cols - 4, h });
    return p.toMask();
  }, []);

  useEffect(() => {
    matrix.current?.setShape(shape, { scrub: true, order: "random", flash: true });
    const refresh = () => matrix.current?.refreshShape();
    document.fonts?.ready.then(refresh);
    const ro = new ResizeObserver(refresh);
    if (contentRef.current) ro.observe(contentRef.current);
    return () => ro.disconnect();
  }, [shape]);

  useScrollProgress(
    sectionRef,
    (p) => {
      const t = Math.min(1, Math.max(0, (p - 0.2) / 0.72));
      matrix.current?.setProgress(1 - Math.pow(1 - t, 2));
    },
    "enter",
  );

  return (
    <section ref={sectionRef} aria-labelledby="cta-title" className="relative isolate overflow-hidden border-t border-ink-700">
      <div ref={canvasWrap} className="absolute inset-0 -z-10">
        <MatrixField ref={matrix} preset="signature" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-void to-transparent" />
      </div>

      <div className="container-forge flex min-h-[100svh] flex-col pt-24 pb-6 md:pt-32">
        <div ref={contentRef} className="max-w-5xl">
          <Reveal>
            <SectionLabel index="06">Próximo passo</SectionLabel>
          </Reveal>
          <RevealWords
            id="cta-title"
            lines={["Sua próxima ideia", "não precisa ficar", "só na sua cabeça."]}
            lineClassNames={["", "", "text-ink-400"]}
            className="font-display mt-6 text-display-xl text-ink-50"
          />
          <Reveal delay={200} className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center md:mt-12">
            <Button href={routes.getStarted} size="lg" arrow>
              Começar com a FORGE
            </Button>
            <Button href={routes.plans} size="lg" variant="secondary">
              Ver planos
            </Button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
