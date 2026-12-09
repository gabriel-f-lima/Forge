"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { categoryOf, km } from "@/features/demo/data";
import { cn } from "@/lib/utils/cn";
import { setDemoSearchAction, type DemoCandidate } from "./demo-actions";

const when = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

/** Escolha da busca que aparece em /demo: automática (a mais recente com 15+ empresas) ou fixada. */
export function DemoSearchPicker({ pinnedKey, items }: { pinnedKey: string | null; items: DemoCandidate[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const pick = (key: string | null) =>
    start(async () => {
      setError(null);
      const res = await setDemoSearchAction(key);
      if (res.ok) router.refresh();
      else setError(res.error);
    });
  const auto = items.find((i) => i.total >= 15)?.key ?? null;

  return (
    <section aria-labelledby="busca-demo" className="card-3d mt-10 rounded-[24px] p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="busca-demo" className="text-[1.125rem] font-semibold tracking-tight text-ink-50">
            Busca da demonstração
          </h2>
          <p className="mt-2 max-w-3xl text-[0.875rem] leading-relaxed text-ink-400">
            A página <code className="font-mono text-ink-200">/demo</code> que os afiliados divulgam mostra uma busca do cache da prospecção: só o mapa, o raio e os pontos
            (sem nome, telefone ou endereço). Sem escolha, vai a mais recente com pelo menos 15 empresas.
          </p>
        </div>
        <Link href="/demo" target="_blank" rel="noopener noreferrer" className="chip-3d inline-flex h-9 shrink-0 items-center rounded-xl px-3 text-[0.8125rem] text-ink-100">
          Ver a demonstração ↗
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-warn/40 bg-warn/5 px-4 py-3 text-[0.875rem] leading-relaxed text-ink-100">
          O cache ainda não tem buscas de nichos da prospecção. Ele só grava com o <code className="font-mono">PROSPECT_CACHE_SECRET</code> ligado no Worker; até lá, a
          demonstração mostra um exemplo ilustrativo.
        </p>
      ) : (
        <ul className="mt-5 grid gap-2">
          <li className={cn("flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3", pinnedKey === null ? "border-signal/45 bg-signal/[0.06]" : "border-white/10")}>
            <span className="text-[0.875rem] text-ink-100">Automática (a mais recente com 15+ empresas)</span>
            {pinnedKey === null ? (
              <span className="text-[0.75rem] font-medium text-signal">Em uso</span>
            ) : (
              <button type="button" disabled={pending} onClick={() => pick(null)} className="chip-3d h-8 rounded-full px-3 text-[0.75rem] text-ink-100 disabled:opacity-50">
                Usar automática
              </button>
            )}
          </li>
          {items.slice(0, 12).map((i) => {
            const on = i.key === pinnedKey;
            return (
              <li key={i.key} className={cn("flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3", on ? "border-signal/45 bg-signal/[0.06]" : "border-white/10")}>
                <span className="min-w-0 text-[0.875rem] text-ink-100">
                  {categoryOf(i.what)?.label ?? i.what} · raio de {km(i.radius)} · {i.total} empresas ({i.no_site} sem site)
                  <span className="block text-[0.75rem] text-ink-400">
                    Buscada em {when.format(new Date(i.searched_at))}
                    {!pinnedKey && i.key === auto ? " · aparece agora (automática)" : ""}
                  </span>
                </span>
                {on ? (
                  <span className="text-[0.75rem] font-medium text-signal">Fixada</span>
                ) : (
                  <button type="button" disabled={pending} onClick={() => pick(i.key)} className="chip-3d h-8 rounded-full px-3 text-[0.75rem] text-ink-100 disabled:opacity-50">
                    Fixar esta
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[0.8125rem] text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
