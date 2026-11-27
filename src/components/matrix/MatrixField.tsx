"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { MatrixEngine } from "@/lib/matrix/engine";
import { matrixPresets, type MatrixPresetName } from "@/lib/matrix/presets";
import type { GridInfo, MatrixConfig, ShapeFactory, ShapeTransition } from "@/lib/matrix/types";
import { cn } from "@/lib/utils/cn";

export interface MatrixFieldHandle {
  setShape(shape: ShapeFactory | null, transition?: ShapeTransition): void;
  setProgress(p: number): void;
  refreshShape(): void;
  ripple(x: number, y: number): void;
  getGrid(): GridInfo | null;
}

interface MatrixFieldProps {
  preset?: MatrixPresetName;
  /** Sobrescritas do preset. Lidas apenas na montagem. */
  config?: Partial<MatrixConfig>;
  /** Forma declarativa. Memoize a factory para evitar remontagens. */
  shape?: ShapeFactory | null;
  transition?: ShapeTransition;
  className?: string;
  ref?: Ref<MatrixFieldHandle>;
}

/**
 * Superfície viva de quadrados. Decorativa (aria-hidden): todo conteúdo
 * significativo vive no DOM, por cima do canvas.
 */
export function MatrixField({ preset = "field", config, shape, transition, className, ref }: MatrixFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<MatrixEngine | null>(null);
  const initial = useRef({ preset, config, shape, transition });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { preset: p, config: c, shape: s, transition: t } = initial.current;
    const engine = new MatrixEngine(canvas, { ...matrixPresets[p], ...c });
    engine.mount();
    if (s) engine.setShape(s, { ...t, instant: t?.instant ?? false });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    engineRef.current?.setShape(shape ?? null, transition);
    // a transição acompanha a forma; mudar só a transição não refaz a forma
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);

  useImperativeHandle(
    ref,
    () => ({
      setShape: (s, t) => engineRef.current?.setShape(s, t),
      setProgress: (p) => engineRef.current?.setProgress(p),
      refreshShape: () => engineRef.current?.refreshShape(),
      ripple: (x, y) => engineRef.current?.ripple(x, y),
      getGrid: () => engineRef.current?.getGrid() ?? null,
    }),
    [],
  );

  return <canvas ref={canvasRef} aria-hidden="true" className={cn("pointer-events-none block h-full w-full", className)} />;
}
