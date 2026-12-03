/** Só o começo do IP: dá para reconhecer a rede sem guardar o endereço. */
export function maskIp(ip: string | null | undefined): string | null {
  const v = (ip ?? "").trim().toLowerCase();
  const v4 = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(v);
  if (v4) return `${v4[1]}.${v4[2]}.x.x`;
  if (/^[0-9a-f:]+$/.test(v) && v.includes(":")) {
    const [a, b] = v.split(":");
    return a ? (b ? `${a}:${b}:…` : `${a}:…`) : null;
  }
  return null;
}
