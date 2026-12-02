/**
 * Web Push sem bibliotecas (roda no Worker e no Node): assinatura VAPID (ES256, RFC 8292) e
 * conteúdo cifrado aes128gcm (RFC 8291). Chaves no servidor: VAPID_PUBLIC_KEY (pública, vai
 * para o navegador) e VAPID_PRIVATE_KEY (secret do Worker). Gere com `node scripts/vapid-keys.mjs`.
 */

export interface PushDevice {
  endpoint: string;
  p256dh: string;
  auth: string;
}

const enc = new TextEncoder();

export function b64urlDecode(v: string): Uint8Array<ArrayBuffer> {
  const pad = v.length % 4 ? "=".repeat(4 - (v.length % 4)) : "";
  const bin = atob(v.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function b64urlEncode(bytes: Uint8Array | ArrayBuffer): string {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(parts.reduce((n, p) => n + p.length, 0)));
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8));
}

/** JWK de uma chave P-256 a partir do ponto público (65 bytes) e, se houver, do privado (32 bytes). */
function p256Jwk(publicKey: Uint8Array, privateKey?: Uint8Array): JsonWebKey {
  return {
    kty: "EC",
    crv: "P-256",
    x: b64urlEncode(publicKey.slice(1, 33)),
    y: b64urlEncode(publicKey.slice(33, 65)),
    ...(privateKey ? { d: b64urlEncode(privateKey) } : {}),
    ext: true,
  };
}

/**
 * Cifra o conteúdo para um aparelho (aes128gcm, um registro só). `fixed` existe só para o
 * teste com o exemplo da RFC 8291 (chave efêmera e sal fixos).
 */
export async function encryptPayload(
  payload: string,
  device: Pick<PushDevice, "p256dh" | "auth">,
  fixed?: { asPublic: Uint8Array; asPrivate: Uint8Array; salt: Uint8Array<ArrayBuffer> },
): Promise<Uint8Array<ArrayBuffer>> {
  const uaPublic = b64urlDecode(device.p256dh);
  const authSecret = b64urlDecode(device.auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4 || authSecret.length < 16) throw new Error("push_bad_device");

  let asPublic: Uint8Array<ArrayBuffer>;
  let asPrivateKey: CryptoKey;
  if (fixed) {
    asPublic = concat(fixed.asPublic);
    asPrivateKey = await crypto.subtle.importKey("jwk", p256Jwk(fixed.asPublic, fixed.asPrivate), { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  } else {
    const pair = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
    asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
    asPrivateKey = pair.privateKey;
  }
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asPrivateKey, 256));

  const ikm = await hkdf(authSecret, ecdh, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);

  const plain = concat(enc.encode(payload), new Uint8Array([2])); // 0x02: último registro, sem enchimento
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, plain));

  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = 65;
  return concat(header, asPublic, cipher);
}

/** Cabeçalho Authorization VAPID para o servidor de push do aparelho. */
async function vapidAuth(endpoint: string, keys: { publicKey: string; privateKey: string; subject: string }): Promise<string> {
  const pub = b64urlDecode(keys.publicKey);
  const key = await crypto.subtle.importKey("jwk", p256Jwk(pub, b64urlDecode(keys.privateKey)), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const header = b64urlEncode(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64urlEncode(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: keys.subject })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${header}.${claims}`));
  return `vapid t=${header}.${claims}.${b64urlEncode(sig)}, k=${keys.publicKey}`;
}

export function vapidKeys(): { publicKey: string; privateKey: string; subject: string } | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey || !/^[A-Za-z0-9_-]{80,100}$/.test(publicKey) || !/^[A-Za-z0-9_-]{40,50}$/.test(privateKey)) return null;
  return { publicKey, privateKey, subject: process.env.VAPID_SUBJECT?.trim() || "https://forgebuild.com.br" };
}

export const pushConfigured = () => vapidKeys() !== null;

/** Endereço do aparelho aceito: https e de um serviço de push conhecido (ou o servidor falso local). */
export function allowedEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    const local = process.env.PUSH_TEST_HOST?.trim();
    if (local && u.protocol === "http:" && u.host === local && u.hostname === "127.0.0.1") return true;
    return (
      u.protocol === "https:" &&
      /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com)$/.test(u.hostname)
    );
  } catch {
    return false;
  }
}

/**
 * Envia um aviso. Devolve "ok", "gone" (o aparelho não existe mais: apagar) ou "fail".
 * Nunca lança erro: um aparelho com problema não atrapalha os outros.
 */
export async function sendPush(device: PushDevice, message: { title: string; body: string; url?: string }): Promise<"ok" | "gone" | "fail"> {
  const keys = vapidKeys();
  if (!keys || !allowedEndpoint(device.endpoint)) return "fail";
  try {
    const body = await encryptPayload(JSON.stringify(message), device);
    const res = await fetch(device.endpoint, {
      method: "POST",
      headers: {
        Authorization: await vapidAuth(device.endpoint, keys),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: "86400",
        Urgency: "high",
      },
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404 || res.status === 410) return "gone";
    return res.ok ? "ok" : "fail";
  } catch {
    return "fail";
  }
}
