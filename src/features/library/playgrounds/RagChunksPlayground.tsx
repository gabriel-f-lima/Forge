"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { CopyButton } from "../blocks/code";
import { estimateTokens } from "./lib/ai-request";
import { chunkText, normalizeWord, rank, sampleDocument, sampleQuestions } from "./lib/rag";
import { Field, fieldClass, Panel } from "./ui";

/** Playground: divida um documento em trechos e veja quais a busca recupera para uma pergunta. */
export default function RagChunksPlayground() {
  const [doc, setDoc] = useState(sampleDocument);
  const [size, setSize] = useState(60);
  const [overlap, setOverlap] = useState(10);
  const [question, setQuestion] = useState(sampleQuestions[0]);
  const [topK, setTopK] = useState(2);

  const chunks = useMemo(() => chunkText(doc, size, Math.min(overlap, size - 1)), [doc, size, overlap]);
  const ranked = useMemo(() => rank(chunks, question), [chunks, question]);
  const top = useMemo(() => [...ranked].filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, topK), [ranked, topK]);
  const topIds = new Set(top.map((t) => t.chunk.index));
  const maxScore = Math.max(0.0001, ...ranked.map((r) => r.score));

  const prompt = top.length
    ? `${top.map((t) => `<trecho indice="${t.chunk.index + 1}">\n${t.chunk.text}\n</trecho>`).join("\n\n")}\n\nResponda à pergunta usando apenas os trechos acima. Cite o índice do trecho usado. Se a resposta não estiver nos trechos, diga que não sabe.\n\nPergunta: ${question}`
    : "Nenhum trecho relevante encontrado. Ajuste a pergunta ou o tamanho dos trechos.";

  const highlight = (text: string, matched: string[]) => {
    if (!matched.length) return text;
    return text.split(/(\s+)/).map((w, i) =>
      matched.includes(normalizeWord(w)) ? (
        <mark key={i} className="bg-signal/20 text-signal-bright">
          {w}
        </mark>
      ) : (
        <span key={i}>{w}</span>
      ),
    );
  };

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="space-y-4 bg-ink-950 p-4 md:p-5">
        <Field label="Documento" hint={`${doc.split(/\s+/).filter(Boolean).length} palavras`} htmlFor="rag-doc">
          <textarea id="rag-doc" rows={9} value={doc} onChange={(e) => setDoc(e.target.value)} className={cn(fieldClass, "resize-y text-[0.75rem] leading-relaxed")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tamanho do trecho" hint={`${size} palavras`} htmlFor="rag-size">
            <input id="rag-size" type="range" min={20} max={200} step={10} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-[#2dff85]" />
          </Field>
          <Field label="Sobreposição" hint={`${overlap} palavras`} htmlFor="rag-overlap">
            <input id="rag-overlap" type="range" min={0} max={Math.floor(size / 2)} step={5} value={Math.min(overlap, Math.floor(size / 2))} onChange={(e) => setOverlap(Number(e.target.value))} className="w-full accent-[#2dff85]" />
          </Field>
        </div>
        <Field label="Pergunta" htmlFor="rag-q">
          <input id="rag-q" value={question} onChange={(e) => setQuestion(e.target.value)} className={fieldClass} />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {sampleQuestions.map((q) => (
            <button key={q} type="button" onClick={() => setQuestion(q)} className={cn("rounded-lg border px-2 py-1 text-left text-[0.6875rem] transition-colors", q === question ? "border-signal/60 text-ink-50" : "border-ink-700 text-ink-400 hover:text-ink-100")}>
              {q}
            </button>
          ))}
        </div>
        <Field label="Trechos enviados ao modelo" hint={`top ${topK}`} htmlFor="rag-k">
          <input id="rag-k" type="range" min={1} max={4} value={topK} onChange={(e) => setTopK(Number(e.target.value))} className="w-full accent-[#2dff85]" />
        </Field>
      </div>

      <div className="flex min-w-0 flex-col gap-px bg-ink-700">
        <Panel title={`${chunks.length} trechos · relevância`} className="border-0">
          <ol className="max-h-[22rem] overflow-y-auto">
            {ranked.map((r) => {
              const on = topIds.has(r.chunk.index);
              return (
                <li key={r.chunk.index} className={cn("border-b border-white/[0.05] px-4 py-3", on && "bg-signal/[0.05]")}>
                  <div className="mb-1.5 flex items-center gap-3">
                    <span className={cn("font-mono text-[0.625rem]", on ? "text-signal" : "text-ink-400")}>#{r.chunk.index + 1}</span>
                    <span aria-hidden="true" className="flex flex-1 gap-[2px]">
                      {Array.from({ length: 10 }, (_, k) => (
                        <i key={k} className={cn("block h-1 flex-1", k < Math.round((r.score / maxScore) * 10) ? (on ? "bg-signal" : "bg-ink-500") : "bg-ink-800")} />
                      ))}
                    </span>
                    <span className="font-mono text-[0.625rem] text-ink-400">{r.score.toFixed(2)}</span>
                  </div>
                  <p className={cn("text-[0.75rem] leading-relaxed", on ? "text-ink-100" : "text-ink-400")}>{highlight(r.chunk.text, r.matched)}</p>
                </li>
              );
            })}
          </ol>
        </Panel>
        <Panel title={`Prompt montado · ≈ ${estimateTokens(prompt)} tokens`} aside={<CopyButton text={prompt} label="Copiar" id="rag-prompt" />} className="border-0">
          <pre className="max-h-64 overflow-auto px-4 py-3 font-mono text-[0.6875rem] leading-relaxed whitespace-pre-wrap text-ink-300">{prompt}</pre>
        </Panel>
      </div>
    </div>
  );
}
