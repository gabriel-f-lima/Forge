"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { NichePicker } from "@/features/prospect/NichePicker";
import { createSiteAction, deleteSiteAction } from "../actions";

const field =
  "h-11 w-full border border-ink-600 bg-void px-3 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal";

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
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <label className="grid gap-1.5 text-[0.75rem] text-ink-400">
          Nome do estabelecimento
          <input name="name" required maxLength={120} placeholder="Doce Encanto" autoComplete="off" className={field} />
        </label>
        <Button type="submit" disabled={pending} className="h-11">
          {pending ? "Criando…" : "Criar site"}
        </Button>
      </div>
      <p className="-mt-2 text-[0.75rem] text-ink-500">A IA planeja o visual, escreve os textos e cria as fotos em cerca de 1 minuto. Depois é só ajustar.</p>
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
      className="text-[0.75rem] text-ink-500 transition-colors hover:text-danger disabled:opacity-50"
    >
      {pending ? "Apagando…" : "Apagar"}
    </button>
  );
}
