"use client";

import { type ReactNode, useState } from "react";
import { cn } from "@/lib/utils/cn";

export type StackNode = { id: string; name: string; role: string; note: string; glyph: ReactNode; hub?: boolean };
export type StackCost = { label: string; hint: string; value: string; share: number };

/**
 * Stack Builder em desenho: quem usa → seu produto → serviços, com o caminho dos dados andando
 * pelas linhas. Passar o mouse, focar ou tocar numa peça mostra o papel dela e como cobra;
 * sem nada escolhido, aparece o custo do mês em cada fase do projeto.
 */
export function StackMap({ columns, costs, checked }: { columns: { title: string; nodes: StackNode[] }[]; costs: StackCost[]; checked: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const current = hover ?? pinned;
  const node = columns.flatMap((c) => c.nodes).find((n) => n.id === current);

  // função (e não componente) para não remontar os botões a cada passada do mouse
  const renderNode = (n: StackNode, col: number, row: number) => (
    <button
      key={n.id}
      type="button"
      aria-label={`${n.name}: ${n.role}`}
      aria-pressed={pinned === n.id}
      data-on={current === n.id || undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n.id)}
      onFocus={() => setHover(n.id)}
      onBlur={() => setHover(null)}
      onClick={() => setPinned((p) => (p === n.id ? null : n.id))}
      style={{ gridColumn: col, gridRow: row }}
      className={cn("focus-item stack-node flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 outline-none", n.hub && "stack-node--hub")}
    >
      <span className="grid size-8 place-items-center">{n.glyph}</span>
      <span className="w-full truncate text-center text-[0.625rem] font-medium">{n.name}</span>
    </button>
  );
  const COL = [1, 3, 5];

  return (
    <div className="relative z-10 grid gap-3">
      <div className="focus-grid stack-map relative grid grid-cols-[1fr_0.45fr_1fr_0.45fr_1fr] gap-y-2 rounded-2xl border border-white/8 bg-void/50 p-3" data-active={current ? "" : undefined} onPointerLeave={() => setHover(null)}>
        {columns.map((c, ci) => (
          <p key={c.title} style={{ gridColumn: COL[ci], gridRow: 1 }} className="truncate pb-0.5 text-center font-mono text-[0.5625rem] tracking-[0.14em] text-ink-500 uppercase">
            {c.title}
          </p>
        ))}
        {columns.flatMap((c, ci) => c.nodes.map((n, ri) => renderNode(n, COL[ci], ri + 2)))}
        {/* ligações entre as colunas, na altura de cada peça, com um ponto levando os dados */}
        {[2, 4].flatMap((col) =>
          [2, 3].map((row) => (
            <span key={`${col}-${row}`} aria-hidden="true" style={{ gridColumn: col, gridRow: row }} className="stack-link pointer-events-none relative grid items-center">
              <span className="h-px w-full bg-gradient-to-r from-white/10 via-signal/45 to-white/10" />
              <span className="stack-flow" style={{ animationDelay: `${(col === 4 ? 0.9 : 0) + (row - 2) * 0.55}s` }} />
            </span>
          )),
        )}
      </div>
      <div className="min-h-[4.25rem]" aria-live="polite">
        {node ? (
          <p key={node.id} className="name-in grid gap-0.5">
            <span className="font-headline text-[1.125rem] leading-tight text-ink-50">{node.name}</span>
            <span className="text-[0.75rem] text-ink-300">{node.role}</span>
            <span className="text-[0.6875rem] text-signal">{node.note}</span>
          </p>
        ) : (
          <div className="grid gap-1.5">
            {costs.map((c) => (
              <div key={c.label} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-2.5 text-[0.6875rem]">
                <span className="truncate text-ink-300" title={c.hint}>
                  {c.label}
                </span>
                <span className="bar-3d h-1.5 overflow-hidden rounded-full">
                  <span className="block h-full rounded-full bg-signal" style={{ width: `${Math.max(4, c.share * 100)}%` }} />
                </span>
                <span className="font-mono text-ink-100 tabular-nums">{c.value}</span>
              </div>
            ))}
            <p className="text-[0.625rem] text-ink-500">Custo por mês desta stack · preços de referência de {checked}</p>
          </div>
        )}
      </div>
    </div>
  );
}
