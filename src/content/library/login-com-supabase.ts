import type { LibraryDoc } from "@/types/library";

const browserClient = `import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}`;

const serverClient = `import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Chamado a partir de um Server Component, que não pode gravar cookies.
            // Tudo bem: o proxy renova a sessão a cada requisição.
          }
        },
      },
    },
  );
}`;

const proxyHelper = `import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          // Respostas que gravam cookies de sessão não podem ficar em cache.
          Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Valida o token e renova a sessão quando necessário.
  // Não coloque código entre createServerClient e esta chamada.
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims && request.nextUrl.pathname.startsWith("/painel")) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    return NextResponse.redirect(url);
  }

  return response;
}`;

const proxyFile = `import type { NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  // Roda em todas as rotas, exceto arquivos estáticos e imagens.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};`;

const actions = `"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function entrar(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("senha")),
  });
  if (error) redirect("/entrar?erro=credenciais");

  revalidatePath("/", "layout");
  redirect("/painel");
}

export async function cadastrar(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: String(formData.get("email")),
    password: String(formData.get("senha")),
  });
  if (error) redirect("/entrar?erro=cadastro");

  redirect("/entrar?mensagem=confirme-seu-email");
}`;

const loginPage = `import { cadastrar, entrar } from "./actions";

export default function EntrarPage() {
  return (
    <form className="mx-auto mt-24 grid max-w-sm gap-3">
      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" required />
      <label htmlFor="senha">Senha</label>
      <input id="senha" name="senha" type="password" minLength={8} required />
      <button formAction={entrar}>Entrar</button>
      <button formAction={cadastrar}>Criar conta</button>
    </form>
  );
}`;

const sql = `create table projetos (
  id bigint generated always as identity primary key,
  nome text not null,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);

alter table projetos enable row level security;

create policy "dono lê os próprios projetos"
on projetos for select to authenticated
using ( (select auth.uid()) = owner_id );

create policy "dono cria projetos para si"
on projetos for insert to authenticated
with check ( (select auth.uid()) = owner_id );

create policy "dono altera os próprios projetos"
on projetos for update to authenticated
using ( (select auth.uid()) = owner_id )
with check ( (select auth.uid()) = owner_id );

create policy "dono apaga os próprios projetos"
on projetos for delete to authenticated
using ( (select auth.uid()) = owner_id );`;

const dashboardDiff = `+import { redirect } from "next/navigation";
+import { createClient } from "@/utils/supabase/server";

 export default async function PainelPage() {
+  const supabase = await createClient();
+  const { data } = await supabase.auth.getClaims();
+  if (!data?.claims) redirect("/entrar");
+
+  // A regra de acesso no banco já filtra: só voltam os projetos do usuário.
+  const { data: projetos } = await supabase
+    .from("projetos")
+    .select("id, nome")
+    .order("criado_em", { ascending: false });
+
   return (
     <main>
-      <h1>Painel</h1>
+      <h1>Olá, {data.claims.email}</h1>
+      <ul>{projetos?.map((p) => <li key={p.id}>{p.nome}</li>)}</ul>
     </main>
   );
 }`;

