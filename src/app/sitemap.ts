import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { libraryDocs } from "@/content/library";
import { showcaseSites } from "@/features/landing/showcase";

const base = siteConfig.url.replace(/\/$/, "");

/** Páginas públicas e os guias publicados da Biblioteca (a prévia é aberta a todos). */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/planos", priority: 0.9 },
    { path: "/explorar", priority: 0.7 },
    { path: "/biblioteca", priority: 0.8 },
    { path: "/afiliados", priority: 0.6 },
    { path: "/afiliados/termos", priority: 0.2 },
    { path: "/termos", priority: 0.2 },
    { path: "/privacidade", priority: 0.2 },
    { path: "/compras", priority: 0.2 },
  ];
  return [
    ...pages.map((p) => ({ url: `${base}${p.path === "/" ? "" : p.path}`, priority: p.priority })),
    ...showcaseSites.map((s) => ({ url: `${base}/exemplos/${s.slug}`, priority: 0.4 })),
    ...libraryDocs
      .filter((d) => d.status === "publicado")
      .map((d) => ({ url: `${base}/biblioteca/${d.slug}`, lastModified: d.updatedAt, priority: 0.6 })),
  ];
}
