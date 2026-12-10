import type { Metadata } from "next";
import Link from "next/link";
import { signInPath } from "@/auth/paths";
import { AreaIcon, type AreaIconName } from "@/components/ui/AreaIcon";
import { legalRoutes } from "@/config/legal";
import { routes } from "@/config/site";
import { TIERS } from "@/features/affiliates/config";
import { CtaLink, Eyebrow, SectionHead } from "@/features/landing/ui";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Programa de afiliados",
  description: "Indique a FORGE com o seu link e ganhe até 50% de todo lucro gerado pelas assinaturas. Pagamento por PIX nos dias 1 e 15.",
  alternates: { canonical: "/afiliados" },
};

const SIGNUP = routes.affiliateSignup;

const steps = [
  ["Crie sua conta", "Entre na FORGE e preencha o cadastro de afiliado: nome do titular, contatos, chave PIX e a rede social onde você divulga."],
  ["Escolha seu tópico", "Você ganha um link próprio, como forgebuild.com.br/r/seutopico. Toda conta criada por ele fica marcada como sua."],
  ["Receba por assinatura", "Cada mensalidade paga pelos seus indicados gera comissão, todo mês, enquanto a assinatura estiver ativa."],
  ["Acompanhe tudo", "No painel você vê cadastros, assinaturas de cada plano (ativas e canceladas) e seus ganhos por dia, semana e mês."],
] as const;

const facts: { icon: AreaIconName | "relogio"; title: string; text: string }[] = [
  { icon: "cobrancas", title: "Pagamentos dias 1 e 15", text: "Por PIX, com tudo que ficou disponível até o dia do repasse. O comprovante vai para o seu e-mail." },
  { icon: "relogio", title: "7 dias de carência", text: "Cada comissão espera o prazo de garantia de reembolso. Se o cliente for reembolsado, a comissão é estornada." },
  { icon: "conta", title: "Nome igual ao do banco", text: "O pagamento só é confirmado se o nome cadastrado for igual ao do titular da conta da chave PIX." },
];

const forbidden = [
  <>Usar o nome, o logotipo ou as imagens da FORGE como se fosse um perfil, anúncio ou comunicado oficial.</>,
  <>
    Prometer dinheiro: &quot;dinheiro garantido&quot;, &quot;renda fácil&quot;, &quot;invista e saia da pobreza&quot;, prints de ganhos falsos ou
    qualquer garantia de resultado.
  </>,
  <>Spam, contas falsas, autoindicação e anúncios usando a marca FORGE.</>,
];

