// Gera as chaves VAPID dos avisos no celular (Web Push). Rode uma vez: node scripts/vapid-keys.mjs
// Depois cadastre no Worker: VAPID_PUBLIC_KEY (pública) e VAPID_PRIVATE_KEY (secret).
const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
const b64 = (b) => Buffer.from(b).toString("base64url");
console.log(`VAPID_PUBLIC_KEY=${b64(pub)}`);
console.log(`VAPID_PRIVATE_KEY=${jwk.d}`);
