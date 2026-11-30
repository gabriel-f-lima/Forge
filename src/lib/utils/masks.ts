/** Formatação enquanto a pessoa digita (o servidor valida e normaliza de novo). */

const digits = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

/** CPF 000.000.000-00 ou CNPJ 00.000.000/0000-00 (também o CNPJ com letras, Receita 2026). */
export function maskDocument(value: string): string {
  const raw = value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 14);
  if (raw.length <= 11 && /^\d*$/.test(raw)) {
    return raw.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
  }
  return raw
    .replace(/^(\w{2})(\w)/, "$1.$2")
    .replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3")
    .replace(/^(\w{2})\.(\w{3})\.(\w{3})(\w)/, "$1.$2.$3/$4")
    .replace(/\/(\w{4})(\d{1,2})$/, "/$1-$2");
}

/** CPF 000.000.000-00 (só números). */
export function maskCpf(value: string): string {
  return maskDocument(digits(value, 11));
}

/** (11) 91234-5678 ou (11) 1234-5678. Números que começam com 0 (0800, 0300) ficam como digitados. */
export function maskPhone(value: string): string {
  if (/^\s*0/.test(value)) return value.replace(/[^\d ]/g, "").slice(0, 15);
  let d = value.replace(/\D/g, "");
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  const ddd = d.slice(0, 2);
  const rest = d.slice(2);
  const split = rest.length > 8 ? 5 : 4;
  return rest.length > split ? `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}` : `(${ddd}) ${rest}`;
}

/** 00000-000. */
export function maskCep(value: string): string {
  const d = digits(value, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/** Número do endereço: algarismos, letras, "/" e "-" (ex.: 123, 45A, S/N). */
export function maskNumber(value: string): string {
  return value.toUpperCase().replace(/[^0-9A-Z/ -]/g, "").slice(0, 10);
}

/** E-mail sem espaços e em minúsculas. */
export function maskEmail(value: string): string {
  return value.replace(/\s/g, "").toLowerCase().slice(0, 254);
}

/** Código numérico (e-mail, 2 fatores): só algarismos. */
export function maskCode(value: string, max = 10): string {
  return digits(value, max);
}

/** Chave PIX aleatória (UUID): minúsculas e hifens no lugar certo. */
export function maskUuid(value: string): string {
  const h = value.toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 32);
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].filter(Boolean).join("-");
}

/** Perfil do Instagram: sem @, sem espaços, só os caracteres que o Instagram aceita. */
export function maskInstagram(value: string): string {
  return value.replace(/^@+/, "").toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 30);
}

/** Endereço de link: sem espaços. */
export function maskUrl(value: string): string {
  return value.replace(/\s/g, "").slice(0, 300);
}
