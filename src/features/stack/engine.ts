/**
 * Stack Builder: recomendação determinística (sem IA, sem servidor). Regras simples e
 * explicáveis: cada escolha traz o porquê e as alternativas.
 */
import {
  BUDGETS,
  type Budget,
  type Feature,
  FEATURES,
  GUIDES,
  LAYERS,
  type LayerId,
  type Market,
  type Objective,
  OBJECTIVES,
  ONE_TIME,
  PRICES_CHECKED,
  type Scale,
  SCALES,
  type Skill,
  SKILLS,
  type ToolId,
  TOOLS,
  USD_BRL,
} from "./catalog.ts";

export interface Answers {
  objective: Objective;
  features: Feature[];
  scale: Scale;
  skill: Skill;
  budget: Budget;
  market: Market;
}

export interface Pick {
  layer: LayerId;
  tool: ToolId;
  why: string;
  alternatives: ToolId[];
}
export interface CostLine {
  tool: ToolId;
  min: number;
  max: number;
  note: string;
}
export interface Step {
  title: string;
  detail: string;
  href: string;
}
export interface DiagramNode {
  id: string;
  label: string;
  sub: string;
  column: 0 | 1 | 2;
}
export interface DiagramEdge {
  from: string;
  to: string;
  label: string;
}
export interface Result {
  picks: Pick[];
  costs: CostLine[];
  monthly: { min: number; max: number };
  oneTime: { label: string; brl: number; period: string; link: string }[];
  complexity: number;
  weeks: [number, number];
  steps: Step[];
  warnings: string[];
  diagram: { nodes: DiagramNode[]; edges: DiagramEdge[] };
}

const label = <T extends { id: string; label: string }>(list: readonly T[], id: string) => list.find((x) => x.id === id)?.label ?? id;
const brl = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(Math.round(n));

/** Respostas válidas a partir de qualquer entrada (link compartilhado, armazenamento). */
export function parseAnswers(input: Partial<Record<keyof Answers, unknown>>): Answers {
  const pick = <T extends string>(v: unknown, list: readonly { id: T }[], fallback: T): T => (list.some((x) => x.id === v) ? (v as T) : fallback);
  const features = (Array.isArray(input.features) ? input.features : typeof input.features === "string" ? input.features.split(",") : []).filter((f): f is Feature =>
    FEATURES.some((x) => x.id === f),
  );
  return {
    objective: pick(input.objective, OBJECTIVES, "saas"),
    features: [...new Set(features)],
    scale: pick(input.scale, SCALES, "mvp"),
    skill: pick(input.skill, SKILLS, "beginner"),
    budget: pick(input.budget, BUDGETS, "low"),
    market: pick(input.market, [{ id: "br" }, { id: "global" }] as const, "br"),
  };
}

