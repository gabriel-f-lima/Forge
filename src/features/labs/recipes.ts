/**
 * Receitas de integração: código pronto para levar ao seu projeto. Os arquivos marcados como
 * testados rodam nos testes da FORGE exatamente como aparecem aqui (funções em JavaScript com
 * tipos em JSDoc, e SQL executado num Postgres de teste com as regras de acesso).
 */

export interface RecipeFile {
  name: string;
  lang: "ts" | "tsx" | "js" | "sql" | "bash";
  code: string;
  /** roda nos testes da FORGE exatamente como está */
  tested?: boolean;
}

export interface Recipe {
  id: string;
  title: string;
  summary: string;
  tags: string[];
  steps: string[];
  env?: string[];
  files: RecipeFile[];
  /** o que os testes conferem (ou de onde vem o padrão) */
  proof: string;
  doc?: { slug: string; title: string };
}

const IA_ROUTE = `import Anthropic from "@anthropic-ai/sdk";

// a chave fica só no servidor (variável de ambiente), nunca no navegador
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(request: Request) {
  // só aceita pedidos do seu próprio site
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(request.url).host) {
    return Response.json({ error: "Origem não permitida." }, { status: 403 });
  }
  const { message } = await request.json().catch(() => ({}));
  if (typeof message !== "string" || !message.trim() || message.length > 4000) {
    return Response.json({ error: "Mensagem inválida." }, { status: 400 });
  }
  try {
    const reply = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 1000,
      system: "Você atende clientes da loja. Responda curto, em português.",
      output_config: { effort: "low" },
      messages: [{ role: "user", content: message }],
    });
    if (reply.stop_reason === "refusal") {
      return Response.json({ error: "Não posso ajudar com esse pedido." }, { status: 422 });
    }
    const text = reply.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    return Response.json({ text });
  } catch (e) {
    console.error("[ia]", e);
    return Response.json({ error: "A IA está indisponível agora." }, { status: 502 });
  }
}`;

const IA_CLIENT = `"use client";

import { useState } from "react";

export function PerguntaIA() {
  const [resposta, setResposta] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar(formData: FormData) {
    setCarregando(true);
    const res = await fetch("/api/ia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: formData.get("message") }),
    });
    const data = await res.json();
    setResposta(data.text ?? data.error);
    setCarregando(false);
  }

  return (
    <form action={enviar}>
      <input name="message" required maxLength={4000} placeholder="Sua pergunta" />
      <button disabled={carregando}>{carregando ? "Pensando…" : "Perguntar"}</button>
      {resposta && <p>{resposta}</p>}
    </form>
  );
}`;

const JSON_SCHEMA = `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// o formato da resposta: a IA só consegue devolver JSON neste molde
const schema = {
  type: "object",
  properties: {
    itens: {
      type: "array",
      items: {
        type: "object",
        properties: { nome: { type: "string" }, preco: { type: "number" } },
        required: ["nome", "preco"],
        additionalProperties: false,
      },
    },
  },
  required: ["itens"],
  additionalProperties: false,
};

export async function lerCardapio(texto: string) {
  const reply = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 2000,
    system: "Extraia todos os itens do cardápio com o nome e o preço em reais.",
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: texto }],
  });
  if (reply.stop_reason === "refusal" || reply.stop_reason === "max_tokens") {
    throw new Error("A IA não terminou a resposta.");
  }
  const json = reply.content.find((b) => b.type === "text")?.text ?? "{}";
  return JSON.parse(json) as { itens: { nome: string; preco: number }[] };
}`;

const SAFE_EQUAL = `/**
 * Compara dois textos em tempo constante (não vaza quanto do token bateu).
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
export function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}`;

const ASAAS_ROUTE = `import { safeEqual } from "@/lib/safe-equal";

/** Avisos do Asaas: só aceita quem manda o token cadastrado no webhook. */
export async function POST(request: Request) {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN ?? "";
  const token = request.headers.get("asaas-access-token") ?? "";
  if (expected.length < 32 || !safeEqual(token, expected)) {
    return new Response("Não autorizado", { status: 401 });
  }
  const event = await request.json().catch(() => null);
  if (!event?.event) return new Response("Inválido", { status: 400 });

  if (event.event === "PAYMENT_RECEIVED" || event.event === "PAYMENT_CONFIRMED") {
    // o mesmo aviso pode chegar mais de uma vez: use o id do pagamento como chave única
    await liberarAcesso({ pagamento: event.payment.id, cliente: event.payment.customer, valor: event.payment.value });
  }
  // responda 200 rápido; erro 500 faz o Asaas reenviar o aviso
  return Response.json({ ok: true });
}

async function liberarAcesso(p: { pagamento: string; cliente: string; valor: number }) {
  // grave no seu banco com "on conflict (pagamento) do nothing" para não liberar duas vezes
  console.log("pagamento recebido", p);
}`;

