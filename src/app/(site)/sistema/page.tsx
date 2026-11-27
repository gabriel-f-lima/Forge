import type { Metadata } from "next";
import { Corners } from "@/components/matrix/Corners";
import { MatrixDivider } from "@/components/matrix/MatrixDivider";
import { MatrixGlyph } from "@/components/matrix/MatrixGlyph";
import { MatrixMeter } from "@/components/matrix/MatrixMeter";
import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatusDot } from "@/components/ui/StatusDot";
import { Tag } from "@/components/ui/Tag";
import { FormPreview } from "@/features/system/FormPreview";
import { pipelineForms, type PipelineFormId } from "@/lib/matrix/forms";
import { glyphs, type GlyphId } from "@/lib/matrix/glyphs";

export const metadata: Metadata = {
  title: "Design system",
  description: "Tokens, tipografia, componentes e a malha de quadrados da FORGE.",
};

const inks = ["void", "ink-950", "ink-900", "ink-850", "ink-800", "ink-700", "ink-600", "ink-500", "ink-400", "ink-300", "ink-200", "ink-100", "ink-50"];
const signals = ["signal-ghost", "signal-deep", "signal-dim", "signal", "signal-bright"];

function Block({ index, title, children }: { index: string; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-ink-700 py-14 md:py-20">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <SectionLabel index={index}>{title}</SectionLabel>
        </div>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </section>
  );
}

