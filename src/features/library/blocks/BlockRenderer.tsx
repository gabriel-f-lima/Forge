import { RichText } from "@/components/content/RichText";
import type { Block } from "@/types/library";
import { PlaygroundBlock } from "../playgrounds/PlaygroundBlock";
import { CodeBlock, CodeTabs, ConfigBlock } from "./code";
import { Diff, FileTree, Terminal } from "./dev";
import { FlowDiagram } from "./FlowDiagram";
import { Decision, Quiz, Sequence, StepBadge, StepCheck } from "./interactive";
import { InterfaceMock } from "./InterfaceMock";
import { Callout, Definitions, Heading, ImageBlock, List, Paragraph, TableBlock, VideoNote } from "./static";

interface BlockRendererProps {
  blocks: Block[];
  /** Escopo para progresso persistido (ex.: slug do documento + seção). */
  scope?: string;
}

/** Mapa tipo de bloco → componente. Um tipo novo de bloco = um caso aqui. */
export function BlockRenderer({ blocks, scope }: BlockRendererProps) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "paragraph":
            return <Paragraph key={i} text={b.text} />;
          case "heading":
            return <Heading key={i} text={b.text} />;
          case "list":
            return <List key={i} {...b} />;
          case "callout":
            return <Callout key={i} {...b} />;
          case "code":
            return <CodeBlock key={i} {...b} />;
          case "codeTabs":
            return <CodeTabs key={i} {...b} />;
          case "config":
            return <ConfigBlock key={i} {...b} />;
          case "table":
            return <TableBlock key={i} {...b} />;
          case "definitions":
            return <Definitions key={i} {...b} />;
          case "flow":
            return <FlowDiagram key={i} {...b} />;
          case "interface":
            return <InterfaceMock key={i} {...b} />;
          case "image":
            return <ImageBlock key={i} {...b} />;
          case "video":
            return <VideoNote key={i} video={b.video} />;
          case "playground":
            return <PlaygroundBlock key={i} {...b} />;
          case "quiz":
            return <Quiz key={i} {...b} />;
          case "decision":
            return <Decision key={i} {...b} />;
          case "sequence":
            return <Sequence key={i} {...b} />;
          case "fileTree":
            return <FileTree key={i} {...b} />;
          case "terminal":
            return <Terminal key={i} {...b} />;
          case "diff":
            return <Diff key={i} {...b} />;
          case "steps": {
            const key = `forge:biblioteca:passos:${scope ?? "global"}:${i}`;
            return (
              <ol key={i} className="relative my-8">
                <span aria-hidden="true" className="absolute top-3 bottom-3 left-[0.6875rem] w-px bg-ink-700" />
                {b.steps.map((s, si) => (
                  <li key={si} className="relative pb-12 pl-10 last:pb-0">
                    {scope ? (
                      <StepBadge storageKey={key} step={String(si)} index={si + 1} />
                    ) : (
                      <span aria-hidden="true" className="absolute top-0.5 left-0 flex size-[1.375rem] items-center justify-center bg-ink-50 font-mono text-[0.625rem] font-semibold text-void">
                        {String(si + 1).padStart(2, "0")}
                      </span>
                    )}
                    <h3 className="text-lg leading-snug font-semibold text-ink-50 md:text-xl">
                      <span className="sr-only">Passo {si + 1}: </span>
                      <RichText text={s.title} />
                    </h3>
                    <div className="mt-1">
                      <BlockRenderer blocks={s.blocks} />
                    </div>
                    {scope && <StepCheck storageKey={key} step={String(si)} />}
                  </li>
                ))}
              </ol>
            );
          }
        }
      })}
    </>
  );
}
