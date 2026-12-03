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
                "row-3d grid w-full min-w-0 gap-1.5 rounded-[20px] p-4 text-left",
              )}
            >
              <span className="font-headline text-[1.0625rem] leading-tight text-ink-50">{r.title}</span>
              <span className="text-[0.8125rem] leading-snug text-ink-400">{r.summary}</span>
              <span className="mt-1 flex flex-wrap gap-1.5">
                {r.tags.map((t) => (
                  <span key={t} className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[0.6875rem] text-ink-300">
                    {t}
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <section aria-labelledby="receita-titulo" className="card-3d grid min-w-0 content-start gap-5 rounded-[26px] p-5 md:p-7">
        <header>
          <h2 id="receita-titulo" className="font-headline text-[clamp(1.6rem,3vw,2.25rem)] text-ink-50">
            {recipe.title}
          </h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-300">{recipe.summary}</p>
        </header>

        <ol className="grid gap-2.5">
          {recipe.steps.map((s, i) => (
            <li key={s} className="flex gap-3 text-[0.875rem] leading-relaxed text-ink-200">
              <span className="step-3d size-7 shrink-0 rounded-full text-[0.75rem]">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>

        {recipe.env && (
          <p className="row-3d rounded-2xl px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-400">
            Variáveis de ambiente:{" "}
            {recipe.env.map((e, i) => (
              <span key={e}>
                {i > 0 && ", "}
                <code className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.75rem] text-ink-100">{e}</code>
              </span>
            ))}
            . Nunca coloque chaves no código nem em variáveis NEXT_PUBLIC_.
          </p>
        )}

        <div className="doc-box min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
            <div role="tablist" aria-label="Arquivos da receita" className="flex min-w-0 flex-wrap gap-1">
              {recipe.files.map((x, i) => (
                <button
                  key={x.name}
                  type="button"
                  role="tab"
                  aria-selected={x === f}
                  onClick={() => setFile(i)}
                  data-on={x === f || undefined}
                  className={cn("h-7 rounded-full px-3 font-mono text-[0.6875rem] transition-colors", x === f ? "chip-3d text-ink-50" : "border border-transparent text-ink-400 hover:text-ink-100")}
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

        <p className="rounded-2xl border border-signal/20 bg-signal/[0.05] px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-300">
          <span className="font-medium text-ink-100">Garantia: </span>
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
