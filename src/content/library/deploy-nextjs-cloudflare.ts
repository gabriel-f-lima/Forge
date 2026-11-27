import type { LibraryDoc } from "@/types/library";

const wrangler = `{
  "$schema": "node_modules/wrangler/config-schema.json",
  "main": ".open-next/worker.js",
  "name": "meu-app",
  "compatibility_date": "2026-11-27",
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  },
  "services": [
    { "binding": "WORKER_SELF_REFERENCE", "service": "meu-app" }
  ],
  "r2_buckets": [
    { "binding": "NEXT_INC_CACHE_R2_BUCKET", "bucket_name": "meu-app-opennext-cache" }
  ],
  "images": { "binding": "IMAGES" },
  "vars": {
    "ASAAS_API_URL": "https://api.asaas.com/v3"
  },
  "routes": [
    { "pattern": "meuapp.com.br", "custom_domain": true }
  ]
}`;

const openNextConfig = `import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
});`;

const scripts = `   "scripts": {
     "dev": "next dev",
     "build": "next build",
+    "preview": "opennextjs-cloudflare build && opennextjs-cloudflare preview",
+    "deploy": "opennextjs-cloudflare build && opennextjs-cloudflare deploy",
+    "upload": "opennextjs-cloudflare build && opennextjs-cloudflare upload",
+    "cf-typegen": "wrangler types --env-interface CloudflareEnv cloudflare-env.d.ts"
   },`;

