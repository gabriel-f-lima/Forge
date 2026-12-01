import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { LinkPending } from "./LinkPending";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

interface BaseProps {
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}

type ButtonAsLink = BaseProps & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">;
type ButtonAsButton = BaseProps & { href?: undefined } & Omit<ComponentProps<"button">, "className" | "children">;

const sizes: Record<Size, { base: string; pad: string; arrow: string; dot: string }> = {
  sm: { base: "h-9 text-[0.8125rem] gap-2.5", pad: "px-4", arrow: "pl-4 pr-1", dot: "size-7" },
  md: { base: "h-11 text-sm gap-3", pad: "px-5", arrow: "pl-5 pr-1.5", dot: "size-8" },
  lg: { base: "h-14 text-[0.9375rem] gap-4", pad: "px-7", arrow: "pl-7 pr-2", dot: "size-10" },
};

const variants: Record<Variant, { pill: string; dot: string }> = {
  primary: {
    pill: "bg-signal text-void font-semibold hover:bg-signal-bright shadow-[0_0_0_1px_rgb(45_255_133/0.35),0_14px_44px_-16px_rgb(45_255_133/0.6)]",
    dot: "bg-void text-signal",
  },
  secondary: {
    pill: "border border-white/12 bg-white/[0.04] text-ink-50 backdrop-blur-sm hover:border-white/25 hover:bg-white/[0.07]",
    dot: "bg-white/10 text-ink-50",
  },
  ghost: { pill: "text-ink-200 hover:text-ink-50", dot: "text-current" },
};

function Inner({ variant, size, arrow, children }: { variant: Variant; size: Size; arrow: boolean; children: ReactNode }) {
  return (
    <>
      <span className="relative">{children}</span>
      {arrow && (
        <span
          aria-hidden="true"
          className={cn(
            "relative grid shrink-0 place-items-center rounded-full transition-transform duration-500 ease-(--ease-forge) group-hover:rotate-45",
            variant !== "ghost" && sizes[size].dot,
            variants[variant].dot,
          )}
        >
          <svg viewBox="0 0 16 16" fill="none" className="size-4">
            <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </>
  );
}

/** Botão da FORGE: pílula com o círculo da seta (gira no hover), como no site. */
export function Button(props: ButtonAsLink | ButtonAsButton) {
  const { variant = "primary", size = "md", arrow = false, className, children } = props;
  const classes = cn(
    "group relative inline-flex select-none items-center justify-center overflow-hidden whitespace-nowrap rounded-full tracking-tight transition-[background-color,border-color,color,box-shadow] duration-300 disabled:cursor-not-allowed disabled:opacity-50",
    sizes[size].base,
    variant === "ghost" ? "px-0" : arrow ? sizes[size].arrow : sizes[size].pad,
    variants[variant].pill,
    className,
  );

  if (props.href !== undefined) {
    const { href, variant: _v, size: _s, arrow: _a, className: _c, children: _ch, ...rest } = props;
    return (
      <Link href={href} className={classes} {...rest}>
        <Inner variant={variant} size={size} arrow={arrow}>
          {children}
        </Inner>
        <LinkPending />
      </Link>
    );
  }

  const { variant: _v, size: _s, arrow: _a, className: _c, children: _ch, href: _h, type = "button", ...rest } = props;
  return (
    <button type={type} className={classes} {...rest}>
      <Inner variant={variant} size={size} arrow={arrow}>
        {children}
      </Inner>
    </button>
  );
}
