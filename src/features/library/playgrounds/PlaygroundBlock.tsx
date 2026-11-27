"use client";

import dynamic from "next/dynamic";
import { RichText } from "@/components/content/RichText";
import type { PlaygroundId, PlaygroundPreset, Rich } from "@/types/library";
import { playgroundAnchor } from "./anchor";
import { Working } from "./ui";

/**
 * Registro de playgrounds. Cada um é carregado sob demanda: a página só
 * baixa o código do playground que realmente usa.
 * Novo playground = novo componente + uma linha aqui + o id em PlaygroundId.
 */
const loading = () => (
  <div className="border border-ink-700 bg-ink-950">
    <Working label="Carregando playground" />
  </div>
);

const registry: Record<PlaygroundId, React.ComponentType<{ preset?: PlaygroundPreset }>> = {
  "ai-request": dynamic(() => import("./AiRequestPlayground"), { ssr: false, loading }),
  "prompt-template": dynamic(() => import("./PromptTemplatePlayground"), { ssr: false, loading }),
  "json-extract": dynamic(() => import("./JsonExtractPlayground"), { ssr: false, loading }),
  "agent-loop": dynamic(() => import("./AgentLoopPlayground"), { ssr: false, loading }),
  "rag-chunks": dynamic(() => import("./RagChunksPlayground"), { ssr: false, loading }),
  "rls-policy": dynamic(() => import("./RlsPolicyPlayground"), { ssr: false, loading }),
  "ai-cost": dynamic(() => import("./AiCostPlayground"), { ssr: false, loading }),
  "webhook-signature": dynamic(() => import("./WebhookSignaturePlayground"), { ssr: false, loading }),
};

export function PlaygroundBlock({ playground, title, intro, preset }: { playground: PlaygroundId; title: string; intro?: Rich; preset?: PlaygroundPreset }) {
  const Component = registry[playground];
  return (
    <div id={playgroundAnchor(playground)} className="my-8 scroll-mt-28">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-sys flex items-center gap-2.5 text-[0.625rem] text-signal">
            <span aria-hidden="true" className="grid grid-cols-2 gap-px">
              {[1, 1, 1, 0].map((on, i) => (
                <i key={i} className={on ? "block size-[3px] bg-signal" : "block size-[3px]"} />
              ))}
            </span>
            Experimente agora
          </p>
          <h3 className="mt-2 text-xl font-semibold text-ink-50">{title}</h3>
        </div>
      </div>
      {intro && (
        <p className="mb-5 max-w-2xl text-[0.875rem] leading-relaxed text-ink-300">
          <RichText text={intro} />
        </p>
      )}
      <Component preset={preset} />
    </div>
  );
}
