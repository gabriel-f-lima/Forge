import { cn } from "@/lib/utils/cn";
import { BODY, EYES, PALETTE, POSES, rects, SIZE, SPARK, type Pose, type Px } from "./sprites";

export type { Pose } from "./sprites";

function Layer({ pixels, className }: { pixels: readonly Px[]; className?: string }) {
  return (
    <g className={className}>
      {rects(pixels).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={PALETTE[r.c]} />
      ))}
    </g>
  );
}

/**
 * Bit, o mascote da FORGE, em pixel art. Animação só com CSS (piscar, balançar,
 * faísca da antena e os dois quadros da pose); com "menos movimento" fica parado.
 * Use tamanhos múltiplos de 24 (48, 72, 96, 120) para os pixels ficarem nítidos.
 */
export function Mascot({ pose = "idle", size = 96, still = false, label, className }: { pose?: Pose; size?: number; still?: boolean; label?: string; className?: string }) {
  const def = POSES[pose];
  const frames = "frames" in def ? def.frames : undefined;
  const speed = "speed" in def ? def.speed : 1;
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={cn("mascot shrink-0 overflow-visible", still && "mascot-still", className)}
      style={{ "--m-speed": `${speed}s` } as React.CSSProperties}
      data-pose={pose}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <g className="m-bob">
        <Layer pixels={BODY} />
        <Layer pixels={SPARK} className="m-spark" />
        <Layer pixels={EYES[def.eyes]} className={cn("m-glow", def.blink && "m-open")} />
        {def.blink && <Layer pixels={EYES.closed} className="m-glow m-shut" />}
        <Layer pixels={def.fixed} />
        {frames && (
          <>
            <Layer pixels={frames[0]} className="m-f1" />
            <Layer pixels={frames[1]} className="m-f2" />
          </>
        )}
      </g>
    </svg>
  );
}

/** Pose de cada área da plataforma. */
export const AREA_POSE: Record<string, Pose> = {
  painel: "wave",
  projetos: "build",
  prospeccao: "search",
  cobrancas: "coin",
  agente: "think",
  biblioteca: "read",
  laboratorios: "think",
  ferramentas: "build",
  "stack-builder": "build",
  planos: "celebrate",
};
