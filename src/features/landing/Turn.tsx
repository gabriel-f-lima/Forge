import { PixelEdge } from "./PixelEdge";
import { Eyebrow } from "./ui";

const BEFORE = [
  "Procurar empresa por empresa no mapa e anotar numa planilha",
  "Levar dias para montar o primeiro layout",
  "Chegar na conversa sem nada para mostrar",
  "Hospedagem, domínio e proposta, cada um num lugar",
];
const AFTER = [
  "Empresas sem site por nicho e bairro, com telefone",
  "Site completo gerado em cerca de 1 minuto",
  "Você mostra o site do cliente, já com o nome dele",
  "Publica na hora e o Agente escreve a proposta",
];

/** A virada: o jeito antigo de vender site x o jeito FORGE (seção clara, para dar respiro). */
export function Turn() {
  return (
    <section aria-labelledby="virada" className="bg-lines-dark relative bg-ink-50 px-(--gutter) py-24 text-void md:py-32">
      <PixelEdge side="top" seed={7} />
      <PixelEdge side="bottom" seed={13} />
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto grid max-w-4xl justify-items-center gap-6 text-center">
          <Eyebrow light>A virada</Eyebrow>
          <h2 id="virada" className="font-headline text-[clamp(2.4rem,5.6vw,4.75rem)] text-balance">
            Vender site nunca foi o difícil. <span className="text-ink-400">Difícil era todo o resto.</span>
          </h2>
        </div>

        <div className="mt-14 grid gap-4 md:mt-20 md:grid-cols-2 md:gap-5">
          <article className="flex flex-col rounded-[28px] bg-void p-8 md:p-10">
            <p className="eyebrow text-ink-400">Do jeito antigo</p>
            <p className="font-headline mt-10 text-[clamp(2rem,3.6vw,3.25rem)] text-ink-400">
              Mais uma planilha. Mais uma mensagem fria. Semanas de trabalho.
            </p>
            <ul className="mt-auto grid pt-12">
              {BEFORE.map((item) => (
                <li key={item} className="flex gap-4 border-t border-white/[0.07] py-4 text-[0.9375rem] text-ink-400">
                  <span aria-hidden="true" className="text-ink-600">✕</span>
                  {item}
                </li>
              ))}
            </ul>
          </article>

          <article className="relative flex flex-col overflow-hidden rounded-[28px] bg-signal p-8 text-void md:p-10">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-72 glow [--glow:rgb(255_255_255/0.4)]" />
            <p className="eyebrow relative text-signal-deep">Com a FORGE</p>
            <p className="font-headline relative mt-10 text-[clamp(2rem,3.6vw,3.25rem)]">Cliente na lista. Site na mão. Venda no primeiro encontro.</p>
            <ul className="relative mt-auto grid pt-12">
              {AFTER.map((item) => (
                <li key={item} className="flex gap-4 border-t border-void/15 py-4 text-[0.9375rem] font-medium">
                  <span aria-hidden="true" className="font-bold">+</span>
                  {item}
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