export function recommend(a: Answers): Result {
  const has = (f: Feature) => a.features.includes(f);
  const picks: Pick[] = [];
  const add = (layer: LayerId, tool: ToolId, why: string, alternatives: ToolId[] = []) => picks.push({ layer, tool, why, alternatives });
  const warnings: string[] = [];
  const isStaticSite = a.objective === "site" && !has("auth") && !has("payments") && !has("ai") && !has("admin");
  const needsData =
    has("auth") || has("admin") || has("realtime") || has("search") || has("files") || ["saas", "app", "tool", "agent"].includes(a.objective);

  // ── interface ──
  let ui: ToolId | null = null;
  if (a.objective === "app") {
    ui = "expo";
    add("interface", ui, "Um código só para iPhone e Android, com atualização rápida e boa base de componentes.", ["nextjs"]);
  } else if (a.objective === "site" && a.skill === "nocode" && isStaticSite) {
    ui = "forge-sites";
    add("interface", ui, "Você monta o site no editor visual da FORGE, com IA, sem programar. Já está no seu plano.", ["astro", "nextjs"]);
  } else if (isStaticSite) {
    ui = "astro";
    add("interface", ui, "Sites de conteúdo muito rápidos, sem JavaScript desnecessário, ótimos para SEO.", ["nextjs", "forge-sites"]);
  } else if (a.objective === "automation" && !has("admin")) {
    ui = null; // automação sem tela: só os fluxos
  } else {
    ui = "nextjs";
    const extras = [has("admin") && "painel admin em rotas protegidas", has("auth") && "áreas logadas"].filter(Boolean).join(" e ");
    add("interface", ui, `Telas e servidor no mesmo projeto, com React${extras ? `, ${extras}` : ""}. É a base mais usada com IA como copiloto.`, ["astro"]);
  }

  // ── servidor ──
  const server: { id: string; label: string } | null =
    ui === "nextjs"
      ? { id: "server", label: "Rotas do Next.js" }
      : ui === "expo" && (has("payments") || has("ai") || has("whatsapp") || has("email"))
        ? { id: "server", label: "Edge Functions" }
        : null;
  if (ui === "expo" && server) {
    add("backend", "supabase-edge", "Código de servidor para o que não pode ficar no celular: chaves de API, webhooks de pagamento e chamadas de IA.", ["cloudflare"]);
  }

  // ── automação ──
  let automation: ToolId | null = null;
  if (a.objective === "automation" || has("scheduling") || (has("whatsapp") && a.skill !== "dev")) {
    if (a.skill === "dev") {
      automation = "cron";
      add("automation", automation, "Tarefas agendadas no próprio código (Cron Triggers da Cloudflare ou pg_cron do Supabase): sem mensalidade e versionado no Git.", ["n8n", "make"]);
    } else if (a.budget === "zero" || a.budget === "low") {
      automation = "make";
      add("automation", automation, "Fluxos visuais com plano grátis para começar; bom para conectar planilhas, e-mail e APIs sem programar.", ["n8n"]);
    } else {
      automation = "n8n";
      add("automation", automation, "Fluxos visuais mais flexíveis, com IA e código quando precisar; dá para hospedar você mesmo depois.", ["make", "cron"]);
    }
  }

  // ── banco e login ──
  if (needsData && ui !== "forge-sites") {
    const extras = [has("auth") && "login", has("realtime") && "tempo real", has("search") && "busca por texto", has("files") && "arquivos", (a.objective === "agent" || (has("ai") && has("search"))) && "busca por significado (pgvector)"]
      .filter(Boolean)
      .join(", ");
    add("data", "supabase", `Postgres gerenciado com ${extras || "banco de dados"} e regras de acesso por usuário (RLS) no mesmo lugar.`);
  }

  // ── hospedagem ──
  if (ui === "forge-sites") {
    add("hosting", "forge-hosting", "Site no ar com HTTPS, cache e proteção sem configurar nada. Ou baixe o site e publique na Vercel ou na Cloudflare.", ["cloudflare", "vercel"]);
  } else if (ui === "nextjs" || ui === "astro" || (automation === "cron" && !ui)) {
    const vercel = a.skill === "beginner" && a.budget !== "zero";
    if (vercel) add("hosting", "vercel", "A forma mais simples de publicar Next.js: conecte o GitHub e pronto. Para uso comercial, o plano Pro é obrigatório.", ["cloudflare"]);
    else add("hosting", "cloudflare", "Plano grátis que permite uso comercial e custo baixo ao crescer; roda perto do usuário no Brasil todo.", ["vercel"]);
  }

  // ── pagamentos ──
  if (has("payments")) {
    if (a.market === "br") add("payments", "asaas", "Pix, boleto e cartão no mesmo fluxo, com assinatura recorrente e webhooks. Feito para o Brasil.", ["stripe"]);
    else add("payments", "stripe", "Cartão internacional, assinaturas e checkout prontos, com ótima documentação.", ["asaas"]);
  }

  // ── IA ──
  if (has("ai") || a.objective === "agent") {
    add(
      "ai",
      "claude-api",
      a.objective === "agent"
        ? "Modelos fortes em seguir instruções e usar ferramentas (tool calling), essenciais para um agente que age, não só conversa."
        : "Texto, resumo, classificação e extração com saída em JSON validado. Comece com um modelo menor e suba só se precisar.",
    );
  }

  // ── e-mail, arquivos, WhatsApp ──
  if (has("email")) add("email", "resend", "E-mails de confirmação, recibos e avisos com boa entrega e plano grátis para começar.");
  if (has("files")) {
    if (a.scale === "scale") add("files", "r2", "Armazenamento barato e sem taxa de saída: importa quando muita gente baixa arquivos.", ["supabase-storage"]);
    else if (ui !== "forge-sites") add("files", "supabase-storage", "Arquivos com as mesmas regras de acesso do banco (cada pessoa vê só os seus).", ["r2"]);
  }
  if (has("whatsapp")) add("messaging", "whatsapp", "A API oficial da Meta: sem risco de bloqueio do número como nas soluções não oficiais.");

  // ── erros e métricas ──
  if (a.scale !== "mvp" || a.skill === "dev") add("monitoring", "sentry", "Avisa quando algo quebra para um usuário, com o erro e o contexto, antes de ele reclamar.");
  if (ui && ui !== "expo") add("analytics", "analytics", "Quantas pessoas visitam e de onde vêm, sem cookies e sem banner de consentimento.");

  // ── custos ──
  const costs: CostLine[] = picks
    .filter((p, i, list) => list.findIndex((q) => q.tool === p.tool) === i)
    .map((p) => {
      const t = TOOLS[p.tool];
      const [min, max] = t.monthly[a.scale];
      const fx = t.currency === "USD" ? USD_BRL : 1;
      return { tool: p.tool, min: min * fx, max: max * fx, note: t.costNote };
    });
  const monthly = costs.reduce((acc, c) => ({ min: acc.min + c.min, max: acc.max + c.max }), { min: 0, max: 0 });
  const oneTime: Result["oneTime"] = [];
  if (ui && ui !== "expo") oneTime.push(ONE_TIME.domain);
  if (a.objective === "app") oneTime.push(ONE_TIME.apple, ONE_TIME.google);

  // ── avisos ──
  const budgetMax = BUDGETS.find((b) => b.id === a.budget)!.max;
  const paid = costs.filter((c) => c.min > 0);
  if (a.budget === "zero" && paid.length) {
    warnings.push(`Com R$ 0 por mês, estes itens já cobram: ${paid.map((c) => TOOLS[c.tool].name).join(", ")}. Comece nos planos grátis e passe ao pago quando tiver clientes.`);
  } else if (monthly.max > budgetMax) {
    warnings.push(`O custo pode chegar a ${brl(monthly.max)}/mês nesta escala, acima do orçamento escolhido. Os itens pagos por uso (IA, mensagens) são os que mais variam.`);
  }
  if (picks.some((p) => p.tool === "supabase") && a.scale === "mvp") {
    warnings.push("O plano grátis do Supabase pausa projetos sem uso por uma semana. Com clientes pagantes, use o Pro.");
  }
  if (picks.some((p) => p.tool === "vercel")) warnings.push("O plano grátis da Vercel é só para uso pessoal; vender ou anunciar exige o Pro.");
  if (a.objective === "app" && a.skill === "nocode") {
    warnings.push("App nas lojas sem programar é difícil de manter. Considere começar com um site responsivo e validar antes de ir para as lojas.");
  }
  if (has("whatsapp")) warnings.push("O WhatsApp oficial exige conta comercial verificada na Meta e modelos de mensagem aprovados para iniciar conversas.");
  if (has("ai")) warnings.push("Custos de IA dependem do uso: limite quantas vezes cada usuário pode gerar e registre o consumo desde o começo.");

  // ── complexidade e prazo ──
  const base: Record<Objective, number> = { saas: 4, app: 4, site: 2, automation: 2, agent: 4, tool: 2, business: 3 };
  const weight: Partial<Record<Feature, number>> = { payments: 0.5, ai: 0.5, realtime: 0.5, whatsapp: 0.5, files: 0.25, search: 0.25, admin: 0.25 };
  const raw = base[a.objective] + a.features.reduce((n, f) => n + (weight[f] ?? 0), 0) + (a.scale === "scale" ? 0.5 : 0) - (ui === "forge-sites" ? 1 : 0);
  const complexity = Math.max(1, Math.min(5, Math.round(raw)));
  const baseWeeks: Record<Objective, [number, number]> = { saas: [4, 8], app: [5, 10], site: [1, 2], automation: [1, 2], agent: [2, 5], tool: [2, 4], business: [2, 5] };
  const skillFactor = ui === "forge-sites" ? 0.5 : a.skill === "dev" ? 0.8 : a.skill === "nocode" ? 1.5 : 1.2;
  const extraWeeks = a.features.reduce((n, f) => n + (weight[f] ?? 0.2), 0) * 1.2;
  const weeks: [number, number] = [
    Math.max(1, Math.round((baseWeeks[a.objective][0] + extraWeeks * 0.5) * skillFactor)),
    Math.max(1, Math.round((baseWeeks[a.objective][1] + extraWeeks) * skillFactor)),
  ];

  // ── roteiro ──
  const steps: Step[] = [];
  const step = (g: (typeof GUIDES)[keyof typeof GUIDES], detail: string, title: string = g.title) => steps.push({ title, detail, href: g.href });
  if (a.objective !== "automation" && a.objective !== "site") step(GUIDES.validate, "Converse com 5 a 10 pessoas do público antes de construir. Confirme a dor e quanto pagariam.");
  if (["saas", "tool", "business"].includes(a.objective)) step(GUIDES.saasAnatomy, "Entenda como as peças se encaixam: telas, servidor, banco, pagamentos e webhooks.");
  if (ui === "forge-sites") step(GUIDES.sitesArea, "Crie o site com IA, confirme os dados com o dono e publique.");
  if (has("auth")) step(GUIDES.login, "Login por e-mail ou Google e regras para cada pessoa ver só os próprios dados.");
  if (has("payments")) {
    if (a.market === "br") {
      step(GUIDES.stripeOrAsaas, "Compare taxas e formas de pagamento para o seu público.");
      step(GUIDES.asaas, "Assinatura com Pix e cartão, webhook e liberação do acesso só quando o pagamento confirma.");
    } else step(GUIDES.stripe, "Checkout, assinatura e webhook com liberação do acesso no servidor.");
  }
  if (has("ai") || a.objective === "agent") {
    step(GUIDES.firstAi, "Faça a primeira chamada à IA com a chave só no servidor.");
    step(GUIDES.prompts, "Prompts com variáveis e saída em JSON validado: resultado previsível.");
  }
  if (a.objective === "agent") step(GUIDES.agent, "Dê ferramentas ao agente (buscar, criar, agendar) com limites e confirmação nas ações sensíveis.");
  if ((has("ai") && has("search")) || a.objective === "agent") step(GUIDES.rag, "Respostas com base nos seus documentos, citando a fonte.");
  if (automation) step(GUIDES.automationChoice, "Escolha onde cada fluxo roda e como registrar falhas.");
  if (automation || has("payments") || has("whatsapp")) step(GUIDES.webhooks, "Receba avisos de outros sistemas com segurança (assinatura/token) e sem processar duas vezes.");
  if (has("whatsapp")) step(GUIDES.triage, "Classifique e encaminhe mensagens com IA, com uma pessoa revisando os casos difíceis.");
  if (ui === "expo") step(GUIDES.expo, "Gere os builds e publique na App Store e no Google Play.");
  else if (picks.some((p) => p.tool === "vercel")) step(GUIDES.deployVercel, "Publique e cadastre os webhooks com o endereço de produção.");
  else if (picks.some((p) => p.tool === "cloudflare")) step(GUIDES.deployCloudflare, "Publique e cadastre os webhooks com o endereço de produção.");
  if (["saas", "business", "tool"].includes(a.objective) || (a.objective === "site" && has("payments"))) {
    step(GUIDES.prospectArea, "Encontre negócios da sua cidade e faça os primeiros contatos.", "Encontrar os primeiros clientes");
  }

  // ── diagrama ──
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];
  const node = (id: string, lbl: string, sub: string, column: 0 | 1 | 2) => nodes.push({ id, label: lbl, sub, column });
  const userLabel = a.objective === "tool" ? "Equipe" : a.objective === "automation" ? "Gatilho" : "Seu cliente";
  node("user", userLabel, a.objective === "automation" ? "horário, formulário ou mensagem" : a.objective === "app" ? "no celular" : "no navegador", 0);
  if (ui) {
    node("ui", TOOLS[ui].name, LAYERS.interface, 1);
    edges.push({ from: "user", to: "ui", label: a.objective === "automation" ? "dispara" : "usa" });
  }
  if (server) {
    node("server", server.label, LAYERS.backend, 1);
    if (ui) edges.push({ from: "ui", to: "server", label: "pede e envia dados" });
  }
  const core = server ? "server" : ui ? "ui" : automation ? "automation" : "user";
  if (automation) {
    node("automation", TOOLS[automation].name, LAYERS.automation, 1);
    edges.push(a.objective === "automation" ? { from: "user", to: "automation", label: "dispara" } : { from: "automation", to: core, label: "roda tarefas" });
  }
  const service = (layer: LayerId, id: string, edge: { label: string; inbound?: boolean }) => {
    const p = picks.find((x) => x.layer === layer);
    if (!p) return;
    node(id, TOOLS[p.tool].name, LAYERS[layer], 2);
    const from = a.objective === "automation" && automation ? "automation" : core;
    edges.push(edge.inbound ? { from: id, to: from, label: edge.label } : { from, to: id, label: edge.label });
  };
  service("data", "data", { label: "lê e grava" });
  if (ui === "expo" && picks.some((p) => p.layer === "data")) edges.push({ from: "ui", to: "data", label: "login e dados (com regras)" });
  service("payments", "payments", { label: "avisa o pagamento (webhook)", inbound: true });
  if (picks.some((p) => p.layer === "payments")) edges.push({ from: core, to: "payments", label: "cria a cobrança" });
  service("ai", "ai", { label: "pede texto ou ação" });
  service("email", "email", { label: "envia e-mail" });
  service("files", "files", { label: "guarda arquivos" });
  service("messaging", "messaging", { label: "mensagens nos dois sentidos" });

  return { picks, costs, monthly, oneTime, complexity, weeks, steps, warnings, diagram: { nodes, edges } };
}

