import { cn } from "@/lib/utils/cn";
import { costLabel } from "./code";
import type { LabOutput } from "./types";

const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;

/** Uma saída da IA: texto como veio, números (tokens, tempo e custo) e, nos experimentos, a correção. */
export function OutputCard({ output, graded = false }: { output: LabOutput; graded?: boolean }) {
  const state = output.error ? "error" : graded ? (output.ok ? "ok" : "fail") : "plain";
  return (
    <article
      className={cn(
        "card-3d grid min-w-0 content-start gap-3 rounded-[24px] p-4 md:p-5",
        state === "ok" && "tint-green",
        state === "fail" && "border-danger/35 [--tint:255_92_92]",
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.875rem] font-semibold text-ink-50">{output.label}</p>
        {state === "ok" && <span className="rounded-full bg-signal/12 px-2.5 py-0.5 text-[0.75rem] font-medium text-signal">Passou</span>}
        {state === "fail" && <span className="rounded-full bg-danger/12 px-2.5 py-0.5 text-[0.75rem] font-medium text-danger">Não passou</span>}
      </header>
      {output.input && (
        <p className="row-3d rounded-xl px-3 py-2 text-[0.75rem] leading-relaxed text-ink-400">
          <span className="text-ink-400">Mensagem: </span>
          {output.input}
        </p>
      )}
      {graded && output.reason && <p className={cn("text-[0.8125rem]", output.ok ? "text-signal" : "text-danger")}>{output.reason}</p>}
      {output.error && !graded ? (
        <p role="alert" className="text-[0.875rem] text-danger">
          {output.error}
        </p>
      ) : (
        output.text && (
          <pre className="well-3d max-h-72 overflow-auto rounded-xl p-3 font-mono text-[0.75rem] leading-relaxed break-words whitespace-pre-wrap text-ink-100">
            {output.text}
          </pre>
        )
      )}
      {!output.error && (
        <p className="flex flex-wrap gap-1.5 text-[0.6875rem] text-ink-300">
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1">{output.tokens_in} tokens de entrada</span>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1">{output.tokens_out} de saída</span>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1">{seconds(output.ms)}</span>
          <span title="Quanto custaria com a sua chave da API" className="rounded-full bg-signal/10 px-2.5 py-1 text-signal">
            {costLabel(output.tokens_in, output.tokens_out)}
          </span>
          {output.truncated && <span className="rounded-full bg-warn/10 px-2.5 py-1 text-warn">resposta cortada</span>}
        </p>
      )}
    </article>
  );
}
