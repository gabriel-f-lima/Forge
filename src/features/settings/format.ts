/** E-mail pela metade (para dizer onde chegou um código sem expor o endereço na tela). */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return "•••";
  const user = email.slice(0, at);
  return `${user.slice(0, Math.min(2, user.length - 1) || 1)}•••${email.slice(at)}`;
}

/** "Chrome no Windows", "Safari no iPhone"... a partir do navegador informado pela sessão. */
export function deviceLabel(ua: string | null | undefined): string {
  if (!ua) return "Aparelho desconhecido";
  const browser = /Edg(e|A|iOS)?\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser\//.test(ua)
        ? "Samsung Internet"
        : /Firefox\/|FxiOS\//.test(ua)
          ? "Firefox"
          : /Chrome\/|CriOS\//.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua) && /Version\//.test(ua)
              ? "Safari"
              : null;
  const os = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android"
        : /Windows/.test(ua)
          ? "Windows"
          : /CrOS/.test(ua)
            ? "Chromebook"
            : /Mac OS X|Macintosh/.test(ua)
              ? "Mac"
              : /Linux/.test(ua)
                ? "Linux"
                : null;
  if (browser && os) return `${browser} no ${os}`;
  return browser ?? os ?? "Aparelho desconhecido";
}

const dateTime = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const dateOnly = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" });

export const whenFull = (iso: string) => dateTime.format(new Date(iso)).replace(",", " às");
export const whenDay = (iso: string) => dateOnly.format(new Date(iso));

/** Navegador e tela, em uma linha curta (vai junto do pedido de suporte, se a pessoa deixar). */
export function browserSummary(ua: string, width: number, height: number, lang: string): string {
  return `${deviceLabel(ua)} · tela ${width}×${height} · ${lang}`.slice(0, 300);
}
