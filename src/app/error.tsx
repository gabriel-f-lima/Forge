"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Logo } from "@/components/ui/Logo";

/** Erro inesperado numa página: mensagem simples, tentar de novo ou voltar ao início (sem detalhes técnicos na tela). */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[pagina] erro inesperado", error.digest ?? "");
  }, [error]);

  return (
    <main className="flex min-h-svh flex-col bg-void">
      <div className="container-forge flex h-(--header-h) items-center">
        <Logo />
      </div>
      <div className="container-forge mt-auto pb-12 md:pb-16">
        <p className="label-sys text-ink-400">erro · algo saiu do esperado</p>
        <h1 className="font-display mt-4 max-w-2xl text-display-md text-ink-50">Não foi possível abrir esta página agora.</h1>
        <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-ink-300">
          Tente de novo em instantes. Se continuar, fale com a gente em contato@forgebuild.com.br
          {error.digest ? ` e informe o código ${error.digest}` : ""}.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="h-11 bg-signal px-5 text-sm font-semibold text-void hover:bg-signal-bright">
            Tentar de novo
          </button>
          <Link href="/" className="inline-flex h-11 items-center justify-center border border-ink-600 px-5 text-sm text-ink-50 hover:border-ink-400">
            Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  );
}
