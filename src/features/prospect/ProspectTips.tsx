import Link from "next/link";
import { agentHref } from "@/features/agent/link";

const tips = [
  {
    title: "Ligue ou vá pessoalmente",
    text: "Voz e presença passam uma confiança que mensagem nenhuma passa. Use o WhatsApp para marcar a conversa e mandar o link depois, não para vender. Ligue no meio da manhã ou da tarde, fora do horário de pico.",
  },
  {
    title: "Comece por quem não tem site",
    text: "Marque o filtro Sem site: quem não tem site é quem mais ganha com o que você entrega. Quem já tem um site antigo vem depois, com uma proposta de reforma.",
  },
  {
    title: "Chegue com algo pronto",
    text: "Escolha a empresa e comece a produzir antes da conversa. Mostrar o site do cliente, com o nome dele, convence mais do que qualquer explicação.",
  },
  {
    title: "Fale do resultado",
    text: "Mais gente encontrando pelo Google, pedido direto no WhatsApp, cardápio sempre atualizado. Ninguém compra um site feito com IA: compra cliente novo.",
  },
];

/** Nos planos só de prospecção, sem IA: o site pronto vem com o upgrade. */
const readyTip = {
  title: "Chegue com algo pronto",
  text: "Mostrar o site do cliente, com o nome dele, convence mais do que qualquer explicação. Nos planos com IA (Explorer, Builder e Forge), a FORGE monta esse site em cerca de 1 minuto.",
};

/** Como transformar a lista em clientes: fica abaixo da busca. */
export function ProspectTips({ aiIncluded = true }: { aiIncluded?: boolean }) {
  const list = aiIncluded ? tips : tips.map((t) => (t.title === readyTip.title ? readyTip : t));
  return (
    <section aria-labelledby="como-abordar" className="mt-14 md:mt-20">
      <h2 id="como-abordar" className="mb-5 text-[1.125rem] font-semibold tracking-tight text-ink-50">
        Como abordar
      </h2>
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
        {list.map((tip, i) => (
          <li key={tip.title} className="card-glass flex flex-col gap-3 rounded-[22px] p-5 md:p-6">
            <span className="grid size-8 place-items-center rounded-full bg-signal/12 text-[0.75rem] font-semibold text-signal">{i + 1}</span>
            <h3 className="text-[1.0625rem] font-medium text-ink-50">{tip.title}</h3>
            <p className="text-[0.875rem] leading-relaxed text-pretty text-ink-300">{tip.text}</p>
          </li>
        ))}
      </ol>
      {aiIncluded ? (
      <p className="mt-4 text-[0.875rem] text-ink-300">
        Quer o roteiro pronto?{" "}
        <Link
          href={agentHref("Escreva um roteiro de abordagem para oferecer site a [tipo de negócio] da minha cidade: o que falar na ligação, a mensagem de WhatsApp para marcar a conversa e quanto cobrar.")}
          className="text-signal underline underline-offset-2"
        >
          Peça ao Agente FORGE
        </Link>
        .
      </p>
      ) : (
        <p className="mt-4 text-[0.875rem] text-ink-300">
          Quer o site do cliente e o roteiro prontos com IA?{" "}
          <Link href="/planos" className="text-signal underline underline-offset-2">
            Veja os planos Explorer, Builder e Forge
          </Link>
          .
        </p>
      )}
    </section>
  );
}
