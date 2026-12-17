import { LogoMark } from "@/components/ui/Logo";
import { cn } from "@/lib/utils/cn";
import { BRAND_PATHS } from "./brand-paths";

/** Ferramentas sem desenho livre de uso: as iniciais, no mesmo tamanho dos ícones. */
const MONOGRAM: Record<string, string> = {
  "openai-api": "OA",
  lovable: "Lv",
  "registro-br": ".br",
  asaas: "As",
  canva: "Cv",
};

/** Ícone de uma ferramenta do catálogo, em uma cor só (segue a cor do texto). As da FORGE usam o F. */
export function ToolGlyph({ id, className }: { id: string; className?: string }) {
  if (id.startsWith("forge-")) return <LogoMark size={18} className={className} />;
  const d = BRAND_PATHS[id];
  if (d) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-[1.1rem]", className)}>
        <path d={d} fill="currentColor" />
      </svg>
    );
  }
  return (
    <span aria-hidden="true" className={cn("font-mono text-[0.75rem] leading-none font-semibold tracking-[-0.04em]", className)}>
      {MONOGRAM[id] ?? id.slice(0, 2)}
    </span>
  );
}
