import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { routes } from "@/config/site";
import type { SiteBrief } from "./brief";

const before = [
  "Confirme na conversa o que o cliente mais quer: pedidos no WhatsApp, cardápio, agendamento ou catálogo.",
  "Peça a logo e de 3 a 5 fotos reais do lugar. Foto de verdade passa mais confiança que imagem de banco.",
  "Combine valor e prazo antes de começar, de preferência por escrito.",
];

/** Ponto de partida da produção de um site para uma empresa escolhida na prospecção. */
export function NewSiteBrief({ brief }: { brief: SiteBrief }) {
  // tudo como texto puro: a URL pode ter sido montada por qualquer um
  const rows = [
    ["Tipo", brief.tipo],
    ["Endereço", brief.endereco],
    ["Telefone", brief.telefone],
    ["Site atual", brief.site ?? "Não tem"],
  ] as const;

  return (
    <section aria-labelledby="novo-site" className="mt-10 border border-signal/40 bg-ink-950 md:mt-12">
      <div className="p-5 md:p-8">
        <SectionLabel>Novo site · da prospecção</SectionLabel>
        <h2 id="novo-site" className="font-display mt-5 text-3xl text-ink-50 md:text-4xl">
          Site para {brief.empresa}
        </h2>
        <dl className="mt-6 grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 sm:grid-cols-2">
          {rows.map(
            ([term, value]) =>
              value && (
                <div key={term} className="min-w-0 bg-ink-950 p-4">
                  <dt className="label-sys text-[0.625rem] text-ink-500">{term}</dt>
                  <dd className="mt-2 text-[0.9375rem] break-words text-ink-100">{value}</dd>
                </div>
              ),
          )}
        </dl>
        <p className="mt-6 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-300">
          A IA construtora de sites está em construção. Quando ela abrir, a produção começa daqui com este briefing já
          preenchido.
        </p>
      </div>
      <div className="border-t border-ink-700 p-5 md:p-8">
        <h3 className="label-sys text-[0.625rem] text-ink-400">Antes de produzir</h3>
        <ul className="mt-4 grid gap-3">
          {before.map((item) => (
            <li key={item} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink-200">
              <i aria-hidden="true" className="mt-2.5 block size-1.5 shrink-0 bg-signal" />
              {item}
            </li>
          ))}
        </ul>
        <Button href={routes.prospect} variant="secondary" size="sm" className="mt-6">
          Voltar para a prospecção
        </Button>
      </div>
    </section>
  );
}