const WHATSAPP = `/**
 * Link do WhatsApp com mensagem pronta. Aceita (11) 98888-7777, 11988887777 ou +55 11 98888-7777.
 * Devolve null se o número não for de celular ou fixo brasileiro com DDD.
 * @param {string} phone
 * @param {string} text
 * @returns {string | null}
 */
export function whatsappLink(phone, text) {
  let d = String(phone).replace(/\\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  if (!/^55\\d{10,11}$/.test(d)) return null;
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(text);
}`;

const WHATSAPP_BUTTON = `import { whatsappLink } from "@/lib/whatsapp";

export function BotaoWhatsApp({ telefone, mensagem }: { telefone: string; mensagem: string }) {
  const href = whatsappLink(telefone, mensagem);
  if (!href) return null; // número inválido: melhor não mostrar o botão
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      Chamar no WhatsApp
    </a>
  );
}

// uso: <BotaoWhatsApp telefone="(11) 98888-7777" mensagem="Olá! Vi o site e quero fazer um pedido." />`;

const RLS_SQL = `create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cliente text not null check (char_length(cliente) between 1 and 120),
  valor numeric(10, 2) not null check (valor >= 0),
  created_at timestamptz not null default now()
);

-- sem esta linha, qualquer pessoa com a chave pública lê a tabela inteira
alter table public.pedidos enable row level security;

create policy "dono lê os próprios pedidos" on public.pedidos
  for select to authenticated using (user_id = (select auth.uid()));
create policy "dono cria pedidos para si" on public.pedidos
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "dono apaga os próprios pedidos" on public.pedidos
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, delete on public.pedidos to authenticated;`;

const RLS_CLIENT = `// com a pessoa logada, a consulta já volta só com os pedidos dela (o banco filtra)
const { data: pedidos, error } = await supabase
  .from("pedidos")
  .select("id, cliente, valor, created_at")
  .order("created_at", { ascending: false });

// criar: o user_id é preenchido pelo banco com quem está logado
await supabase.from("pedidos").insert({ cliente: "Lume Pizzaria", valor: 1200 });`;

const CONTACT_VALIDATE = `/**
 * Valida o formulário de contato.
 * @param {Record<string, unknown>} form
 * @returns {{ ok: true, data: { nome: string, email: string, mensagem: string } } | { ok: false, error: string }}
 */
export function validateContact(form) {
  // campo escondido na página: pessoas não veem, robôs preenchem
  if (form.site) return { ok: false, error: "spam" };
  const nome = String(form.nome ?? "").trim();
  const email = String(form.email ?? "").trim().toLowerCase();
  const mensagem = String(form.mensagem ?? "").trim();
  if (nome.length < 2 || nome.length > 80) return { ok: false, error: "Informe seu nome." };
  if (email.length > 254 || !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email)) return { ok: false, error: "E-mail inválido." };
  if (mensagem.length < 10 || mensagem.length > 2000) return { ok: false, error: "Escreva uma mensagem de 10 a 2.000 caracteres." };
  return { ok: true, data: { nome, email, mensagem } };
}`;

const CONTACT_SQL = `create table if not exists public.contatos (
  id bigint generated always as identity primary key,
  nome text not null check (char_length(nome) between 2 and 80),
  email text not null check (char_length(email) <= 254),
  mensagem text not null check (char_length(mensagem) between 10 and 2000),
  created_at timestamptz not null default now()
);
alter table public.contatos enable row level security;

-- qualquer visitante envia; ninguém lê pelo site (você vê as mensagens no painel do Supabase)
create policy "qualquer pessoa envia" on public.contatos
  for insert to anon, authenticated with check (true);
grant insert on public.contatos to anon, authenticated;`;

const CONTACT_ACTION = `"use server";

import { createClient } from "@supabase/supabase-js";
import { validateContact } from "@/lib/validate-contact";

// chave pública (publishable/anon): a regra do banco só deixa inserir
const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!);

export async function enviarContato(formData: FormData) {
  const v = validateContact(Object.fromEntries(formData));
  if (!v.ok) return v.error === "spam" ? { ok: true } : v; // robô recebe "ok" e nada é salvo
  const { error } = await supabase.from("contatos").insert(v.data);
  return error ? { ok: false, error: "Não foi possível enviar. Tente de novo." } : { ok: true };
}`;