export const loginComSupabase: LibraryDoc = {
  slug: "login-com-supabase",
  title: "Login e regras de acesso com Supabase",
  description:
    "Autenticação por e-mail e senha num app Next.js, sessão validada no servidor e regras no banco que garantem que cada usuário só lê e altera os próprios dados.",
  format: "guia",
  status: "publicado",
  level: "intermediario",
  minutes: 40,
  complexity: 3,
  category: "desenvolvimento",
  technologies: ["nextjs", "typescript", "sql"],
  tools: ["supabase", "editor-codigo"],
  objectives: ["saas", "app"],
  popularity: 83,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["autenticação", "auth", "login", "rls", "row level security", "sessão", "cookies", "proxy", "middleware", "getClaims"],
  hasPlayground: true,
  learn: [
    "Como a sessão viaja entre navegador, servidor e banco em um app Next.js",
    "Criar os clientes do Supabase para navegador e servidor",
    "Renovar e validar a sessão no proxy do Next.js",
    "Cadastro e login com Server Actions",
    "Escrever regras de acesso por linha (RLS) que protegem os dados mesmo se o código falhar",
  ],
  prerequisites: [
    "Um projeto Next.js 16 com App Router",
    "Um projeto criado no [Supabase](https://supabase.com)",
    "Noções de SQL para a parte de regras de acesso",
  ],
  sections: [
    {
      id: "conceito",
      title: "Como a sessão funciona",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Depois do login, o Supabase emite um **token de acesso** (um JWT de curta duração) e um **token de renovação**. Num app com renderização no servidor, ambos ficam em cookies — assim o servidor sabe quem está fazendo cada requisição. Quando o app consulta o banco com esse token, o Postgres aplica as regras de acesso daquele usuário.",
        },
        {
          type: "sequence",
          title: "Do formulário de login à consulta protegida",
          participants: [
            { id: "nav", label: "Navegador" },
            { id: "next", label: "Next.js", sublabel: "Server Action / página" },
            { id: "proxy", label: "Proxy", sublabel: "proxy.ts" },
            { id: "auth", label: "Supabase Auth" },
            { id: "db", label: "Postgres", sublabel: "com RLS" },
          ],
          messages: [
            { from: "nav", to: "next", label: "envia e-mail e senha", detail: "O formulário chama uma Server Action — o código roda no servidor, nunca no navegador.", kind: "request" },
            { from: "next", to: "auth", label: "signInWithPassword", detail: "O cliente de servidor do Supabase valida as credenciais.", kind: "request" },
            { from: "auth", to: "next", label: "sessão (tokens)", detail: "O Auth devolve o token de acesso e o de renovação.", kind: "response" },
            { from: "next", to: "nav", label: "cookies + redirect", detail: "A biblioteca grava os tokens em cookies (via `setAll`) e redireciona para o painel.", kind: "response" },
            { from: "nav", to: "proxy", label: "GET /painel", detail: "A cada requisição, o proxy roda antes da página.", kind: "request" },
            { from: "proxy", to: "auth", label: "getClaims", detail: "O token é validado e, se estiver perto de expirar, renovado — os cookies novos voltam na resposta.", kind: "request" },
            { from: "next", to: "db", label: "select … from projetos", detail: "A página consulta o banco com o token do usuário.", kind: "request" },
            { from: "db", to: "next", label: "só as linhas dele", detail: "A regra de acesso (`auth.uid() = owner_id`) filtra o resultado no próprio banco.", kind: "response" },
          ],
        },
        {
          type: "callout",
          tone: "danger",
          title: "Não confie em getSession() no servidor",
          text: "No servidor, a sessão lida dos cookies pode ter sido adulterada. Para decidir quem é o usuário, use `supabase.auth.getClaims()` (valida o token) ou `getUser()` (consulta o servidor de autenticação).",
        },
      ],
    },
    {
      id: "passo-a-passo",
      title: "Passo a passo",
      phase: "aplicar",
      kind: "passo-a-passo",
      blocks: [
        {
          type: "fileTree",
          title: "O que você vai criar ou alterar",
          entries: [
            { path: "proxy.ts", status: "new", note: "Proxy do Next.js 16 (antigo `middleware.ts`)" },
            { path: "utils/", note: "Se o projeto usa `src/`, coloque tudo dentro dela" },
            { path: "utils/supabase/client.ts", status: "new", note: "Cliente para Client Components" },
            { path: "utils/supabase/server.ts", status: "new", note: "Cliente para Server Components, Server Actions e rotas" },
            { path: "utils/supabase/proxy.ts", status: "new", note: "Renovação de sessão e proteção de rotas" },
            { path: "app/entrar/page.tsx", status: "new", note: "Formulário de login e cadastro" },
            { path: "app/entrar/actions.ts", status: "new", note: "Server Actions" },
            { path: "app/painel/page.tsx", status: "edit", note: "Página protegida" },
            { path: ".env.local", status: "new", note: "URL e chave pública do projeto" },
          ],
        },
        {
          type: "steps",
          steps: [
            {
              title: "Instale os pacotes e configure as variáveis",
              blocks: [
                { type: "terminal", steps: [{ command: "npm install @supabase/supabase-js @supabase/ssr" }] },
                {
                  type: "config",
                  title: "Variáveis do projeto",
                  filename: ".env.local",
                  entries: [
                    { key: "NEXT_PUBLIC_SUPABASE_URL", value: "https://seu-projeto.supabase.co", description: "A URL do projeto, nas configurações de API do painel do Supabase." },
                    { key: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", value: "sb_publishable_…", description: "A chave **pública** do projeto. Projetos mais antigos mostram a chave `anon`, que funciona no mesmo lugar. Ela pode ir ao navegador porque quem protege os dados são as regras de acesso." },
                  ],
                },
                {
                  type: "callout",
                  tone: "danger",
                  text: "A chave `service_role` (ou secreta) ignora todas as regras de acesso. Ela nunca vai para variáveis `NEXT_PUBLIC_` nem para o navegador.",
                },
              ],
            },
            {
              title: "Crie os clientes do Supabase",
              blocks: [
                {
                  type: "paragraph",
                  text: "São dois clientes porque cookies funcionam de jeitos diferentes no navegador e no servidor. No servidor, a biblioteca precisa saber como ler (`getAll`) e gravar (`setAll`) os cookies da requisição.",
                },
                {
                  type: "codeTabs",
                  tabs: [
                    { label: "client.ts", language: "typescript", filename: "utils/supabase/client.ts", code: browserClient },
                    { label: "server.ts", language: "typescript", filename: "utils/supabase/server.ts", code: serverClient },
                  ],
                },
              ],
            },
            {
              title: "Renove a sessão no proxy",
              blocks: [
                {
                  type: "paragraph",
                  text: "O proxy roda antes de cada página. Ele valida o token, renova a sessão quando necessário e grava os cookies atualizados na resposta. Também é um bom lugar para redirecionar visitantes de rotas privadas.",
                },
                {
                  type: "code",
                  language: "typescript",
                  filename: "utils/supabase/proxy.ts",
                  code: proxyHelper,
                  annotations: [
                    { lines: [12, 14], label: "Lendo cookies", text: "Os cookies da requisição contêm os tokens da sessão." },
                    { lines: [15, 21], label: "Gravando cookies", text: "Os tokens renovados precisam ir para a requisição (para a página ver) e para a resposta (para o navegador guardar). Os cabeçalhos impedem que uma CDN guarde em cache a sessão de um usuário." },
                    { lines: [26, 28], label: "Validação", text: "`getClaims()` valida o token e dispara a renovação. Código entre a criação do cliente e esta chamada pode causar logouts aleatórios." },
                    { lines: [30, 34], label: "Rotas privadas", text: "Visitantes sem sessão são levados ao login. A página também confere — o proxy é a primeira barreira, não a única." },
                  ],
                },
                { type: "code", language: "typescript", filename: "proxy.ts", code: proxyFile },
                {
                  type: "callout",
                  tone: "info",
                  text: "No Next.js 16, o arquivo `middleware.ts` passou a se chamar `proxy.ts`, e a função exportada, `proxy`. Em versões anteriores, use `middleware.ts` com a função `middleware` — o conteúdo é o mesmo.",
                },
              ],
            },
            {
              title: "Crie o login e o cadastro",
              blocks: [
                { type: "code", language: "typescript", filename: "app/entrar/actions.ts", code: actions },
                { type: "code", language: "typescript", filename: "app/entrar/page.tsx", code: loginPage, caption: "Cada botão aciona uma Server Action diferente com os mesmos campos do formulário." },
                {
                  type: "callout",
                  tone: "info",
                  title: "Confirmação de e-mail",
                  text: "Por padrão, o Supabase exige que o usuário confirme o e-mail antes do primeiro login. Para produção, configure a página de confirmação seguindo a documentação de autenticação do Supabase; para testes locais, é possível desativar temporariamente a confirmação nas configurações do provedor de e-mail no painel.",
                },
              ],
            },
            {
              title: "Crie a tabela com regras de acesso",
              blocks: [
                {
                  type: "paragraph",
                  text: "No **SQL Editor** do painel, crie a tabela e as políticas. Com RLS ligado, nenhuma linha é acessível pela API até que uma política permita — e cada política descreve exatamente quem pode fazer o quê.",
                },
                {
                  type: "code",
                  language: "sql",
                  filename: "projetos.sql",
                  code: sql,
                  annotations: [
                    { lines: [4, 4], label: "Dono automático", text: "`default auth.uid()` preenche o dono com o usuário que fez a inserção." },
                    { lines: [8, 8], label: "RLS ligado", text: "A partir daqui, o acesso é negado a todos, exceto pelo que as políticas permitirem." },
                    { lines: [10, 12], label: "Leitura", text: "`using` filtra quais linhas o usuário enxerga. `(select auth.uid())` é avaliado uma vez por consulta, o que melhora a performance." },
                    { lines: [14, 16], label: "Inserção", text: "`with check` valida a linha nova: ninguém cria registros em nome de outra pessoa." },
                    { lines: [18, 21], label: "Alteração", text: "`using` decide quais linhas podem ser alteradas; `with check` impede trocar o dono." },
                  ],
                },
              ],
            },
            {
              title: "Proteja a página e consulte os dados",
              blocks: [
                {
                  type: "diff",
                  filename: "app/painel/page.tsx",
                  language: "typescript",
                  diff: dashboardDiff,
                  caption: "A página confere a sessão por conta própria e consulta o banco com o token do usuário — a política faz o filtro.",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "experimente",
      title: "Experimente as regras de acesso",
      phase: "experimentar",
      kind: "pratica",
      blocks: [
        {
          type: "playground",
          playground: "rls-policy",
          title: "Simulador de RLS",
          intro: "Troque a política e o usuário e veja quais linhas cada um enxerga — e se é possível gravar em nome de outra pessoa. Comece pelo cenário perigoso: RLS desligado.",
        },
        {
          type: "quiz",
          questions: [
            {
              prompt: "Você ligou o RLS e o app parou de mostrar qualquer projeto. O que aconteceu?",
              options: [
                { text: "O RLS apagou os dados", explain: "RLS não altera dados; ele controla quem os acessa." },
                { text: "Não há nenhuma política de leitura: o padrão é negar tudo", correct: true, explain: "Com RLS ligado e sem políticas, nada é acessível pela API. Crie a política de `select`." },
                { text: "A chave pública expirou", explain: "A chave pública não expira dessa forma; o comportamento vem das regras de acesso." },
              ],
            },
            {
              prompt: "Por que a política de inserção usa `with check` e não `using`?",
              options: [
                { text: "Porque `using` só existe para exclusão", explain: "`using` vale para leitura, alteração e exclusão — mas não valida linhas novas." },
                { text: "Porque `with check` valida a linha que está sendo gravada", correct: true, explain: "É o que impede alguém de inserir um projeto com o `owner_id` de outra pessoa." },
                { text: "Por questão de performance", explain: "A diferença é de significado, não de velocidade." },
              ],
            },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Usuário deslogado aleatoriamente",
      cause: "O proxy não está rodando nas rotas (matcher errado), ou há código entre `createServerClient` e `getClaims()`, ou os cookies não são copiados para a resposta.",
      solution: [{ type: "paragraph", text: "Use o `updateSession` deste guia sem alterações na parte de cookies e confirme que o matcher cobre as páginas do app." }],
    },
    {
      title: "Dados de todos os usuários aparecendo para todos",
      cause: "RLS desligado na tabela. Com a chave pública, qualquer pessoa consegue ler e alterar todas as linhas.",
      solution: [{ type: "paragraph", text: "Ligue o RLS em **todas** as tabelas expostas e crie políticas específicas. O painel do Supabase também alerta sobre tabelas sem RLS." }],
    },
    {
      title: "Chave service_role no navegador",
      cause: "A chave secreta foi usada no cliente do navegador para \"contornar\" um erro de permissão.",
      solution: [{ type: "paragraph", text: "Revogue a chave, gere outra e corrija a política que estava bloqueando. A chave secreta só é usada em código de servidor para tarefas administrativas." }],
    },
    {
      title: "Página protegida acessível sem login",
      cause: "A proteção existe só no proxy, e a rota ficou fora do matcher ou do teste de caminho.",
      solution: [{ type: "paragraph", text: "Confira a sessão também na própria página (como no diff acima). E lembre: a proteção definitiva dos dados está no banco, com RLS." }],
    },
  ],
  bestPractices: [
    "Ligue o RLS em toda tabela exposta desde a criação.",
    "Escreva uma política por operação (select, insert, update, delete).",
    "Use `getClaims()` ou `getUser()` no servidor — nunca `getSession()` para decidir acesso.",
    "Confira a sessão no proxy e também na página.",
    "Mantenha a chave secreta fora do navegador e de variáveis `NEXT_PUBLIC_`.",
  ],
  checklist: [
    "Os clientes de navegador e servidor estão criados",
    "O proxy renova a sessão e redireciona rotas privadas",
    "Cadastro e login funcionam com Server Actions",
    "A tabela tem RLS ligado e políticas para cada operação",
    "A página protegida confere a sessão no servidor",
    "Testei com dois usuários: um não vê os dados do outro",
  ],
  next: [
    { slug: "assinaturas-com-stripe", text: "Vincule cada usuário a um plano pago." },
    { slug: "deploy-nextjs-vercel", text: "Publique o app com as variáveis de ambiente corretas." },
    { slug: "perguntas-sobre-documentos", text: "Use as mesmas regras de acesso para isolar documentos por cliente." },
  ],
  resources: [
    { label: "Supabase — Auth no servidor (Next.js)", url: "https://supabase.com/docs/guides/auth/server-side/nextjs" },
    { label: "Supabase — Row Level Security", url: "https://supabase.com/docs/guides/database/postgres/row-level-security" },
    { label: "Next.js — Proxy", url: "https://nextjs.org/docs/app/api-reference/file-conventions/proxy" },
  ],
};
