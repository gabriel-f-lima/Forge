import assert from "node:assert/strict";
import { test } from "node:test";
import { browserSummary, deviceLabel, maskEmail } from "../format.ts";

test("e-mail pela metade", () => {
  assert.equal(maskEmail("ana.paula@gmail.com"), "an•••@gmail.com");
  assert.equal(maskEmail("ab@x.com"), "a•••@x.com");
  assert.equal(maskEmail("a@x.com"), "a•••@x.com");
  assert.equal(maskEmail("sem-arroba"), "•••");
});

test("nome do aparelho a partir do navegador", () => {
  assert.equal(deviceLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"), "Chrome no Windows");
  assert.equal(deviceLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 Edg/120.0"), "Edge no Windows");
  assert.equal(deviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"), "Safari no iPhone");
  assert.equal(deviceLabel("Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0 Mobile Safari/537.36"), "Samsung Internet no Android");
  assert.equal(deviceLabel("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Gecko/20100101 Firefox/121.0"), "Firefox no Mac");
  assert.equal(deviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) CriOS/120.0 Mobile/15E148 Safari/604.1"), "Chrome no iPhone");
  assert.equal(deviceLabel(null), "Aparelho desconhecido");
  assert.equal(deviceLabel("curl/8.0"), "Aparelho desconhecido");
});

test("resumo do navegador para o suporte", () => {
  assert.equal(browserSummary("Mozilla/5.0 (X11; Linux x86_64) Firefox/121.0", 1280, 720, "pt-BR"), "Firefox no Linux · tela 1280×720 · pt-BR");
});

test("IP pela metade no registro de entrada", async () => {
  const { maskIp } = await import("../../../auth/ip.ts");
  assert.equal(maskIp("189.45.10.20"), "189.45.x.x");
  assert.equal(maskIp("2804:14c:1:2::5"), "2804:14c:…");
  assert.equal(maskIp(" 10.0.0.1 "), "10.0.x.x");
  assert.equal(maskIp("abc"), null);
  assert.equal(maskIp(null), null);
});
