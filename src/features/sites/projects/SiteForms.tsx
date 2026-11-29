"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { prospectCategories, prospectGroups } from "@/features/prospect/config";
import { createSiteAction, deleteSiteAction } from "../actions";

const field =
  "h-11 w-full border border-ink-600 bg-void px-3 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal";

export function NewSiteForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)_auto] md:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        start(async () => {
          const res = await createSiteAction({ name: form.get("name"), niche: form.get("niche") });
          if (res.ok) router.push(`/editor/${res.id}`);
          else setError(res.error);
        });
      }}
    >
      <label className="grid gap-1.5 text-[0.75rem] text-ink-400">
        Nome do estabelecimento
        <input name="name" required maxLength={120} placeholder="Doce Encanto" autoComplete="off" className={field} />
      </label>
      <label className="grid gap-1.5 text-[0.75rem] text-ink-400">
        Nicho
        <select name="niche" defaultValue="" className={field}>
          <option value="">Outro</option>
          {prospectGroups.map((g) => (
            <optgroup key={g} label={g}>
              {prospectCategories
                .filter((c) => c.group === g)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <Button type="submit" disabled={pending} className="h-11">
        {pending ? "Criando…" : "Criar site"}
      </Button>
      {error && (
        <p role="alert" className="text-[0.875rem] text-danger md:col-span-3">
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
