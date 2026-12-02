/** Chave do modo privado neste navegador (ver `privacy.ts`). */
export const PRIVATE_KEY = "forge:privado";

/** Roda antes do conteúdo, no `PlatformLayout` (a CSP já permite script inline do App Router). */
export const privateBootScript = `try{if(localStorage.getItem(${JSON.stringify(PRIVATE_KEY)})==="1")document.documentElement.setAttribute("data-private","")}catch(e){}`;
