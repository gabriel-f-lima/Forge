import { cn } from "@/lib/utils/cn";

interface SectionLabelProps {
  index?: string;
  children: React.ReactNode;
  className?: string;
}

/** Rótulo de seção: ponto aceso + caixa alta espaçada (opcionalmente com número). */
export function SectionLabel({ index, children, className }: SectionLabelProps) {
  return (
    <p className={cn("eyebrow flex items-center gap-3 text-signal", className)}>
      <span aria-hidden="true" className="block size-1.5 rounded-full bg-signal shadow-[0_0_14px_2px_rgb(45_255_133/0.7)]" />
      {index && (
        <>
          <span className="text-ink-300">{index}</span>
          <span aria-hidden="true" className="text-ink-600">
            /
          </span>
        </>
      )}
      <span>{children}</span>
    </p>
  );
}
