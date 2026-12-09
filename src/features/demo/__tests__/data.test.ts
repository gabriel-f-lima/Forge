import { cacheWhat, prospectCategories } from "../../prospect/config.ts";
import { categoryOf, DEMO_ALLOWED, parseSnapshot, sampleSnapshot } from "../data.ts";

let pass = 0;
let fail = 0;
const ok = (c: boolean, m: string) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};

const pizza = prospectCategories.find((c) => c.id === "pizzarias")!;
const salao = prospectCategories.find((c) => c.id === "saloes")!;
ok(cacheWhat(pizza) === "q:pizzaria" && cacheWhat(salao) === "beauty_salon", "nicho na chave do cache: texto (q:) ou tipo da TomTom");
ok(DEMO_ALLOWED.length === prospectCategories.length && DEMO_ALLOWED.includes("q:pizzaria"), "todos os nichos da prospecção podem aparecer");
ok(categoryOf("q:pizzaria")?.label === "Pizzarias" && categoryOf("q:qualquer coisa") === null, "busca de texto livre não aparece");

const good = { what: "q:pizzaria", center: [-46.6, -23.5], radius: 3000, searched_at: "2026-12-09T12:00:00Z", total: 3, no_site: 2, whatsapp: 1, pinned: false,
  points: [[-46.601, -23.501, "alta"], [-46.602, -23.502, "media"], [-46.603, -23.503, "roxo"], ["x", 1, "alta"]] };
const s = parseSnapshot(good);
ok(s !== null && s.points.length === 2 && s.total === 2, "pontos com formato errado são descartados");
ok(parseSnapshot({ ...good, what: "q:palavrao" }) === null && parseSnapshot({ ...good, center: [1] }) === null && parseSnapshot(null) === null, "nicho desconhecido ou centro inválido: nada");

const sample = sampleSnapshot();
const inside = sample.points.every(([lon, lat]) => {
  const dx = (lon - sample.center[0]) * 111_320 * Math.cos((sample.center[1] * Math.PI) / 180);
  const dy = (lat - sample.center[1]) * 111_320;
  return Math.hypot(dx, dy) <= sample.radius + 120;
});
ok(sample.sample === true && sample.points.length === 46 && inside, "exemplo ilustrativo: 46 pontos dentro do círculo, marcado como exemplo");
ok(JSON.stringify(sampleSnapshot()) === JSON.stringify(sample), "exemplo sempre igual (sem sortear a cada visita)");

console.log(`\n${pass} passaram, ${fail} falharam`);
if (fail) process.exit(1);
