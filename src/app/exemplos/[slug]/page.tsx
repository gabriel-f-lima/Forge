import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoMark } from "@/components/ui/Logo";
import { routes } from "@/config/site";
import { SHOWCASE_IMAGES, showcaseSites } from "@/features/landing/showcase";
import { SiteView } from "@/features/sites/SiteView";

/** Sites de exemplo da página inicial, inteiros. Negócios fictícios: os links do site ficam sem destino. */
type Props = { params: Promise<{ slug: string }> };
const find = (slug: string) => showcaseSites.find((s) => s.slug === slug);

export const dynamicParams = false;
export const generateStaticParams = () => showcaseSites.map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = find((await params).slug);
  if (!site) return { title: "Exemplo não encontrado", robots: { index: false } };
  return {
    title: `${site.name} · exemplo de site`,
    description: `Exemplo de site de ${site.label.toLowerCase()} montado pelo criador de sites da FORGE (negócio fictício).`,
  };
}

const TOP = `try{history.scrollRestoration="manual"}catch(e){}scrollTo(0,0);addEventListener("pageshow",function(e){if(e.persisted)scrollTo(0,0)})`;

export const viewport: Viewport = { themeColor: "#08090a", colorScheme: "dark", width: "device-width", initialScale: 1 };

export default async function ExampleSite({ params }: Props) {
  const site = find((await params).slug);
  if (!site) notFound();
  const others = showcaseSites.filter((s) => s.id !== site.id);
  const next = others[showcaseSites.indexOf(site) % others.length];
  return (
    <div className="min-h-svh bg-void">
      {/* sempre do topo: sem voltar à posição da visita anterior (recarregar, voltar/avançar) */}
      <script dangerouslySetInnerHTML={{ __html: TOP }} />
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.08] bg-void px-4 py-2.5 text-[0.8125rem] md:px-6">
        <Link href="/#sites" className="flex items-center gap-2 text-ink-300 transition-colors hover:text-ink-50">
          <LogoMark size={18} />
          <span aria-hidden="true">←</span> Voltar
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-ink-300">
          Exemplo feito na FORGE: <strong className="font-medium text-ink-50">{site.name}</strong>
          <span className="hidden text-ink-400 md:inline"> · {site.label} (negócio fictício)</span>
        </h1>
        <a href={`/exemplos/${next.slug}`} className="hidden text-ink-300 transition-colors hover:text-ink-50 sm:inline">
          Próximo exemplo →
        </a>
        <Link href={routes.getStarted} className="rounded-full bg-signal px-3.5 py-1.5 font-medium text-void transition-opacity hover:opacity-90">
          Criar o meu
        </Link>
      </header>
      <main style={{ background: site.doc.theme.colors.bg }}>
        <SiteView doc={site.doc} imageBase={SHOWCASE_IMAGES} preview animate />
      </main>
    </div>
  );
}
