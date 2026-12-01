/** Faixa com as tecnologias que a FORGE usa por baixo (só nomes; nenhuma parceria implícita). */
const TECH = ["Claude", "OpenAI", "Next.js", "Supabase", "Cloudflare", "Asaas", "TomTom", "React"];

export function TechStrip() {
  const row = [...TECH, ...TECH];
  return (
    <section aria-label="Tecnologias usadas pela FORGE" className="border-y border-white/[0.06] bg-void py-8 md:py-10">
      <p className="eyebrow mb-6 text-center text-ink-400">Construída sobre a tecnologia de quem é referência</p>
      <div className="marquee overflow-hidden">
        <ul className="marquee-track gap-14 pr-14 md:gap-20 md:pr-20" style={{ ["--marquee-speed" as string]: "38s" }}>
          {row.map((name, i) => (
            <li key={i} aria-hidden={i >= TECH.length} className="flex shrink-0 items-center gap-3 text-[1.375rem] font-semibold tracking-tight text-ink-400 md:text-[1.625rem]">
              <span aria-hidden="true" className="grid grid-cols-2 gap-[2px]">
                <i className="block size-[4px] bg-signal" />
                <i className="block size-[4px] bg-ink-600" />
                <i className="block size-[4px] bg-ink-600" />
                <i className="block size-[4px] bg-ink-600" />
              </span>
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
