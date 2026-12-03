"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/auth";
import { createClient } from "@/lib/supabase/server";
import { SHOWCASE_SLUG, showcasePath, type ShowcaseConfig } from "./types";

type Result = { ok: true; config: ShowcaseConfig; message: string } | { ok: false; error: string };

const ERRORS: Record<string, string> = {
  invalid_slug: "Endereço: use de 3 a 32 letras minúsculas, números e hífen (sem começar ou terminar com hífen).",
  slug_taken: "Esse endereço já é de outra pessoa. Tente outro.",
  invalid_name: "Nome: de 2 a 60 letras, sem e-mail nem endereço de site.",
  invalid_bio: "Apresentação: até 280 letras, sem código.",
  invalid_city: "Cidade: até 60 letras.",
  invalid_whatsapp: "WhatsApp: DDD e número, com 10 ou 11 dígitos.",
  showcase_incomplete: "Para ligar a vitrine, preencha o nome e o endereço.",
  rate_limited: "Muitas alterações seguidas. Espere um pouco e tente de novo.",
};

export interface ShowcaseInput {
  enabled: boolean;
  slug: string;
  name: string;
  bio: string;
  city: string;
  whatsapp: string;
  hidden: string[];
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function saveShowcaseAction(input: ShowcaseInput): Promise<Result> {
  const session = await getSession();
  const supabase = session ? await createClient() : null;
  if (!session || !supabase) return { ok: false, error: "Entre na sua conta de novo." };
  const hidden = Array.isArray(input?.hidden) ? input.hidden.filter((h) => typeof h === "string").slice(0, 200) : [];
  const { data, error } = await supabase.rpc("showcase_save", {
    p_enabled: input?.enabled === true,
    p_slug: str(input?.slug, 60),
    p_name: str(input?.name, 120),
    p_bio: str(input?.bio, 600),
    p_city: str(input?.city, 120),
    p_whatsapp: str(input?.whatsapp, 40),
    p_hidden: hidden,
  });
  if (error) {
    const key = Object.keys(ERRORS).find((k) => error.message?.includes(k));
    return { ok: false, error: key ? ERRORS[key] : "Não deu certo agora. Tente de novo em instantes." };
  }
  const config = data as ShowcaseConfig;
  if (config.slug) revalidatePath(showcasePath(config.slug));
  revalidatePath("/", "layout");
  return { ok: true, config, message: config.enabled ? "Vitrine salva e no ar." : "Vitrine salva. Ela está desligada: ninguém vê." };
}

/** O endereço está livre? (aviso antes de salvar) */
export async function slugFreeAction(slug: string): Promise<boolean | null> {
  if (typeof slug !== "string" || !SHOWCASE_SLUG.test(slug)) return false;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("showcase_slug_free", { p_slug: slug });
  return error ? null : data === true;
}