function X() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Página pública do programa: escada 30/40/50, como funciona, regras de repasse e o que é proibido. */
export default function AffiliatesPage() {
  const top = TIERS[TIERS.length - 1].rate;
  return (
    <>
      <section className="relative px-(--gutter) pt-[calc(var(--header-h)+3.5rem)] pb-16 md:pt-[calc(var(--header-h)+5.5rem)] md:pb-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[680px] bg-[radial-gradient(55%_60%_at_30%_0%,rgb(12_90_50/0.45),transparent)]" />
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16">
          <div>
            <Eyebrow>Programa de afiliados</Eyebrow>
            <h1 className="font-headline mt-6 text-[clamp(2.6rem,6vw,5.25rem)] text-balance text-ink-50">
              Ganhe até <span className="text-gradient-signal">{top}%</span> de todo lucro gerado.
            </h1>
            <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-pretty text-ink-300 md:text-lg">
              Indique a FORGE com o seu link e receba parte do lucro de cada mensalidade das assinaturas que vierem de você, por PIX, duas vezes
              por mês.
            </p>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
              <CtaLink href={signInPath(SIGNUP)} size="lg">
                Quero ser afiliado
              </CtaLink>
              <Link href={routes.affiliatePanel} className="text-[0.875rem] text-ink-300 underline decoration-ink-600 underline-offset-4 hover:text-ink-50">
                Já sou afiliado: ver meu painel
              </Link>
            </div>
            <ul className="mt-9 flex flex-wrap gap-2 text-[0.8125rem] text-ink-200">
              {["Comissão recorrente", "PIX nos dias 1 e 15", "Painel com tudo"].map((t) => (
                <li key={t} className="chip-3d inline-flex h-9 items-center gap-2 rounded-full px-4">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_10px_rgb(45_255_133/0.7)]" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* escada de comissão: sobe com as assinaturas ativas no link */}
          <section aria-labelledby="degraus" className="card-3d grain relative overflow-hidden rounded-[32px] p-6 md:p-8">
            <h2 id="degraus" className="text-[1.0625rem] font-semibold text-ink-50">
              Sua porcentagem sobe com você
            </h2>
            <ol className="mt-6 flex h-64 gap-3 md:h-72 md:gap-4">
              {TIERS.map((t, i) => (
                <li key={t.rate} className="flex flex-1 flex-col justify-end gap-3 text-center">
                  <div
                    className={cn(
                      "grid place-items-center rounded-3xl",
                      i === TIERS.length - 1
                        ? "bg-[linear-gradient(180deg,#6dffb0,var(--color-signal))] text-void shadow-[inset_0_1px_0_rgb(255_255_255/0.55),0_0_50px_rgb(45_255_133/0.4)]"
                        : "row-3d text-ink-50",
                    )}
                    style={{ height: `${38 + i * 26}%` }}
                  >
                    <span className="font-headline text-[clamp(1.75rem,4vw,3rem)]">{t.rate}%</span>
                  </div>
                  <span className="min-h-10 text-[0.8125rem] leading-tight text-ink-300">
                    {t.min ? `a partir de ${t.min} assinaturas ativas` : "desde a primeira assinatura"}
                  </span>
                </li>
              ))}
            </ol>
            <p className="well-3d mt-6 rounded-2xl px-4 py-3.5 text-[0.8125rem] leading-relaxed text-ink-400">
              A porcentagem vale sobre o lucro de cada mensalidade recebida dos planos (Explorer, Builder, Forge e os dois de Prospecção): o valor líquido (já sem as taxas do meio
              de pagamento) menos o custo de operação do plano e a parte dos custos fixos da plataforma. O degrau considera as assinaturas ativas
              no momento de cada pagamento. Detalhes nos{" "}
              <Link href="/afiliados/termos" className="text-signal underline underline-offset-2">
                termos do programa
              </Link>
              .
            </p>
          </section>
        </div>
      </section>

      <section aria-labelledby="como" className="relative px-(--gutter) py-20 md:py-28">
        <div className="mx-auto max-w-7xl">
          <SectionHead
            id="como"
            eyebrow="Como funciona"
            title={
              <>
                Quatro <span className="text-gradient-signal">passos</span>.
              </>
            }
            text="Do cadastro ao primeiro repasse, tudo dentro da FORGE."
          />
          <ol className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2 lg:grid-cols-4">
            {steps.map(([title, text], i) => (
              <li key={title} className="card-3d relative overflow-hidden rounded-[28px] p-6">
                <span aria-hidden="true" className="font-headline pointer-events-none absolute -top-5 -right-1 text-[7rem] text-white/[0.03] select-none">
                  0{i + 1}
                </span>
                <span className="relative grid size-11 place-items-center rounded-full bg-signal font-semibold text-void shadow-[0_0_0_6px_rgb(45_255_133/0.12),0_0_26px_rgb(45_255_133/0.35)]">
                  0{i + 1}
                </span>
                <h3 className="font-headline relative mt-7 text-[1.5rem] leading-tight text-ink-50">{title}</h3>
                <p className="relative mt-2.5 text-[0.9375rem] leading-relaxed text-ink-300">{text}</p>
              </li>
            ))}
          </ol>

          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {facts.map((f) => (
              <li key={f.title} className="card-3d tint-mint flex gap-4 rounded-[24px] p-5">
                <span aria-hidden="true" className="tile-3d grid size-11 shrink-0 place-items-center rounded-2xl">
                  {f.icon === "relogio" ? (
                    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="7.5" />
                      <path d="M12 8v4.2l2.8 1.8" />
                    </svg>
                  ) : (
                    <AreaIcon name={f.icon} size={18} />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.9375rem] font-semibold text-ink-50">{f.title}</span>
                  <span className="mt-1.5 block text-[0.875rem] leading-relaxed text-ink-400">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="regras" className="px-(--gutter) pb-24 md:pb-32">
        <div className="mx-auto max-w-4xl">
          <div className="relative overflow-hidden rounded-[32px] border border-danger/40 bg-[linear-gradient(180deg,rgb(255_92_92/0.1),#0b0d0c_70%)] p-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_3px_0_rgb(0_0_0/0.5)] md:p-10">
            <p className="eyebrow inline-flex items-center gap-3 text-danger">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-danger shadow-[0_0_14px_2px_rgb(255_92_92/0.6)]" />
              Leia antes de divulgar
            </p>
            <h2 id="regras" className="font-headline mt-5 text-[clamp(1.9rem,3.6vw,2.75rem)] text-ink-50">
              Estritamente proibido
            </h2>
            <ul className="mt-6 grid gap-3">
              {forbidden.map((item, i) => (
                <li key={i} className="row-3d flex gap-3.5 rounded-2xl p-4 text-[0.9375rem] leading-relaxed text-ink-100">
                  <span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-danger/15 text-danger">
                    <X />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[0.875rem] leading-relaxed text-ink-300">
              Nesses casos a conta pode ser cancelada e os pagamentos, barrados. A FORGE é uma plataforma de ferramentas: divulgue o que ela é,
              com honestidade.{" "}
              <Link href={legalRoutes.affiliates} className="text-signal underline underline-offset-2">
                Leia os termos completos
              </Link>
              .
            </p>
          </div>

          <div className="mt-12 grid justify-items-center gap-4 text-center">
            <p className="font-headline text-[clamp(1.75rem,3.4vw,2.5rem)] text-ink-50">Pronto para indicar?</p>
            <CtaLink href={signInPath(SIGNUP)} size="lg">
              Criar conta de afiliado
            </CtaLink>
          </div>
        </div>
      </section>
    </>
  );
}
