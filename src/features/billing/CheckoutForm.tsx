"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { legalRoutes } from "@/config/legal";
import { cn } from "@/lib/utils/cn";

const METHODS = [
  { id: "card", title: "Cartão de crédito", text: "Renova sozinho todo mês. Você digita o cartão na página segura do Asaas." },
  { id: "pix", title: "Pix", text: "Todo mês chega uma nova cobrança Pix no seu e-mail. Sem pagar, o acesso acaba no fim do período." },
] as const;

const input = "border border-ink-700 bg-ink-950 px-3 py-2.5 text-ink-50 outline-none focus:border-signal";

function Field({ label, className, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={cn("grid gap-1.5", className)}>
      <span className="text-[0.8125rem] text-ink-300">{label}</span>
      <input {...props} className={input} />
    </label>
  );
}

/** Dados de cobrança e escolha do meio de pagamento. O pagamento acontece no Asaas. */
export function CheckoutForm({ product, defaultName, askDocument, cardReady }: { product: string; defaultName: string; askDocument: boolean; cardReady: boolean }) {
  const [method, setMethod] = useState<"card" | "pix">("card");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // CEP geral da cidade, ou endereço recusado pelo Asaas: pede rua e bairro
  const [askStreet, setAskStreet] = useState(false);
  const askCard = method === "card" && !cardReady;

  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product,
          method,
          name: form.get("name") ?? "",
          document: form.get("document") ?? "",
          phone: form.get("phone") ?? "",
          cep: form.get("cep") ?? "",
          number: form.get("number") ?? "",
          complement: form.get("complement") ?? "",
          street: form.get("street") ?? "",
          district: form.get("district") ?? "",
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
      className="grid gap-6"
    >
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="label-sys mb-3 text-[0.625rem] text-ink-400">Como você quer pagar</legend>
        {METHODS.map((m) => (
          <label
            key={m.id}
            className={cn(
              "cursor-pointer border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal",
              method === m.id ? "border-signal bg-signal-ghost/30" : "border-ink-700 hover:border-ink-500",
            )}
          >
            <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="sr-only" />
            <span className="block text-[0.9375rem] font-semibold text-ink-50">{m.title}</span>
            <span className="mt-1 block text-[0.8125rem] leading-relaxed text-ink-400">{m.text}</span>
          </label>
        ))}
      </fieldset>

      {askDocument && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-[0.8125rem] text-ink-300">Nome completo ou razão social</span>
              <input name="name" required minLength={5} maxLength={100} defaultValue={defaultName} autoComplete="name" className="border border-ink-700 bg-ink-950 px-3 py-2.5 text-ink-50 outline-none focus:border-signal" />
            </label>
            <label className="grid gap-1.5">
              <span className="text-[0.8125rem] text-ink-300">CPF ou CNPJ</span>
              <input name="document" required inputMode="text" maxLength={20} placeholder="000.000.000-00" className="border border-ink-700 bg-ink-950 px-3 py-2.5 text-ink-50 outline-none focus:border-signal" />
            </label>
          </div>
          <p className="-mt-3 text-[0.75rem] text-ink-500">O CPF ou CNPJ vai só para o Asaas emitir a cobrança. A FORGE não guarda esse número.</p>
        </>
      )}

      {askCard && (
        <fieldset className="grid gap-4">
          <legend className="label-sys mb-1 text-[0.625rem] text-ink-400">Para pagar no cartão</legend>
          <p className="-mt-1 text-[0.75rem] text-ink-500">O Asaas pede celular e endereço do titular. Só nesta primeira vez; vão direto para o Asaas.</p>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <Field label="Celular com DDD" name="phone" required type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="(11) 91234-5678" />
            <Field label="CEP" name="cep" required inputMode="numeric" autoComplete="postal-code" maxLength={9} placeholder="00000-000" />
          </div>
          <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <Field label="Número" name="number" required maxLength={10} autoComplete="address-line2" placeholder="123 ou S/N" />
            <Field label="Complemento (opcional)" name="complement" maxLength={60} placeholder="Apto, bloco, sala" />
          </div>
          {askStreet && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Rua ou avenida" name="street" required maxLength={120} autoComplete="address-line1" />
              <Field label="Bairro" name="district" required maxLength={80} />
            </div>
          )}
        </fieldset>
      )}

      <label className="flex items-start gap-3 text-[0.875rem] text-ink-200">
        <input type="checkbox" name="terms" required className="mt-1 size-4 accent-[var(--color-signal)]" />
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

      <Button type="submit" disabled={busy} arrow className="w-full sm:w-auto">
        {busy ? "Abrindo o pagamento…" : "Ir para o pagamento"}
      </Button>
    </form>
  );
}
