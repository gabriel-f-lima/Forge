/** Chave do modo privado neste navegador (ver `privacy.ts`). */
export const PRIVATE_KEY = "forge:privado";

/** Roda antes do conteúdo, no `PlatformLayout` (a CSP já permite script inline do App Router). */
export const privateBootScript = `try{if(localStorage.getItem(${JSON.stringify(PRIVATE_KEY)})==="1")document.documentElement.setAttribute("data-private","")}catch(e){}`;

/** Menu lateral recolhido (só ícones) neste navegador. */
export const MENU_KEY = "forge:menu";

/** Também antes de pintar: o menu já nasce no tamanho escolhido, sem "pular". */
export const menuBootScript = `try{if(localStorage.getItem(${JSON.stringify(MENU_KEY)})==="mini")document.documentElement.setAttribute("data-sb","mini")}catch(e){}`;
