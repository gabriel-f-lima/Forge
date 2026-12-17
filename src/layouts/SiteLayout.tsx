import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";

/** Layout das páginas públicas: cabeçalho fixo, conteúdo e rodapé. */
export function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#conteudo"
        className="label-sys sr-only bg-signal px-3 py-2 text-void focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60]"
      >
        Pular para o conteúdo
      </a>
      <SiteHeader />
      {/* overflow-x-clip: os brilhos (.glow) passam da borda sem criar rolagem para o lado */}
      <main id="conteudo" className="overflow-x-clip">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
