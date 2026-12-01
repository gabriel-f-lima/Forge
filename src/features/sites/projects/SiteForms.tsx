"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { NichePicker } from "@/features/prospect/NichePicker";
import { createSiteAction, deleteSiteAction } from "../actions";

export function NewSiteForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [niche, setNiche] = useState("");
  return (
    <form
      className="mt-4 grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        start(async () => {
          const res = await createSiteAction({ name: form.get("name"), niche });
          if (res.ok) router.push(`/editor/${res.id}?gerar=1`);
          else setError(res.error);
        });
      }}
    >
      <div>
        <label htmlFor="novo-site-nome" className="text-[0.8125rem] text-ink-300">
          Nome do estabelecimento
        </label>
        <div className="mt-2 flex items-center gap-2 rounded-full border border-white/15 bg-void/60 p-1.5 pl-5 backdrop-blur-md transition-colors focus-within:border-signal/60">
          <input
            id="novo-site-nome"
            name="name"
            required
            maxLength={120}
            placeholder="Doce Encanto"
            autoComplete="off"
            className="h-11 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-500"
          />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-signal px-5 text-[0.875rem] font-semibold text-void transition-colors hover:bg-signal-bright disabled:opacity-60"
          >
            {pending ? "Criando…" : "Criar site"}
          </button>
        </div>
        <p className="mt-2.5 text-[0.8125rem] text-ink-400">A IA planeja o visual, escreve os textos e cria as fotos em cerca de 1 minuto. Depois é só ajustar.</p>
      </div>
      <NichePicker value={niche} onChange={setNiche} otherId="" name="niche" />
      {error && (
        <p role="alert" className="text-[0.875rem] text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

export function DeleteSiteButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Apagar o site "${name}"? Isso tira o site do ar e não dá para desfazer.`)) return;
        start(async () => {
          const res = await deleteSiteAction(id);
          if (res.ok) router.refresh();
          else window.alert(res.error);
        });
      }}
      className="rounded-full px-2.5 py-1.5 text-[0.75rem] text-ink-500 transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50"
    >
      {pending ? "Apagando…" : "Apagar"}
    </button>
  );
}
