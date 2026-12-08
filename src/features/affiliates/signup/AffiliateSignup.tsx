"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { downloadQrPng, QrCode } from "@/components/ui/QrCode";
import { legalRoutes } from "@/config/legal";
import { cn } from "@/lib/utils/cn";
import { maskCpf, maskEmail, maskPhone, maskUrl, maskUuid } from "@/lib/utils/masks";
import { checkAffiliateCodeAction, registerAffiliateAction, type CodeStatus } from "../actions";
import {
  AFFILIATE_CONFIRMATIONS,
  codeSuggestions,
  normalizePhone,
  normalizePix,
  PIX_TYPES,
  profileToUrl,
  RESERVED_CODES,
  refLink,
  SOCIAL_NETWORKS,
  validEmail,
  validFullName,
  type PixType,
  type SocialNetwork,
} from "../config";
import { CopyButton } from "../CopyButton";
import { FieldIcon, NetworkIcon } from "./icons";
import { SignupPanel, SignupStrip, type CardData } from "./SignupPanel";

type Step = 1 | 2 | 3 | 4 | 5;
type Status = "idle" | "checking" | CodeStatus;

const STEPS = ["Link", "Pagamento", "Divulgação", "Revisão"] as const;
const FIELD_STEP: Record<string, Step> = { code: 1, name: 2, pix: 2, social: 3, phone: 3, email: 3 };
const PIX_MASK: Record<PixType, (v: string) => string> = { cpf: maskCpf, phone: maskPhone, email: maskEmail, random: maskUuid };

const STATUS_TEXT: Record<Status, string> = {
  idle: "De 3 a 24 caracteres: letras minúsculas, números e hífen.",
  checking: "Conferindo…",
  free: "Livre. Se cadastrar agora, esse link é seu.",
  taken: "Esse já está em uso. Tente uma das sugestões.",
  reserved: "Esse é reservado pela FORGE. Escolha outro.",
  invalid: "Use só letras minúsculas, números e hífen, sem começar ou terminar com hífen.",
  limited: "Muitas consultas seguidas. Espere alguns minutos e tente de novo.",
  error: "Não deu para conferir agora. Tente de novo em instantes.",
};

const TITLES: Record<Exclude<Step, 5>, [string, string]> = {
  1: ["Escolha o seu link.", "É por ele que as indicações chegam até você."],
  2: ["Quem recebe o PIX.", "Estes dados servem só para pagar você."],
  3: ["Onde você divulga.", "Sua rede principal e como falar com você."],
  4: ["Confira e aceite.", "Toque em “Alterar” para corrigir qualquer item."],
};

function localStatus(code: string): Status | "ok" {
  if (code.length < 3) return "idle";
  if (!/^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(code) || code.includes("--")) return "invalid";
  if ((RESERVED_CODES as readonly string[]).includes(code)) return "reserved";
  return "ok";
}

// rascunho no navegador: só tópico, rede e perfil (nome e PIX nunca)
const draftKey = (userId: string) => `forge:afiliado:${userId}`;
const readDraft = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const subscribeStorage = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

/** Espaço entre o título e os campos de cada etapa; aperta em telas baixas (notebook com zoom). */
const STEP_BLOCK = "mt-7 grid gap-5 lg:short:mt-4 lg:short:gap-3.5 lg:shorter:mt-3 lg:shorter:gap-2.5";

const inputCls = "h-10 lg:short:h-9 min-w-0 flex-1 bg-transparent px-2 text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-500";

