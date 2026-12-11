/**
 * Vídeo de apresentação da página inicial (o espaço logo abaixo da abertura).
 *
 * Enquanto `file` e `youtubeId` estiverem vazios, a moldura mostra "Vídeo em produção".
 * - Arquivo próprio: vai em `public/landing/`. A hospedagem da Cloudflare não responde a pedidos
 *   em partes (Range), e sem isso o iPhone não toca um .mp4 e não dá para pular no vídeo. Por isso
 *   o vídeo fica em pedaços de 4 s (HLS, `index.m3u8`), em 1080p e 720p: o Safari toca direto e os
 *   outros navegadores usam o hls.js, carregado só no clique. Para gerar de novo a partir do .mp4:
 *   `bash scripts/video-hls.sh <video.mp4> public/landing/apresentacao`.
 * - YouTube: preencha `youtubeId`. A página abre o player do youtube-nocookie.com, então é preciso
 *   liberar esse endereço em `frame-src` no next.config.ts. A capa (`poster`) continua vindo do
 *   próprio site, porque a política de segurança não carrega imagens de fora.
 * Os capítulos (`at` em segundos) viram atalhos embaixo do vídeo.
 */
export interface LandingVideo {
  file: string | null;
  youtubeId: string | null;
  poster: string | null;
  /** Duração para mostrar na moldura, ex.: "2:40". */
  duration: string | null;
  chapters: { at: number; label: string }[];
}

export const landingVideo: LandingVideo = {
  file: "/landing/apresentacao/index.m3u8",
  youtubeId: null,
  poster: "/landing/apresentacao.webp",
  duration: "1:43",
  chapters: [
    { at: 22, label: "Achar o cliente" },
    { at: 35, label: "Criar o site com IA" },
    { at: 50, label: "Ajustar e publicar" },
    { at: 60, label: "Organizar e receber" },
  ],
};
