import { b64urlDecode, b64urlEncode, encryptPayload } from "../webpush.ts";

let pass = 0;
let fail = 0;
const ok = (c: boolean, m: string) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};

// Exemplo da RFC 8291, apêndice A
const plaintext = "When I grow up, I want to be a watermelon";
const asPrivate = b64urlDecode("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw");
const asPublic = b64urlDecode("BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8");
const uaPublic = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
const auth = "BTBZMqHH6r4Tts7J_aSIgg";
const salt = b64urlDecode("DGv6ra1nlYgDCS1FRnbzlw");
const expected = "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";

const out = await encryptPayload(plaintext, { p256dh: uaPublic, auth }, { asPublic, asPrivate, salt });
ok(b64urlEncode(out) === expected, "conteúdo cifrado igual ao exemplo da RFC 8291");
ok(out.length === 21 + 65 + plaintext.length + 1 + 16, "cabeçalho (sal, tamanho, chave) + texto + 1 byte + etiqueta de 16");

// com chave efêmera aleatória o resultado muda a cada envio
const a = await encryptPayload("oi", { p256dh: uaPublic, auth });
const b = await encryptPayload("oi", { p256dh: uaPublic, auth });
ok(b64urlEncode(a) !== b64urlEncode(b), "cada envio usa chave e sal novos");
let bad = false;
try {
  await encryptPayload("oi", { p256dh: "abc", auth });
} catch {
  bad = true;
}
ok(bad, "aparelho com chave inválida é recusado");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