function Field({
  id,
  label,
  hint,
  icon,
  error,
  invalid = Boolean(error),
  ok,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  error?: string | null;
  invalid?: boolean;
  ok?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2 lg:short:gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.8125rem] font-medium text-ink-100">
          {label}
        </label>
        {hint && <span className="text-right text-[0.6875rem] text-ink-400">{hint}</span>}
      </div>
      <div
        className={cn(
          "flex items-center gap-1 rounded-2xl border bg-void/70 p-1.5 transition-colors lg:short:p-1",
          !invalid && "field-sweep",
          invalid ? "border-danger/60" : ok ? "border-signal/35" : "border-white/12 focus-within:border-white/20",
        )}
      >
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl lg:short:size-9 bg-gradient-to-b from-signal/25 to-signal/5 text-signal ring-1 ring-signal/30">
          {icon}
        </span>
        {children}
        {ok && (
          <span aria-hidden="true" className="mr-2 grid size-5 shrink-0 place-items-center rounded-full bg-signal/15 text-[0.6875rem] text-signal">
            ✓
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-erro`} className="text-[0.75rem] leading-snug text-[#ff8f8f]">
          {error}
        </p>
      )}
    </div>
  );
}

/** Grupo de opções com rádios de verdade (setas do teclado funcionam). */
function Choice<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
  icon,
  cols,
}: {
  name: string;
  label: string;
  value: T;
  options: readonly { id: T; label: string }[];
  onChange: (v: T) => void;
  icon?: (id: T) => React.ReactNode;
  cols: string;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-[0.8125rem] font-medium text-ink-100 lg:short:mb-1.5">{label}</legend>
      <div className={cn("grid gap-2", cols)}>
        {options.map((o) => (
          <label
            key={o.id}
            className="flex min-w-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-2.5 py-2.5 text-[0.8125rem] text-ink-300 lg:short:py-2 transition-colors hover:border-white/20 hover:text-ink-100 has-[:checked]:border-signal/60 has-[:checked]:bg-signal/10 has-[:checked]:text-ink-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal"
          >
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
            {icon?.(o.id)}
            <span className="truncate">{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Trilho das 4 etapas: as já feitas viram botão para voltar. */
function Rail({ step, reached, go }: { step: Step; reached: number; go: (s: Step) => void }) {
  const current = Math.min(step, 4);
  return (
    <ol aria-label={step === 5 ? "Cadastro concluído" : `Etapa ${current} de 4`} className="flex items-center gap-2 font-mono text-[0.625rem] tracking-[0.12em] uppercase sm:gap-3 sm:text-[0.6875rem]">
      {STEPS.map((label, i) => {
        const n = (i + 1) as Step;
        const done = step > n;
        const active = step === n;
        const canGo = n <= reached && step !== 5 && !active;
        const dot = (
          <>
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full border text-[0.6875rem] transition-colors",
                done ? "border-signal bg-signal text-void" : active ? "border-signal/70 text-signal shadow-[0_0_16px_-2px_rgb(45_255_133/0.6)]" : "border-white/15",
              )}
            >
              {done ? "✓" : n}
            </span>
            <span className={cn(active ? "inline" : "hidden sm:inline")}>{label}</span>
          </>
        );
        return (
          <li key={label} className={cn("flex min-w-0 items-center gap-2", active || done ? "text-ink-100" : "text-ink-400", i < 3 && "flex-1")}>
            {canGo ? (
              <button type="button" onClick={() => go(n)} className="flex items-center gap-2 rounded-full tracking-[inherit] uppercase hover:text-signal" aria-label={`Voltar para a etapa ${n}: ${label}`}>
                {dot}
              </button>
            ) : (
              <span className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
                {dot}
              </span>
            )}
            {i < 3 && (
              <span aria-hidden="true" className="relative h-px min-w-3 flex-1 overflow-hidden bg-white/10">
                <span className="absolute inset-y-0 left-0 bg-gradient-to-r from-signal/40 to-signal transition-[width] duration-700 ease-out" style={{ width: step > n ? "100%" : "0%" }} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function NextButton({ ready, reason, children, onClick, pending }: { ready: boolean; reason: string; children: React.ReactNode; onClick: () => void; pending?: boolean }) {
  return (
    <div className="grid gap-2">
      <button type="button" disabled={!ready || pending} onClick={onClick} className={cn(buttonClass("primary", "lg"), "w-full justify-center lg:short:h-12 lg:shorter:h-11")} aria-describedby={!ready ? "falta" : undefined}>
        <span>{children}</span>
        {!pending && <SlideArrow />}
      </button>
      {!ready && (
        <p id="falta" className="text-center text-[0.75rem] text-ink-400 lg:shorter:-mt-1">
          {reason}
        </p>
      )}
    </div>
  );
}

export function AffiliateSignup({ userId, email: initialEmail, name: accountName, base }: { userId: string; email: string; name: string; base: string }) {
  const host = useMemo(() => new URL(base).host, [base]);
  const [step, setStep] = useState<Step>(1);
  const [reached, setReached] = useState(1);
  const [code, setCode] = useState("");
  const [check, setCheck] = useState<{ code: string; status: CodeStatus } | null>(null);
  const [name, setName] = useState("");
  const [pixType, setPixType] = useState<PixType>("cpf");
  const [pix, setPix] = useState("");
  const [network, setNetwork] = useState<SocialNetwork>("instagram");
  const [profile, setProfile] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [checked, setChecked] = useState<string[]>([]);
  const [blurred, setBlurred] = useState<string[]>([]);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [burst, setBurst] = useState(0);
  const [typed, setTyped] = useState(false);
  const [pending, start] = useTransition();
  const latest = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const qrBox = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // ── tópico: formato no navegador, disponibilidade no banco (com pausa entre letras) ──
  const local = localStatus(code);
  useEffect(() => {
    if (local !== "ok" || check?.code === code) return;
    const id = setTimeout(() => {
      checkAffiliateCodeAction(code).then((status) => {
        if (latest.current === code) setCheck({ code, status });
      });
    }, 420);
    return () => clearTimeout(id);
  }, [code, local, check]);
  const status: Status = local !== "ok" ? local : check?.code === code ? check.status : "checking";
  const suggestions = useMemo(() => codeSuggestions(accountName, initialEmail), [accountName, initialEmail]);

  // ── rascunho ──
  const key = draftKey(userId);
  const draftRaw = useSyncExternalStore(subscribeStorage, () => readDraft(key), () => null);
  const draft = useMemo(() => {
    try {
      const d = draftRaw ? JSON.parse(draftRaw) : null;
      return d && typeof d.code === "string" && d.code ? (d as { code: string; network?: SocialNetwork; profile?: string }) : null;
    } catch {
      return null;
    }
  }, [draftRaw]);
  useEffect(() => {
    if (step === 5 || (!code && !profile)) return;
    try {
      window.localStorage.setItem(key, JSON.stringify({ code, network, profile }));
    } catch {
      // armazenamento bloqueado: segue sem rascunho
    }
  }, [key, code, network, profile, step]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [step]);

  // ── validação ──
  const profileUrl = profileToUrl(network, profile);
  const v = {
    code: status === "free",
    name: validFullName(name),
    pix: Boolean(normalizePix(pixType, pix)),
    social: Boolean(profileUrl),
    phone: Boolean(normalizePhone(phone)),
    email: validEmail(email.trim().toLowerCase()),
    confirmations: AFFILIATE_CONFIRMATIONS.every((c) => checked.includes(c.id)),
  };
  const missing = (pairs: [boolean, string][]) => {
    const list = pairs.filter(([ok]) => !ok).map(([, t]) => t);
    return list.length ? `Falta: ${list.join(", ")}.` : "";
  };
  const fieldError = (id: string, ok: boolean, value: string, text: string) =>
    error?.field === id ? error.text : blurred.includes(id) && value.trim() && !ok ? text : null;
  const blur = (id: string) => () => setBlurred((b) => (b.includes(id) ? b : [...b, id]));

  const go = (s: Step) => {
    setError(null);
    setStep(s);
    setReached((r) => Math.max(r, s));
  };

  const net = SOCIAL_NETWORKS.find((s) => s.id === network)!;
  const pixInfo = PIX_TYPES.find((p) => p.id === pixType)!;
  const link = refLink(base, code || "seutopico");
  const card: CardData = { code, codeOk: v.code || step === 5, name, network, profileUrl, link, host, live: step === 5 };

  const submit = () =>
    start(async () => {
      setError(null);
      const res = await registerAffiliateAction({ code, name, phone, email, pixType, pix, network, social: profileUrl ?? "", confirmations: checked });
      if (!res.ok) {
        setError({ text: res.error, field: res.field });
        if (res.field === "code") setCheck({ code, status: "taken" });
        const back = res.field ? FIELD_STEP[res.field] : undefined;
        if (back) setStep(back);
        return;
      }
      try {
        window.localStorage.removeItem(key);
      } catch {
        // nada a apagar
      }
      setStep(5);
      setBurst((b) => b + 1);
    });

  const title = step === 5 ? null : TITLES[step];

  return (
    <div className="mx-auto grid min-h-svh max-w-[1520px] grid-cols-1 gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-4 lg:p-5 lg:short:gap-3 lg:short:p-3">
      <section className="relative flex min-w-0 flex-col overflow-hidden rounded-[34px] border border-white/[0.08] bg-[linear-gradient(180deg,#0f1411,#070908)] px-5 py-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_40px_100px_-50px_rgb(0_0_0/0.9)] sm:px-10 sm:py-7 lg:px-12 lg:py-9 xl:px-14 lg:midh:py-7 lg:short:py-5 lg:shorter:py-3">
        <div aria-hidden="true" className="bg-matrix pointer-events-none absolute inset-0 opacity-40 [--m-size:22px] [mask-image:linear-gradient(180deg,#000,transparent_45%)]" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-signal/0 via-signal/50 to-signal/0" />

        <div className="relative flex items-center justify-between gap-4">
          <Logo />
          <Link href="/painel" className="group inline-flex items-center gap-2 rounded-full border border-white/10 px-3.5 py-1.5 text-[0.8125rem] text-ink-300 transition-colors hover:border-white/20 hover:text-ink-50">
            <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
              ←
            </span>
            Voltar à plataforma
          </Link>
        </div>

        <div className="relative mt-5 lg:hidden">
          <SignupStrip data={card} burst={burst} />
        </div>

        <div className="relative flex flex-1 justify-center py-8 lg:items-center lg:py-12 lg:midh:py-6 lg:short:py-4 lg:shorter:py-2">
          <div className="w-full max-w-[30rem] lg:max-w-[34rem]">
            <p className="font-mono text-[0.6875rem] tracking-[0.18em] text-signal uppercase lg:shorter:hidden">Programa de afiliados</p>
            <div className="mt-4 lg:shorter:mt-0">
              <Rail step={step} reached={reached} go={go} />
            </div>

            <div key={step} className={cn("rise-in mt-7 [animation-duration:0.5s] lg:short:mt-5 lg:shorter:mt-4", step === 4 && "lg:shorter:mt-1")}>
              {title && (
                <header>
                  <h1 ref={heading} tabIndex={-1} className={cn("font-display text-[2rem] leading-[1.02] text-ink-50 outline-none sm:text-[2.5rem] lg:short:text-[2.125rem] lg:shorter:text-[1.75rem]", step === 4 && "lg:shorter:sr-only")}>
                    {title[0]}
                  </h1>
                  <p className={cn("mt-2 text-[0.9375rem] leading-relaxed text-ink-300 lg:short:mt-1.5 lg:shorter:hidden", step === 4 && "lg:midh:hidden")}>{title[1]}</p>
                </header>
              )}

              {step === 1 && (
                <div className={STEP_BLOCK}>
                  {draft && !typed && !code && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[0.8125rem] text-ink-200">
                      <span>
                        Continuar de onde parou: <strong className="text-ink-50">@{draft.code}</strong>
                      </span>
                      <button
                        type="button"
                        className="rounded-full border border-signal/40 px-3 py-1 text-[0.75rem] text-signal hover:bg-signal/10"
                        onClick={() => {
                          setTyped(true);
                          latest.current = draft.code;
                          setCode(draft.code);
                          if (draft.network && SOCIAL_NETWORKS.some((s) => s.id === draft.network)) setNetwork(draft.network);
                          if (typeof draft.profile === "string") setProfile(draft.profile);
                        }}
                      >
                        Continuar
                      </button>
                    </div>
                  )}
                  <Field id="topico" label="Seu tópico" hint="aparece no fim do link" icon={<FieldIcon name="link" />} ok={v.code} invalid={["taken", "reserved", "invalid"].includes(status)}>
                    <input
                      id="topico"
                      value={code}
                      onChange={(e) => {
                        const next = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
                        latest.current = next;
                        setTyped(true);
                        setCode(next);
                      }}
                      autoCapitalize="none"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="joaosilva"
                      aria-describedby="topico-status"
                      aria-invalid={["taken", "reserved", "invalid"].includes(status)}
                      className={cn(inputCls, "font-mono")}
                    />
                  </Field>
                  <div className="-mt-2 grid gap-1.5">
                    <p className="truncate font-mono text-[0.8125rem] text-ink-400">
                      {host}/r/<span className={v.code ? "text-signal" : "text-ink-200"}>{code || "seutopico"}</span>
                    </p>
                    <p
                      id="topico-status"
                      aria-live="polite"
                      className={cn(
                        "text-[0.75rem] leading-snug",
                        status === "free" ? "text-signal" : ["taken", "reserved", "invalid", "error", "limited"].includes(status) ? "text-[#ff8f8f]" : "text-ink-400",
                      )}
                    >
                      {error?.field === "code" ? error.text : STATUS_TEXT[status]}
                    </p>
                  </div>
                  {suggestions.length > 0 && status !== "free" && (
                    <div className="grid gap-2">
                      <p className="text-[0.75rem] text-ink-400">Sugestões</p>
                      <div className="flex flex-wrap gap-2">
                        {suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              latest.current = s;
                              setTyped(true);
                              setCode(s);
                            }}
                            className="rounded-full border border-white/12 px-3 py-1.5 font-mono text-[0.75rem] text-ink-200 transition-colors hover:border-signal/50 hover:text-signal"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <NextButton ready={v.code} reason="Escolha um tópico livre para continuar." onClick={() => go(2)}>
                    Continuar
                  </NextButton>
                </div>
              )}

              {step === 2 && (
                <div className={STEP_BLOCK}>
                  <div className="rounded-2xl border border-warn/35 bg-warn/[0.06] p-4 text-[0.8125rem] leading-relaxed text-ink-200">
                    <strong className="text-warn">Atenção ao nome.</strong> Use o nome completo <strong className="text-ink-50">exatamente como está na conta do banco</strong> da chave PIX. Se for diferente, o
                    pagamento não é confirmado.
                  </div>
                  <Field id="titular" label="Nome completo do titular" icon={<FieldIcon name="user" />} ok={v.name} error={fieldError("name", v.name, name, "Nome e sobrenome, como no banco.")}>
                    <input
                      id="titular"
                      value={name}
                      onChange={(e) => setName(e.target.value.replace(/\s{2,}/g, " ").trimStart())}
                      onBlur={blur("name")}
                      maxLength={120}
                      autoComplete="name"
                      placeholder="João da Silva Santos"
                      className={inputCls}
                    />
                  </Field>
                  <Choice
                    name="pix-tipo"
                    label="Tipo de chave PIX"
                    value={pixType}
                    options={PIX_TYPES}
                    onChange={(t) => {
                      setPixType(t);
                      setPix("");
                    }}
                    cols="grid-cols-2 sm:grid-cols-4"
                  />
                  <Field id="chave-pix" label="Chave PIX" icon={<FieldIcon name="pix" />} ok={v.pix} error={fieldError("pix", v.pix, pix, pixType === "cpf" ? "CPF inválido: confira os números." : "A chave não está no formato do tipo escolhido.")}>
                    <input
                      id="chave-pix"
                      value={pix}
                      onChange={(e) => setPix(PIX_MASK[pixType](e.target.value))}
                      onBlur={blur("pix")}
                      inputMode={pixType === "cpf" ? "numeric" : pixType === "phone" ? "tel" : pixType === "email" ? "email" : "text"}
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={120}
                      placeholder={pixInfo.placeholder}
                      className={cn(inputCls, pixType !== "email" && "font-mono")}
                    />
                  </Field>
                  {error && !FIELD_STEP[error.field ?? ""] && <p role="alert" className="text-[0.8125rem] text-[#ff8f8f]">{error.text}</p>}
                  <NextButton ready={v.name && v.pix} reason={missing([[v.name, "nome completo do titular"], [v.pix, "chave PIX válida"]])} onClick={() => go(3)}>
                    Continuar
                  </NextButton>
                </div>
              )}

              {step === 3 && (
                <div className={STEP_BLOCK}>
                  <Choice
                    name="rede"
                    label="Rede principal"
                    value={network}
                    options={SOCIAL_NETWORKS.map((s) => ({ id: s.id, label: s.id === "x" ? "X" : s.label }))}
                    onChange={setNetwork}
                    icon={(id) => <NetworkIcon network={id} className="size-[16px] shrink-0" />}
                    cols="grid-cols-2 sm:grid-cols-4"
                  />
                  <Field
                    id="perfil"
                    label="Seu perfil"
                    hint={network === "outra" ? "link completo" : "@usuario ou o link"}
                    icon={<FieldIcon name="at" />}
                    ok={v.social}
                    error={fieldError("social", v.social, profile, network === "outra" ? "Cole o link completo, começando com https://" : `Não parece um perfil do ${net.label}.`)}
                  >
                    <input
                      id="perfil"
                      value={profile}
                      onChange={(e) => setProfile(maskUrl(e.target.value))}
                      onBlur={blur("social")}
                      inputMode="url"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder={network === "outra" ? net.example : "@seuperfil"}
                      className={inputCls}
                    />
                  </Field>
                  {profileUrl && (
                    <p className="-mt-3 truncate text-[0.75rem] text-ink-400">
                      Vai ficar: <span className="text-ink-200">{profileUrl}</span>
                    </p>
                  )}
                  <div className="grid gap-5 lg:grid-cols-2 lg:gap-4">
                    <Field id="telefone" label="Telefone" hint="avisos de pagamento" icon={<FieldIcon name="phone" />} ok={v.phone} error={fieldError("phone", v.phone, phone, "Telefone com DDD.")}>
                      <input id="telefone" value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} onBlur={blur("phone")} maxLength={15} inputMode="tel" autoComplete="tel" placeholder="(19) 99999-0000" className={inputCls} />
                    </Field>
                    <Field id="email-afiliado" label="E-mail" hint="comprovantes" icon={<FieldIcon name="mail" />} ok={v.email} error={fieldError("email", v.email, email, "E-mail válido.")}>
                      <input
                        id="email-afiliado"
                        value={email}
                        onChange={(e) => setEmail(maskEmail(e.target.value))}
                        onBlur={blur("email")}
                        type="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        autoComplete="email"
                        placeholder="voce@exemplo.com"
                        className={inputCls}
                      />
                    </Field>
                  </div>
                  <NextButton
                    ready={v.social && v.phone && v.email}
                    reason={missing([
                      [v.social, "perfil da rede"],
                      [v.phone, "telefone com DDD"],
                      [v.email, "e-mail"],
                    ])}
                    onClick={() => go(4)}
                  >
                    Revisar
                  </NextButton>
                </div>
              )}

              {step === 4 && (
                <div className={STEP_BLOCK}>
                  <dl className="grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] lg:grid-cols-2">
                    {(
                      [
                        ["Seu link", `${host}/r/${code}`, 1],
                        ["Titular", name.trim().replace(/\s+/g, " "), 2],
                        ["Chave PIX", `${pixInfo.label}: ${pix}`, 2],
                        ["Perfil", profileUrl ?? "", 3],
                        ["Telefone", phone, 3],
                        ["E-mail", email.trim().toLowerCase(), 3],
                      ] as [string, string, Step][]
                    ).map(([term, value, s]) => (
                      <div key={term} className="flex items-center gap-3 bg-[#0b0f0d] px-4 py-3 lg:pr-2 lg:midh:py-2 lg:shorter:py-1">
                        <div className="min-w-0 flex-1">
                          <dt className="font-mono text-[0.625rem] tracking-[0.14em] text-ink-400 uppercase">{term}</dt>
                          <dd className="mt-0.5 truncate text-[0.875rem] text-ink-50 lg:shorter:mt-0 lg:shorter:text-[0.8125rem]">{value}</dd>
                        </div>
                        <button type="button" onClick={() => go(s)} className="shrink-0 rounded-full px-2.5 py-1 text-[0.75rem] lg:px-2 text-ink-400 hover:bg-white/[0.05] hover:text-ink-50" aria-label={`Alterar ${term.toLowerCase()}`}>
                          Alterar
                        </button>
                      </div>
                    ))}
                  </dl>
                  <p className="rounded-2xl border border-warn/35 bg-warn/[0.06] p-3.5 text-[0.8125rem] leading-relaxed text-ink-200 lg:midh:hidden">
                    O pagamento só é confirmado se o <strong className="text-ink-50">titular</strong> for igual ao da conta bancária da chave PIX acima.
                  </p>
                  <fieldset className="grid gap-2.5 lg:midh:gap-2 lg:shorter:gap-1.5">
                    <legend className="mb-2 text-[0.8125rem] font-medium text-ink-100 lg:midh:mb-1.5 lg:shorter:sr-only">Confirmações obrigatórias</legend>
                    {AFFILIATE_CONFIRMATIONS.map((c) => (
                      <label
                        key={c.id}
                        className={cn(
                          "flex cursor-pointer gap-3 rounded-2xl border p-3.5 text-[0.8125rem] leading-relaxed transition-colors lg:midh:px-3.5 lg:midh:py-2.5 lg:midh:text-[0.78125rem] lg:midh:leading-snug lg:shorter:py-1.5 lg:shorter:text-[0.75rem]",
                          checked.includes(c.id) ? "border-signal/45 bg-signal/[0.06] text-ink-100" : "border-white/10 text-ink-300 hover:border-white/20",
                        )}
                      >
                        <input
                          type="checkbox"
                          name={c.id}
                          checked={checked.includes(c.id)}
                          onChange={(e) => setChecked((list) => (e.target.checked ? [...list, c.id] : list.filter((x) => x !== c.id)))}
                          className="mt-0.5 size-4 shrink-0 accent-[#2dff85]"
                        />
                        <span>
                          {c.text}
                          {c.id === "regras" && (
                            <>
                              {" "}
                              <Link href={legalRoutes.affiliates} target="_blank" className="text-signal underline underline-offset-2">
                                Ler os termos
                              </Link>
                            </>
                          )}
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  {error && (
                    <p role="alert" className="rounded-2xl border border-danger/45 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-50">
                      {error.text}
                    </p>
                  )}
                  <NextButton ready={v.confirmations && v.code && v.name && v.pix && v.social && v.phone && v.email} reason="Marque as 4 confirmações para cadastrar." onClick={submit} pending={pending}>
                    {pending ? "Cadastrando…" : "Cadastrar e acender meu link"}
                  </NextButton>
                </div>
              )}

              {step === 5 && (
                <div className="grid gap-6">
                  <header>
                    <span className="inline-grid size-11 place-items-center rounded-full bg-signal/15 text-[1.125rem] text-signal ring-1 ring-signal/40">✓</span>
                    <h1 ref={heading} tabIndex={-1} className="font-display mt-4 text-[2.25rem] leading-[1.02] text-ink-50 outline-none sm:text-[2.75rem]">
                      Seu link está no ar.
                    </h1>
                    <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-300">Toda assinatura que vier dele conta para você. Compartilhe onde o seu público está.</p>
                  </header>
                  <div className="link-on flex min-w-0 items-center gap-2 rounded-2xl border bg-void/70 p-2 pl-4">
                    <span className="min-w-0 flex-1 truncate font-mono text-[0.875rem] text-ink-50" data-testid="link-afiliado">
                      {refLink(base, code)}
                    </span>
                    <CopyButton value={refLink(base, code)} label="Copiar link" />
                  </div>
                  <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:flex-row sm:items-center">
                    <div ref={qrBox} className="shrink-0">
                      <QrCode value={refLink(base, code)} className="size-36" label={`QR Code do link ${refLink(base, code)}`} />
                    </div>
                    <div className="grid gap-3 text-center sm:text-left">
                      <p className="text-[0.8125rem] leading-relaxed text-ink-300">Use o QR Code em stories, cartões e na tela do celular para quem estiver perto.</p>
                      <button
                        type="button"
                        onClick={() => {
                          const svg = qrBox.current?.querySelector("svg");
                          if (svg) downloadQrPng(svg, `forge-${code}-qr.png`).catch(() => undefined);
                        }}
                        className="justify-self-center rounded-full border border-white/12 px-4 py-2 text-[0.8125rem] text-ink-100 transition-colors hover:border-signal/50 hover:text-signal sm:justify-self-start"
                      >
                        Baixar QR Code
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Link href="/afiliados/painel" className={cn(buttonClass("primary", "lg"), "justify-center")}>
                      <span>Abrir meu painel</span>
                      <SlideArrow />
                    </Link>
                    <Link href="/afiliados/painel#materiais" className={cn(buttonClass("secondary", "lg"), "justify-center")}>
                      <span>Textos prontos</span>
                    </Link>
                  </div>
                  <p className="text-[0.75rem] leading-relaxed text-ink-400">Pagamentos por PIX nos dias 1 e 15. Cada comissão espera 7 dias de garantia antes do repasse.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="relative mx-auto max-w-[30rem] text-center text-[0.75rem] leading-relaxed text-ink-400 lg:max-w-[34rem] lg:shorter:hidden">
          Nome e chave PIX não ficam salvos neste navegador. Regras completas nos{" "}
          <Link href={legalRoutes.affiliates} className="text-ink-300 underline underline-offset-2 hover:text-ink-50">
            termos do programa
          </Link>
          .
        </p>
      </section>

      <aside aria-label="Seu cartão de afiliado" className="hidden min-h-[calc(100svh-2.5rem)] lg:block lg:short:min-h-[calc(100svh-1.5rem)]">
        <SignupPanel data={card} step={step} burst={burst} />
      </aside>
    </div>
  );
}
