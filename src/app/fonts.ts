import { GeistMono } from "geist/font/mono";
import { GeistPixelSquare } from "geist/font/pixel/square";
import { GeistSans } from "geist/font/sans";
import localFont from "next/font/local";

/** Archivo variável (peso + largura) — títulos expandidos da FORGE. */
export const archivo = localFont({
  src: "../assets/fonts/Archivo-Variable.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

export const fontVariables = [archivo.variable, GeistSans.variable, GeistMono.variable, GeistPixelSquare.variable].join(" ");
