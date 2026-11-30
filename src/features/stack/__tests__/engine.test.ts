// node --experimental-strip-types src/features/stack/__tests__/engine.test.ts
import { existsSync } from "node:fs";
import { GUIDES, TOOLS } from "../catalog.ts";
import { fromQuery, parseAnswers, recommend, toMarkdown, toPrompt, toQuery } from "../engine.ts";

let pass = 0;
let fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) pass++;
  else fail++;
  console.log((cond ? "PASS " : "FAIL ") + msg);
}
const tools = (r: ReturnType<typeof recommend>) => r.picks.map((p) => p.tool);

// SaaS no Brasil, iniciante
let a = parseAnswers({ objective: "saas", features: ["auth", "payments", "email", "admin"], scale: "mvp", skill: "beginner", budget: "low", market: "br" });
let r = recommend(a);
ok(["nextjs", "supabase", "asaas", "resend"].every((t) => tools(r).includes(t as never)), "SaaS BR: Next.js, Supabase, Asaas e Resend");
ok(tools(r).includes("vercel"), "iniciante com orçamento: Vercel (mais simples)");
ok(r.warnings.some((w) => w.includes("Vercel")), "avisa que a Vercel grátis não permite uso comercial");
ok(r.steps.some((s) => s.href.includes("cobrancas-com-asaas")) && r.steps.some((s) => s.href === "/prospeccao"), "roteiro com Asaas e prospecção");
ok(r.diagram.edges.some((e) => e.from === "payments" && e.label.includes("webhook")), "diagrama mostra o webhook do pagamento");
ok(r.complexity >= 4 && r.weeks[0] < r.weeks[1], "SaaS: complexidade alta e faixa de semanas");

// mesmo SaaS vendendo no exterior, desenvolvedor, orçamento zero
a = parseAnswers({ ...a, market: "global", skill: "dev", budget: "zero" });
r = recommend(a);
ok(tools(r).includes("stripe") && !tools(r).includes("asaas"), "exterior: Stripe no lugar do Asaas");
ok(tools(r).includes("cloudflare") && !tools(r).includes("vercel"), "orçamento zero: Cloudflare (grátis com uso comercial)");
ok(r.monthly.min === 0, "orçamento zero: começa em R$ 0");

// site sem programar: criador da FORGE
r = recommend(parseAnswers({ objective: "site", features: [], skill: "nocode", budget: "low" }));
ok(tools(r)[0] === "forge-sites" && tools(r).includes("forge-hosting") && !tools(r).includes("supabase"), "site sem programar: criador e hospedagem da FORGE, sem banco");
ok(r.steps.some((s) => s.href === "/projetos") && r.complexity <= 2, "site: roteiro leva aos Projetos e complexidade baixa");
ok(r.oneTime.some((o) => o.label.includes("Domínio")), "site: custo do domínio");

// site de desenvolvedor: Astro
r = recommend(parseAnswers({ objective: "site", features: [], skill: "dev", budget: "low" }));
ok(tools(r)[0] === "astro", "site de dev sem login: Astro");

// app
r = recommend(parseAnswers({ objective: "app", features: ["auth", "files", "payments"], skill: "beginner" }));
ok(tools(r).includes("expo") && tools(r).includes("supabase-edge") && tools(r).includes("supabase-storage"), "app: Expo, Edge Functions e Storage");
ok(r.oneTime.some((o) => o.label.includes("Apple")) && r.oneTime.some((o) => o.label.includes("Google")), "app: contas das lojas");
ok(r.steps.some((s) => s.href.includes("publicar-app-com-expo")), "app: roteiro de publicação nas lojas");
ok(recommend(parseAnswers({ objective: "app", skill: "nocode" })).warnings.some((w) => w.includes("site responsivo")), "app sem programar: aviso honesto");

// automação
r = recommend(parseAnswers({ objective: "automation", features: ["scheduling", "whatsapp", "ai"], skill: "nocode", budget: "low" }));
ok(tools(r).includes("make") && tools(r).includes("whatsapp") && tools(r).includes("claude-api") && !tools(r).includes("nextjs"), "automação sem programar: Make, WhatsApp e IA, sem telas");
ok(r.diagram.edges.some((e) => e.from === "user" && e.to === "automation"), "diagrama: gatilho dispara a automação");
ok(recommend(parseAnswers({ objective: "automation", skill: "dev" })).picks.some((p) => p.tool === "cron"), "automação de dev: tarefas agendadas no código");
ok(recommend(parseAnswers({ objective: "automation", skill: "nocode", budget: "high" })).picks.some((p) => p.tool === "n8n"), "automação com orçamento: n8n");

// agente
r = recommend(parseAnswers({ objective: "agent", features: ["ai"], scale: "growing", skill: "dev" }));
ok(tools(r).includes("claude-api") && tools(r).includes("supabase") && tools(r).includes("sentry"), "agente: IA, banco e monitoramento");
ok(r.picks.find((p) => p.tool === "supabase")!.why.includes("pgvector") && r.steps.some((s) => s.href.includes("agente-com-ferramentas")), "agente: busca por significado e guia de agente");

// custos e avisos
r = recommend(parseAnswers({ objective: "saas", features: ["auth", "ai", "payments"], scale: "scale", skill: "beginner", budget: "low" }));
ok(r.monthly.max > 150 && r.warnings.some((w) => w.includes("acima do orçamento")), "escala grande: avisa que passa do orçamento");
ok(r.costs.every((c) => c.min <= c.max), "faixas de custo coerentes");

// respostas inválidas (link adulterado) viram padrão seguro
const bad = parseAnswers({ objective: "<script>", features: ["auth", "hack", "auth"], scale: "x", skill: 1, budget: null, market: "marte" } as never);
ok(bad.objective === "saas" && bad.features.join() === "auth" && bad.scale === "mvp" && bad.market === "br", "respostas inválidas viram padrão seguro (sem duplicar recurso)");

// link compartilhável vai e volta
a = parseAnswers({ objective: "business", features: ["payments", "email"], scale: "growing", skill: "nocode", budget: "medium", market: "br" });
ok(JSON.stringify(fromQuery(new URLSearchParams(toQuery(a)))) === JSON.stringify(a), "link com as respostas vai e volta igual");
ok(fromQuery(new URLSearchParams("")) === null, "sem respostas no link: nada");

// textos
r = recommend(a);
const md = toMarkdown(a, r);
ok(md.includes("# Stack — Negócio digital") && md.includes("Asaas") && md.includes("Roteiro"), "resumo em Markdown");
const prompt = toPrompt(a, r);
ok(prompt.includes("Chaves e segredos só no servidor") && prompt.includes("webhook confirmar o pagamento"), "prompt para a IA com regras de segurança");

// todos os guias citados existem na Biblioteca e todas as ferramentas têm nome
const missing = Object.values(GUIDES).filter((g) => g.href.startsWith("/biblioteca/") && !existsSync(`src/content/library/${g.href.split("/").pop()}.ts`));
ok(missing.length === 0, `guias da Biblioteca existem${missing.length ? `: faltam ${missing.map((m) => m.href).join(", ")}` : ""}`);
ok(Object.values(TOOLS).every((t) => t.name && t.costNote), "todas as ferramentas com nome e forma de cobrança");

console.log(`\n${pass} passaram, ${fail} falharam`);
process.exit(fail ? 1 : 0);
