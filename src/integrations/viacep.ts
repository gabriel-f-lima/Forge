/**
 * Consulta de CEP no ViaCEP (base pública dos Correios). Só o CEP sai daqui, sem nada da pessoa.
 * Usado para completar rua e bairro do cadastro do cliente no Asaas (o checkout de cartão exige).
 */
export type CepResult = { status: "ok"; street: string; district: string } | { status: "not_found" } | { status: "unavailable" };

function base(): string {
  // servidor simulado dos testes locais (nunca um endereço externo)
  const local = process.env.VIACEP_BASE_URL?.trim();
  return local && /^http:\/\/127\.0\.0\.1:\d+$/.test(local) ? local : "https://viacep.com.br";
}

export async function lookupCep(cep: string): Promise<CepResult> {
  if (!/^\d{8}$/.test(cep)) return { status: "not_found" };
  try {
    const res = await fetch(`${base()}/ws/${cep}/json/`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5_000), cache: "no-store" });
    if (res.status === 400) return { status: "not_found" };
    if (!res.ok) return { status: "unavailable" };
    const d = (await res.json()) as { erro?: unknown; logradouro?: unknown; bairro?: unknown };
    if (d.erro) return { status: "not_found" };
    const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    return { status: "ok", street: text(d.logradouro, 120), district: text(d.bairro, 80) };
  } catch {
    return { status: "unavailable" };
  }
}
