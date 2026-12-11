import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/** Origem do armazenamento de imagens dos sites (Supabase Storage). */
const storageOrigin = (() => {
  try {
    return process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL.trim()).origin : null;
  } catch {
    return null;
  }
})();
// teste local com Supabase em http: sem forçar https nas imagens
const localStorage = storageOrigin?.startsWith("http:") ?? false;

/**
 * CSP sem nonce para manter as páginas estáticas. Nada externo é carregado:
 * scripts, estilos, fontes e imagens vêm do próprio domínio.
 * `'unsafe-inline'` em script-src é exigido pelo payload inline do App Router.
 */
const csp = [
  "default-src 'self'",
  // challenges.cloudflare.com: Turnstile (verificação contra robôs no login)
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com`,
  "frame-src https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  // api.tomtom.com: peças do mapa da prospecção; supabase.co: imagens dos sites
  `img-src 'self' data: blob: https://api.tomtom.com https://*.supabase.co${storageOrigin ? ` ${storageOrigin}` : ""}`,
  "font-src 'self'",
  "connect-src 'self'",
  // blob:: o vídeo da página inicial toca em partes (HLS) pelo hls.js nos navegadores sem HLS nativo
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev || localStorage ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // sem otimizador de imagens (dispensa o binding pago de Images na Cloudflare)
  images: { unoptimized: true },
  // as Server Actions recebem só campos curtos (e-mail, código, local, nicho)
  experimental: { serverActions: { bodySizeLimit: "16kb" } },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
