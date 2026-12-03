"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { prospectCategories } from "@/features/prospect/config";
import { NichePicker } from "@/features/prospect/NichePicker";
import { cn } from "@/lib/utils/cn";
import { createSiteAction, deleteSiteAction } from "../actions";
import { StylePicker } from "../StylePicker";
import { styleById, type StyleChoice } from "../styles";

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

/** Passo numerado do formulário: número com relevo à esquerda, linha que liga ao próximo. */
function Step({ n, done, last, children }: { n: number; done: boolean; last?: boolean; children: React.ReactNode }) {
  return (
    <li className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 sm:gap-x-4">
      <span aria-hidden="true" data-done={done || undefined} className="step-3d relative z-[1] size-8 rounded-[10px] text-[0.8125rem]">
        {done ? (
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        ) : (
          n
        )}
      </span>
      {!last && <span aria-hidden="true" className="absolute top-10 bottom-[-1.25rem] left-4 w-px bg-[linear-gradient(180deg,rgb(45_255_133/0.35),rgb(255_255_255/0.06))]" />}
      <div className="min-w-0 pt-1">{children}</div>
    </li>
  );
}

const STEP_TITLE = "text-[0.9375rem] font-medium text-ink-50";

export function NewSiteForm({ draft }: { draft?: NewSiteDraft | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(draft?.name ?? "");
  const [niche, setNiche] = useState(draft?.niche ?? "");
  const [style, setStyle] = useState<StyleChoice>(draft?.style ?? "auto");
  const [notes, setNotes] = useState(draft?.notes ?? "");
  const nicheLabel = prospectCategories.find((c) => c.id === niche)?.label ?? null;
  const styleLabel = style === "auto" ? "A IA escolhe" : style === "livre" ? "Livre" : (styleById(style)?.name ?? "A IA escolhe");
  return (
    <form
      className="mt-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await createSiteAction({ name, niche, lead: draft?.lead ?? null });
          if (res.ok) router.push(editorStartPath(res.id, style, notes));
          else setError(res.error);
        });
      }}
    >
      <ol className="grid gap-5">
        <Step n={1} done={!!name.trim()}>
          <label htmlFor="novo-site-nome" className={STEP_TITLE}>
            Nome do estabelecimento
          </label>
          <div className="well-3d mt-2.5 flex items-center gap-3 rounded-2xl px-4">
            <input
              id="novo-site-nome"
              name="name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Doce Encanto"
              autoComplete="off"
              className="h-12 min-w-0 flex-1 bg-transparent text-[1rem] text-ink-50 outline-none placeholder:text-ink-500"
            />
          </div>
        </Step>
        <Step n={2} done={!!niche}>
          <NichePicker value={niche} onChange={setNiche} otherId="" name="niche" legendClassName={STEP_TITLE} />
        </Step>
        <Step n={3} done={!!niche || style !== "auto"}>
          <StylePicker niche={niche || null} value={style} onChange={setStyle} legendClassName={STEP_TITLE} />
        </Step>
        <Step n={4} done={!!notes.trim()} last>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="novo-site-notas" className={STEP_TITLE}>
              Como você quer o site? <span className="text-[0.8125rem] font-normal text-ink-400">(opcional)</span>
            </label>
            <span aria-hidden="true" className="text-[0.6875rem] text-ink-500 tabular-nums">
              {notes.length}/500
            </span>
          </div>
          <textarea
            id="novo-site-notas"
            value={notes}
            onChange={(e) => setNotes(e.target.value.slice(0, 500))}
            rows={3}
            placeholder="Ex.: clima de cantina italiana, tons escuros e dourados, foco em reservas para casais"
            className="well-3d mt-2.5 block w-full resize-y rounded-2xl px-4 py-3 text-[0.875rem] text-ink-50 outline-none placeholder:text-ink-500"
          />
        </Step>
      </ol>

      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-black/35 p-4 shadow-[inset_0_1px_3px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.04)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-[0.8125rem]">
            <span className={cn("max-w-full truncate rounded-full px-2.5 py-1", name.trim() ? "bg-signal/12 text-ink-50" : "bg-white/[0.04] text-ink-500")}>{name.trim() || "Sem nome"}</span>
            <span className={cn("rounded-full px-2.5 py-1", nicheLabel ? "bg-signal/12 text-ink-50" : "bg-white/[0.04] text-ink-500")}>{nicheLabel ?? "Nicho livre"}</span>
            <span className="rounded-full bg-signal/12 px-2.5 py-1 text-ink-50">{styleLabel}</span>
          </p>
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink-400">A IA planeja o visual, escreve os textos e cria as fotos em cerca de 1 minuto. Depois é só ajustar.</p>
        </div>
        <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full shrink-0 justify-center sm:w-auto")}>
          <span>{pending ? "Criando…" : "Criar site"}</span>
          <SlideArrow className="[&_svg]:size-[15px]" />
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[0.875rem] text-danger">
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
