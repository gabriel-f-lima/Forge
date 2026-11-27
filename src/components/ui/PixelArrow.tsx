import { cn } from "@/lib/utils/cn";

const ARROW = [
  [2, 0],
  [3, 1],
  [0, 2],
  [1, 2],
  [2, 2],
  [3, 2],
  [4, 2],
  [3, 3],
  [2, 4],
];

const DIAGONAL = [
  [1, 0],
  [2, 0],
  [3, 0],
  [4, 0],
  [4, 1],
  [3, 1],
  [4, 2],
  [2, 2],
  [4, 3],
  [1, 3],
  [0, 4],
];

/** Seta construída com quadrados. `diagonal` para links externos/abrir. */
export function PixelArrow({ className, diagonal = false }: { className?: string; diagonal?: boolean }) {
  const cells = diagonal ? DIAGONAL : ARROW;
  return (
    <svg viewBox="0 0 5 5" aria-hidden="true" className={cn("size-3 shrink-0", className)} shapeRendering="crispEdges">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />
      ))}
    </svg>
  );
}
