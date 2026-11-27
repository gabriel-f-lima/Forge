import { RichText } from "@/components/content/RichText";
import { pad } from "@/lib/utils/format";
import type { Block } from "@/types/library";
import { CodeBlock, CodeTabs, ConfigBlock } from "./code";
import { FlowDiagram } from "./FlowDiagram";
import { InterfaceMock } from "./InterfaceMock";
import { PlaygroundBlock } from "../playgrounds/PlaygroundBlock";
import { Callout, Definitions, Heading, ImageBlock, List, Paragraph, TableBlock, VideoNote } from "./static";

/** Mapa tipo de bloco → componente. Um tipo novo de bloco = um caso aqui. */
export function BlockRenderer({ blocks }: { blocks: Block[] }) {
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
          case "steps":
            return (
              <ol key={i} className="relative my-8">
                <span aria-hidden="true" className="absolute top-3 bottom-3 left-[0.6875rem] w-px bg-ink-700" />
                {b.steps.map((s, si) => (
                  <li key={si} className="relative pb-10 pl-10 last:pb-0">
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 left-0 flex size-[1.375rem] items-center justify-center bg-ink-50 font-mono text-[0.625rem] font-semibold text-void"
                    >
                      {pad(si + 1)}
                    </span>
                    <h3 className="text-lg leading-snug font-semibold text-ink-50 md:text-xl">
                      <span className="sr-only">Passo {si + 1}: </span>
                      <RichText text={s.title} />
                    </h3>
                    <div className="mt-1">
                      <BlockRenderer blocks={s.blocks} />
                    </div>
                  </li>
                ))}
              </ol>
            );
        }
      })}
    </>
  );
}
