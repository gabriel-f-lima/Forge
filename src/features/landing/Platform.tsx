import { SiteView } from "@/features/sites/SiteView";
import { AutoScrollSite } from "./AutoScrollSite";
import { AgentMock, DashboardMock, EditorMock, ProspectMock } from "./mocks";
import { type PlatformPanel, PlatformTabs } from "./PlatformTabs";
import { showcaseSites, topOf, SHOWCASE_IMAGES } from "./showcase";
import { BrowserFrame, SectionHead } from "./ui";

const site = (id: string) => showcaseSites.find((s) => s.id === id)!;
const thumb = (id: string) => (
  <AutoScrollSite fill>
    <SiteView doc={topOf(site(id).doc)} imageBase={SHOWCASE_IMAGES} preview />
  </AutoScrollSite>
);
const framed = (url: string, body: React.ReactNode) => (
  <BrowserFrame url={url} className="mx-auto max-w-6xl">
    <div className="h-[560px] md:h-[620px]">{body}</div>
  </BrowserFrame>
);

/** A plataforma por dentro: as quatro telas principais, em abas. */
export function Platform() {
  const panels: PlatformPanel[] = [
    {
      id: "prospeccao",
      label: "Prospecção",
      title: "Clientes no mapa, quem não tem site em destaque",
      text: "Busque por nicho e bairro, filtre quem ainda não tem site e comece o site do cliente com um toque.",
      node: framed("forgebuild.com.br/prospeccao", <ProspectMock />),
    },
    {
      id: "editor",
      label: "Editor",
      title: "Edite como quem mexe num documento",
      text: "Clique no texto para escrever, troque cores e fotos e veja como fica no celular antes de publicar.",
      node: framed(
        "forgebuild.com.br/editor",
        <EditorMock
          preview={
            <AutoScrollSite auto time={30} fill>
              <SiteView doc={site("confeitaria").doc} imageBase={SHOWCASE_IMAGES} preview />
            </AutoScrollSite>
          }
        />,
      ),
    },
    {
      id: "agente",
      label: "Agente FORGE",
      title: "Um copiloto que conhece os seus sites",
      text: "Propostas, preço, roteiro de abordagem e a stack certa para o projeto. Ele lê o site do cliente antes de responder.",
      node: framed("forgebuild.com.br/agente", <AgentMock />),
    },
    {
      id: "painel",
      label: "Painel",
      title: "Seu uso, seus sites e o próximo passo",
      text: "Acompanhe a prospecção do mês, os sites no ar e o que falta para fechar o próximo cliente.",
      node: framed(
        "forgebuild.com.br/painel",
        <DashboardMock
          sites={[
            { name: site("pizzaria").name, label: site("pizzaria").label, node: thumb("pizzaria") },
            { name: site("barbearia").name, label: site("barbearia").label, node: thumb("barbearia") },
          ]}
        />,
      ),
    },
  ];

  return (
    <section id="plataforma" aria-labelledby="plataforma-titulo" className="relative scroll-mt-24 overflow-hidden px-(--gutter) py-24 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHead
          id="plataforma-titulo"
          eyebrow="A plataforma por dentro"
          title="Tudo o que você usa para vender, num lugar só."
          text="Sem planilha, sem dez abas abertas. Prospecção, criação, publicação e proposta conversam entre si."
        />
        <div className="mt-12 md:mt-16">
          <PlatformTabs panels={panels} />
        </div>
      </div>
    </section>
  );
}
