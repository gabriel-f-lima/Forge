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

// títulos marcantes: só para títulos (doc.ts → FONTS, kind "display" e "script")
const anton = localFont({ src: "../../assets/fonts/sites/anton-latin-400-normal.woff2", variable: "--sf-anton", weight: "400", display: "swap", preload: false });
const bebas = localFont({ src: "../../assets/fonts/sites/bebas-neue-latin-400-normal.woff2", variable: "--sf-bebas", weight: "400", display: "swap", preload: false });
const oswald = localFont({ src: "../../assets/fonts/sites/oswald-latin-wght-normal.woff2", variable: "--sf-oswald", weight: "200 700", display: "swap", preload: false });
const alfaslab = localFont({ src: "../../assets/fonts/sites/alfa-slab-one-latin-400-normal.woff2", variable: "--sf-alfaslab", weight: "400", display: "swap", preload: false });
const abril = localFont({ src: "../../assets/fonts/sites/abril-fatface-latin-400-normal.woff2", variable: "--sf-abril", weight: "400", display: "swap", preload: false });
const righteous = localFont({ src: "../../assets/fonts/sites/righteous-latin-400-normal.woff2", variable: "--sf-righteous", weight: "400", display: "swap", preload: false });
const bungee = localFont({ src: "../../assets/fonts/sites/bungee-latin-400-normal.woff2", variable: "--sf-bungee", weight: "400", display: "swap", preload: false });
const cinzel = localFont({ src: "../../assets/fonts/sites/cinzel-latin-wght-normal.woff2", variable: "--sf-cinzel", weight: "400 900", display: "swap", preload: false });
const italiana = localFont({ src: "../../assets/fonts/sites/italiana-latin-400-normal.woff2", variable: "--sf-italiana", weight: "400", display: "swap", preload: false });
const syne = localFont({ src: "../../assets/fonts/sites/syne-latin-wght-normal.woff2", variable: "--sf-syne", weight: "400 800", display: "swap", preload: false });
const unbounded = localFont({ src: "../../assets/fonts/sites/unbounded-latin-wght-normal.woff2", variable: "--sf-unbounded", weight: "200 900", display: "swap", preload: false });
const fredoka = localFont({ src: "../../assets/fonts/sites/fredoka-latin-wght-normal.woff2", variable: "--sf-fredoka", weight: "300 700", display: "swap", preload: false });
const pacifico = localFont({ src: "../../assets/fonts/sites/pacifico-latin-400-normal.woff2", variable: "--sf-pacifico", weight: "400", display: "swap", preload: false });
const lobster = localFont({ src: "../../assets/fonts/sites/lobster-latin-400-normal.woff2", variable: "--sf-lobster", weight: "400", display: "swap", preload: false });
const yellowtail = localFont({ src: "../../assets/fonts/sites/yellowtail-latin-400-normal.woff2", variable: "--sf-yellowtail", weight: "400", display: "swap", preload: false });
const caveat = localFont({ src: "../../assets/fonts/sites/caveat-latin-wght-normal.woff2", variable: "--sf-caveat", weight: "400 700", display: "swap", preload: false });
const dancing = localFont({ src: "../../assets/fonts/sites/dancing-script-latin-wght-normal.woff2", variable: "--sf-dancing", weight: "400 700", display: "swap", preload: false });
const marker = localFont({ src: "../../assets/fonts/sites/permanent-marker-latin-400-normal.woff2", variable: "--sf-marker", weight: "400", display: "swap", preload: false });

/** Classes que definem as variáveis de todas as fontes (aplicadas na raiz do site). */
export const siteFontVariables = [
  fraunces, playfair, cormorant, dmserif, bricolage, spacegrotesk, outfit, inter, dmsans, manrope, nunito, lora,
  anton, bebas, oswald, alfaslab, abril, righteous, bungee, cinzel, italiana, syne, unbounded, fredoka,
  pacifico, lobster, yellowtail, caveat, dancing, marker,
].map((f) => f.variable).join(" ");
