import { SiteView } from "@/features/sites/SiteView";
import { AutoScrollSite } from "./AutoScrollSite";
import { StepBuild, StepEdit, StepFind, StepPublish } from "./mocks";
import { showcaseSites, topOf, SHOWCASE_IMAGES } from "./showcase";
import { StepsTour } from "./StepsTour";
import { SectionHead } from "./ui";

/** Como funciona: os 4 passos reais com a mesma pizzaria do começo ao fim, cada um com a tela que a pessoa vai ver. */
export function HowItWorks() {
  const pizza = showcaseSites.find((s) => s.id === "pizzaria")!;
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="relative scroll-mt-24 px-(--gutter) py-24 md:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[600px] bg-[radial-gradient(50%_60%_at_50%_0%,rgb(12_90_50/0.35),transparent)]" />
      <div className="mx-auto max-w-7xl">
        <SectionHead
          id="como-funciona-titulo"
          eyebrow="Como funciona"
          title={
            <>
              Do primeiro contato ao <span className="text-gradient-signal">site no ar</span> em uma tarde.
            </>
          }
          text="Quatro passos, tudo dentro da FORGE. Sem programar, sem contratar designer e sem juntar cinco ferramentas diferentes."
        />
        <div className="mt-14 md:mt-20">
          <StepsTour
            steps={[
              {
                id: "encontrar",
                n: "01",
                tag: "Encontrar",
                title: "Ache quem ainda não tem site",
                text: "Escolha o nicho e o bairro. A FORGE lista as empresas perto, com telefone, e mostra quem ainda não está na internet.",
                where: "Prospecção",
                node: <StepFind />,
              },
              {
                id: "criar",
                n: "02",
                tag: "Criar",
                title: "A IA monta o site inteiro",
                text: "Um toque em “Começar a produzir”: a IA planeja o visual, escreve os textos e cria as fotos com o nome e o nicho do negócio.",
                where: "Projetos · Novo site",
                node: <StepBuild />,
              },
              {
                id: "ajustar",
                n: "03",
                tag: "Ajustar",
                title: "Edite clicando na página",
                text: "Troque textos, cores e fotos direto no site, como num documento. Confirme telefone e horário com o dono antes de publicar.",
                where: "Editor",
                node: (
                  <StepEdit
                    preview={
                      <AutoScrollSite className="h-full">
                        <SiteView doc={topOf(pizza.doc, 3)} imageBase={SHOWCASE_IMAGES} preview />
                      </AutoScrollSite>
                    }
                  />
                ),
              },
              {
                id: "vender",
                n: "04",
                tag: "Vender",
                title: "Publique e feche o cliente",
                text: "Ponha no ar com a hospedagem da FORGE ou baixe para a Vercel ou a Cloudflare. O Agente escreve a proposta e a mensagem.",
                where: "Publicar",
                node: <StepPublish />,
              },
            ]}
          />
        </div>
      </div>
    </section>
  );
}
