import { getSession } from "@/auth";
import { PlatformSidebar } from "@/components/navigation/PlatformSidebar";
import { PlatformTabBar } from "@/components/navigation/PlatformTabBar";
import { PlatformTopbar } from "@/components/navigation/PlatformTopbar";

/**
 * Shell da plataforma — o "sistema operacional" da FORGE.
 * Desktop: sidebar por módulos. Mobile: topbar + tab bar inferior.
 */
export async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <div className="min-h-svh bg-void">
      <PlatformSidebar userName={session?.user.name ?? null} />
      <div className="lg:pl-64">
        <PlatformTopbar />
        <main id="conteudo" className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
          {children}
        </main>
      </div>
      <PlatformTabBar />
    </div>
  );
}
