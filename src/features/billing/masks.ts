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

/** (11) 91234-5678 ou (11) 1234-5678. */
export function maskPhone(value: string): string {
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
