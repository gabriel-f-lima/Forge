import Link from "next/link";
import { LIST, ROW } from "@/components/ui/ListRow";
import { siteConfig } from "@/config/site";
import { BlockTitle } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";
import { CopyButton } from "./CopyButton";

/**
 * Textos prontos para divulgar, cada um com um gancho na primeira linha. O público principal é quem
 * faz ou quer fazer sites para negócios locais (quem assina a FORGE). Sem promessa de dinheiro ou
 * resultado (ver termos do programa, item 7): falamos do que a ferramenta faz, nunca de quanto se ganha.
 */
function texts(link: string) {
  const demo = `${link}/demo`;
  return [
    {
      id: "whatsapp",
      tag: "WhatsApp",
      title: "Para quem faz ou quer fazer sites",
      body: `Olha isso 👀

Abri um mapa na FORGE e apareceram vários negócios aqui perto sem site nenhum. A IA monta o site de qualquer um deles em cerca de 1 minuto, você ajusta clicando direto na página e manda a cobrança por Pix ou cartão ali mesmo.

Dá pra ver funcionando sem criar conta: ${demo}`,
    },
    {
      id: "dono",
      tag: "WhatsApp",
      title: "Para o dono de um negócio",
      body: `Oi, [nome]! Procurei a [empresa] no Google e não encontrei um site de vocês. Hoje muita gente pesquisa antes de ligar ou passar na porta.

Com a FORGE dá pra ter um site completo, com textos, fotos e botão de WhatsApp, em poucos minutos e sem programador. Se quiser ver: ${link}`,
    },
    {
      id: "instagram",
      tag: "Instagram",
      title: "Legenda para post ou carrossel",
      body: `Site pronto em 1 minuto. Não é exagero. ⚡

A FORGE encontra no mapa os negócios perto de você que ainda não têm site, a IA monta a página inteira (textos, fotos e layout) e você ajusta clicando direto nela.

Quer ver uma busca de verdade funcionando? 👇
${demo}`,
    },
    {
      id: "reels",
      tag: "Reels e TikTok",
      title: "Roteiro de vídeo de 15 segundos",
      body: `Grave a tela da demonstração (formato vertical) e fale por cima:

0–3s: "Cada ponto verde desse mapa é um negócio aqui perto que não tem site."
3–8s: "A IA da FORGE monta o site de qualquer um deles em cerca de 1 minuto."
8–12s: "Você ajusta, publica e manda a cobrança pelo próprio painel."
12–15s: "Link na bio pra ver funcionando."

Legenda: Quantos negócios sem site tem perto de você? 👀 ${demo}`,
    },
    {
      id: "stories",
      tag: "Stories",
      title: "Sequência de 3 stories",
      body: `1/3: "Quantos negócios perto de você NÃO têm site? Chuta um número 👇" (use a caixa de enquete)

2/3: (vídeo da demonstração) "Eu achei esses aqui em segundos."

3/3: "A IA monta o site de cada um em cerca de 1 minuto. Quer ver?" + figurinha de link: ${demo}`,
    },
    {
      id: "status",
      tag: "Status",
      title: "Frase curta para o status do WhatsApp",
      body: `É sério: um site completo, com textos e fotos, feito por IA em cerca de 1 minuto. Veja funcionando 👉 ${demo}`,
    },
    {
      id: "post",
      tag: "LinkedIn e Facebook",
      title: "Post para quem trabalha com design ou marketing",
      body: `Fazer site para pequeno negócio sempre teve o mesmo problema: achar o cliente demora mais do que fazer o site.

A FORGE junta as duas pontas:
→ um mapa mostra os negócios da região que ainda não estão na internet;
→ a IA monta o site em cerca de 1 minuto, e você ajusta clicando na página;
→ a cobrança (Pix, cartão ou mensalidade) sai pelo próprio painel.

Se você faz sites ou quer começar, vale ver funcionando: ${demo}`,
    },
    {
      id: "email",
      tag: "E-mail",
      title: "Para quem você já conhece",
      body: `Assunto: Lembrei de você quando vi isso

Oi, tudo bem?

Conheci a FORGE e achei a sua cara. Ela mostra num mapa os negócios perto de você que ainda não têm site, a IA monta o site em cerca de 1 minuto e você cobra o cliente por Pix ou cartão no mesmo lugar.

Tem uma demonstração rápida aqui: ${demo}

Qualquer dúvida, é só responder este e-mail.`,
    },
  ];
}