export default function SystemPage() {
  return (
    <div className="container-forge pt-[calc(var(--header-h)+4rem)] pb-20">
      <p className="label-sys text-ink-500">FORGE · Design system · v0.1</p>
      <h1 className="font-display mt-6 text-display-xl text-ink-50">
        Sistema
        <br />
        <span className="text-ink-400">de construção.</span>
      </h1>
      <p className="mt-8 mb-16 max-w-xl text-lg leading-relaxed text-ink-300">
        Preto como superfície, verde como sinal, quadrados como matéria-prima. Tudo na interface pode ser montado — e
        desmontado — célula por célula.
      </p>

      <Block index="01" title="Cor">
        <p className="mb-4 text-sm text-ink-400">Superfícies e texto — preto esverdeado, nunca preto puro.</p>
        <ul className="grid grid-cols-4 gap-px border border-ink-700 bg-ink-700 sm:grid-cols-7 lg:grid-cols-13">
          {inks.map((c) => (
            <li key={c} className="bg-void">
              <span className="block aspect-square" style={{ background: `var(--color-${c})` }} />
              <span className="block px-2 py-2 font-mono text-[0.5625rem] text-ink-400">{c}</span>
            </li>
          ))}
        </ul>
        <p className="mt-8 mb-4 text-sm text-ink-400">Sinal — destaque, foco, estado ativo. Nunca fundo dominante.</p>
        <ul className="grid grid-cols-5 gap-px border border-ink-700 bg-ink-700">
          {signals.map((c) => (
            <li key={c} className="bg-void">
              <span className="block h-20" style={{ background: `var(--color-${c})` }} />
              <span className="block px-2 py-2 font-mono text-[0.5625rem] text-ink-400">{c}</span>
            </li>
          ))}
        </ul>
      </Block>

      <Block index="02" title="Tipografia">
        <div className="space-y-8">
          <div>
            <p className="label-sys mb-2 text-[0.5625rem] text-ink-500">display-xl · Archivo 800 · largura 112%</p>
            <p className="font-display text-display-xl text-ink-50">Construir</p>
          </div>
          <div>
            <p className="label-sys mb-2 text-[0.5625rem] text-ink-500">display-wide · largura 125%</p>
            <p className="font-display-wide text-display-md text-ink-50">STACK · AGENT</p>
          </div>
          <div>
            <p className="label-sys mb-2 text-[0.5625rem] text-ink-500">corpo · Geist</p>
            <p className="max-w-xl text-lg leading-relaxed text-ink-200">
              Conhecimento, ferramentas, agentes e recursos práticos para transformar ideias em produtos reais.
            </p>
          </div>
          <div>
            <p className="label-sys mb-2 text-[0.5625rem] text-ink-500">label-sys · Geist Mono</p>
            <p className="label-sys text-ink-300">módulo · status · coordenadas</p>
          </div>
        </div>
      </Block>

      <Block index="03" title="Malha">
        <p className="mb-6 max-w-xl text-sm leading-relaxed text-ink-400">
          Formas da biblioteca, renderizadas pelo motor em canvas. Cada uma se adapta à resolução da malha disponível.
        </p>
        <ul className="grid grid-cols-2 gap-px border border-ink-700 bg-ink-700 md:grid-cols-4">
          {(Object.keys(pipelineForms) as PipelineFormId[]).map((f) => (
            <li key={f} className="bg-ink-950">
              <div className="relative aspect-[4/3]">
                <FormPreview form={f} />
              </div>
              <p className="border-t border-ink-700 px-3 py-2 font-mono text-[0.625rem] text-ink-400">form.{f}</p>
            </li>
          ))}
        </ul>

        <p className="mt-10 mb-4 text-sm text-ink-400">Glifos 7×7 — passe o mouse para acender.</p>
        <ul className="grid grid-cols-4 gap-px border border-ink-700 bg-ink-700 sm:grid-cols-6 lg:grid-cols-10">
          {(Object.keys(glyphs) as GlyphId[]).map((g) => (
            <li key={g} className="group flex flex-col items-center gap-3 bg-void px-2 py-5">
              <MatrixGlyph glyph={g} cell={5} gap={2} hover />
              <span className="font-mono text-[0.5625rem] text-ink-500">{g}</span>
            </li>
          ))}
        </ul>

        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3">
          <div>
            <p className="label-sys mb-3 text-[0.5625rem] text-ink-500">Medidor</p>
            <MatrixMeter total={10} value={6} />
          </div>
          <div>
            <p className="label-sys mb-3 text-[0.5625rem] text-ink-500">Cantos</p>
            <div className="group relative h-16 w-32 border border-ink-700">
              <Corners size={6} hover="expand" />
            </div>
          </div>
          <div>
            <p className="label-sys mb-3 text-[0.5625rem] text-ink-500">Status</p>
            <p className="label-sys flex items-center gap-4 text-ink-300">
              <span className="flex items-center gap-2">
                <StatusDot /> online
              </span>
              <span className="flex items-center gap-2">
                <StatusDot status="building" /> build
              </span>
              <span className="flex items-center gap-2">
                <StatusDot status="idle" /> idle
              </span>
            </p>
          </div>
        </div>
      </Block>

      <MatrixDivider seed={5} className="!px-0" />

      <Block index="04" title="Componentes">
        <div className="flex flex-wrap items-center gap-4">
          <Button arrow>Primário</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost" arrow>
            Discreto
          </Button>
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          <Tag>LEARN</Tag>
          <Tag tone="signal">AGENT</Tag>
          <Tag tone="outline">Next.js</Tag>
        </div>
      </Block>

      <Block index="05" title="Movimento">
        <ul className="grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 sm:grid-cols-3">
          {[
            ["--ease-forge", "cubic-bezier(.16, 1, .3, 1)", "Entradas, revelações"],
            ["--ease-snap", "cubic-bezier(.7, 0, .2, 1)", "Trocas de estado"],
            ["prefers-reduced-motion", "estado final, sem loop", "Sempre respeitado"],
          ].map(([name, value, use]) => (
            <li key={name} className="bg-void p-5">
              <p className="font-mono text-[0.75rem] text-signal">{name}</p>
              <p className="mt-2 font-mono text-[0.6875rem] text-ink-300">{value}</p>
              <p className="mt-4 text-sm text-ink-400">{use}</p>
            </li>
          ))}
        </ul>
      </Block>
    </div>
  );
}
