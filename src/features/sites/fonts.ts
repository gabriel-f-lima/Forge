import localFont from "next/font/local";

/**
 * Fontes dos sites (hospedadas aqui, licença OFL). `preload: false`: cada site só
 * baixa as fontes que usa, quando o texto aparece na tela. O next/font exige as
 * opções escritas por extenso em cada chamada.
 */
const fraunces = localFont({ src: "../../assets/fonts/sites/fraunces-latin-wght-normal.woff2", variable: "--sf-fraunces", weight: "100 900", display: "swap", preload: false });
const playfair = localFont({ src: "../../assets/fonts/sites/playfair-display-latin-wght-normal.woff2", variable: "--sf-playfair", weight: "100 900", display: "swap", preload: false });
const cormorant = localFont({ src: "../../assets/fonts/sites/cormorant-garamond-latin-wght-normal.woff2", variable: "--sf-cormorant", weight: "100 900", display: "swap", preload: false });
const dmserif = localFont({ src: "../../assets/fonts/sites/dm-serif-display-latin-400-normal.woff2", variable: "--sf-dmserif", weight: "400", display: "swap", preload: false });
const bricolage = localFont({ src: "../../assets/fonts/sites/bricolage-grotesque-latin-wght-normal.woff2", variable: "--sf-bricolage", weight: "100 900", display: "swap", preload: false });
const spacegrotesk = localFont({ src: "../../assets/fonts/sites/space-grotesk-latin-wght-normal.woff2", variable: "--sf-spacegrotesk", weight: "100 900", display: "swap", preload: false });
const outfit = localFont({ src: "../../assets/fonts/sites/outfit-latin-wght-normal.woff2", variable: "--sf-outfit", weight: "100 900", display: "swap", preload: false });
const inter = localFont({ src: "../../assets/fonts/sites/inter-latin-wght-normal.woff2", variable: "--sf-inter", weight: "100 900", display: "swap", preload: false });
const dmsans = localFont({ src: "../../assets/fonts/sites/dm-sans-latin-wght-normal.woff2", variable: "--sf-dmsans", weight: "100 900", display: "swap", preload: false });
const manrope = localFont({ src: "../../assets/fonts/sites/manrope-latin-wght-normal.woff2", variable: "--sf-manrope", weight: "100 900", display: "swap", preload: false });
const nunito = localFont({ src: "../../assets/fonts/sites/nunito-latin-wght-normal.woff2", variable: "--sf-nunito", weight: "100 900", display: "swap", preload: false });
const lora = localFont({ src: "../../assets/fonts/sites/lora-latin-wght-normal.woff2", variable: "--sf-lora", weight: "100 900", display: "swap", preload: false });

/** Classes que definem as variáveis de todas as fontes (aplicadas na raiz do site). */
export const siteFontVariables = [fraunces, playfair, cormorant, dmserif, bricolage, spacegrotesk, outfit, inter, dmsans, manrope, nunito, lora].map((f) => f.variable).join(" ");
