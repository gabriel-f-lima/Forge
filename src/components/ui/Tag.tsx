import { cn } from "@/lib/utils/cn";

interface TagProps {
  children: React.ReactNode;
  tone?: "neutral" | "signal" | "outline";
  className?: string;
}

/** Etiqueta mono de sistema — módulos, tecnologias, status. */
export function Tag({ children, tone = "neutral", className }: TagProps) {
  return (
    <span
      className={cn(
        "label-sys inline-flex h-6 items-center gap-1.5 px-2 text-[0.625rem] tracking-[0.12em] whitespace-nowrap",
        tone === "neutral" && "bg-ink-800 text-ink-200",
        tone === "signal" && "bg-signal-ghost text-signal",
        tone === "outline" && "border border-ink-600 text-ink-300",
        className,
      )}
    >
      {children}
    </span>
  );
}
