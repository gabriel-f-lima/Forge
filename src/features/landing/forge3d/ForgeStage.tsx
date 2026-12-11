"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";
import type { ForgeScene } from "./scene";

type Mode = "loading" | "live" | "still";

/** WebGL 2 disponível e sem pedido de economia de dados. Senão, a imagem parada. */
function canRender3d() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** A partir desta largura o palco é largo: a marca vai para a direita e o texto fica ao lado. */
const WIDE_FROM = 1024;

/**
 * Palco do F em 3D. O three.js só é baixado quando o palco chega perto da tela; a animação para
 * quando ele sai de vista ou a aba fica escondida. Sem WebGL (ou com economia de dados), mostra
 * a mesma marca como imagem.
 *
 * No palco largo, o centro da marca fica `shift` × min(largura, `frame`) à direita do meio, o que
 * acompanha a coluna de conteúdo centrada (max-w `frame`) em qualquer tela.
 */
export function ForgeStage({ className, shift = 0.275, frame = 1280 }: { className?: string; shift?: number; frame?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>("loading");

  useEffect(() => {
    const el = wrap.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    let scene: ForgeScene | null = null;
    let cancelled = false;
    let inView = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const sync = () => {
      if (!scene) return;
      if (inView && document.visibilityState === "visible") scene.start();
      else scene.stop();
    };

    const boot = async () => {
      if (!canRender3d()) {
        setMode("still");
        return;
      }
      try {
        const { createForgeScene } = await import("./scene");
        if (cancelled) return;
        scene = createForgeScene(canvas, { reduced, wideFrom: WIDE_FROM, shiftX: (w) => shift * Math.min(w, frame) });
        scene.resize();
        sync();
        // dois quadros: o primeiro compila os materiais; só então o palco aparece
        requestAnimationFrame(() => requestAnimationFrame(() => !cancelled && setMode("live")));
      } catch {
        if (!cancelled) setMode("still");
      }
    };

    let booted = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !booted) {
          booted = true;
          void boot();
        }
        sync();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);

    const ro = new ResizeObserver(() => scene?.resize());
    ro.observe(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      scene?.dispose();
      scene = null;
      setMode("still");
    };
    canvas.addEventListener("webglcontextlost", onLost);
    document.addEventListener("visibilitychange", sync);

    return () => {
      cancelled = true;
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", sync);
      scene?.dispose();
      scene = null;
    };
  }, [shift, frame]);

  return (
    <div ref={wrap} aria-hidden="true" className={cn("relative overflow-hidden bg-void", className)}>
      <canvas
        ref={canvasRef}
        className={cn(
          "absolute inset-0 size-full touch-pan-y transition-opacity duration-[1200ms] ease-out",
          mode === "live" ? "opacity-100" : "opacity-0",
          mode === "still" && "hidden",
        )}
      />
      {mode === "still" && (
        <div className="@container absolute inset-0" style={{ ["--mark-x" as string]: `calc(min(100cqw, ${frame}px) * ${shift})` }}>
          <div className="absolute top-1/2 left-1/2 aspect-square h-[min(70%,38rem)] -translate-1/2 rounded-full bg-signal/15 blur-[90px] @min-[1024px]:top-[56%] @min-[1024px]:left-[calc(50%+var(--mark-x))]" />
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem fixa da marca, sem otimização de servidor */}
          <img
            src="/landing/forge-3d.webp"
            alt=""
            width={1188}
            height={1259}
            decoding="async"
            className="absolute top-1/2 left-1/2 h-[min(70%,36rem)] w-auto -translate-1/2 @min-[1024px]:top-[56%] @min-[1024px]:left-[calc(50%+var(--mark-x))] @min-[1024px]:h-[min(54%,33cqw)]"
          />
        </div>
      )}
    </div>
  );
}
