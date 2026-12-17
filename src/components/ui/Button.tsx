import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { LinkPending } from "./LinkPending";
import { SlideArrow } from "./PixelArrow";

type Variant = "primary" | "secondary" | "dark" | "danger" | "ghost";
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

/** Tamanhos do botão FORGE (altura, respiro, texto e o tamanho do chanfro). */
export const BUTTON_SIZES: Record<Size, string> = {
  sm: "h-9 gap-2.5 px-4 text-[0.8125rem] [--cut:7px]",
  md: "h-11 gap-3 px-5 text-sm [--cut:9px]",
  lg: "h-14 gap-3.5 px-7 text-[0.9375rem] [--cut:12px]",
};

const VARIANTS: Record<Variant, string> = {
  primary: "btn-forge",
  secondary: "btn-forge btn-line",
  dark: "btn-forge btn-dark",
  danger: "btn-forge btn-danger",
  ghost: "group inline-flex items-center whitespace-nowrap text-ink-200 transition-colors hover:text-ink-50",
};

/** Classes do botão FORGE para elementos que não usam o componente (ex.: <button> de formulário). */
export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(VARIANTS[variant], variant === "ghost" ? "gap-2.5 text-sm" : BUTTON_SIZES[size], className);
}

/** Botão da FORGE: placa de cantos chanfrados, seta de pixels e brilho de metal quente no hover. */
export function Button(props: ButtonAsLink | ButtonAsButton) {
  const { variant = "primary", size = "md", arrow = false, className, children } = props;
  const classes = buttonClass(variant, size, className);
  const inner = (
    <>
      <span>{children}</span>
      {arrow && <SlideArrow className={size === "lg" ? "[&_svg]:size-[15px]" : undefined} />}
    </>
  );

  if (props.href !== undefined) {
    const { href, variant: _v, size: _s, arrow: _a, className: _c, children: _ch, ...rest } = props;
    return (
      // "#seção" só rola a página: sem pré-carregar a própria página de novo
      <Link href={href} prefetch={href.startsWith("#") ? false : undefined} className={classes} {...rest}>
        {inner}
        <LinkPending />
      </Link>
    );
  }

  const { variant: _v, size: _s, arrow: _a, className: _c, children: _ch, href: _h, type = "button", ...rest } = props;
  return (
    <button type={type} className={classes} {...rest}>
      {inner}
    </button>
  );
}
