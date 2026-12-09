import Link from "next/link";
import { LIST, ROW } from "@/components/ui/ListRow";
import { siteConfig } from "@/config/site";
import { BlockTitle } from "@/features/platform/ui";
import { cn } from "@/lib/utils/cn";
import { CopyButton } from "./CopyButton";

/** Textos prontos para divulgar. Sem promessa de renda (ver termos do programa). */
function texts(link: string) {
  return [
    {
      id: "whatsapp",
      title: "WhatsApp para um negócio local",
      body: `Oi! Estou usando a FORGE para criar sites para pequenos negócios com IA, em poucos minutos. Se o seu negócio ainda não tem site, dá uma olhada: ${link}`,
    },
    {
      id: "instagram",
      title: "Legenda para Instagram ou TikTok",
      body: `Seu negócio local ainda não tem site? Com a FORGE, a IA monta um site completo em cerca de 1 minuto: textos, fotos e layout. Veja como funciona: ${link}`,
    },
    {
      id: "story",
      title: "Texto para stories",
      body: `Criei um site para um negócio da minha cidade usando IA. Quer um para o seu? ${link}`,
    },
    {
      id: "email",
      title: "E-mail para quem você já conhece",
      body: `Olá, tudo bem? Estou indicando uma ferramenta que cria sites para negócios locais com IA, sem precisar de programador. Se fizer sentido para você, o link é este: ${link}. Qualquer dúvida, é só responder.`,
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
        <p className="mt-1 text-[0.875rem] text-ink-400">Copie um texto, troque o nome do cliente se quiser e envie com o seu link.</p>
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
              <p className="text-[0.9375rem] font-medium text-ink-50">{t.title}</p>
              <CopyButton value={t.body} label="Copiar texto" />
            </div>
            <p className="rounded-2xl bg-black/25 px-4 py-3 text-[0.8125rem] leading-relaxed break-words text-ink-300">{t.body}</p>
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