// ── textos para copiar ───────────────────────────────────────────────────

export function toMarkdown(a: Answers, r: Result): string {
  const lines = [
    `# Stack — ${label(OBJECTIVES, a.objective)}`,
    "",
    `Recursos: ${a.features.map((f) => label(FEATURES, f)).join(", ") || "nenhum extra"} · Escala: ${label(SCALES, a.scale)} · Experiência: ${label(SKILLS, a.skill)} · Vende: ${label([{ id: "br", label: "no Brasil" }, { id: "global", label: "no exterior" }], a.market)}`,
    "",
    "## Ferramentas",
    ...r.picks.map((p) => `- **${LAYERS[p.layer]}:** ${TOOLS[p.tool].name} — ${p.why}${p.alternatives.length ? ` (alternativas: ${p.alternatives.map((t) => TOOLS[t].name).join(", ")})` : ""}`),
    "",
    `## Custo estimado: ${brl(r.monthly.min)} a ${brl(r.monthly.max)} por mês`,
    ...r.costs.filter((c) => c.max > 0).map((c) => `- ${TOOLS[c.tool].name}: ${brl(c.min)} a ${brl(c.max)} (${c.note})`),
    ...r.oneTime.map((o) => `- ${o.label}: ${brl(o.brl)} ${o.period}`),
    `- Valores de referência (${PRICES_CHECKED}, US$ 1 ≈ R$ ${USD_BRL.toFixed(2).replace(".", ",")}). Confira na página de preços de cada ferramenta.`,
    "",
    `## Complexidade ${r.complexity}/5 · ${r.weeks[0]} a ${r.weeks[1]} semanas`,
    "",
    "## Roteiro",
    ...r.steps.map((s, i) => `${i + 1}. ${s.title} — ${s.detail}`),
  ];
  if (r.warnings.length) lines.push("", "## Atenção", ...r.warnings.map((w) => `- ${w}`));
  return lines.join("\n");
}

