"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { landingVideo } from "@/config/landing";
import { cn } from "@/lib/utils/cn";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** "1:43" → 103 */
const seconds = (t: string | null) => (t ? t.split(":").reduce((acc, n) => acc * 60 + Number(n), 0) : 0);
const HLS_TYPE = "application/vnd.apple.mpegurl";

function PlayGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />
    </svg>
  );
}

/** Cantos em pixel da moldura (a grade do logo). */
function PixelCorners() {
  const corner = "absolute grid grid-cols-3 gap-[3px] [&>i]:block [&>i]:size-[5px]";
  const cells = (on: number[]) =>
    Array.from({ length: 9 }, (_, i) => <i key={i} className={on.includes(i) ? (i === 0 ? "bg-signal" : "bg-white/25") : "bg-transparent"} />);
  return (
    <span aria-hidden="true">
      <span className={cn(corner, "top-4 left-4")}>{cells([0, 1, 2, 3, 6])}</span>
      <span className={cn(corner, "top-4 right-4 -scale-x-100")}>{cells([0, 1, 2, 3, 6])}</span>
      <span className={cn(corner, "bottom-4 left-4 -scale-y-100")}>{cells([0, 1, 2, 3, 6])}</span>
      <span className={cn(corner, "right-4 bottom-4 -scale-100")}>{cells([0, 1, 2, 3, 6])}</span>
    </span>
  );
}

/**
 * Moldura do vídeo de apresentação. O vídeo só carrega no clique (nada pesa antes disso).
 * Sem vídeo configurado, mostra a moldura "em produção". Os enfeites passados em `children`
 * somem enquanto o vídeo toca, para não cobrir a imagem.
 */
