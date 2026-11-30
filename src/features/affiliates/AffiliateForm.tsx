"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { maskCpf, maskEmail, maskPhone, maskUrl, maskUuid } from "@/lib/utils/masks";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";
import { registerAffiliateAction, updateAffiliateAction } from "./actions";
import {
  normalizeCode,
  normalizePhone,
  normalizePix,
  normalizeSocial,
  PIX_TYPES,
  SOCIAL_NETWORKS,
  validEmail,
  validFullName,
  type PixType,
  type SocialNetwork,
} from "./config";

const field =
  "h-11 w-full border border-ink-600 bg-void px-3 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal aria-invalid:border-danger";
const labelCls = "grid gap-1.5 text-[0.8125rem] text-ink-300";

const CONFIRMATIONS = [
  {
    id: "nome_titular",
    text: "O nome completo informado é exatamente igual ao do titular da conta bancária da chave PIX. Sei que, se o nome for diferente, o pagamento NÃO será confirmado.",
  },
  {
    id: "pix_correto",
    text: "Conferi o tipo e a chave PIX. Pagamentos enviados para uma chave errada informada por mim não podem ser recuperados.",
  },
  { id: "rede_social", text: "O perfil informado é meu e é onde vou divulgar a FORGE." },
  {
    id: "regras",
    text: "Li e aceito os Termos do Programa de Afiliados, inclusive as proibições (uso indevido da marca e promessas de dinheiro fácil) e as penalidades, que podem cancelar a conta e barrar pagamentos.",
    registerOnly: true,
  },
] as const;

interface Defaults {
  name?: string;
  phone?: string;
  email?: string;
  network?: SocialNetwork;
  social?: string;
}

