import { NotFoundField } from "@/features/system/NotFoundField";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { routes } from "@/config/site";

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <NotFoundField />
      </div>
      <div className="container-forge flex h-(--header-h) items-center">
        <Logo />
      </div>
      <div className="container-forge mt-auto pb-12 md:pb-16">
        <p className="label-sys text-ink-400">erro 404 · rota não encontrada</p>
        <h1 className="font-display mt-4 max-w-2xl text-display-md text-ink-50">Esta parte do sistema ainda não foi construída.</h1>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button href={routes.home} arrow>
            Voltar ao início
          </Button>
          <Button href={routes.explore} variant="secondary">
            Explorar a FORGE
          </Button>
        </div>
      </div>
    </main>
  );
}
