"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { siteConfig } from "@/config/site";
import { CopyButton } from "@/features/affiliates/CopyButton";
import { fieldClass } from "@/features/platform/ui";
import { Notice } from "@/features/settings/ui";
import { nicheInfo } from "@/features/sites/templates";
import { cn } from "@/lib/utils/cn";
import { saveShowcaseAction, slugFreeAction } from "./actions";
import { formatPhone, SHOWCASE_SLUG, showcasePath, suggestSlug, type ShowcaseConfig } from "./types";

const host = siteConfig.url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Configurar a vitrine: ligar, endereço, apresentação, contato e quais sites aparecem. */
export function ShowcaseForm({ initial, profileName }: { initial: ShowcaseConfig; profileName: string | null }) {
  const [cfg, setCfg] = useState(initial);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [name, setName] = useState(initial.name ?? profileName ?? "");
  const [slug, setSlug] = useState(initial.slug ?? suggestSlug(initial.name ?? profileName ?? ""));
  const [bio, setBio] = useState(initial.bio ?? "");
  const [city, setCity] = useState(initial.city ?? "");
  const [phone, setPhone] = useState(initial.whatsapp ? formatPhone(initial.whatsapp) : "");
  const [hidden, setHidden] = useState<string[]>(initial.hidden);
  const [free, setFree] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const slugTouched = useRef(!!initial.slug);

  // confere se o endereço está livre (com uma pausa enquanto digita)
  const valid = SHOWCASE_SLUG.test(slug) && !slug.includes("--");
  useEffect(() => {
    if (!valid || slug === cfg.slug) return;
    let alive = true;
    const t = setTimeout(async () => {
      const r = await slugFreeAction(slug);
      if (alive) setFree(r);
    }, 450);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [slug, valid, cfg.slug]);
  const slugState = !slug ? null : !valid ? "invalid" : slug === cfg.slug ? "mine" : free === null ? "checking" : free ? "free" : "taken";

  const shown = cfg.sites.filter((s) => !hidden.includes(s.id));
  const url = `${siteConfig.url.replace(/\/$/, "")}${showcasePath(cfg.slug ?? slug)}`;
  const live = cfg.enabled && !!cfg.slug;

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveShowcaseAction({ enabled, slug, name, bio, city, whatsapp: phone, hidden });
          if (r.ok) {
            setCfg(r.config);
            setEnabled(r.config.enabled);
            setHidden(r.config.hidden);
            if (r.config.slug) setSlug(r.config.slug);
          }
          setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
        });
      }}
    >
      {live && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-signal/30 bg-signal/[0.06] p-4">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-signal shadow-[0_0_10px_rgb(45_255_133/0.8)]" />
          <p className="min-w-0 flex-1 truncate font-mono text-[0.8125rem] text-ink-100">
            {host}
            {showcasePath(cfg.slug!)}
          </p>
          <div className="flex gap-2">
            <CopyButton value={url} label="Copiar link" />
            <Link href={showcasePath(cfg.slug!)} target="_blank" className={buttonClass("secondary", "sm")}>
              Ver vitrine ↗
            </Link>
          </div>
        </div>
      )}

      <Toggle
        checked={enabled}
        onChange={setEnabled}
        label="Vitrine no ar"
        description="Desligada, a página não existe para ninguém. Ligada, qualquer pessoa com o link vê os sites que você marcar abaixo."
      />

      <div className="grid gap-5 md:grid-cols-2">
        <div className="grid gap-2">
          <label htmlFor="vitrine-nome" className="text-[0.875rem] font-medium text-ink-100">
            Nome na vitrine
          </label>
          <input
            id="vitrine-nome"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched.current) setSlug(suggestSlug(e.target.value));
            }}
            maxLength={60}
            autoComplete="name"
            placeholder="Seu nome ou o do seu estúdio"
            className={fieldClass}
          />
          <p className="text-[0.75rem] text-ink-400">É o mesmo nome de exibição do Perfil.</p>
        </div>
        <div className="grid gap-2">
          <label htmlFor="vitrine-endereco" className="text-[0.875rem] font-medium text-ink-100">
            Endereço
          </label>
          <div className="flex min-w-0 items-center overflow-hidden rounded-xl border border-white/12 bg-void/60 focus-within:border-signal/60">
            <span className="shrink-0 border-r border-white/10 px-3 py-2.5 text-[0.8125rem] text-ink-400 select-none">/vitrine/</span>
            <input
              id="vitrine-endereco"
              value={slug}
              onChange={(e) => {
                slugTouched.current = true;
                setFree(null);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 32));
              }}
              maxLength={32}
              autoComplete="off"
              spellCheck={false}
              placeholder="seu-nome"
              aria-describedby="vitrine-endereco-estado"
              className="h-11 min-w-0 flex-1 bg-transparent px-3 font-mono text-[0.875rem] text-ink-50 outline-none placeholder:text-ink-500"
            />
          </div>
          <p
            id="vitrine-endereco-estado"
            aria-live="polite"
            className={cn("text-[0.75rem]", slugState === "taken" || slugState === "invalid" ? "text-danger" : slugState === "free" ? "text-signal" : "text-ink-400")}
          >
            {slugState === "invalid"
              ? "Use de 3 a 32 letras minúsculas, números e hífen."
              : slugState === "taken"
                ? "Esse endereço já é de outra pessoa."
                : slugState === "free"
                  ? "Endereço livre."
                  : slugState === "checking"
                    ? "Conferindo…"
                    : slugState === "mine"
                      ? "É o seu endereço atual."
                      : "Letras minúsculas, números e hífen."}
          </p>
        </div>
      </div>

      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="vitrine-bio" className="text-[0.875rem] font-medium text-ink-100">
            Apresentação <span className="font-normal text-ink-400">(opcional)</span>
          </label>
          <span className={cn("text-[0.75rem] tabular-nums", bio.length > 260 ? "text-warn" : "text-ink-500")}>{bio.length}/280</span>
        </div>
        <textarea
          id="vitrine-bio"
          value={bio}
          onChange={(e) => setBio(e.target.value.slice(0, 280))}
          rows={3}
          placeholder="Ex.: Faço sites rápidos para restaurantes e salões de Campinas. Entrego em uma semana, com WhatsApp e Google."
          className={cn(fieldClass, "h-auto py-3")}
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="grid gap-2">
          <label htmlFor="vitrine-cidade" className="text-[0.875rem] font-medium text-ink-100">
            Cidade <span className="font-normal text-ink-400">(opcional)</span>
          </label>
          <input id="vitrine-cidade" value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} autoComplete="address-level2" placeholder="Campinas, SP" className={fieldClass} />
        </div>
        <div className="grid gap-2">
          <label htmlFor="vitrine-whatsapp" className="text-[0.875rem] font-medium text-ink-100">
            WhatsApp para contato <span className="font-normal text-ink-400">(opcional)</span>
          </label>
          <input
            id="vitrine-whatsapp"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            maxLength={20}
            autoComplete="tel-national"
            placeholder="(19) 99999-0000"
            className={fieldClass}
          />
          <p className="text-[0.75rem] text-ink-400">Aparece num botão “Falar no WhatsApp”. Deixe vazio para não mostrar.</p>
        </div>
      </div>

      <fieldset className="grid gap-3">
        <legend className="text-[0.875rem] font-medium text-ink-100">
          Sites na vitrine <span className="font-normal text-ink-400">· {shown.length} de {cfg.sites.length}</span>
        </legend>
        {cfg.sites.length ? (
          <ul className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06]">
            {cfg.sites.map((s) => {
              const on = !hidden.includes(s.id);
              return (
                <li key={s.id} className="bg-[#0d110f] px-4 py-3">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => setHidden((h) => (on ? [...h, s.id] : h.filter((x) => x !== s.id)))}
                      className="size-4 shrink-0 accent-[rgb(45_255_133)]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9375rem] text-ink-50">{s.name}</span>
                      <span className="block truncate text-[0.75rem] text-ink-400">
                        {nicheInfo(s.niche).label} · /sites/{s.slug}
                      </span>
                    </span>
                    <span className={cn("shrink-0 text-[0.75rem]", on ? "text-signal" : "text-ink-500")}>{on ? "Aparece" : "Escondido"}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/12 px-4 py-5 text-[0.875rem] text-ink-300">
            Nenhum site no ar ainda. Publique um site em{" "}
            <Link href="/projetos" className="text-signal underline underline-offset-2">
              Projetos
            </Link>{" "}
            e ele aparece aqui para você escolher. Rascunhos nunca entram na vitrine.
          </p>
        )}
      </fieldset>

      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || slugState === "taken" || slugState === "invalid"} className={buttonClass("primary", "md")}>
          {pending ? "Salvando…" : "Salvar vitrine"}
        </button>
        <p className="text-[0.75rem] text-ink-400">Seu e-mail nunca aparece na vitrine.</p>
      </div>
    </form>
  );
}
