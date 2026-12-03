"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { fieldClass } from "@/features/platform/ui";
import { saveProfileAction } from "./actions";
import { Notice } from "./ui";

/** Nome de exibição: aparece no painel, no menu e no Agente. O e-mail nunca entra no lugar. */
export function ProfileForm({ initial }: { initial: string | null }) {
  const [name, setName] = useState(initial ?? "");
  const [saved, setSaved] = useState(initial ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const clean = name.trim().replace(/\s+/g, " ");
  const first = clean.split(" ")[0];
  const initialLetter = (clean.charAt(0) || "?").toLocaleUpperCase("pt-BR");

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveProfileAction(name);
          if (r.ok) {
            setSaved(r.name ?? "");
            setName(r.name ?? "");
          }
          setMsg(r.ok ? { ok: true, text: r.message ?? "Salvo." } : { ok: false, text: r.error });
        });
      }}
    >
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-signal to-signal-dim text-[1.375rem] font-bold text-void">
          {initialLetter}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[1.0625rem] font-semibold text-ink-50">{clean || "Sem nome de exibição"}</p>
          <p className="text-[0.8125rem] text-ink-400">{clean ? `No painel: “Olá, ${first}”` : "No painel: “Olá!”"}</p>
        </div>
      </div>
      <div className="grid gap-2">
        <label htmlFor="nome-exibicao" className="text-[0.875rem] font-medium text-ink-100">
          Nome de exibição
        </label>
        <input
          id="nome-exibicao"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          autoComplete="name"
          placeholder="Como você quer ser chamado"
          aria-describedby="nome-ajuda"
          className={fieldClass}
        />
        <p id="nome-ajuda" className="text-[0.8125rem] leading-relaxed text-ink-400">
          De 2 a 60 letras. Seu e-mail nunca aparece no lugar do nome: ele serve só para entrar e receber os códigos.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || clean === saved} className={buttonClass("primary", "sm")}>
          {pending ? "Salvando…" : "Salvar nome"}
        </button>
        {saved && (
          <button type="button" disabled={pending} onClick={() => setName("")} className="text-[0.8125rem] text-ink-300 underline underline-offset-2 hover:text-ink-50">
            Apagar nome
          </button>
        )}
      </div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
    </form>
  );
}
