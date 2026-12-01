import { cn } from "@/lib/utils/cn";

interface TagProps {
  children: React.ReactNode;
  tone?: "neutral" | "signal" | "outline";
  className?: string;
}

/** Etiqueta em pílula — tecnologias, status, categorias. */
export function Tag({ children, tone = "neutral", className }: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[0.6875rem] font-medium whitespace-nowrap",
        tone === "neutral" && "bg-white/[0.06] text-ink-200",
        tone === "signal" && "bg-signal/12 text-signal",
        tone === "outline" && "border border-white/12 text-ink-300",
        className,
      )}
    >
      {children}
    </span>
  );
}
