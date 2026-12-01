import Link from "next/link";
import { siteConfig } from "@/config/site";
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
  { href: "/planos", title: "Planos", text: "Builder e Forge, com os valores e a hospedagem dos sites." },
  { href: "/afiliados", title: "Programa de afiliados", text: "Como funciona a indicação, a comissão e o repasse." },
];

/** Materiais de divulgação: visíveis para todo afiliado, com ou sem plano. */
export function AffiliateMaterials({ link }: { link: string }) {
  const base = siteConfig.url.replace(/\/$/, "");
  return (
    <section aria-labelledby="materiais" className="grid gap-6">
      <div>
        <h2 id="materiais" className="label-sys text-[0.625rem] text-ink-400">
          Materiais para divulgar
        </h2>
        <p className="mt-2 text-[0.8125rem] text-ink-500">Copie um texto, troque o nome do cliente se quiser e envie com o seu link.</p>
      </div>

      <ul className="grid gap-px overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.06] md:grid-cols-2">
        {texts(link).map((t) => (
          <li key={t.id} className="flex flex-col gap-3 bg-ink-950 p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[0.9375rem] text-ink-50">{t.title}</p>
              <CopyButton value={t.body} label="Copiar texto" />
            </div>
            <p className="text-[0.8125rem] leading-relaxed text-ink-300">{t.body}</p>
          </li>
        ))}
      </ul>

      <div className="grid gap-px overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.06] md:grid-cols-3">
        {pages.map((p) => (
          <div key={p.href} className="flex flex-col gap-3 bg-ink-950 p-5">
            <p className="text-[0.9375rem] text-ink-50">{p.title}</p>
            <p className="text-[0.8125rem] leading-relaxed text-ink-400">{p.text}</p>
            <div className="mt-auto flex flex-wrap items-center gap-3">
              <Link href={p.href} target="_blank" rel="noopener noreferrer" className="text-[0.8125rem] text-signal underline underline-offset-2">
                Abrir página
              </Link>
              <CopyButton value={`${base}${p.href === "/" ? "" : p.href}`} label="Copiar endereço" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
