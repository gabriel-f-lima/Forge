import type { Metadata } from "next";
import Link from "next/link";
import { signInPath } from "@/auth/paths";
import { MatrixDivider } from "@/components/matrix/MatrixDivider";
import { Button } from "@/components/ui/Button";
import { Reveal, RevealWords } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { legalRoutes } from "@/config/legal";
import { routes } from "@/config/site";
import { TIERS } from "@/features/affiliates/config";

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
  ["Acompanhe tudo", "No painel você vê cadastros, planos Builder e Forge, ativos, cancelados e seus ganhos por dia, semana e mês."],
] as const;

export default function AffiliatesPage() {
  return (
    <>
      <section className="container-forge pt-[calc(var(--header-h)+4rem)] pb-14 md:pt-[calc(var(--header-h)+6rem)] md:pb-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <SectionLabel>Afiliados</SectionLabel>
            <RevealWords
              as="h1"
              immediate
              lines={["Ganhe até 50%", "de todo lucro gerado."]}
              lineClassNames={["", "text-ink-400"]}
              className="font-display mt-6 text-display-xl text-ink-50"
            />
          </div>
          <Reveal className="lg:col-span-4" delay={200}>
            <p className="max-w-md text-base leading-relaxed text-pretty text-ink-300 md:text-lg">
              Indique a FORGE com o seu link e receba parte do lucro de cada mensalidade das assinaturas que vierem de você, por
              PIX, duas vezes por mês.
            </p>
            <Button href={signInPath(SIGNUP)} arrow className="mt-6">
              Quero ser afiliado
            </Button>
          </Reveal>
        </div>
      </section>

      <MatrixDivider seed={33} />

      <section aria-labelledby="degraus" className="container-forge py-12 md:py-20">
        <h2 id="degraus" className="label-sys mb-4 text-ink-400">
          Sua porcentagem sobe com você
        </h2>
        <ol className="grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-3">
          {TIERS.map((t, i) => (
            <li key={t.rate} className="bg-void p-6 md:p-8">
              <span className="font-mono text-[0.6875rem] text-ink-500">0{i + 1}</span>
              <p className="font-display mt-3 text-6xl text-signal">{t.rate}%</p>
              <p className="mt-3 text-[0.9375rem] text-ink-200">
                {t.min ? `a partir de ${t.min} assinaturas ativas no seu link` : "desde a primeira assinatura"}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-3xl text-[0.875rem] leading-relaxed text-ink-400">
          A porcentagem vale sobre o lucro de cada mensalidade recebida dos planos Builder e Forge: o valor líquido (já sem as taxas do
          meio de pagamento) menos o custo de operação do plano e a parte dos custos fixos da plataforma. O degrau considera as
          assinaturas ativas no momento de cada pagamento. Detalhes nos{" "}
          <Link href="/afiliados/termos" className="text-signal underline underline-offset-2">
            termos do programa
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="como" className="border-t border-ink-700">
        <div className="container-forge py-16 md:py-24">
          <SectionLabel>Como funciona</SectionLabel>
          <h2 id="como" className="font-display mt-6 text-display-lg text-ink-50">
            Quatro passos.
          </h2>
          <ol className="mt-10 grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-2 lg:grid-cols-4">
            {steps.map(([title, text], i) => (
              <li key={title} className="bg-void p-5 md:p-6">
                <span className="font-mono text-[0.6875rem] text-ink-500">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-medium text-ink-50">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-300">{text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-10 grid gap-px border border-ink-700 bg-ink-700 md:grid-cols-3">
            {[
              ["Pagamentos dias 1 e 15", "Por PIX, com tudo que ficou disponível até o dia do repasse. O comprovante vai para o seu e-mail."],
              ["7 dias de carência", "Cada comissão espera o prazo de garantia de reembolso. Se o cliente for reembolsado, a comissão é estornada."],
              ["Nome igual ao do banco", "O pagamento só é confirmado se o nome cadastrado for igual ao do titular da conta da chave PIX."],
            ].map(([title, text]) => (
              <div key={title} className="bg-ink-950 p-5">
                <p className="text-[0.9375rem] font-medium text-ink-50">{title}</p>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-ink-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="regras" className="border-t border-ink-700">
        <div className="container-forge py-16 md:py-24">
          <div className="mx-auto max-w-3xl border border-danger/50 bg-danger/5 p-6 md:p-8">
            <h2 id="regras" className="label-sys text-[0.6875rem] text-danger">
              Estritamente proibido
            </h2>
            <ul className="mt-4 grid gap-3 text-[0.9375rem] leading-relaxed text-ink-100">
              <li>Usar o nome, o logotipo ou as imagens da FORGE como se fosse um perfil, anúncio ou comunicado oficial.</li>
              <li>
                Prometer dinheiro: &quot;dinheiro garantido&quot;, &quot;renda fácil&quot;, &quot;invista e saia da pobreza&quot;,
                prints de ganhos falsos ou qualquer garantia de resultado.
              </li>
              <li>Spam, contas falsas, autoindicação e anúncios usando a marca FORGE.</li>
            </ul>
            <p className="mt-5 text-[0.875rem] leading-relaxed text-ink-300">
              Nesses casos a conta pode ser cancelada e os pagamentos, barrados. A FORGE é uma plataforma de ferramentas: divulgue o que
              ela é, com honestidade.{" "}
              <Link href={legalRoutes.affiliates} className="text-signal underline underline-offset-2">
                Leia os termos completos
              </Link>
              .
            </p>
          </div>
          <div className="mt-10 flex justify-center">
            <Button href={signInPath(SIGNUP)} arrow size="lg">
              Criar conta de afiliado
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
