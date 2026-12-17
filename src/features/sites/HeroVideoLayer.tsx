"use client";

import { useEffect, useRef } from "react";
import { heroScrub } from "./heroScrub";

/**
 * Fundo da abertura com vídeo: a foto parada (1º quadro do vídeo, 16:9) e, quando `play`, o vídeo
 * que anda com a rolagem (heroScrub: baixa só depois da página abrir; quem pede menos movimento
 * fica com a foto). Sem `play` (editor, miniaturas, plano sem vídeo) é só a foto.
 */
export function HeroVideoLayer({
  poster,
  mp4,
  webm,
  alt,
  play,
  zoom,
  nodeProps,
  lazy = false,
}: {
  poster: string;
  mp4: string;
  webm?: string;
  alt: string;
  play: boolean;
  /** Zoom lento ao abrir e profundidade ao rolar (animações do tema): na camada, para foto e vídeo juntos. */
  zoom: boolean;
  /** Marcação do editor (selecionar a imagem com um clique). */
  nodeProps?: Record<string, string>;
  /** Miniatura (galeria, vitrine): a foto só baixa perto da tela. No site, a foto da abertura vem na hora. */
  lazy?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (play && ref.current ? heroScrub(ref.current) : undefined), [play, mp4, webm]);
  return (
    <div ref={ref} data-hv="" data-hv-mp4={mp4} data-hv-webm={webm} {...(zoom ? { "data-kb": "" } : {})} className="absolute inset-0 -z-20 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element -- foto do usuário; a camada define o tamanho */}
      <img {...nodeProps} src={poster} alt={alt} loading={lazy ? "lazy" : undefined} decoding="async" className="absolute inset-0 size-full object-cover" />
    </div>
  );
}
