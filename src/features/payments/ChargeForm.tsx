"use client";

import { useId, useRef, useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { DateField } from "@/components/ui/DateField";
import { Check, Select } from "@/components/ui/Select";
import { SlideArrow } from "@/components/ui/PixelArrow";
import { fieldClass } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";
import { createChargeAction } from "./actions";
import { CopyButton } from "./CopyButton";
import { addDays, brl, dateBr } from "./format";
import type { ChargeState, CreatedCharge } from "./types";

function Segmented({ name, options, value, onChange, legend }: { name: string; legend: string; value: string; onChange?: (v: string) => void; options: { value: string; label: string; hint: string }[] }) {
  return (
    <fieldset className="grid min-w-0 gap-1.5">
      <legend className="mb-1.5 text-[0.8125rem] text-ink-300">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <label key={o.value} className="option-3d flex cursor-pointer items-start justify-between gap-2 rounded-2xl px-3.5 py-2.5 outline-offset-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal">
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange?.(o.value)} className="sr-only" />
            <span className="grid min-w-0 gap-0.5">
              <span className="text-[0.875rem] font-medium text-ink-50">{o.label}</span>
              <span className="text-[0.75rem] text-ink-400">{o.hint}</span>
            </span>
            <span aria-hidden="true" className={cn("mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border transition-colors", value === o.value ? "border-signal bg-signal text-void" : "border-white/20")}>
              {value === o.value && <Check className="size-3 text-void" />}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Field({ label, hint, error, labelId, children }: { label: string; hint?: string; error?: boolean; labelId?: string; children: React.ReactNode }) {
  const Box = labelId ? "div" : "label";
  return (
    <Box className={cn("grid min-w-0 gap-1.5 text-[0.8125rem] text-ink-300", error && "text-danger")}>
      <span id={labelId}>
        {label}
        {hint && <span className="text-ink-400"> {hint}</span>}
      </span>
      {children}
    </Box>
  );
}

/** Resultado: link da fatura, Pix copia e cola com QR Code e mensagem pronta para o WhatsApp. */
function Created({ charge, onNew }: { charge: CreatedCharge; onNew: () => void }) {
  return (
    <section aria-live="polite" aria-label="Cobrança criada" className="grid min-w-0 gap-4 rounded-[22px] border border-signal/40 bg-signal/[0.06] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[1rem] font-semibold text-signal">{charge.monthly ? "Assinatura criada" : "Cobrança criada"}</p>
          <p className="mt-1 text-[0.875rem] text-ink-200">
            {charge.name} · {charge.description} · {brl(charge.cents)}
            {charge.monthly ? " por mês" : ""} · {charge.monthly ? "1º vencimento" : "vence"} {dateBr(charge.dueDate)}
          </p>
        </div>
        <button type="button" onClick={onNew} className="text-[0.8125rem] text-ink-300 underline-offset-2 hover:text-ink-50 hover:underline">
          Nova cobrança
        </button>
      </div>

      {charge.invoiceUrl ? (
        <div className="grid gap-1.5">
          <span className="text-[0.75rem] text-ink-400">Link de pagamento (página do Asaas)</span>
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-void/70 px-3 py-2 font-mono text-[0.75rem] text-ink-100">{charge.invoiceUrl}</code>
            <CopyButton text={charge.invoiceUrl} label="Copiar link" />
            <a href={charge.invoiceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-xl border border-white/12 px-3 text-[0.8125rem] text-ink-200 hover:text-ink-50">
              Abrir
            </a>
          </span>
        </div>
      ) : (
        <p className="text-[0.875rem] text-ink-200">O Asaas ainda está gerando a fatura. Ela aparece na lista em instantes.</p>
      )}

      <div className="flex flex-wrap gap-2">
        {charge.whatsapp && (
          <a href={charge.whatsapp} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "sm")}>
            <span>Enviar no WhatsApp</span>
            <SlideArrow />
          </a>
        )}
        {charge.message && <CopyButton text={charge.message} label="Copiar mensagem" />}
      </div>
      {charge.message && <p className="rounded-xl bg-void/50 px-4 py-3 text-[0.8125rem] leading-relaxed whitespace-pre-line text-ink-300">{charge.message}</p>}

      {charge.pix && (
        <div className="grid gap-3 rounded-2xl border border-white/10 bg-void/40 p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
          {charge.pix.image && (
            // eslint-disable-next-line @next/next/no-img-element -- QR Code em base64 vindo do Asaas
            <img src={`data:image/png;base64,${charge.pix.image}`} alt="QR Code do Pix desta cobrança" width={148} height={148} className="size-37 rounded-lg bg-white p-1.5" />
          )}
          <div className="grid min-w-0 gap-2">
            <span className="text-[0.8125rem] font-medium text-ink-100">Pix copia e cola</span>
            <code className="line-clamp-3 rounded-lg bg-void/70 px-3 py-2 font-mono text-[0.6875rem] break-all text-ink-200">{charge.pix.payload}</code>
            <CopyButton text={charge.pix.payload} label="Copiar código Pix" className="justify-self-start" />
          </div>
        </div>
      )}
    </section>
  );
}

/** Nova cobrança: única (Pix ou cartão) ou todo mês (assinatura, ex.: hospedagem). */
export interface ChargePreset {
  name?: string;
  phone?: string;
  site?: string;
  /** "1.200,00" */
  value?: string;
}

export function ChargeForm({ today, sites, preset }: { today: string; sites: { id: string; name: string }[]; /** Veio do funil ("Cobrar este cliente"). */ preset?: ChargePreset }) {
  const form = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState("single");
  const [method, setMethod] = useState("PIX");
  const [site, setSite] = useState(preset?.site && sites.some((s) => s.id === preset.site) ? preset.site : "");
  const ids = useId();
  const [state, setState] = useState<ChargeState>(null);
  const [pending, start] = useTransition();
  const bad = state && !state.ok ? state.field : undefined;

  if (state?.ok) return <Created charge={state.charge} onNew={() => setState(null)} />;

  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => {
          const r = await createChargeAction(null, data);
          setState(r);
          if (r?.ok) form.current?.reset();
        })
      }}
      className="grid min-w-0 gap-5"
      noValidate
    >
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <Segmented
          name="kind"
          legend="Tipo"
          value={kind}
          onChange={setKind}
          options={[
            { value: "single", label: "Cobrança única", hint: "o site, um serviço" },
            { value: "monthly", label: "Todo mês", hint: "hospedagem, manutenção" },
          ]}
        />
        <Segmented
          name="method"
          legend="Forma de pagamento"
          value={method}
          onChange={setMethod}
          options={[
            { value: "PIX", label: "Pix", hint: "cai na hora" },
            { value: "CREDIT_CARD", label: "Cartão", hint: "crédito, na página do Asaas" },
          ]}
        />
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <Field label="Nome do cliente" error={bad === "name"}>
          <input name="name" required maxLength={100} autoComplete="off" defaultValue={preset?.name} placeholder="Marta Souza ou Lume Pizzaria Ltda" className={fieldClass} aria-invalid={bad === "name"} />
        </Field>
        <Field label="CPF ou CNPJ" hint="(o Asaas exige)" error={bad === "document"}>
          <input name="document" required inputMode="numeric" maxLength={20} autoComplete="off" placeholder="000.000.000-00" className={fieldClass} aria-invalid={bad === "document"} />
        </Field>
        <Field label="WhatsApp" hint="(opcional, para mandar o link)" error={bad === "phone"}>
          <input name="phone" type="tel" inputMode="tel" maxLength={20} autoComplete="off" defaultValue={preset?.phone} placeholder="(11) 98888-7777" className={fieldClass} aria-invalid={bad === "phone"} />
        </Field>
        <Field label="E-mail" hint="(opcional: o Asaas avisa o cliente)" error={bad === "email"}>
          <input name="email" type="email" maxLength={120} autoComplete="off" placeholder="cliente@exemplo.com" className={fieldClass} aria-invalid={bad === "email"} />
        </Field>
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.9fr)]">
        <Field label={kind === "monthly" ? "O que é a mensalidade" : "O que está sendo cobrado"} error={bad === "description"}>
          <input
            name="description"
            required
            maxLength={200}
            placeholder={kind === "monthly" ? "Hospedagem e manutenção do site" : "Criação do site da Lume Pizzaria"}
            className={fieldClass}
            aria-invalid={bad === "description"}
          />
        </Field>
        <Field label={kind === "monthly" ? "Valor por mês (R$)" : "Valor (R$)"} error={bad === "value"}>
          <input name="value" required inputMode="decimal" maxLength={15} defaultValue={preset?.value} placeholder={kind === "monthly" ? "49,90" : "1.200,00"} className={fieldClass} aria-invalid={bad === "value"} />
        </Field>
        <Field label={kind === "monthly" ? "1º vencimento" : "Vencimento"} error={bad === "due"} labelId={`${ids}-due`}>
          <DateField name="due" labelId={`${ids}-due`} min={today} max={addDays(today, 366)} defaultValue={addDays(today, 3)} invalid={bad === "due"} />
        </Field>
      </div>

      {sites.length > 0 && (
        <Field label="Site do cliente" hint="(opcional; com o site, o cartão do funil fecha sozinho quando pagar)" labelId={`${ids}-site`}>
          <Select name="site" labelId={`${ids}-site`} value={site} onChange={setSite} options={[{ value: "", label: "Nenhum" }, ...sites.map((s) => ({ value: s.id, label: s.name }))]} />
        </Field>
      )}

      {kind === "monthly" && (
        <p className="text-[0.8125rem] leading-relaxed text-ink-400">
          O Asaas gera a cobrança de cada mês e avisa o cliente. Você cancela quando quiser, aqui mesmo.
          {method === "CREDIT_CARD" && " No cartão, a conta Asaas precisa estar com o cadastro aprovado."}
        </p>
      )}
      {kind === "single" && method === "CREDIT_CARD" && (
        <p className="text-[0.8125rem] leading-relaxed text-ink-400">O cliente digita o cartão na página segura do Asaas. A FORGE nunca vê os dados do cartão.</p>
      )}

      {state && !state.ok && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-100">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={cn(buttonClass("primary", "md"), "justify-self-start")}>
        <span>{pending ? "Criando no Asaas…" : kind === "monthly" ? "Criar assinatura" : "Criar cobrança"}</span>
        {!pending && <SlideArrow />}
      </button>
    </form>
  );
}