export function VideoStage({ children }: { children?: ReactNode }) {
  const video = landingVideo;
  const ready = !!(video.file || video.youtubeId);
  const [playing, setPlaying] = useState(false);
  const [start, setStart] = useState(0);
  const ref = useRef<HTMLVideoElement>(null);

  // Liga o arquivo ao player só depois do clique. Vídeo em pedaços (HLS): o Safari toca direto;
  // nos outros navegadores entra o hls.js, baixado aqui e não antes.
  useEffect(() => {
    const el = ref.current;
    const src = video.file;
    if (!playing || !el || !src) return;
    let cancelled = false;
    let hls: { destroy(): void } | undefined;
    if (!src.endsWith(".m3u8") || el.canPlayType(HLS_TYPE)) {
      el.src = src;
    } else {
      void import("hls.js/light").then(({ default: Hls }) => {
        if (cancelled) return;
        if (!Hls.isSupported()) {
          el.src = src;
          return;
        }
        const player = new Hls({ enableWorker: false, capLevelToPlayerSize: true, startPosition: start || -1 });
        player.loadSource(src);
        player.attachMedia(el);
        hls = player;
      });
    }
    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [playing, start, video.file]);

  const play = (at = 0) => {
    if (!ready) return;
    if (playing && video.file && ref.current) {
      ref.current.currentTime = at;
      void ref.current.play();
      return;
    }
    setStart(at);
    setPlaying(true);
  };

  return (
    <div className="group/stage relative" data-playing={playing || undefined}>
      <div aria-hidden="true" className="absolute inset-x-[10%] top-[10%] -z-10 h-[80%] rounded-full bg-signal/20 blur-[120px]" />

      <div className="relative mx-auto aspect-video w-full max-w-5xl overflow-hidden rounded-[22px] border border-white/10 bg-ink-950 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(255_255_255/0.03)] md:rounded-[30px]">
        {playing && video.file ? (
          <video
            ref={ref}
            poster={video.poster ?? undefined}
            controls
            autoPlay
            playsInline
            preload="auto"
            onLoadedMetadata={(e) => {
              if (start) e.currentTarget.currentTime = start;
            }}
            className="absolute inset-0 size-full bg-black object-contain"
          />
        ) : playing && video.youtubeId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1${start ? `&start=${start}` : ""}`}
            title="Apresentação da FORGE"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : (
          <>
            {video.poster ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- capa do vídeo, servida pelo próprio site */}
                <img src={video.poster} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
                <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/0.72)_0%,rgb(0_0_0/0.45)_45%,rgb(0_0_0/0.2)_80%)]" />
              </>
            ) : (
              <span aria-hidden="true" className="absolute inset-0">
                <span className="pixel-dots absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,#000_10%,transparent_75%)]" />
                <span className="absolute inset-x-[20%] bottom-[-30%] h-[70%] rounded-full bg-signal/25 blur-[80px]" />
              </span>
            )}
            <PixelCorners />

            <span className="absolute top-4 left-1/2 hidden -translate-x-1/2 items-center gap-2 sm:inline-flex rounded-full border border-white/10 bg-void/60 px-3 py-1 text-[0.6875rem] font-medium text-ink-200 backdrop-blur-md md:top-5">
              <span aria-hidden="true" className={cn("size-1.5 rounded-full", ready ? "bg-signal" : "bg-ink-400")} />
              {ready ? `Apresentação${video.duration ? ` · ${video.duration}` : ""}` : "Vídeo em produção"}
            </span>

            <button
              type="button"
              onClick={() => play(0)}
              disabled={!ready}
              aria-label={ready ? "Assistir à apresentação da FORGE" : "Vídeo de apresentação em produção"}
              className="group/play absolute inset-0 grid place-items-center outline-none disabled:cursor-default"
            >
              <span className="grid justify-items-center gap-4 md:gap-5">
                <span className="relative grid size-16 place-items-center md:size-24">
                  {ready && <span aria-hidden="true" className="absolute inset-0 rounded-full bg-signal/40 motion-safe:animate-ping [animation-duration:2.4s]" />}
                  <span
                    className={cn(
                      "relative grid size-full place-items-center rounded-full transition-transform duration-300",
                      ready
                        ? "bg-signal text-void shadow-[0_0_0_10px_rgb(45_255_133/0.12),0_20px_60px_-10px_rgb(45_255_133/0.6)] group-hover/play:scale-105 group-focus-visible/play:ring-4 group-focus-visible/play:ring-signal/50"
                        : "border border-white/15 bg-white/[0.06] text-ink-300 backdrop-blur-md",
                    )}
                  >
                    <PlayGlyph className="size-6 md:size-9" />
                  </span>
                </span>
                <span className="grid justify-items-center gap-1 px-6 text-center">
                  <span className="font-headline text-[1.0625rem] text-ink-50 md:text-2xl">{ready ? "Assistir à apresentação" : "A apresentação chega em breve"}</span>
                  <span className="hidden text-[0.8125rem] text-ink-400 sm:block">
                    {ready ? "Do mapa ao site no ar, ao funil e à cobrança" : "Um passo a passo de como usar a FORGE do começo ao fim"}
                  </span>
                </span>
              </span>
            </button>

            {/* linha do tempo com os capítulos */}
            <span aria-hidden="true" className="absolute inset-x-6 bottom-5 hidden gap-1.5 md:inset-x-10 md:bottom-7 sm:flex">
              {video.chapters.map((c, i) => {
                // cada traço tem o tamanho do capítulo (sem duração conhecida, todos iguais)
                const end = video.chapters[i + 1]?.at ?? seconds(video.duration);
                return <span key={c.label} style={{ flexGrow: Math.max(1, end - c.at) }} className={cn("h-1 basis-0 rounded-full", i === 0 ? "bg-signal/70" : "bg-white/15")} />;
              })}
            </span>
          </>
        )}
      </div>

      {/* capítulos: atalhos para cada parte do vídeo */}
      <ol className="mx-auto mt-4 grid max-w-5xl grid-cols-2 gap-2 md:mt-5 md:grid-cols-4 md:gap-3">
        {video.chapters.map((c, i) => (
          <li key={c.label}>
            <button
              type="button"
              onClick={() => play(c.at)}
              disabled={!ready}
              className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3 text-left transition-colors enabled:hover:border-signal/30 enabled:hover:bg-white/[0.06] disabled:cursor-default md:px-4"
            >
              <span className="font-mono text-[0.6875rem] text-signal">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug font-medium text-ink-100 md:text-sm">{c.label}</span>
              {ready && <span className="font-mono text-[0.6875rem] text-ink-400">{clock(c.at)}</span>}
            </button>
          </li>
        ))}
      </ol>

      {children}
    </div>
  );
}