export const deployNextjsCloudflare: LibraryDoc = {
  slug: "deploy-nextjs-cloudflare",
  title: "Publicar um app Next.js na Cloudflare",
  description:
    "Rode um app Next.js completo — páginas no servidor, rotas de API, Server Actions — nos Workers da Cloudflare com o adaptador OpenNext: configuração, segredos, preview local, deploy e domínio próprio.",
  format: "guia",
  status: "publicado",
  level: "intermediario",
  minutes: 30,
  complexity: 3,
  category: "deploy",
  technologies: ["nextjs", "typescript"],
  tools: ["cloudflare", "terminal", "github"],
  objectives: ["saas", "site", "tool"],
  popularity: 85,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["cloudflare", "workers", "opennext", "wrangler", "deploy", "hospedagem", "domínio", "segredos", "r2", "edge"],
  learn: [
    "Como um app Next.js roda nos Workers da Cloudflare",
    "Configurar o projeto com o adaptador OpenNext em um comando",
    "Separar variáveis públicas e segredos",
    "Testar localmente no ambiente real dos Workers antes de publicar",
    "Publicar e conectar um domínio que já está na Cloudflare",
  ],
  prerequisites: [
    "Um projeto Next.js (15.5 ou 16.4+) que roda com `npm run dev`",
    "Uma conta na Cloudflare — e, para domínio próprio, o domínio com DNS gerenciado pela Cloudflare",
    "Node.js 20+",
  ],
  sections: [
    {
      id: "conceito",
      title: "Como o Next.js roda na Cloudflare",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Os **Workers** executam o seu código na rede global da Cloudflare, perto de quem acessa. O Next.js não gera um Worker sozinho: o adaptador **OpenNext** pega o resultado do `next build` e o transforma em um Worker com os arquivos estáticos ao lado. Você continua escrevendo Next.js normalmente.",
        },
        {
          type: "flow",
          nodes: [
            { id: "build", label: "next build", sublabel: "Next.js", detail: "O build padrão do Next.js gera páginas, rotas e arquivos estáticos.", why: "Nada muda no seu código: o adaptador trabalha sobre o resultado do build." },
            { id: "adapt", label: "OpenNext", sublabel: "opennextjs-cloudflare build", detail: "Converte o build em um Worker (`.open-next/worker.js`) e separa os arquivos estáticos (`.open-next/assets`).", why: "É o que permite rodar páginas no servidor, rotas de API e Server Actions nos Workers." },
            { id: "deploy", label: "Deploy", sublabel: "wrangler", detail: "O Worker e os arquivos estáticos são enviados para a sua conta.", why: "Cada deploy é uma nova versão; os anteriores continuam disponíveis para voltar atrás." },
            { id: "rede", label: "Rede da Cloudflare", sublabel: "workers.dev / seu domínio", detail: "O app responde no subdomínio `workers.dev` e no seu domínio, com HTTPS.", why: "Com o DNS na Cloudflare, ligar o domínio é uma linha de configuração." },
          ],
        },
        {
          type: "table",
          columns: ["Recurso do Next.js", "Na Cloudflare com OpenNext"],
          rows: [
            ["Páginas estáticas e no servidor", "Funcionam"],
            ["Rotas de API e Server Actions", "Funcionam"],
            ["Proxy (`proxy.ts`)", "Funciona"],
            ["APIs do Node.js", "A maior parte, com a flag `nodejs_compat`"],
            ["`export const runtime = \"edge\"`", "**Não suportado** pelo adaptador — remova essas linhas"],
            ["Gravar arquivos em disco", "Não há sistema de arquivos gravável: use R2, KV ou um banco"],
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Site só estático?",
          text: "Se o projeto não usa nada no servidor (uma landing page, por exemplo), o caminho mais simples é a exportação estática do Next.js (`output: \"export\"`) publicada como arquivos estáticos. Este guia cobre apps completos.",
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
          type: "steps",
          steps: [
            {
              title: "Configure o projeto com o adaptador",
              blocks: [
                {
                  type: "paragraph",
                  text: "O próprio adaptador traz um comando que prepara um projeto existente: instala as dependências, cria os arquivos de configuração e adiciona os scripts.",
                },
                {
                  type: "terminal",
                  steps: [
                    {
                      command: "npx @opennextjs/cloudflare migrate",
                      output: "⚙️  Installing dependencies...\n⚙️  Creating wrangler.jsonc...\n⚙️  Creating open-next.config.ts...\n…\n🎉 OpenNext Cloudflare adapter complete!",
                      note: "Se o projeto já tiver um `open-next.config.ts`, o comando não faz nada.",
                    },
                  ],
                },
                {
                  type: "fileTree",
                  title: "O que o comando cria ou altera",
                  entries: [
                    { path: "wrangler.jsonc", status: "new", note: "Configuração do Worker" },
                    { path: "open-next.config.ts", status: "new", note: "Configuração do adaptador (cache)" },
                    { path: ".dev.vars", status: "new", note: "Variáveis locais do Worker — fora do Git" },
                    { path: "public/" },
                    { path: "public/_headers", status: "new", note: "Cache longo para os arquivos de `/_next/static`" },
                    { path: "package.json", status: "edit", note: "Scripts `preview`, `deploy`, `upload` e `cf-typegen`" },
                    { path: "next.config.ts", status: "edit", note: "Integração com o ambiente local da Cloudflare" },
                    { path: ".gitignore", status: "edit", note: "Ignora `.open-next`, `.wrangler` e `.dev.vars`" },
                  ],
                },
                { type: "diff", filename: "package.json", language: "json", diff: scripts },
              ],
            },
            {
              title: "Revise o wrangler.jsonc",
              blocks: [
                {
                  type: "code",
                  language: "json",
                  filename: "wrangler.jsonc",
                  code: wrangler,
                  annotations: [
                    { lines: [3, 4], label: "Worker", text: "O arquivo gerado pelo adaptador e o nome do Worker na sua conta." },
                    { lines: [5, 6], label: "Compatibilidade", text: "`nodejs_compat` habilita as APIs do Node.js que o Next.js usa." },
                    { lines: [7, 10], label: "Arquivos estáticos", text: "Servidos diretamente pela rede, sem executar o Worker." },
                    { lines: [14, 16], label: "Cache no R2", text: "O cache incremental do Next.js fica num bucket R2. Crie o bucket antes do primeiro deploy." },
                    { lines: [18, 20], label: "Variáveis públicas", text: "Valores **não secretos** disponíveis em tempo de execução. Este arquivo vai para o Git." },
                    { lines: [21, 23], label: "Domínio", text: "Liga o Worker ao seu domínio, se ele estiver na Cloudflare." },
                  ],
                },
                { type: "code", language: "typescript", filename: "open-next.config.ts", code: openNextConfig },
              ],
            },
            {
              title: "Entre na conta e crie o bucket de cache",
              blocks: [
                {
                  type: "terminal",
                  steps: [
                    { command: "npx wrangler login", note: "Abre o navegador para autorizar a CLI." },
                    { command: "npx wrangler r2 bucket create meu-app-opennext-cache", note: "Use o mesmo nome configurado em `r2_buckets`." },
                  ],
                },
              ],
            },
            {
              title: "Cadastre os segredos",
              blocks: [
                {
                  type: "paragraph",
                  text: "Chaves de API nunca vão para o `wrangler.jsonc`. Cadastre cada segredo na conta — ele fica criptografado e disponível para o Worker como uma variável de ambiente comum.",
                },
                {
                  type: "terminal",
                  steps: [
                    { command: "npx wrangler secret put ASAAS_API_KEY", note: "O comando pede o valor sem mostrá-lo no histórico do terminal." },
                    { command: "npx wrangler secret put ASAAS_WEBHOOK_TOKEN" },
                  ],
                },
                {
                  type: "table",
                  columns: ["Onde", "Para quê", "Vai para o Git?"],
                  rows: [
                    ["`vars` no `wrangler.jsonc`", "Configurações públicas em tempo de execução", "Sim"],
                    ["`wrangler secret put`", "Chaves e tokens em produção", "Não"],
                    ["`.dev.vars`", "Segredos para o preview local do Worker", "Não"],
                    ["`.env.local`", "Variáveis do `next dev`", "Não"],
                  ],
                },
                {
                  type: "callout",
                  tone: "warning",
                  title: "Variáveis NEXT_PUBLIC_ são resolvidas no build",
                  text: "O Next.js embute as variáveis `NEXT_PUBLIC_` no JavaScript durante o build. Elas precisam existir no ambiente onde o build roda (sua máquina ou o build automático) — não adianta cadastrá-las só como variáveis do Worker.",
                },
              ],
            },
            {
              title: "Teste no ambiente real dos Workers",
              blocks: [
                {
                  type: "paragraph",
                  text: "O `next dev` continua sendo o seu ambiente do dia a dia. Antes de publicar, rode o preview: ele executa o app no mesmo ambiente dos Workers, revelando incompatibilidades cedo.",
                },
                { type: "terminal", steps: [{ command: "npm run preview", note: "Constrói com o adaptador e sobe o Worker localmente. Teste rotas de API, login e qualquer coisa que use o servidor." }] },
              ],
            },
            {
              title: "Publique",
              blocks: [
                {
                  type: "terminal",
                  steps: [
                    { command: "npm run deploy", output: "Deployed meu-app\n  https://meu-app.sua-conta.workers.dev", note: "O endereço exato aparece no fim do comando." },
                    { command: "npx wrangler tail", note: "Acompanha os logs do Worker em tempo real — útil para ver webhooks chegando." },
                  ],
                },
              ],
            },
            {
              title: "Automatize o deploy a cada push",
              blocks: [
                {
                  type: "paragraph",
                  text: "No painel da Cloudflare, conecte o Worker ao repositório do GitHub (integração de builds com Git) e use `npm run deploy` como comando de deploy. Cadastre ali também as variáveis `NEXT_PUBLIC_` necessárias no build. A partir daí, cada push na branch principal publica uma nova versão.",
                },
              ],
            },
            {
              title: "Conecte o domínio",
              blocks: [
                {
                  type: "list",
                  ordered: true,
                  items: [
                    "Garanta que o domínio usa os servidores de DNS da Cloudflare (ele aparece como ativo na sua conta).",
                    "Mantenha a rota com `custom_domain: true` no `wrangler.jsonc`, como no exemplo, e faça um novo deploy — ou adicione o domínio pelo painel do Worker.",
                    "A Cloudflare cria o registro DNS e o certificado HTTPS automaticamente.",
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "quiz",
          questions: [
            {
              prompt: "Onde colocar a chave da API de pagamentos em produção?",
              options: [
                { text: "Em `vars` no `wrangler.jsonc`", explain: "Esse arquivo vai para o repositório: a chave ficaria exposta a quem tiver acesso ao código." },
                { text: "Com `wrangler secret put`", correct: true, explain: "O segredo fica criptografado na conta e chega ao Worker como variável de ambiente." },
                { text: "Numa variável `NEXT_PUBLIC_`", explain: "Ela seria embutida no JavaScript enviado ao navegador." },
              ],
            },
            {
              prompt: "O build com o adaptador avisa que uma rota usa `export const runtime = \"edge\"`. O que fazer?",
              options: [
                { text: "Remover a linha: a rota roda no Worker de qualquer forma", correct: true, explain: "O adaptador não suporta o runtime edge do Next.js; sem a linha, a rota roda no runtime do Worker com `nodejs_compat`." },
                { text: "Manter, porque a Cloudflare é edge", explain: "Apesar do nome, o runtime edge do Next.js não é suportado pelo adaptador." },
                { text: "Trocar de provedor", explain: "Basta remover a declaração." },
              ],
            },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Erro sobre o runtime edge no build",
      cause: "Alguma rota ou página declara `export const runtime = \"edge\"`.",
      solution: [{ type: "paragraph", text: "Remova a declaração. O comando `migrate` também verifica e avisa quando encontra esse uso." }],
    },
    {
      title: "Deploy falha por bucket inexistente",
      cause: "O `wrangler.jsonc` aponta para um bucket R2 de cache que ainda não foi criado.",
      solution: [{ type: "paragraph", text: "Crie o bucket com `wrangler r2 bucket create` usando exatamente o nome configurado." }],
    },
    {
      title: "Funciona no next dev, falha no Worker",
      cause: "Uso de APIs não disponíveis nos Workers (como gravar arquivos em disco) ou de bibliotecas que dependem delas.",
      solution: [{ type: "paragraph", text: "Rode `npm run preview` antes de publicar. Troque gravação em disco por R2, KV ou banco de dados." }],
    },
    {
      title: "Worker grande demais",
      cause: "Dependências pesadas no código do servidor ultrapassam o limite de tamanho do Worker do seu plano.",
      solution: [{ type: "paragraph", text: "Confira os limites do plano na documentação da Cloudflare, remova dependências desnecessárias do servidor e prefira importações específicas a pacotes inteiros." }],
    },
    {
      title: "Segredo commitado no repositório",
      cause: "Uma chave foi colocada em `vars` no `wrangler.jsonc`.",
      solution: [{ type: "paragraph", text: "Revogue a chave no serviço de origem, crie outra e cadastre-a com `wrangler secret put`." }],
    },
  ],
  bestPractices: [
    "Use `npm run preview` antes de cada publicação importante.",
    "Segredos só com `wrangler secret put`; `vars` apenas para valores públicos.",
    "Variáveis `NEXT_PUBLIC_` disponíveis no ambiente de build.",
    "Acompanhe os logs com `wrangler tail` ao testar integrações e webhooks.",
    "Automatize o deploy pelo Git e proteja a branch principal.",
  ],
  checklist: [
    "Rodei o `migrate` e revisei o `wrangler.jsonc`",
    "Removi qualquer `runtime = \"edge\"` do projeto",
    "Criei o bucket R2 de cache",
    "Cadastrei os segredos com `wrangler secret put`",
    "O preview local funciona, incluindo rotas de API",
    "O deploy está no ar e o domínio responde com HTTPS",
  ],
  next: [
    { slug: "cobrancas-com-asaas", text: "Cadastre o webhook de pagamentos com a URL definitiva do app." },
    { slug: "login-com-supabase", text: "Adicione autenticação — o proxy do Next.js funciona nos Workers." },
    { slug: "deploy-nextjs-vercel", text: "Compare com o fluxo de deploy na Vercel." },
  ],
  resources: [
    { label: "OpenNext para Cloudflare", url: "https://opennext.js.org/cloudflare" },
    { label: "Cloudflare Workers", url: "https://developers.cloudflare.com/workers/" },
    { label: "Wrangler — comandos", url: "https://developers.cloudflare.com/workers/wrangler/commands/" },
    { label: "Workers — domínios próprios", url: "https://developers.cloudflare.com/workers/configuration/routing/custom-domains/" },
  ],
};