const pages = [
  { href: "/", title: "Página inicial", text: "Apresentação da FORGE e as áreas da plataforma." },
  { href: "/planos", title: "Planos", text: "Explorer, Builder e Forge, com os valores e a hospedagem dos sites." },
  { href: "/afiliados", title: "Programa de afiliados", text: "Como funciona a indicação, a comissão e o repasse." },
];

/** Materiais de divulgação: visíveis para todo afiliado, com ou sem plano. */
export function AffiliateMaterials({ link }: { link: string }) {
  const base = siteConfig.url.replace(/\/$/, "");
  return (
    <section aria-labelledby="materiais" className="grid min-w-0 gap-4">
      <div>
        <BlockTitle id="materiais">Materiais para divulgar</BlockTitle>
        <p className="mt-1 text-[0.875rem] text-ink-400">
          Todos já levam o seu link. Troque o que estiver entre colchetes, como [nome], e mande para uma pessoa de cada vez: mensagem em massa é proibida
          pelos termos.
        </p>
      </div>

      <div className="panel-forge grain grid min-w-0 gap-4 rounded-[24px] p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-6">
        <div className="min-w-0">
          <p className="eyebrow text-signal-bright">Demonstração</p>
          <p className="mt-2 text-[1.0625rem] font-medium text-white">Mostre a prospecção funcionando, sem gastar nada</p>
          <p className="mt-1.5 max-w-xl text-[0.8125rem] leading-relaxed text-[#cdeedb]">
            Uma busca real da FORGE no mapa, com o radar e as empresas marcadas (sem nome, telefone ou endereço), e um site montado pela IA. Grave a tela ou
            mande o link: quem criar conta por ele conta para você.
          </p>
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 md:w-[23rem]">
          <Link href="/demo" target="_blank" rel="noopener noreferrer" className="chip-3d inline-flex h-10 items-center justify-center rounded-xl px-3 text-[0.8125rem] text-ink-50">
            Abrir demonstração ↗
          </Link>
          <CopyButton value={`${link}/demo`} label="Copiar link com meu tópico" className="h-10" />
          <Link href="/demo?modo=gravacao" target="_blank" rel="noopener noreferrer" className="chip-3d inline-flex h-10 items-center justify-center rounded-xl px-3 text-[0.8125rem] text-ink-100">
            Modo gravação ↗
          </Link>
          <Link
            href="/demo?formato=vertical&modo=gravacao"
            target="_blank"
            rel="noopener noreferrer"
            className="chip-3d inline-flex h-10 items-center justify-center rounded-xl px-3 text-[0.8125rem] text-ink-100"
          >
            Vertical (Reels, TikTok) ↗
          </Link>
        </div>
      </div>

      <ul className="grid min-w-0 gap-3 md:grid-cols-2 md:gap-4">
        {texts(link).map((t) => (
          <li key={t.id} className="card-3d flex min-w-0 flex-col gap-3 rounded-[22px] p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[0.6875rem] tracking-[0.14em] text-signal uppercase">{t.tag}</p>
                <p className="mt-1 text-[0.9375rem] font-medium text-ink-50">{t.title}</p>
              </div>
              <CopyButton value={t.body} label="Copiar texto" />
            </div>
            <p className="rounded-2xl bg-black/25 px-4 py-3 text-[0.8125rem] leading-relaxed break-words whitespace-pre-line text-ink-300">{t.body}</p>
          </li>
        ))}
      </ul>

      <ul className={cn(LIST, "md:grid-cols-3 md:gap-3")}>
        {pages.map((p) => (
          <li key={p.href} className={cn(ROW, "flex min-w-0 flex-col gap-2")}>
            <p className="text-[0.9375rem] font-medium text-ink-50">{p.title}</p>
            <p className="text-[0.8125rem] leading-relaxed text-ink-400">{p.text}</p>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
              <Link href={p.href} target="_blank" rel="noopener noreferrer" className="text-[0.8125rem] text-signal underline-offset-2 hover:underline">
                Abrir página ↗
              </Link>
              <CopyButton value={`${base}${p.href === "/" ? "" : p.href}`} label="Copiar endereço" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
