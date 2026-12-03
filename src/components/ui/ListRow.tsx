import { cn } from "@/lib/utils/cn";

/**
 * Itens de lista com relevo, iguais em toda a plataforma: cada item é uma placa fina
 * (luz em cima, espessura embaixo) separada por um respiro, no lugar de linhas divisórias.
 * Em link ou botão (ou com data-hover) a placa sobe um pouco e acende a borda verde.
 */
export const LIST = "grid min-w-0 grid-cols-1 gap-2 [&>li]:min-w-0";
export const ROW = "row-3d min-w-0 rounded-2xl px-3.5 py-3 sm:px-4";
/** Ação pequena dentro do item (Pix, Link, WhatsApp…): pílula com relevo. */
export const ROW_ACTION =
  "chip-3d inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[0.8125rem] text-ink-200 hover:text-ink-50 disabled:opacity-50";

/** Cor do avatar pela situação: verde (ok), verde-claro (mensal), âmbar (vence logo), vermelho (atrasado). */
export type AvatarTone = "ok" | "mint" | "soon" | "late" | "neutral";
const TONES: Record<AvatarTone, string> = {
  ok: "[--tint:45_255_133]",
  mint: "[--tint:157_255_198]",
  soon: "[--tint:255_201_77]",
  late: "[--tint:255_120_120]",
  neutral: "[--tint:196_210_203]",
};

/** Iniciais do cliente numa pastilha com relevo. */
export function ListAvatar({ text, tone = "neutral", className }: { text: string; tone?: AvatarTone; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("tile-3d size-10 shrink-0 rounded-xl text-[0.8125rem] font-semibold", TONES[tone], className)}>
      {text}
    </span>
  );
}
