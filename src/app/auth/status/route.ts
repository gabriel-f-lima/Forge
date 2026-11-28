import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * TEMPORÁRIO — diagnóstico do login: diz se as variáveis do Supabase chegam
 * ao Worker e se ele consegue falar com o Supabase. Mostra só nomes,
 * tamanhos e presença de caracteres invisíveis, nunca valores. Remover depois.
 */
const inspect = (value: string | undefined) => ({
  presente: Boolean(value),
  tamanho: value?.length ?? 0,
  temEspacoOuQuebra: value ? /[\s\u0000-\u001f\u007f﻿]/.test(value) : false,
});

export async function GET() {
  let bindings: string[] = [];
  try {
    bindings = Object.keys(getCloudflareContext().env as Record<string, unknown>);
  } catch {
    bindings = ["(fora da Cloudflare)"];
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;

  let teste: Record<string, unknown> = { executado: false };
  if (url && key) {
    try {
      const res = await fetch(new URL("/auth/v1/settings", url.trim()), { headers: { apikey: key } });
      teste = { executado: true, status: res.status };
    } catch (e) {
      teste = { executado: true, erro: e instanceof Error ? `${e.name}: ${e.message}` : String(e) };
    }
  }

  return Response.json(
    {
      SUPABASE_URL: { ...inspect(url), comecaComHttps: url?.startsWith("https://") ?? false },
      SUPABASE_PUBLISHABLE_KEY: { ...inspect(key), comecaComSbPublishable: key?.startsWith("sb_publishable_") ?? false },
      nomesNosBindings: bindings.filter((k) => /supa/i.test(k)).map((k) => JSON.stringify(k)),
      chamadaAoSupabase: teste,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
