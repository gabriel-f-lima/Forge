/**
 * Cofre de segredos de integração (só no servidor). AES-GCM 256 com a chave derivada do
 * secret INTEGRATIONS_SECRET do Worker. O banco guarda só o texto cifrado ("v1.<iv>.<dados>").
 * O contexto (ex.: "asaas-key:<id da pessoa>") entra como dado autenticado: uma cifra copiada
 * para outra pessoa ou outro uso não abre.
 */
const enc = new TextEncoder();
const dec = new TextDecoder();

const secret = () => process.env.INTEGRATIONS_SECRET?.trim() ?? "";
export const secretBoxReady = () => secret().length >= 32;

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function fromB64url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function aesKey(): Promise<CryptoKey> {
  if (!secretBoxReady()) throw new Error("INTEGRATIONS_SECRET ausente ou curto (mínimo 32 caracteres)");
  const raw = await crypto.subtle.digest("SHA-256", enc.encode(secret()));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function seal(plain: string, context: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(context) }, await aesKey(), enc.encode(plain));
  return `v1.${b64url(iv)}.${b64url(new Uint8Array(data))}`;
}

/** Abre a cifra; null se estiver corrompida, for de outro contexto ou o segredo mudou. */
export async function open(cipher: string, context: string): Promise<string | null> {
  const [v, ivText, dataText] = cipher.split(".");
  const iv = fromB64url(ivText ?? "");
  const data = fromB64url(dataText ?? "");
  if (v !== "v1" || !iv || iv.length !== 12 || !data || data.length < 17) return null;
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: enc.encode(context) }, await aesKey(), data);
    return dec.decode(plain);
  } catch {
    return null;
  }
}

/** Token aleatório (URL-safe, sem espaços), ex.: o authToken do webhook. */
export function randomToken(prefix: string, bytes = 32): string {
  return prefix + b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256Hex(text: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("");
}
