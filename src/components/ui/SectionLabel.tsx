import { cn } from "@/lib/utils/cn";

interface SectionLabelProps {
  index?: string;
  children: React.ReactNode;
  className?: string;
}

/** Rótulo de seção no formato de sistema: ■ 02 / PONTO DE PARTIDA */
export function SectionLabel({ index, children, className }: SectionLabelProps) {
  return (
    <p className={cn("label-sys flex items-center gap-3 text-ink-300", className)}>
      <span aria-hidden="true" className="block size-1.5 bg-signal shadow-[0_0_8px_rgb(45_255_133/0.8)]" />
      {index && (
        <>
          <span className="text-ink-100">{index}</span>
          <span aria-hidden="true" className="text-ink-500">
            /
          </span>
        </>
      )}
      <span>{children}</span>
    </p>
  );
}
