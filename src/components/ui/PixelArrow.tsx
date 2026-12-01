import { cn } from "@/lib/utils/cn";

const SHAPES = {
  arrow: [
    [2, 0],
    [3, 1],
    [0, 2],
    [1, 2],
    [2, 2],
    [3, 2],
    [4, 2],
    [3, 3],
    [2, 4],
  ],
  diagonal: [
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
  ],
  plus: [
    [2, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
    [3, 2],
    [4, 2],
    [2, 3],
    [2, 4],
  ],
} as const;

/** Seta construída com quadrados (a linguagem do logo). `diagonal` para links externos; `plus` para criar. */
export function PixelArrow({ className, diagonal = false, shape }: { className?: string; diagonal?: boolean; shape?: keyof typeof SHAPES }) {
  const cells = SHAPES[shape ?? (diagonal ? "diagonal" : "arrow")];
  return (
    <svg viewBox="0 0 5 5" aria-hidden="true" className={cn("size-3 shrink-0", className)} shapeRendering="crispEdges">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />
      ))}
    </svg>
  );
}

/** Seta de pixels que "passa" no hover do botão (ou de qualquer `.group`). */
export function SlideArrow({ className, diagonal = false }: { className?: string; diagonal?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("btn-arrow", className)}>
      <PixelArrow diagonal={diagonal} className="size-[10px]" />
      <PixelArrow diagonal={diagonal} className="size-[10px]" />
    </span>
  );
}
