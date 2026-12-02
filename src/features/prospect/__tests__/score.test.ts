import { km, scoreLead, whatsapp } from "../score.ts";

let pass = 0;
let fail = 0;
const ok = (c: boolean, m: string) => {
  if (c) pass++;
  else fail++;
  console.log((c ? "PASS " : "FAIL ") + m);
};

const R = 15_000;
const best = scoreLead({ phones: ["+55 19 99999-0000"], websites: [], distance: 600 }, R);
ok(best.score === 100 && best.chance === "alta" && best.label === "Boa chance", "sem site + WhatsApp + perto = 100, boa chance");
ok(best.reasons.join(" · ") === "sem site · tem WhatsApp · a 600 m", "motivos escritos na ordem: site, telefone, distância");
const fixo = scoreLead({ phones: ["+55 19 3333-0000"], websites: [], distance: 4000 }, R);
ok(fixo.chance === "alta" && fixo.reasons.includes("só telefone fixo"), "fixo vale menos que WhatsApp (sem site perto ainda é boa chance)");
const hasSite = scoreLead({ phones: ["+55 19 99999-0000"], websites: ["https://x.com"], distance: 12_000 }, R);
ok(hasSite.chance === "baixa" && hasSite.reasons[0] === "já tem site", "já tem site e longe = chance baixa");
const mid = scoreLead({ phones: [], websites: [], distance: 9000 }, R);
ok(mid.chance === "media" && mid.reasons.includes("sem telefone"), "sem site mas sem telefone = chance média");
ok(whatsapp("+55 19 99999-0000") === "5519999990000" && whatsapp("+55 19 3333-0000") === null, "WhatsApp só para celular brasileiro");
ok(km(450) === "450 m" && km(2300) === "2,3 km", "distância em m ou km");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
