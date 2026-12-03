import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

const base = siteConfig.url.replace(/\/$/, "");

/** Robôs de busca: páginas públicas e sites publicados; áreas logadas, API e login ficam de fora. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/auth/",
          "/entrar",
          "/r/",
          "/editor/",
          "/admin",
          "/conta",
          "/configuracoes",
          "/assinar",
          "/painel",
          "/projetos",
          "/prospeccao",
          "/agente",
          "/stack-builder",
          "/ferramentas",
          "/laboratorios",
          "/afiliados/painel",
          "/afiliados/cadastro",
          "/sistema",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
