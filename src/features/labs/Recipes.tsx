"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { cn } from "@/lib/utils/cn";
import { RECIPES } from "./recipes";

/** Receitas de integração: lista à esquerda, passos e código da escolhida à direita. */
export function Recipes() {
  const [active, setActive] = useState(RECIPES[0].id);
  const [file, setFile] = useState(0);
  const recipe = RECIPES.find((r) => r.id === active) ?? RECIPES[0];
  const f = recipe.files[Math.min(file, recipe.files.length - 1)];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-8">
      <ul className="grid min-w-0 content-start gap-2" aria-label="Receitas">
        {RECIPES.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              aria-current={r.id === active ? "true" : undefined}
              onClick={() => {
                setActive(r.id);
                setFile(0);
              }}
              className={cn(
                "grid w-full min-w-0 gap-1.5 rounded-2xl border p-4 text-left transition-colors",
                r.id === active ? "border-signal/40 bg-signal/[0.06]" : "border-white/[0.07] bg-white/[0.02] hover:border-white/15",
              )}
            >
              <span className="text-[0.9375rem] font-semibold text-ink-50">{r.title}</span>
              <span className="text-[0.8125rem] leading-snug text-ink-400">{r.summary}</span>
              <span className="mt-1 flex flex-wrap gap-1.5">
                {r.tags.map((t) => (
                  <span key={t} className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.6875rem] text-ink-300">
                    {t}
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <section aria-labelledby="receita-titulo" className="grid min-w-0 content-start gap-5">
        <header>
          <h2 id="receita-titulo" className="font-headline text-[clamp(1.6rem,3vw,2.25rem)] text-ink-50">
            {recipe.title}
          </h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-300">{recipe.summary}</p>
        </header>

        <ol className="grid gap-2">
          {recipe.steps.map((s, i) => (
            <li key={s} className="flex gap-3 text-[0.875rem] leading-relaxed text-ink-200">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-signal/12 text-[0.75rem] font-semibold text-signal">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>

        {recipe.env && (
          <p className="text-[0.8125rem] text-ink-400">
            Variáveis de ambiente:{" "}
            {recipe.env.map((e, i) => (
              <span key={e}>
                {i > 0 && ", "}
                <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.75rem] text-ink-100">{e}</code>
              </span>
            ))}
            . Nunca coloque chaves no código nem em variáveis NEXT_PUBLIC_.
          </p>
        )}

        <div className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-void/70">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
            <div role="tablist" aria-label="Arquivos da receita" className="flex min-w-0 flex-wrap gap-1">
              {recipe.files.map((x, i) => (
                <button
                  key={x.name}
                  type="button"
                  role="tab"
                  aria-selected={x === f}
                  onClick={() => setFile(i)}
                  className={cn("rounded-full px-3 py-1 font-mono text-[0.6875rem] transition-colors", x === f ? "bg-white/[0.09] text-ink-50" : "text-ink-400 hover:text-ink-100")}
                >
                  {x.name}
                </button>
              ))}
            </div>
            <CopyButton value={f.code} label="Copiar" />
          </div>
          <pre className="max-h-[28rem] overflow-auto p-4 font-mono text-[0.75rem] leading-relaxed text-ink-200">
            <code>{f.code}</code>
          </pre>
          {f.tested && (
            <p className="flex items-center gap-2 border-t border-white/[0.06] px-4 py-2 text-[0.75rem] text-signal">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" />
              Este arquivo roda nos testes da FORGE exatamente como está.
            </p>
          )}
        </div>

        <p className="text-[0.8125rem] leading-relaxed text-ink-400">
          <span className="font-medium text-ink-200">Garantia: </span>
          {recipe.proof}
          {recipe.doc && (
            <>
              {" "}
              <Link href={`/biblioteca/${recipe.doc.slug}`} className="text-signal underline-offset-2 hover:underline">
                Guia completo: {recipe.doc.title}
              </Link>
            </>
          )}
        </p>
      </section>
    </div>
  );
}
