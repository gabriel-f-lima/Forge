"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { legalRoutes } from "@/config/legal";
import { cn } from "@/lib/utils/cn";
import { maskCep, maskDocument, maskNumber, maskPhone } from "@/lib/utils/masks";

const METHODS = [
  { id: "card", title: "Cartão de crédito", text: "Renova sozinho todo mês. Você digita o cartão na página segura do Asaas.", tag: "Mais prático" },
  { id: "pix", title: "Pix", text: "Todo mês chega uma nova cobrança Pix no seu e-mail. Sem pagar, o acesso acaba no fim do período." },
] as const;

const inputClass =
  "w-full min-w-0 border border-ink-700 bg-ink-950 px-3 py-2.5 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-600 focus:border-signal";

/** Campo com rótulo; `format` formata enquanto a pessoa digita. */
function Field({ label, hint, format, className, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; format?: (v: string) => string }) {
  return (
    <label className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <span className="text-[0.8125rem] text-ink-300">{label}</span>
      <input
        {...props}
        onInput={format ? (e) => (e.currentTarget.value = format(e.currentTarget.value)) : undefined}
        className={inputClass}
      />
      {hint && <span className="text-[0.75rem] text-ink-500">{hint}</span>}
    </label>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4">
      <h2 className="flex items-center gap-3 text-[0.9375rem] font-semibold text-ink-50">
        <span className="grid size-6 place-items-center rounded-full border border-signal text-[0.75rem] text-signal">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Dados de cobrança e escolha do meio de pagamento. O pagamento acontece no Asaas. */
export function CheckoutForm({
  product,
  defaultName,
  askDocument,
  cardReady,
  price,
}: {
  product: string;
  defaultName: string;
  askDocument: boolean;
  cardReady: boolean;
  /** valor do 1º pagamento, no botão */
  price: string;
}) {
  const [method, setMethod] = useState<"card" | "pix">("card");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // CEP geral da cidade, ou endereço recusado pelo Asaas: pede rua e bairro
  const [askStreet, setAskStreet] = useState(false);
  const askCard = method === "card" && !cardReady;
  const askData = askDocument || askCard;

  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    const get = (k: string) => String(form.get(k) ?? "");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product,
          method,
          name: get("name"),
          document: get("document"),
          phone: get("phone"),
          cep: get("cep"),
          number: get("number"),
          complement: get("complement"),
          street: get("street"),
          district: get("district"),
          terms: form.get("terms") === "on",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string; code?: string };
      if (res.ok && data.url) {
        window.location.assign(data.url);
        return;
      }
      if (data.code === "needs_street") setAskStreet(true);
      setError(data.error ?? "Não foi possível abrir a página de pagamento. Tente de novo.");
    } catch {
      setError("Sem conexão. Confira a internet e tente de novo.");
    }
    setBusy(false);
  }

  return (
    // onSubmit (e não action): o React limpa os campos depois de um action, e quem errou o CPF perderia o que digitou
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) void submit(new FormData(e.currentTarget));
      }}
      className="grid gap-10"
    >
      <Step n={1} title="Como você quer pagar">
        <div role="radiogroup" aria-label="Forma de pagamento" className="grid gap-3 sm:grid-cols-2">
          {METHODS.map((m) => (
            <label
              key={m.id}
              className={cn(
                "relative cursor-pointer border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal",
                method === m.id ? "border-signal bg-signal-ghost/30" : "border-ink-700 hover:border-ink-500",
              )}
            >
              <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="sr-only" />
              <span className="flex items-center justify-between gap-3">
                <span className="text-[0.9375rem] font-semibold text-ink-50">{m.title}</span>
                <span
                  aria-hidden="true"
                  className={cn("grid size-4 place-items-center rounded-full border", method === m.id ? "border-signal" : "border-ink-600")}
                >
                  {method === m.id && <span className="block size-2 rounded-full bg-signal" />}
                </span>
              </span>
              <span className="mt-1.5 block text-[0.8125rem] leading-relaxed text-ink-400">{m.text}</span>
              {"tag" in m && <span className="label-sys mt-3 inline-block text-[0.5625rem] text-signal">{m.tag}</span>}
            </label>
          ))}
        </div>
      </Step>

      {askData && (
        <Step n={2} title="Dados para a cobrança">
          <p className="flex items-start gap-2.5 border border-ink-700 bg-ink-950 px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-300">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-signal" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="7" width="10" height="7" rx="1" />
              <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
            </svg>
            <span>
              <strong className="text-ink-50">Nada disso fica salvo na FORGE.</strong> Os dados vão direto para o Asaas, que processa o pagamento e exige essas
              informações para emitir a cobrança. O número do cartão você digita só na página segura do Asaas.
            </span>
          </p>

          {askDocument && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome completo ou razão social" name="name" required minLength={5} maxLength={100} defaultValue={defaultName} autoComplete="name" />
              <Field label="CPF ou CNPJ" name="document" required inputMode="text" maxLength={18} placeholder="000.000.000-00" autoComplete="off" format={maskDocument} />
            </div>
          )}

          {askCard && (
            <div className="grid gap-4">
              <p className="text-[0.75rem] text-ink-500">Para pagar no cartão, o Asaas pede celular e endereço do titular. Só nesta primeira vez.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Celular com DDD" name="phone" required type="tel" inputMode="tel" autoComplete="tel" maxLength={15} placeholder="(11) 91234-5678" format={maskPhone} />
                <Field label="CEP" name="cep" required inputMode="numeric" autoComplete="postal-code" maxLength={9} placeholder="00000-000" format={maskCep} hint="Rua e bairro preenchidos pelo CEP." />
              </div>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
                <Field label="Número" name="number" required maxLength={10} autoComplete="off" placeholder="123 ou S/N" format={maskNumber} />
                <Field label="Complemento (opcional)" name="complement" maxLength={60} autoComplete="off" placeholder="Apto, bloco, sala" />
              </div>
              {askStreet && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Rua ou avenida" name="street" required maxLength={120} autoComplete="address-line1" />
                  <Field label="Bairro" name="district" required maxLength={80} />
                </div>
              )}
            </div>
          )}
        </Step>
      )}

      <Step n={askData ? 3 : 2} title="Confirmar">
        <label className="flex items-start gap-3 text-[0.875rem] text-ink-200">
          <input type="checkbox" name="terms" required className="mt-1 size-4 shrink-0 accent-[var(--color-signal)]" />
          <span>
            Li e aceito os{" "}
            <a href={legalRoutes.purchases} target="_blank" rel="noopener noreferrer" className="text-signal underline underline-offset-2">
              Termos de compra e reembolso
            </a>
            , inclusive a garantia de 7 dias.
          </span>
        </label>

        {error && (
          <p role="alert" className="border border-danger/50 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-50">
            {error}
          </p>
        )}

        <Button type="submit" disabled={busy} arrow className="w-full">
          {busy ? "Abrindo o pagamento…" : `Ir para o pagamento · ${price}`}
        </Button>
        <p className="text-center text-[0.75rem] text-ink-500">Você vai para a página do Asaas para concluir com segurança.</p>
      </Step>
    </form>
  );
}
