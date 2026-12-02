// node --experimental-strip-types src/features/payments/__tests__/payments.test.ts
import { addDays, brl, cancellable, dateBr, keyHint, monthLabel, parseBrl, statusInfo, validDueDate, whatsappMessage, whatsappUrl } from "../format.ts";
import { open, randomToken, seal, secretBoxReady, sha256Hex } from "../../../lib/crypto/secret-box.ts";

let pass = 0;
let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) pass++;
  else fail++;
  console.log((cond ? "PASS " : "FAIL ") + msg);
}

// ── valores ──
ok(parseBrl("1.200,50") === 120050 && parseBrl("R$ 49,9") === 4990 && parseBrl("49") === 4900, "reais com milhar, vírgula e símbolo");
ok(parseBrl("1200.50") === 120050 && parseBrl("1.200") === 120000 && parseBrl("12.5") === 1250, "ponto decimal e ponto de milhar");
ok(parseBrl("abc") === null && parseBrl("1,2,3") === null && parseBrl("") === null && parseBrl("-5") === null, "texto, vírgulas demais, vazio e negativo são recusados");
ok(brl(120050) === "R$ 1.200,50" && brl(500) === "R$ 5,00", "formato em reais");
ok(dateBr("2026-12-15") === "15/12/2026" && dateBr(null) === "", "data no formato brasileiro sem fuso");
ok(monthLabel("2026-12") === "dez" && monthLabel("2027-01", true) === "jan 27", "nome do mês");

// ── vencimento ──
ok(validDueDate("2026-12-02", "2026-12-02") && validDueDate("2027-12-02", "2026-12-02"), "vencimento de hoje até 1 ano");
ok(!validDueDate("2026-12-01", "2026-12-02") && !validDueDate("2028-01-10", "2026-12-02") && !validDueDate("15/12/2026", "2026-12-02"), "passado, longe demais e formato errado são recusados");
ok(addDays("2026-12-30", 3) === "2027-01-02", "soma de dias vira o ano");

// ── situação ──
ok(statusInfo("RECEIVED", "payment").tone === "ok" && statusInfo("OVERDUE", "payment").label === "Vencida" && statusInfo("DELETED", "payment").label === "Cancelada", "situações das cobranças");
ok(statusInfo("ACTIVE", "subscription").label === "Ativa" && statusInfo("INACTIVE", "subscription").tone === "off", "situações das assinaturas");
ok(cancellable("PENDING", "payment") && cancellable("OVERDUE", "payment") && !cancellable("RECEIVED", "payment") && cancellable("ACTIVE", "subscription") && !cancellable("DELETED", "subscription"), "só cancela o que não foi pago");

// ── WhatsApp ──
const msg = whatsappMessage({ name: "Marta Souza", description: "Site da Lume", cents: 120000, dueDate: "2026-12-15", url: "https://www.asaas.com/i/abc", monthly: false, billingType: "PIX" });
ok(msg.startsWith("Olá, Marta!") && msg.includes("Site da Lume (R$ 1.200,00, vencimento 15/12/2026)") && msg.includes("Pagamento por Pix") && msg.endsWith("https://www.asaas.com/i/abc"), "mensagem da cobrança única com primeiro nome, valor, vencimento e link");
const sub = whatsappMessage({ name: null, description: "Hospedagem", cents: 4990, dueDate: "2026-12-10", url: "https://x.y/i/1", monthly: true, billingType: "CREDIT_CARD" });
ok(sub.startsWith("Olá!") && sub.includes("R$ 49,90 por mês, 1º vencimento 10/12/2026") && sub.includes("no cartão"), "mensagem da assinatura sem nome");
ok(whatsappUrl("11988887777", "Olá!") === "https://wa.me/5511988887777?text=Ol%C3%A1!" && whatsappUrl(null, "x") === null && whatsappUrl("123", "x") === null, "link do WhatsApp com DDI 55; sem celular, nada");
ok(keyHint("$aact_prod_000abcdefXYZ9") === "XYZ9", "final da chave para reconhecer");

// ── cofre ──
delete process.env.INTEGRATIONS_SECRET;
ok(!secretBoxReady(), "sem INTEGRATIONS_SECRET o cofre fica desligado");
let threw = false;
try {
  await seal("x", "c");
} catch {
  threw = true;
}
ok(threw, "sem segredo não cifra nada");
process.env.INTEGRATIONS_SECRET = "teste-segredo-com-mais-de-32-caracteres-123";
const key = "$aact_prod_000MzkwODA2MWY2OGM3MWRlMDU2NWM3MzJlNzZmNGZhZGY6OmEx";
const box = await seal(key, "asaas-key:user-a");
ok(box.startsWith("v1.") && !box.includes(key) && !box.includes("aact"), "chave cifrada não aparece no texto guardado");
ok((await open(box, "asaas-key:user-a")) === key, "abre com o mesmo contexto");
ok((await open(box, "asaas-key:user-b")) === null, "cifra copiada para outra pessoa não abre");
const [v, iv, data] = box.split(".");
const flipped = `${v}.${iv}.${data.slice(0, -2)}${data.slice(-2) === "AA" ? "AB" : "AA"}`;
ok((await open(flipped, "asaas-key:user-a")) === null && (await open("lixo", "asaas-key:user-a")) === null, "cifra alterada ou inválida não abre");
ok((await seal(key, "c")) !== (await seal(key, "c")), "cada cifra usa um vetor novo");
process.env.INTEGRATIONS_SECRET = "outro-segredo-com-mais-de-32-caracteres-456";
ok((await open(box, "asaas-key:user-a")) === null, "segredo trocado: a cifra antiga não abre");
const t = randomToken("fwh_");
ok(/^fwh_[A-Za-z0-9_-]{43}$/.test(t) && t !== randomToken("fwh_"), "token do webhook aleatório, sem espaços, dentro do limite do Asaas");
ok((await sha256Hex("abc")) === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", "hash SHA-256 igual ao do banco");

console.log(`\n${pass} passaram, ${fail} falharam`);
if (fail) process.exit(1);
