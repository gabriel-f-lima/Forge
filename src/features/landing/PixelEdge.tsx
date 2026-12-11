import { cn } from "@/lib/utils/cn";

const CELL = 12;
const COLS = 80;
/** Chance de cada linha ter quadrado, da borda (cheia) para dentro (rala). */
const DENSITY = [0.92, 0.62, 0.34, 0.14];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Passagem em pixels entre uma faixa escura e uma clara: quadrados da cor da faixa vizinha que se
 * desfazem para dentro da seção (a mesma grade do logo). Vai dentro da seção clara, no topo ou na base.
 */
export function PixelEdge({ side, seed = 7, className }: { side: "top" | "bottom"; seed?: number; className?: string }) {
  const rand = rng(seed);
  const rows = DENSITY.length;
  const cells: { x: number; y: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      if (rand() < DENSITY[r]) cells.push({ x: c * CELL, y: (side === "top" ? r : rows - 1 - r) * CELL });
    }
  }
  const id = `pixel-edge-${side}-${seed}`;
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-x-0 block w-full text-void", side === "top" ? "top-0" : "bottom-0", className)}
      height={rows * CELL}
    >
      <defs>
        <pattern id={id} width={COLS * CELL} height={rows * CELL} patternUnits="userSpaceOnUse">
          {cells.map((p) => (
            <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={CELL} height={CELL} fill="currentColor" />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
