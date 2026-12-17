"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";
import type { ForgeScene } from "./scene";

type Mode = "loading" | "live" | "still";

/**
 * O 3D só roda onde vale a pena: WebGL 2, sem economia de dados, e fora de celular ou aparelho
 * modesto (pouca memória ou poucos núcleos). Nos outros, fica a foto da marca, que é igual.
 */
function canRender3d() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (matchMedia("(pointer: coarse) and (max-width: 767px)").matches) return false;
  if ((nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency || 8) <= 4) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Espera o navegador ficar livre (sem disputar com o carregamento da página), com teto de tempo. */
function whenIdle(fn: () => void, timeout: number) {
  if ("requestIdleCallback" in window) {
    const id = requestIdleCallback(fn, { timeout });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(fn, 250);
  return () => clearTimeout(id);
}

/** A partir desta largura o palco é largo: a marca vai para a direita e o texto fica ao lado. */
const WIDE_FROM = 1024;

/**
 * Palco do F em 3D. A foto da marca aparece na hora; o three.js só é baixado quando o palco chega
 * perto da tela e o navegador fica livre, e então o 3D (já montado) entra por cima da foto. A
 * animação para quando o palco sai de vista ou a aba fica escondida. No celular, em aparelho
 * modesto, sem WebGL ou com economia de dados, fica só a foto.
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
        const next = createForgeScene(canvas, { reduced, settled: true, wideFrom: WIDE_FROM, shiftX: (w) => shift * Math.min(w, frame) });
        next.resize();
        await next.prepare();
        if (cancelled) return next.dispose();
        scene = next;
        sync();
        // dois quadros desenhados; só então o 3D cobre a foto
        requestAnimationFrame(() => requestAnimationFrame(() => !cancelled && setMode("live")));
      } catch {
        if (!cancelled) setMode("still");
      }
    };

    let booted = false;
    let cancelIdle = () => {};
    // liga o 3D quando chega perto, mas só desenha com pelo menos 15% do palco na tela: saindo da
    // abertura para a apresentação, a placa de vídeo fica livre para a rolagem
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
        if (entry.isIntersecting && !booted) {
          booted = true;
          cancelIdle = whenIdle(() => void boot(), 1500);
        }
        sync();
      },
      { threshold: [0, 0.15, 0.3] },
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
      cancelIdle();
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
      {/* a foto da marca: aparece na hora e some quando o 3D (igual a ela) assume */}
      <div
        className={cn(
          "@container absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none",
          mode === "live" && "opacity-0",
        )}
        style={{ ["--mark-x" as string]: `calc(min(100cqw, ${frame}px) * ${shift})` }}
      >
        <div
          className={cn(
            "absolute top-1/2 left-1/2 aspect-square h-[min(70%,38rem)] -translate-1/2 glow [--glow:rgb(45_255_133/0.15)] @min-[1024px]:top-[56%] @min-[1024px]:left-[calc(50%+var(--mark-x))]",
            mode === "still" && "motion-safe:animate-[forge-glow_4.8s_ease-in-out_infinite]",
          )}
        />
        {/* onde o 3D roda (a partir de 768px), a foto tem o tamanho e o lugar do F em 3D; a referência é o
            centro do F, não o da foto (que inclui a sombra embaixo). No celular, só a foto, como antes. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- imagem fixa da marca, sem otimização de servidor */}
        <img
          src="/landing/forge-3d.webp"
          alt=""
          width={1188}
          height={1259}
          fetchPriority="high"
          className="absolute top-1/2 left-1/2 h-[min(70%,36rem)] w-auto -translate-1/2 @min-[768px]:top-[42.5%] @min-[768px]:h-[88%] @min-[768px]:-translate-x-[43.1%] @min-[768px]:-translate-y-[40.3%] @min-[1024px]:top-1/2 @min-[1024px]:left-[calc(50%+var(--mark-x))] @min-[1024px]:h-[min(66%,40cqw)]"
        />
      </div>
      <canvas
        ref={canvasRef}
        className={cn(
          "absolute inset-0 size-full touch-pan-y transition-opacity duration-700 ease-out motion-reduce:transition-none",
          mode === "live" ? "opacity-100" : "pointer-events-none opacity-0",
          mode === "still" && "hidden",
        )}
      />
    </div>
  );
}
