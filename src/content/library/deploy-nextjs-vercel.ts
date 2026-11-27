import type { LibraryDoc } from "@/types/library";

export const deployNextjsVercel: LibraryDoc = {
  slug: "deploy-nextjs-vercel",
  title: "Publicar um app Next.js na Vercel",
  description:
    "Do repositório no GitHub à URL pública: primeiro deploy, variáveis de ambiente separadas por ambiente, deploys de preview a cada branch e domínio próprio com HTTPS.",
  format: "guia",
  status: "publicado",
  level: "iniciante",
  minutes: 20,
  complexity: 2,
  category: "deploy",
  technologies: ["nextjs"],
  tools: ["vercel", "github", "terminal"],
  objectives: ["saas", "site", "tool"],
  popularity: 79,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["deploy", "hospedagem", "domínio", "variáveis de ambiente", "preview", "dns", "https", "produção"],
  learn: [
    "O que acontece entre um git push e o site no ar",
    "Importar um repositório e fazer o primeiro deploy",
    "Separar variáveis de ambiente de produção, preview e desenvolvimento",
    "Usar deploys de preview para revisar mudanças antes de publicar",
    "Configurar um domínio próprio",
  ],
  prerequisites: [
    "Um projeto Next.js que roda localmente com `npm run dev`",
    "Contas no [GitHub](https://github.com) e na [Vercel](https://vercel.com) (o login pode ser feito com o GitHub)",
    "Git instalado",
  ],
  sections: [
    {
      id: "conceito",
      title: "O que acontece num deploy",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "paragraph",
          text: "Na Vercel, cada `git push` dispara um build do seu projeto e gera um **deploy imutável** — uma versão completa do site com URL própria. O domínio de produção apenas aponta para o deploy mais recente da branch principal. Isso permite revisar cada mudança numa URL separada e voltar a uma versão anterior em segundos.",
        },
        {
          type: "flow",
          nodes: [
            { id: "push", label: "git push", sublabel: "GitHub", detail: "Você envia commits para o repositório conectado.", why: "O repositório vira a fonte da verdade: o que está na branch principal é o que vai para produção." },
            { id: "build", label: "Build", sublabel: "next build", detail: "A Vercel instala as dependências e roda o build com as variáveis de ambiente daquele ambiente.", why: "Erros de build aparecem aqui — antes de qualquer usuário ver." },
            { id: "deploy", label: "Deploy", sublabel: "URL única", detail: "O resultado é publicado numa URL exclusiva e imutável.", why: "Cada versão continua acessível: dá para comparar, compartilhar e reverter." },
            { id: "dominio", label: "Domínio", sublabel: "produção", detail: "Deploys da branch principal recebem o domínio de produção; os outros ficam como preview.", why: "Preview para revisar, produção para os usuários — sem misturar." },
          ],
        },
        {
          type: "table",
          columns: ["Ambiente", "Quando é usado", "URL"],
          rows: [
            ["**Production**", "Deploys da branch principal (normalmente `main`)", "Seu domínio e o `*.vercel.app` do projeto"],
            ["**Preview**", "Deploys de qualquer outra branch e de pull requests", "Uma URL exclusiva por deploy"],
            ["**Development**", "Seu computador, ao baixar as variáveis com a CLI", "`localhost`"],
          ],
          caption: "Cada variável de ambiente pode ter um valor diferente em cada ambiente.",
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
              title: "Confirme que o build funciona localmente",
              blocks: [
                {
                  type: "paragraph",
                  text: "Antes de qualquer deploy, rode o build de produção na sua máquina. A maioria dos erros de deploy aparece aqui primeiro.",
                },
                {
                  type: "terminal",
                  steps: [
                    {
                      command: "npm run build",
                      output: "✓ Compiled successfully\n  …\nRoute (app)\n┌ ○ /\n└ ○ /sobre",
                      note: "Se aparecerem erros de tipo ou de lint, corrija antes de seguir: na Vercel eles também quebram o build.",
                    },
                  ],
                },
                {
                  type: "code",
                  language: "bash",
                  filename: ".gitignore",
                  code: "# dependências e build\n/node_modules\n/.next\n\n# segredos locais\n.env*.local\n.env",
                  caption: "Confirme que arquivos `.env` estão ignorados. Segredos entram pela Vercel, não pelo repositório.",
                },
              ],
            },
            {
              title: "Envie o projeto para o GitHub",
              blocks: [
                {
                  type: "terminal",
                  steps: [
                    { command: "git init" },
                    { command: "git add ." },
                    { command: 'git commit -m "primeiro deploy"' },
                    { command: "git branch -M main" },
                    { command: "git remote add origin https://github.com/SEU-USUARIO/meu-app.git", note: "Crie o repositório vazio no GitHub antes e troque a URL pela sua." },
                    { command: "git push -u origin main" },
                  ],
                },
              ],
            },
            {
              title: "Importe o repositório na Vercel",
              blocks: [
                {
                  type: "interface",
                  app: "Vercel",
                  url: "vercel.com/new",
                  title: "Importar projeto",
                  elements: [
                    { kind: "table", columns: ["Repositório", ""], rows: [["SEU-USUARIO/meu-app", "Import"], ["SEU-USUARIO/outro-projeto", "Import"]], marker: 1 },
                    { kind: "row", items: [{ kind: "select", label: "Framework Preset", value: "Next.js", marker: 2 }, { kind: "input", label: "Root Directory", value: "./", marker: 3 }] },
                    { kind: "text", text: "Environment Variables", muted: true, marker: 4 },
                    { kind: "button", label: "Deploy", primary: true, marker: 5 },
                  ],
                  markers: [
                    { n: 1, text: "Escolha o repositório e clique em **Import**. Na primeira vez, autorize a Vercel a acessar sua conta do GitHub." },
                    { n: 2, text: "O Next.js é detectado automaticamente — não é preciso mudar comandos de build." },
                    { n: 3, text: "Só altere se o app estiver numa subpasta do repositório (monorepo)." },
                    { n: 4, text: "Você pode cadastrar as variáveis aqui mesmo, antes do primeiro build." },
                    { n: 5, text: "Inicia o primeiro build. Em um ou dois minutos o site está no ar numa URL `*.vercel.app`." },
                  ],
                  caption: "Representação simplificada da tela de importação. Os rótulos podem mudar.",
                },
              ],
            },
            {
              title: "Configure as variáveis de ambiente",
              blocks: [
                {
                  type: "paragraph",
                  text: "No projeto, abra **Settings → Environment Variables**. Para cada variável, escolha em quais ambientes ela vale. Use valores diferentes para produção e preview sempre que houver dados reais envolvidos.",
                },
                {
                  type: "interface",
                  app: "Vercel",
                  url: "vercel.com/seu-time/meu-app/settings/environment-variables",
                  nav: [{ label: "General" }, { label: "Domains" }, { label: "Environment Variables", active: true, marker: 1 }, { label: "Git" }],
                  title: "Environment Variables",
                  elements: [
                    { kind: "row", items: [{ kind: "input", label: "Key", value: "STRIPE_SECRET_KEY", marker: 2 }, { kind: "input", label: "Value", value: "sk_live_••••••••" }] },
                    { kind: "row", items: [{ kind: "toggle", label: "Production", on: true, marker: 3 }, { kind: "toggle", label: "Preview", on: false }, { kind: "toggle", label: "Development", on: false }] },
                    { kind: "button", label: "Save", primary: true, marker: 4 },
                  ],
                  markers: [
                    { n: 1, text: "Configurações do projeto → variáveis de ambiente." },
                    { n: 2, text: "Nome exatamente como o código lê (`process.env.STRIPE_SECRET_KEY`)." },
                    { n: 3, text: "Marque os ambientes. Aqui, a chave de produção vale só em Production; cadastre a chave de teste para Preview e Development." },
                    { n: 4, text: "Salvar **não** altera deploys existentes: é preciso um novo deploy." },
                  ],
                  caption: "Representação simplificada. Os nomes dos ambientes (Production, Preview, Development) são os padrões da plataforma.",
                },
                {
                  type: "callout",
                  tone: "warning",
                  title: "Variáveis NEXT_PUBLIC_ são públicas",
                  text: "Variáveis com prefixo `NEXT_PUBLIC_` são embutidas no JavaScript enviado ao navegador durante o build. Use o prefixo apenas para valores que podem ser vistos por qualquer pessoa — nunca para chaves secretas. E, como são embutidas no build, mudar o valor exige um novo deploy.",
                },
              ],
            },
            {
              title: "Faça um novo deploy para aplicar as variáveis",
              blocks: [
                {
                  type: "paragraph",
                  text: "Em **Deployments**, abra o menu do último deploy e escolha **Redeploy** — ou simplesmente envie um novo commit. Depois, abra a URL e confira se as funcionalidades que dependem das variáveis funcionam.",
                },
              ],
            },
            {
              title: "Use deploys de preview",
              blocks: [
                {
                  type: "paragraph",
                  text: "Crie uma branch para cada mudança. Ao enviar, a Vercel publica um deploy de preview com URL própria; em pull requests do GitHub, o link aparece automaticamente na conversa.",
                },
                {
                  type: "terminal",
                  steps: [
                    { command: "git checkout -b nova-pagina-de-precos" },
                    { command: 'git commit -am "nova página de preços"' },
                    { command: "git push -u origin nova-pagina-de-precos", note: "Abra a aba Deployments: o deploy de preview aparece em instantes." },
                  ],
                },
              ],
            },
            {
              title: "Conecte um domínio próprio",
              blocks: [
                {
                  type: "list",
                  ordered: true,
                  items: [
                    "Em **Settings → Domains**, adicione o domínio (por exemplo, `meuapp.com.br`) e, se quiser, a versão `www`.",
                    "A Vercel mostra os registros DNS a criar — normalmente um registro **A** para o domínio raiz e um **CNAME** para subdomínios.",
                    "No painel onde você comprou o domínio, crie **exatamente** os registros exibidos pela Vercel.",
                    "Aguarde a propagação (de minutos a algumas horas). O status muda para válido e o certificado HTTPS é emitido automaticamente.",
                  ],
                },
                {
                  type: "callout",
                  tone: "info",
                  text: "Copie os valores dos registros da própria tela de domínios do seu projeto, em vez de valores encontrados em tutoriais: eles podem variar.",
                },
              ],
            },
            {
              title: "(Opcional) Use a CLI da Vercel",
              blocks: [
                {
                  type: "terminal",
                  title: "terminal — na pasta do projeto",
                  steps: [
                    { command: "npm install -g vercel" },
                    { command: "vercel link", note: "Liga a pasta local ao projeto na Vercel." },
                    { command: "vercel env pull .env.local", note: "Baixa as variáveis do ambiente Development para o arquivo local." },
                    { command: "vercel", note: "Cria um deploy de preview a partir da sua máquina." },
                    { command: "vercel --prod", note: "Publica em produção. Prefira o fluxo pelo Git no dia a dia." },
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
              prompt: "Você alterou o valor de `STRIPE_SECRET_KEY` no painel, mas o site continua usando a chave antiga. Por quê?",
              options: [
                { text: "A Vercel demora algumas horas para propagar", explain: "Não há espera: mudanças de variáveis valem para os próximos deploys." },
                { text: "Variáveis só entram em deploys novos — falta fazer um redeploy", correct: true, explain: "Cada deploy é imutável e carrega as variáveis do momento do build." },
                { text: "A variável precisa do prefixo `NEXT_PUBLIC_`", explain: "Jamais para uma chave secreta: o prefixo a exporia no navegador." },
              ],
            },
            {
              prompt: "Os deploys de preview estão gravando dados no banco de produção. O que fazer?",
              options: [
                { text: "Desligar os deploys de preview", explain: "Você perderia a revisão segura de mudanças." },
                { text: "Cadastrar valores diferentes da conexão do banco para Preview e Production", correct: true, explain: "Cada ambiente com seus próprios valores: preview aponta para um banco de teste." },
                { text: "Usar o mesmo banco, mas com cuidado", explain: "Cuidado não escala: um teste acaba apagando ou poluindo dados reais." },
              ],
            },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Funciona no meu computador, quebra no build da Vercel",
      symptom: "Erro \"Module not found\" para um arquivo que existe.",
      cause: "Diferença de maiúsculas e minúsculas: no macOS e no Windows, `Botao.tsx` e `botao.tsx` são o mesmo arquivo; no Linux do build, não.",
      solution: [{ type: "paragraph", text: "Garanta que os imports usem exatamente o mesmo nome do arquivo. Para renomear só a capitalização no Git, use `git mv botao.tsx Botao.tsx`." }],
    },
    {
      title: "Variável indefinida em produção",
      cause: "A variável foi cadastrada só para Development, com nome diferente do usado no código, ou o deploy é anterior ao cadastro.",
      solution: [{ type: "paragraph", text: "Confira o nome exato e os ambientes marcados, e faça um novo deploy." }],
    },
    {
      title: "Chave secreta exposta no navegador",
      cause: "Uma chave secreta foi cadastrada com prefixo `NEXT_PUBLIC_`.",
      solution: [{ type: "paragraph", text: "Revogue a chave no serviço de origem, crie outra sem o prefixo e use-a apenas em código de servidor (rotas de API, Server Actions)." }],
    },
    {
      title: "Domínio não valida",
      cause: "Registros DNS diferentes dos exibidos, registros antigos conflitando ou propagação ainda em andamento.",
      solution: [{ type: "paragraph", text: "Apague registros antigos do mesmo nome, recrie exatamente os valores da tela de domínios e aguarde. Ferramentas de consulta DNS ajudam a ver o que já propagou." }],
    },
  ],
  bestPractices: [
    "Rode `npm run build` localmente antes de enviar.",
    "Uma branch por mudança, revisada no deploy de preview.",
    "Valores diferentes de variáveis para Production e Preview quando houver dados reais.",
    "Nunca use `NEXT_PUBLIC_` em segredos.",
    "Proteja a branch principal no GitHub e publique via pull request.",
  ],
  checklist: [
    "O build de produção roda sem erros localmente",
    "O projeto está no GitHub, sem arquivos `.env`",
    "O primeiro deploy está no ar numa URL `*.vercel.app`",
    "As variáveis estão cadastradas com os ambientes corretos",
    "Fiz um redeploy depois de alterar variáveis",
    "Um push numa branch gera um deploy de preview",
    "O domínio próprio está válido e com HTTPS",
  ],
  next: [
    { slug: "deploy-nextjs-cloudflare", text: "Prefere a Cloudflare? Veja como publicar o mesmo app nos Workers." },
    { slug: "login-com-supabase", text: "Adicione autenticação ao app publicado." },
    { slug: "assinaturas-com-stripe", text: "Cobre assinaturas — e configure o webhook com a URL de produção." },
  ],
  resources: [
    { label: "Vercel — variáveis de ambiente", url: "https://vercel.com/docs/environment-variables" },
    { label: "Vercel — domínios", url: "https://vercel.com/docs/domains" },
    { label: "Next.js — deploy", url: "https://nextjs.org/docs/app/getting-started/deploying" },
  ],
};
