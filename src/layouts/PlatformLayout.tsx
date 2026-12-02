import { PlatformSidebar } from "@/components/navigation/PlatformSidebar";
import { PlatformTabBar } from "@/components/navigation/PlatformTabBar";
import { PlatformTopbar } from "@/components/navigation/PlatformTopbar";
import { CommandPalette } from "@/components/navigation/CommandPalette";
import { privateBootScript } from "@/features/platform/privacy-boot";

/**
 * Shell da plataforma — o "sistema operacional" da FORGE.
 * Desktop: sidebar por módulos. Mobile: topbar + tab bar inferior.
 * Em todas: busca e comandos (Ctrl/⌘+K) e modo privado (valores borrados).
 * Não lê a sessão: as páginas abertas (Biblioteca, Guias) seguem estáticas.
 */
export function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-void">
      {/* modo privado aplicado antes de pintar: os valores não "piscam" */}
      <script dangerouslySetInnerHTML={{ __html: privateBootScript }} />
      <PlatformSidebar />
      <div className="lg:pl-64">
        <PlatformTopbar />
        <main id="conteudo" className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-0">
          {children}
        </main>
      </div>
      <PlatformTabBar />
      <CommandPalette />
    </div>
  );
}