export const RECIPES: Recipe[] = [
  {
    id: "ia-rota-nextjs",
    title: "IA numa rota do Next.js",
    summary: "Uma rota que conversa com o Claude sem expor a chave, aceitando só pedidos do seu site.",
    tags: ["Next.js", "Claude API"],
    steps: ["Instale o SDK: npm install @anthropic-ai/sdk", "Cadastre ANTHROPIC_API_KEY nas variáveis do servidor (Vercel ou Cloudflare)", "Crie a rota e chame pela página", "Antes de abrir ao público, limite quantas perguntas cada pessoa faz por dia"],
    env: ["ANTHROPIC_API_KEY"],
    files: [
      { name: "app/api/ia/route.ts", lang: "ts", code: IA_ROUTE },
      { name: "components/PerguntaIA.tsx", lang: "tsx", code: IA_CLIENT },
    ],
    proof: "Mesmo padrão do Agente FORGE e destes Laboratórios: chave só no servidor, checagem de origem, recusa tratada.",
    doc: { slug: "primeira-chamada-api-ia", title: "Sua primeira chamada a uma API de IA" },
  },
  {
    id: "json-garantido",
    title: "JSON garantido com JSON Schema",
    summary: "A IA só consegue responder no formato que você definiu: perfeito para cardápios, formulários e listas.",
    tags: ["Claude API", "Saída estruturada"],
    steps: ["Descreva o formato com JSON Schema (tipos e campos obrigatórios)", "Passe o esquema em output_config.format", "Trate recusa e resposta cortada antes de ler o JSON"],
    env: ["ANTHROPIC_API_KEY"],
    files: [{ name: "lib/ler-cardapio.ts", lang: "ts", code: JSON_SCHEMA }],
    proof: "É assim que o criador de sites da FORGE recebe o plano visual e os textos da IA.",
    doc: { slug: "webhooks-extrair-dados", title: "Webhooks e extração de dados" },
  },
  {
    id: "webhook-asaas",
    title: "Webhook do Asaas com segurança",
    summary: "Receba os avisos de pagamento conferindo o token, sem liberar acesso duas vezes.",
    tags: ["Asaas", "Pagamentos"],
    steps: ["No Asaas, cadastre o webhook com a URL /api/webhooks/asaas e um token longo", "Guarde o mesmo token em ASAAS_WEBHOOK_TOKEN (32 caracteres ou mais)", "Libere o acesso pelo id do pagamento (chave única no banco)"],
    env: ["ASAAS_WEBHOOK_TOKEN"],
    files: [
      { name: "lib/safe-equal.js", lang: "js", code: SAFE_EQUAL, tested: true },
      { name: "app/api/webhooks/asaas/route.ts", lang: "ts", code: ASAAS_ROUTE },
    ],
    proof: "safeEqual roda nos testes da FORGE. A rota segue o webhook de pagamentos da própria FORGE.",
    doc: { slug: "cobrancas-com-asaas", title: "Cobranças com o Asaas" },
  },
  {
    id: "whatsapp-botao",
    title: "Botão de WhatsApp com mensagem pronta",
    summary: "Gere o link certo a partir de qualquer jeito de escrever o telefone, com a mensagem já escrita.",
    tags: ["React", "WhatsApp"],
    steps: ["Copie a função whatsappLink", "Use o botão no site do cliente", "Teste no celular: o WhatsApp abre com a mensagem pronta"],
    files: [
      { name: "lib/whatsapp.js", lang: "js", code: WHATSAPP, tested: true },
      { name: "components/BotaoWhatsApp.tsx", lang: "tsx", code: WHATSAPP_BUTTON },
    ],
    proof: "whatsappLink roda nos testes da FORGE com vários formatos de telefone.",
  },
  {
    id: "rls-supabase",
    title: "Cada usuário só vê os próprios dados",
    summary: "Tabela no Supabase com regras de acesso (RLS): o banco filtra, mesmo que alguém use a chave pública.",
    tags: ["Supabase", "Segurança"],
    steps: ["Rode o SQL no SQL Editor do Supabase", "Consulte normalmente com a pessoa logada", "Nunca use a chave secret/service_role no navegador"],
    files: [
      { name: "supabase/pedidos.sql", lang: "sql", code: RLS_SQL, tested: true },
      { name: "uso no app", lang: "ts", code: RLS_CLIENT },
    ],
    proof: "O SQL roda nos testes da FORGE: uma pessoa não lê, não cria em nome de outra e não apaga pedidos de outra.",
    doc: { slug: "login-com-supabase", title: "Login com Supabase" },
  },
  {
    id: "formulario-contato",
    title: "Formulário de contato no Supabase",
    summary: "Visitantes enviam mensagens que ficam salvas no banco; ninguém consegue ler pelo site.",
    tags: ["Supabase", "Next.js"],
    steps: ["Rode o SQL da tabela", "Copie a validação e a ação do servidor", "Adicione um campo escondido chamado “site” no formulário (pega robôs)"],
    env: ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"],
    files: [
      { name: "lib/validate-contact.js", lang: "js", code: CONTACT_VALIDATE, tested: true },
      { name: "supabase/contatos.sql", lang: "sql", code: CONTACT_SQL, tested: true },
      { name: "app/contato/actions.ts", lang: "ts", code: CONTACT_ACTION },
    ],
    proof: "A validação e o SQL rodam nos testes da FORGE: visitante envia, mas não lê as mensagens.",
    doc: { slug: "login-com-supabase", title: "Login com Supabase" },
  },
];

/** Código de um arquivo de receita (para os testes). */
export const recipeFile = (recipe: string, name: string) => RECIPES.find((r) => r.id === recipe)?.files.find((f) => f.name === name)?.code ?? "";
