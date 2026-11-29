"use server";

import { getSession } from "@/auth";
import { createClient } from "@/lib/supabase/server";
import {
  AFFILIATE_TERMS_VERSION,
  normalizeCode,
  normalizePhone,
  normalizePix,
  normalizeSocial,
  PIX_TYPES,
  SOCIAL_NETWORKS,
  validEmail,
  validFullName,
  type PixType,
  type SocialNetwork,
} from "./config";

type Failure = { ok: false; error: string; field?: string };
type Result = { ok: true } | Failure;

const ERRORS: Record<string, { error: string; field?: string }> = {
  invalid_name: { error: "Informe o nome completo, igual ao do titular da conta bancária.", field: "name" },
  invalid_phone: { error: "Informe um telefone com DDD.", field: "phone" },
  invalid_email: { error: "Informe um e-mail válido.", field: "email" },
  invalid_pix: { error: "A chave PIX não está no formato do tipo escolhido.", field: "pix" },
  invalid_social: { error: "O link não é de um perfil da rede social escolhida.", field: "social" },
  invalid_code: { error: "Tópico inválido: use de 3 a 24 letras minúsculas, números ou hífens.", field: "code" },
  code_taken: { error: "Esse tópico já está em uso. Escolha outro.", field: "code" },
  already_affiliate: { error: "Você já é afiliado." },
  confirmations_required: { error: "Marque todas as confirmações para continuar." },
  terms_outdated: { error: "Os termos foram atualizados. Recarregue a página e leia de novo." },
  reauthentication_required: { error: "Por segurança, confirme o código enviado ao seu e-mail antes de alterar os dados." },
  rate_limited: { error: "Muitas tentativas. Tente de novo amanhã." },
};
const fail = (message?: string): Failure => {
  const key = Object.keys(ERRORS).find((k) => message?.includes(k));
  return key ? { ok: false, ...ERRORS[key] } : { ok: false, error: "Não foi possível salvar agora. Tente de novo." };
};

interface PayoutFields {
  name: unknown;
  phone: unknown;
  email: unknown;
  pixType: unknown;
  pix: unknown;
  network: unknown;
  social: unknown;
  confirmations: unknown;
}

/** Valida e normaliza no servidor (o banco valida de novo). */
function parseFields(f: PayoutFields) {
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const pixType = PIX_TYPES.some((p) => p.id === f.pixType) ? (f.pixType as PixType) : null;
  const network = SOCIAL_NETWORKS.some((s) => s.id === f.network) ? (f.network as SocialNetwork) : null;
  const name = str(f.name).trim().replace(/\s+/g, " ");
  if (!validFullName(name)) return fail("invalid_name");
  const phone = normalizePhone(str(f.phone));
  if (!phone) return fail("invalid_phone");
  const email = str(f.email).trim().toLowerCase();
  if (!validEmail(email)) return fail("invalid_email");
  const pix = pixType ? normalizePix(pixType, str(f.pix)) : null;
  if (!pixType || !pix) return fail("invalid_pix");
  const social = network ? normalizeSocial(network, str(f.social)) : null;
  if (!network || !social) return fail("invalid_social");
  const confirmations = Array.isArray(f.confirmations) ? f.confirmations.filter((c): c is string => typeof c === "string").slice(0, 8) : [];
  return { ok: true as const, values: { name, phone, email, pixType, pix, network, social, confirmations } };
}

export async function registerAffiliateAction(input: PayoutFields & { code: unknown }): Promise<Result> {
  const session = await getSession();
  const supabase = await createClient();
  if (!session || !supabase) return { ok: false, error: "Sua sessão expirou. Entre de novo." };
  const code = normalizeCode(typeof input.code === "string" ? input.code : "");
  if (!code) return fail("invalid_code");
  const parsed = parseFields(input);
  if (!parsed.ok) return parsed;
  const v = parsed.values;
  const { error } = await supabase.rpc("affiliate_register", {
    p_code: code,
    p_name: v.name,
    p_phone: v.phone,
    p_email: v.email,
    p_pix_type: v.pixType,
    p_pix_key: v.pix,
    p_network: v.network,
    p_social: v.social,
    p_terms_version: AFFILIATE_TERMS_VERSION,
    p_confirmations: v.confirmations,
  });
  return error ? fail(error.message) : { ok: true };
}

/** Alterar dados de pagamento: 1) código por e-mail; 2) conferir o código; 3) salvar (até 10 min). */
export async function sendEditCodeAction(): Promise<Result> {
  const supabase = await createClient();
  const { data } = (await supabase?.auth.getClaims()) ?? {};
  const email = typeof data?.claims.email === "string" ? data.claims.email : null;
  if (!supabase || !email) return { ok: false, error: "Sua sessão expirou. Entre de novo." };
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  return error ? { ok: false, error: error.status === 429 ? "Aguarde um minuto para pedir outro código." : "Não foi possível enviar o código." } : { ok: true };
}

export async function verifyEditCodeAction(code: unknown): Promise<Result> {
  const supabase = await createClient();
  const { data } = (await supabase?.auth.getClaims()) ?? {};
  const email = typeof data?.claims.email === "string" ? data.claims.email : null;
  const token = typeof code === "string" ? code.replace(/\s/g, "") : "";
  if (!supabase || !email) return { ok: false, error: "Sua sessão expirou. Entre de novo." };
  if (!/^\d{6,10}$/.test(token)) return { ok: false, error: "Digite apenas os números do código." };
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  return error ? { ok: false, error: "Código inválido ou expirado." } : { ok: true };
}

export async function updateAffiliateAction(input: PayoutFields): Promise<Result> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Sua sessão expirou. Entre de novo." };
  const parsed = parseFields(input);
  if (!parsed.ok) return parsed;
  const v = parsed.values;
  const { error } = await supabase.rpc("affiliate_update", {
    p_name: v.name,
    p_phone: v.phone,
    p_email: v.email,
    p_pix_type: v.pixType,
    p_pix_key: v.pix,
    p_network: v.network,
    p_social: v.social,
    p_confirmations: v.confirmations,
  });
  return error ? fail(error.message) : { ok: true };
}
