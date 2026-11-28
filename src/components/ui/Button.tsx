import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Corners } from "@/components/matrix/Corners";
import { LinkPending } from "./LinkPending";
import { cn } from "@/lib/utils/cn";
import { PixelArrow } from "./PixelArrow";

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

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[0.8125rem] gap-2.5",
  md: "h-11 px-5 text-sm gap-3",
  lg: "h-14 px-6 text-[0.9375rem] gap-4 md:h-16 md:px-7",
};

const variants: Record<Variant, string> = {
  primary:
    "bg-signal text-void font-semibold hover:bg-signal-bright shadow-[0_0_0_1px_rgb(45_255_133/0.4),0_8px_40px_-12px_rgb(45_255_133/0.55)]",
  secondary: "border border-ink-600 bg-ink-950/60 text-ink-50 backdrop-blur-sm hover:border-ink-400 hover:bg-ink-900",
  ghost: "text-ink-200 hover:text-ink-50",
};

function Inner({ variant, arrow, children }: { variant: Variant; arrow: boolean; children: ReactNode }) {
  return (
    <>
      {variant === "secondary" && <Corners size={4} hover="expand" />}
      {variant === "primary" && (
        <span
          aria-hidden="true"
          className="bg-matrix pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 [--m-cell:2px] [--m-color:rgb(3_4_3/0.22)] [--m-size:6px] group-hover:opacity-100"
        />
      )}
      <span className="relative">{children}</span>
      {arrow && (
        <span className="relative flex items-center overflow-hidden">
          <PixelArrow className="transition-transform duration-500 ease-(--ease-forge) group-hover:translate-x-[140%]" />
          <PixelArrow className="absolute -translate-x-[140%] transition-transform duration-500 ease-(--ease-forge) group-hover:translate-x-0" />
        </span>
      )}
    </>
  );
}

/** Botão da FORGE: cantos retos, seta de quadrados, textura de malha no hover. */
export function Button(props: ButtonAsLink | ButtonAsButton) {
  const { variant = "primary", size = "md", arrow = false, className, children } = props;
  const classes = cn(
    "group relative inline-flex select-none items-center justify-center whitespace-nowrap tracking-tight transition-[background-color,border-color,color,box-shadow] duration-300",
    sizes[size],
    variants[variant],
    variant === "ghost" && "px-0",
    className,
  );

  if (props.href !== undefined) {
    const { href, variant: _v, size: _s, arrow: _a, className: _c, children: _ch, ...rest } = props;
    return (
      <Link href={href} className={classes} {...rest}>
        <Inner variant={variant} arrow={arrow}>
          {children}
        </Inner>
        <LinkPending />
      </Link>
    );
  }

  const { variant: _v, size: _s, arrow: _a, className: _c, children: _ch, href: _h, type = "button", ...rest } = props;
  return (
    <button type={type} className={classes} {...rest}>
      <Inner variant={variant} arrow={arrow}>
        {children}
      </Inner>
    </button>
  );
}