export function toPrompt(a: Answers, r: Result): string {
  return [
    `Quero criar ${label(OBJECTIVES, a.objective).toLowerCase()} e vou construir com você, passo a passo.`,
    "",
    "Stack definida:",
    ...r.picks.map((p) => `- ${LAYERS[p.layer]}: ${TOOLS[p.tool].name}`),
    "",
    `Recursos necessários: ${a.features.map((f) => label(FEATURES, f).toLowerCase()).join(", ") || "só o essencial"}.`,
    `Meu nível: ${label(SKILLS, a.skill).toLowerCase()}. Escala inicial: ${label(SCALES, a.scale).toLowerCase()}. Orçamento: ${label(BUDGETS, a.budget)} por mês.`,
    "",
    "Regras:",
    "- Chaves e segredos só no servidor (variáveis de ambiente), nunca no navegador nem no repositório.",
    "- Valide tudo que vem do usuário no servidor e use regras de acesso por usuário no banco.",
    has(a, "payments") ? "- Libere o acesso só quando o webhook confirmar o pagamento (e trate avisos repetidos)." : null,
    has(a, "ai") || a.objective === "agent" ? "- Limite o uso de IA por usuário e registre o consumo." : null,
    "",
    "Comece pela estrutura do projeto e pelo primeiro passo do roteiro:",
    ...r.steps.slice(0, 3).map((s, i) => `${i + 1}. ${s.title}`),
    "",
    "Me explique cada passo antes de escrever o código e me diga como testar.",
  ]
    .filter((l) => l !== null)
    .join("\n");
}

const has = (a: Answers, f: Feature) => a.features.includes(f);

/** Link compartilhável com as respostas. */
export function toQuery(a: Answers): string {
  const q = new URLSearchParams({ objetivo: a.objective, recursos: a.features.join(","), escala: a.scale, nivel: a.skill, orcamento: a.budget, mercado: a.market });
  return q.toString();
}

export function fromQuery(q: URLSearchParams | Record<string, string | string[] | undefined>): Answers | null {
  const get = (k: string) => (q instanceof URLSearchParams ? q.get(k) : typeof q[k] === "string" ? (q[k] as string) : null);
  if (!get("objetivo")) return null;
  return parseAnswers({ objective: get("objetivo"), features: get("recursos") ?? "", scale: get("escala"), skill: get("nivel"), budget: get("orcamento"), market: get("mercado") });
}
