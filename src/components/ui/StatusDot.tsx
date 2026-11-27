import { cn } from "@/lib/utils/cn";

type Status = "online" | "building" | "idle";

/** Indicador de status quadrado. "online" pulsa em verde. */
export function StatusDot({ status = "online", className }: { status?: Status; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-1.5 shrink-0",
        status === "online" && "animate-pulse-signal bg-signal",
        status === "building" && "bg-warn",
        status === "idle" && "bg-ink-500",
        className,
      )}
    />
  );
}
