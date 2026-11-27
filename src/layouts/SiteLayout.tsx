import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";

/** Layout das páginas públicas: cabeçalho fixo, conteúdo e rodapé. */
export function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#conteudo"
        className="label-sys fixed top-2 left-2 z-[60] -translate-y-20 bg-signal px-3 py-2 text-void focus:translate-y-0"
      >
        Pular para o conteúdo
      </a>
      <SiteHeader />
      <main id="conteudo">{children}</main>
      <SiteFooter />
    </>
  );
}
