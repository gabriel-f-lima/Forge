/**
 * Última busca da prospecção guardada no navegador (localStorage), por conta:
 * continua ao sair do site ou fechar a aba, até a próxima busca — por no máximo
 * 30 dias (os termos da TomTom limitam guardar resultados). Nunca vai para o servidor.
 */
export const SAVED_PREFIX = "forge:prospeccao:";
export const SAVED_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

export const savedKey = (userId: string) => `${SAVED_PREFIX}${userId}`;

/** Ao sair da conta (ou ao guardar a busca de outra conta): apaga as buscas guardadas. */
export function clearSavedSearches(keep?: string) {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(SAVED_PREFIX) && key !== keep) window.localStorage.removeItem(key);
    }
    window.sessionStorage.removeItem("forge:prospeccao"); // formato antigo, só da aba
  } catch {
    // armazenamento bloqueado: nada a apagar
  }
}
