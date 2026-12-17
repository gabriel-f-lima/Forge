import { PlatformSidebar } from "@/components/navigation/PlatformSidebar";
import { PlatformTabBar } from "@/components/navigation/PlatformTabBar";
import { PlatformTopbar } from "@/components/navigation/PlatformTopbar";
import { CommandPalette } from "@/components/navigation/CommandPalette";
import { menuBootScript, privateBootScript } from "@/features/platform/privacy-boot";

/**
 * Shell da plataforma — o "sistema operacional" da FORGE.
 * Desktop: sidebar por módulos. Mobile: topbar + tab bar inferior.
 * Em todas: busca e comandos (Ctrl/⌘+K) e modo privado (valores borrados).
 * Não lê a sessão: as páginas abertas (Biblioteca, Guias) seguem estáticas.
 */
export function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-void">
      {/* modo privado e menu recolhido aplicados antes de pintar: nada "pisca" nem pula */}
      <script dangerouslySetInnerHTML={{ __html: privateBootScript + menuBootScript }} />
      <PlatformSidebar />
      <div className="transition-[padding] duration-200 ease-out motion-reduce:transition-none lg:pl-(--sb-w)">
        <PlatformTopbar />
        <main id="conteudo" className="overflow-x-clip pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-0">
          {children}
        </main>
      </div>
      <PlatformTabBar />
      <CommandPalette />
    </div>
  );
}
