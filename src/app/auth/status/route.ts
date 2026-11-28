import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * TEMPORÁRIO — diagnóstico do login: diz se as variáveis do Supabase chegam
 * ao Worker. Mostra só nomes e presença, nunca valores. Remover depois.
 */
export function GET() {
  let bindings: string[] = [];
  try {
    bindings = Object.keys(getCloudflareContext().env as Record<string, unknown>);
  } catch {
    bindings = ["(fora da Cloudflare)"];
  }
  const names = (keys: string[]) => keys.filter((k) => /supa/i.test(k)).map((k) => JSON.stringify(k));
  return Response.json(
    {
      processEnv: {
        SUPABASE_URL: Boolean(process.env.SUPABASE_URL),
        SUPABASE_PUBLISHABLE_KEY: Boolean(process.env.SUPABASE_PUBLISHABLE_KEY),
      },
      nomesNoProcessEnv: names(Object.keys(process.env)),
      nomesNosBindings: names(bindings),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
