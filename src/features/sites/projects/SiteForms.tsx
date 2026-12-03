"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { NichePicker } from "@/features/prospect/NichePicker";
import { createSiteAction, deleteSiteAction } from "../actions";
import { StylePicker } from "../StylePicker";
import type { StyleChoice } from "../styles";

/** Valores que chegam prontos (do Agente, pelo link): a pessoa confere e cria. */
export interface NewSiteDraft {
  name: string;
  niche: string;
  style: StyleChoice;
  notes: string;
  /** Cartão do Funil que vai receber o site (veio da dica "Chegue com o site pronto"). */
  lead?: string | null;
}

/** Endereço do editor que já começa a gerar (com o estilo e as notas, se houver). */
export function editorStartPath(id: string, style: StyleChoice, notes: string) {
  const q = new URLSearchParams({ gerar: "1" });
  if (style !== "auto") q.set("estilo", style);
  if (notes.trim()) q.set("notas", notes.trim().slice(0, 500));
  return `/editor/${id}?${q}`;
}

export function NewSiteForm({ draft }: { draft?: NewSiteDraft | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [niche, setNiche] = useState(draft?.niche ?? "");
  const [style, setStyle] = useState<StyleChoice>(draft?.style ?? "auto");
  const [notes, setNotes] = useState(draft?.notes ?? "");
  return (
    <form
      className="mt-4 grid grid-cols-1 gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        start(async () => {
          const res = await createSiteAction({ name: form.get("name"), niche, lead: draft?.lead ?? null });
          if (res.ok) router.push(editorStartPath(res.id, style, notes));
          else setError(res.error);
        });
      }}
    >
      <div>
        <label
          htmlFor="novo-site-nome"
          className="text-[0.8125rem] text-ink-300"
        >
          Nome do estabelecimento
        </label>
        <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/15 bg-void/60 p-1.5 pl-5 backdrop-blur-md transition-colors focus-within:border-signal/60">
          <input
            id="novo-site-nome"
            name="name"
            required
            maxLength={120}
            defaultValue={draft?.name}
            placeholder="Doce Encanto"
            autoComplete="off"
            className="h-11 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-500"
          />
          <button
            type="submit"
            disabled={pending}
            className="btn-forge h-11 shrink-0 px-5 text-[0.875rem] [--cut:8px]"
          >
            {pending ? "Criando…" : "Criar site"}
          </button>
        </div>
        <p className="mt-2.5 text-[0.8125rem] text-ink-400">
          A IA planeja o visual, escreve os textos e cria as fotos em cerca de 1
          minuto. Depois é só ajustar.
        </p>
      </div>
      <NichePicker value={niche} onChange={setNiche} otherId="" name="niche" />
      <StylePicker niche={niche || null} value={style} onChange={setStyle} />
      <details className="group/notas" open={!!draft?.notes || undefined}>
        <summary className="cursor-pointer list-none text-[0.8125rem] text-ink-300 transition-colors hover:text-ink-50 [&::-webkit-details-marker]:hidden">
          <span className="text-signal">+</span> Como você quer o site?{" "}
          <span className="text-ink-500">(opcional)</span>
        </summary>
        <label htmlFor="novo-site-notas" className="sr-only">
          Como você quer o site?
        </label>
        <textarea
          id="novo-site-notas"
          value={notes}
          onChange={(e) => setNotes(e.target.value.slice(0, 500))}
          rows={3}
          placeholder="Ex.: clima de cantina italiana, tons escuros e dourados, foco em reservas para casais"
          className="mt-2 w-full rounded-2xl border border-white/12 bg-void/60 px-4 py-3 text-[0.875rem] text-ink-50 outline-none placeholder:text-ink-500 focus:border-signal/60"
        />
      </details>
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
        if (
          !window.confirm(
            `Apagar o site "${name}"? Isso tira o site do ar e não dá para desfazer.`,
          )
        )
          return;
        start(async () => {
          const res = await deleteSiteAction(id);
          if (res.ok) router.refresh();
          else window.alert(res.error);
        });
      }}
      className="rounded-full px-2.5 py-1.5 text-[0.75rem] text-ink-400 transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50"
    >
      {pending ? "Apagando…" : "Apagar"}
    </button>
  );
}
