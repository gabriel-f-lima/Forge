import Link from "next/link";
import { legal } from "@/config/legal";
import { hostingPackages } from "@/data/plans";
import { Eyebrow } from "./ui";

const hosting = hostingPackages.map((h) => `${h.name} (${h.sites} ${h.sites === 1 ? "site" : "sites"}, R$ ${h.price}/mês)`).join(", ");

/** Perguntas frequentes: respostas fiéis às regras do produto e dos termos de compra. */
const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "Preciso saber programar?",
    a: "Não. A IA cria o site a partir do nome e do tipo do negócio, e você edita clicando direto na página. Para quem programa, a FORGE também tem Biblioteca, Stack Builder e o Agente.",
  },
  {
    q: "Como funciona a prospecção?",
    a: "Você escolhe o nicho e um endereço. A FORGE busca as empresas perto, com telefone e site quando disponíveis, e marca quem ainda não tem site. No Explorer são 30 requisições de busca por mês, num raio de 3 km; no Builder, 100 por mês e 5 km; no Forge, 200 por mês, raio de 15 km e área no mapa.",
  },
  {
    q: "Quem cobra o meu cliente?",
    a: "Você. A FORGE é a sua ferramenta de trabalho: você define o preço e recebe direto do seu cliente. O Agente ajuda a montar a proposta e a mensagem.",
  },
  {
    q: "Como os sites ficam no ar?",
    a: `Com um pacote de hospedagem da FORGE: ${hosting}. O plano Forge já inclui 2 sites. Se preferir, baixe o site em .zip e publique na Vercel ou na Cloudflare.`,
  },
  {
    q: "Qual a diferença entre os planos?",
    a: "As ferramentas são as mesmas nos três; mudam a IA e os limites. Explorer: 1 site por dia, 3 fotos de IA por dia, 30 requisições de prospecção por mês e cerca de 50 mensagens do Agente por mês. Builder: 2 sites por dia, 10 fotos por dia, 100 requisições e cerca de 120 mensagens. Forge: a IA mais avançada na criação dos sites, 3 sites por dia, 10 fotos por dia, 200 requisições num raio de 15 km, 2 sites no ar inclusos e cerca de 200 mensagens do Agente por mês. Cada site é gerado com IA uma vez.",
  },
  {
    q: "Tem plano só para prospectar?",
    a: "Tem. O Prospecção Básico (R$ 39,90 por mês: 50 requisições, raio de 3 km) e o Prospecção Avançado (R$ 69,90: 100 requisições, raio de 10 km e área no mapa) abrem só a prospecção, com o botão de WhatsApp de cada empresa. Eles não incluem IA: nada de sites, fotos, Agente, Laboratórios, Funil ou Cobranças. Para criar o site do cliente, é só subir para o Explorer, o Builder ou o Forge.",
  },
  {
    q: "Como pago? Posso cancelar?",
    a: "Pix ou cartão, pelo Asaas: a FORGE nunca vê os dados do seu cartão. Não há fidelidade. Cancele a renovação quando quiser e o acesso continua até o fim do período já pago.",
  },
  {
    q: "E se eu não gostar?",
    a: (
      <>
        Em até 7 dias corridos do primeiro pagamento você pode desistir sem justificar e recebe 100% do valor de volta. Veja os{" "}
        <Link href="/compras" className="text-signal underline underline-offset-2">
          termos de compra
        </Link>
        .
      </>
    ),
  },
];

export function Faq() {
  return (
    <section id="perguntas" aria-labelledby="perguntas-titulo" className="relative scroll-mt-24 px-(--gutter) py-24 md:py-32">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>Perguntas frequentes</Eyebrow>
          <h2 id="perguntas-titulo" className="font-headline mt-6 text-[clamp(2.4rem,4.8vw,4rem)] text-ink-50">
            Antes de começar.
          </h2>
          <p className="mt-6 max-w-md text-[1.0625rem] leading-relaxed text-ink-300">
            Não achou o que procurava? Escreva para{" "}
            <a href={`mailto:${legal.contactEmail}`} className="text-ink-50 underline decoration-ink-600 underline-offset-4 hover:decoration-signal">
              {legal.contactEmail}
            </a>
            .
          </p>
        </div>
        <div className="grid gap-3">
          {FAQ.map((f, i) => (
            <details key={f.q} className="card-glass group rounded-3xl px-6 open:pb-6 md:px-8" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[1.0625rem] font-semibold text-ink-50 md:text-lg [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="relative grid size-9 shrink-0 place-items-center rounded-full border border-white/10 transition-colors group-open:border-signal group-open:bg-signal/10">
                  <i className="absolute h-0.5 w-3.5 rounded-full bg-ink-100 group-open:bg-signal" />
                  <i className="absolute h-3.5 w-0.5 rounded-full bg-ink-100 transition-transform duration-300 group-open:scale-y-0" />
                </span>
              </summary>
              <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-ink-300">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
