/**
 * Imagens do site com o GPT Image 2.5 Flare (só no servidor; chave OPENAI_API_KEY).
 * Tamanho e qualidade são decididos aqui, pelo papel da imagem — o navegador não
 * escolhe. Limite: até 2K. Só a abertura (1536×1024) sai em medium; fotos de conteúdo e
 * miniaturas saem em low (1024×1024), bem mais baratas.
 */
export type ImageRole = "hero" | "content" | "thumb";

export const IMAGE_POLICY: Record<ImageRole, { size: string; quality: "low" | "medium" }> = {
  hero: { size: "1536x1024", quality: "medium" },
  content: { size: "1024x1024", quality: "low" },
  thumb: { size: "1024x1024", quality: "low" },
};

/** Preços do GPT Image 2.5 Flare (US$ por milhão de tokens) para estimar o custo no log. */
const PRICE = { textIn: 5, imageOut: 30 };

const key = () => process.env.OPENAI_API_KEY?.trim() || null;
export const openaiConfigured = () => Boolean(key());
const model = () => process.env.OPENAI_IMAGE_MODEL?.trim() || "gpt-image-2.5-flare";
const base = () => (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, "");

export async function generateImage(prompt: string, role: ImageRole): Promise<Uint8Array> {
  const apiKey = key();
  if (!apiKey) throw new Error("images_not_configured");
  const { size, quality } = IMAGE_POLICY[role];
  const res = await fetch(`${base()}/images/generations`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: model(), prompt, size, quality, n: 1, output_format: "webp" }),
    cache: "no-store",
    signal: AbortSignal.timeout(150_000),
  });
  if (!res.ok) throw new Error(`openai_${res.status}`);
  const data = await res.json();
  // o que a OpenAI cobrou de verdade (aparece nos logs do Worker: `wrangler tail`)
  const usage = data?.usage;
  if (usage) {
    const out = Number(usage.output_tokens ?? 0);
    const textIn = Number(usage.input_tokens_details?.text_tokens ?? usage.input_tokens ?? 0);
    const usd = (out * PRICE.imageOut + textIn * PRICE.textIn) / 1_000_000;
    console.log(
      `[imagem] ${role} pedido ${size}/${quality} · entregue ${data.size ?? "?"}/${data.quality ?? "?"} · tokens: saída ${out}, entrada ${textIn} · ~US$ ${usd.toFixed(4)}`,
    );
  }
  const b64 = data?.data?.[0]?.b64_json;
  if (typeof b64 !== "string" || b64.length > 7_000_000) throw new Error("openai_empty");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