function Chips<T extends string>({ value, options, onChange, label }: { value: T; options: readonly { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "border px-3 py-2 text-[0.8125rem] transition-colors",
            value === o.id ? "border-signal bg-signal-ghost text-signal" : "border-ink-600 text-ink-200 hover:border-ink-400",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Formatação da chave PIX enquanto digita, conforme o tipo escolhido. */
const PIX_MASK: Record<PixType, (v: string) => string> = { cpf: maskCpf, phone: maskPhone, email: maskEmail, random: maskUuid };

export function AffiliateForm({ mode, defaults = {}, onDone }: { mode: "register" | "edit"; defaults?: Defaults; onDone?: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [code, setCode] = useState("");
  const [name, setName] = useState(defaults.name ?? "");
  const [phone, setPhone] = useState(defaults.phone ?? "");
  const [email, setEmail] = useState(defaults.email ?? "");
  const [pixType, setPixType] = useState<PixType>("cpf");
  const [pix, setPix] = useState("");
  const [network, setNetwork] = useState<SocialNetwork>(defaults.network ?? "instagram");
  const [social, setSocial] = useState(defaults.social ?? "");
  const [checked, setChecked] = useState<string[]>([]);
  const [review, setReview] = useState(false);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);

  const confirmations = CONFIRMATIONS.filter((c) => mode === "register" || !("registerOnly" in c));
  const problems: Record<string, string | null> = {
    code: mode === "register" && !normalizeCode(code) ? "De 3 a 24 letras minúsculas, números ou hífens." : null,
    name: !validFullName(name) ? "Nome e sobrenome, como no banco." : null,
    phone: !normalizePhone(phone) ? "Telefone com DDD." : null,
    email: !validEmail(email.trim()) ? "E-mail válido." : null,
    pix: !normalizePix(pixType, pix) ? "Chave no formato do tipo escolhido." : null,
    social: !normalizeSocial(network, social) ? "Link do seu perfil nessa rede." : null,
  };
  const allChecked = confirmations.every((c) => checked.includes(c.id));
  const ready = Object.values(problems).every((p) => !p) && allChecked;
  const [touched, setTouched] = useState(false);
  const show = (key: string) => touched && problems[key];
  const pixInfo = PIX_TYPES.find((p) => p.id === pixType)!;
  const net = SOCIAL_NETWORKS.find((s) => s.id === network)!;

  const submit = () =>
    start(async () => {
      const payload = { name, phone, email, pixType, pix, network, social, confirmations: checked };
      const res = mode === "register" ? await registerAffiliateAction({ ...payload, code }) : await updateAffiliateAction(payload);
      setReview(false);
      if (!res.ok) {
        setError({ text: res.error, field: res.field });
        return;
      }
      router.refresh();
      onDone?.();
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        setError(null);
        if (ready) setReview(true);
      }}
      className="grid gap-6"
    >
      {mode === "register" && (
        <label className={labelCls}>
          Seu tópico (aparece no seu link)
          <input value={code} onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} maxLength={24} placeholder="joaosilva" aria-invalid={!!show("code")} className={field} />
          <span className="font-mono text-[0.75rem] text-ink-500">forgebuild.com.br/r/{code || "seutopico"}</span>
          {show("code") && <span className="text-[0.75rem] text-danger">{problems.code}</span>}
        </label>
      )}

      <fieldset className="grid gap-4 border border-warn/40 bg-warn/5 p-4">
        <legend className="label-sys px-1 text-[0.625rem] text-warn">Atenção ao nome</legend>
        <p className="text-[0.8125rem] leading-relaxed text-ink-200">
          Use o <strong className="text-ink-50">nome completo exatamente como está na conta bancária</strong> da chave PIX. Se o nome for diferente do titular, o pagamento não é confirmado.
        </p>
        <label className={labelCls}>
          Nome completo do titular
          <input value={name} onChange={(e) => setName(e.target.value.replace(/\s{2,}/g, " ").trimStart())} maxLength={120} autoComplete="name" placeholder="João da Silva Santos" aria-invalid={!!show("name")} className={field} />
          {show("name") && <span className="text-[0.75rem] text-danger">{problems.name}</span>}
        </label>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <label className={labelCls}>
          Telefone (avisos de pagamento)
          <input value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} maxLength={15} inputMode="tel" autoComplete="tel" placeholder="(19) 99999-0000" aria-invalid={!!show("phone")} className={field} />
          {show("phone") && <span className="text-[0.75rem] text-danger">{problems.phone}</span>}
        </label>
        <label className={labelCls}>
          E-mail (comprovantes)
          <input value={email} onChange={(e) => setEmail(maskEmail(e.target.value))} type="email" autoCapitalize="none" spellCheck={false} autoComplete="email" placeholder="voce@exemplo.com" aria-invalid={!!show("email")} className={field} />
          {show("email") && <span className="text-[0.75rem] text-danger">{problems.email}</span>}
        </label>
      </div>

      <div className="grid gap-3">
        <p className="text-[0.8125rem] text-ink-300">Tipo de chave PIX</p>
        <Chips label="Tipo de chave PIX" value={pixType} options={PIX_TYPES} onChange={(v) => { setPixType(v); setPix(""); }} />
        <label className={labelCls}>
          Chave PIX
          <input
            value={pix}
            onChange={(e) => setPix(PIX_MASK[pixType](e.target.value))}
            inputMode={pixType === "cpf" ? "numeric" : pixType === "phone" ? "tel" : pixType === "email" ? "email" : "text"}
            autoCapitalize="none"
            spellCheck={false}
            maxLength={120} placeholder={pixInfo.placeholder} aria-invalid={!!show("pix")} className={field} />
          {show("pix") && <span className="text-[0.75rem] text-danger">{problems.pix}</span>}
        </label>
      </div>

      <div className="grid gap-3">
        <p className="text-[0.8125rem] text-ink-300">Rede social onde você divulga</p>
        <Chips label="Rede social" value={network} options={SOCIAL_NETWORKS} onChange={setNetwork} />
        <label className={labelCls}>
          Link do seu perfil
          <input value={social} onChange={(e) => setSocial(maskUrl(e.target.value))} inputMode="url" autoCapitalize="none" spellCheck={false} placeholder={net.example} aria-invalid={!!show("social")} className={field} />
          {show("social") && <span className="text-[0.75rem] text-danger">{problems.social}</span>}
        </label>
      </div>

      <fieldset className="grid gap-3">
        <legend className="label-sys mb-2 text-[0.625rem] text-ink-400">Confirmações obrigatórias</legend>
        {confirmations.map((c) => (
          <label key={c.id} className={cn("flex cursor-pointer gap-3 border p-3 text-[0.8125rem] leading-relaxed", checked.includes(c.id) ? "border-signal/50 bg-signal-ghost/40 text-ink-100" : "border-ink-700 text-ink-300", touched && !checked.includes(c.id) && "border-danger/60")}>
            <input
              type="checkbox"
              checked={checked.includes(c.id)}
              onChange={(e) => setChecked((list) => (e.target.checked ? [...list, c.id] : list.filter((x) => x !== c.id)))}
              className="mt-0.5 shrink-0 accent-[#2dff85]"
            />
            <span>
              {c.text}
              {c.id === "regras" && (
                <>
                  {" "}
                  <Link href="/afiliados/termos" target="_blank" className="text-signal underline underline-offset-2">
                    Ler os termos
                  </Link>
                </>
              )}
            </span>
          </label>
        ))}
      </fieldset>

      {error && (
        <p role="alert" className="border border-danger/50 bg-danger/10 px-3 py-2 text-[0.875rem] text-ink-50">
          {error.text}
        </p>
      )}
      {touched && !ready && !error && <p className="text-[0.8125rem] text-danger">Confira os campos marcados e todas as confirmações.</p>}

      <Button type="submit" disabled={pending} className="h-12 md:w-72">
        {mode === "register" ? "Revisar e cadastrar" : "Revisar e salvar"}
      </Button>

      {review && (
        <div role="dialog" aria-modal="true" aria-labelledby="revisao" className="fixed inset-0 z-50 flex items-center justify-center bg-void/80 p-4">
          <div className="max-h-[90svh] w-full max-w-lg overflow-y-auto border border-ink-600 bg-ink-950 p-5 md:p-6">
            <h2 id="revisao" className="font-display text-2xl text-ink-50">
              Confira antes de enviar
            </h2>
            <dl className="mt-5 grid gap-3 text-[0.875rem]">
              {[
                ...(mode === "register" ? [["Seu link", `forgebuild.com.br/r/${normalizeCode(code)}`]] : []),
                ["Nome do titular", name.trim().replace(/\s+/g, " ")],
                ["Chave PIX", `${pixInfo.label}: ${normalizePix(pixType, pix)}`],
                ["Telefone", phone],
                ["E-mail", email.trim().toLowerCase()],
                ["Perfil", normalizeSocial(network, social) ?? ""],
              ].map(([term, value]) => (
                <div key={term} className="border-b border-ink-800 pb-2">
                  <dt className="label-sys text-[0.5625rem] text-ink-500">{term}</dt>
                  <dd className="mt-1 break-all text-ink-50">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 border border-warn/50 bg-warn/10 p-3 text-[0.8125rem] leading-relaxed text-ink-100">
              O pagamento só é confirmado se o <strong>nome do titular</strong> for igual ao da conta bancária da chave PIX acima.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={submit} disabled={pending}>
                {pending ? "Enviando…" : "Está tudo certo"}
              </Button>
              <Button variant="secondary" onClick={() => setReview(false)} disabled={pending}>
                Corrigir
              </Button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
