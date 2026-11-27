"use client";

import { useEffect, useRef } from "react";
import { MatrixField, type MatrixFieldHandle } from "@/components/matrix/MatrixField";
import { formIntegrations, formProduct, shapeFrom } from "@/lib/matrix/forms";
import { useInView } from "@/lib/hooks/useInView";

const product = shapeFrom(formProduct, (g) => ({ x: 2, y: 2, w: g.cols - 4, h: g.rows - 4 }));
const network = shapeFrom(formIntegrations, (g) => ({ x: 3, y: 3, w: g.cols - 6, h: g.rows - 6 }));

/** Tela do case: a malha monta a interface do produto e alterna com sua arquitetura. */
export function CaseScreen() {
  const wrap = useRef<HTMLDivElement>(null);
  const matrix = useRef<MatrixFieldHandle>(null);
  const inView = useInView(wrap, { rootMargin: "0px 0px -20% 0px" });

  useEffect(() => {
    if (!inView) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let flip = false;
    matrix.current?.setShape(product, { duration: 1600, order: "sweep-y" });
    if (reduced) return;
    const id = setInterval(() => {
      flip = !flip;
      matrix.current?.setShape(flip ? network : product, { duration: 1400, order: flip ? "radial" : "sweep-y" });
    }, 6000);
    return () => clearInterval(id);
  }, [inView]);

  return (
    <div ref={wrap} className="absolute inset-0">
      <MatrixField ref={matrix} preset="stage" />
    </div>
  );
}
