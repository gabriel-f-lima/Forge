/** Faixa com as tecnologias que a FORGE usa por baixo (só nomes; nenhuma parceria implícita). */
const TECH = [
  { name: "Claude", role: "IA dos sites e do Agente" },
  { name: "OpenAI", role: "Fotos geradas" },
  { name: "Next.js", role: "Sites rápidos" },
  { name: "Supabase", role: "Banco e login" },
  { name: "Cloudflare", role: "Hospedagem" },
  { name: "Asaas", role: "Pix e cartão" },
  { name: "TomTom", role: "Mapa da prospecção" },
  { name: "React", role: "Editor visual" },
];

/** Marca de pixels de cada placa: a mesma grade 2×2, com um quadrado aceso em lugar diferente. */
function Pix({ lit }: { lit: number }) {
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-ink-900">
      <span className="grid grid-cols-2 gap-[3px]">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={i === lit ? "block size-[5px] bg-signal shadow-[0_0_6px_rgb(45_255_133/0.7)]" : "block size-[5px] bg-ink-500"} />
        ))}
      </span>
    </span>
  );
}

export function TechStrip() {
  const row = [...TECH, ...TECH];
  return (
    <section aria-label="Tecnologias usadas pela FORGE" className="bg-void pt-4 pb-14 md:pb-20">
      <p className="eyebrow mb-6 px-(--gutter) text-center text-ink-400 md:mb-8">Construída sobre a tecnologia de quem é referência</p>
      <div className="marquee overflow-hidden">
        <ul className="marquee-track gap-3 pr-3 md:gap-4 md:pr-4" style={{ ["--marquee-speed" as string]: "48s" }}>
          {row.map((t, i) => (
            <li
              key={i}
              aria-hidden={i >= TECH.length}
              className="flex w-56 shrink-0 items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-[linear-gradient(180deg,rgb(255_255_255/0.05),rgb(255_255_255/0.015))] px-4 py-3.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] md:w-64 md:px-5 md:py-4"
            >
              <Pix lit={i % 4} />
              <span className="min-w-0">
                <span className="block text-[1.0625rem] font-semibold tracking-tight text-ink-100 md:text-lg">{t.name}</span>
                <span className="block truncate text-[0.75rem] text-ink-400">{t.role}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
