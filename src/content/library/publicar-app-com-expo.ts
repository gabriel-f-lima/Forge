import type { LibraryDoc } from "@/types/library";

const appJson = `{
  "expo": {
    "name": "Agenda Fácil",
    "slug": "agenda-facil",
    "version": "1.0.0",
    "icon": "./assets/icon.png",
    "ios": {
      "bundleIdentifier": "br.com.suaempresa.agendafacil"
    },
    "android": {
      "package": "br.com.suaempresa.agendafacil"
    }
  }
}`;

const easJson = `{
  "cli": {
    "version": ">= 27.11.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}`;

const apkDiff = `     "preview": {
-      "distribution": "internal"
+      "distribution": "internal",
+      "android": {
+        "buildType": "apk"
+      }
     },`;

export const publicarAppComExpo: LibraryDoc = {
  slug: "publicar-app-com-expo",
  title: "Do protótipo à loja com Expo",
  description:
    "Gere builds na nuvem com o EAS, distribua versões de teste, controle a numeração de versões e envie para a App Store e o Google Play — sem precisar de um Mac para o Android nem de configurar ferramentas nativas.",
  format: "guia",
  status: "publicado",
  level: "intermediario",
  minutes: 50,
  complexity: 4,
  category: "deploy",
  technologies: ["react-native", "typescript"],
  tools: ["expo", "terminal"],
  objectives: ["app"],
  popularity: 68,
  publishedAt: "2026-11-27",
  updatedAt: "2026-11-27",
  keywords: ["mobile", "app store", "google play", "build", "eas", "apk", "testflight", "android", "ios", "publicar"],
  learn: [
    "O caminho de um app do código até as lojas",
    "Configurar identidade e perfis de build do projeto",
    "Gerar um APK para testar no celular antes de publicar",
    "Deixar o EAS cuidar da numeração das versões",
    "Enviar para a App Store e o Google Play",
  ],
  prerequisites: [
    "Um app Expo (React Native) que roda no seu celular durante o desenvolvimento",
    "Uma conta gratuita na [Expo](https://expo.dev)",
    "Para publicar: inscrição no [Apple Developer Program](https://developer.apple.com/programs/) (anual) e conta de desenvolvedor no [Google Play Console](https://play.google.com/console) (taxa única)",
  ],
  sections: [
    {
      id: "conceito",
      title: "Do código à loja",
      phase: "entender",
      kind: "conceito",
      blocks: [
        {
          type: "flow",
          nodes: [
            { id: "codigo", label: "Código", sublabel: "app Expo", detail: "O projeto com `app.json` e as configurações de build em `eas.json`.", why: "A identidade do app (nome, ícone, identificadores) é definida aqui e acompanha cada build." },
            { id: "build", label: "eas build", sublabel: "na nuvem", detail: "Os servidores do EAS compilam o app para Android e iOS e assinam os binários.", why: "Você não precisa de Android Studio nem de Xcode configurados — nem de um Mac para gerar o build de iOS." },
            { id: "teste", label: "Teste interno", sublabel: "APK / TestFlight", detail: "Uma versão instalável vai para você e para testadores.", why: "Problemas de permissões, ícones e desempenho aparecem no aparelho real, antes da loja." },
            { id: "submit", label: "eas submit", sublabel: "envio", detail: "O binário de produção é enviado para a App Store Connect e para o Google Play Console.", why: "O envio automatizado evita baixar e subir arquivos manualmente a cada versão." },
            { id: "revisao", label: "Revisão", sublabel: "lojas", detail: "As lojas revisam o app, a página da loja e as declarações de privacidade.", why: "Uma página incompleta ou uma política de privacidade ausente atrasa a publicação." },
          ],
        },
        {
          type: "table",
          columns: ["Perfil (eas.json)", "Para quê", "Resultado"],
          rows: [
            ["**development**", "Desenvolver com bibliotecas nativas", "Build de desenvolvimento, instalado por você"],
            ["**preview**", "Testar uma versão com outras pessoas", "Instalação direta (distribuição interna)"],
            ["**production**", "Publicar nas lojas", "AAB para o Google Play, IPA para a App Store"],
          ],
          caption: "Esses são os três perfis que o EAS cria por padrão.",
        },
        {
          type: "callout",
          tone: "warning",
          title: "Identificadores são para sempre",
          text: "O `bundleIdentifier` (iOS) e o `package` (Android) identificam o app nas lojas e não podem ser trocados depois da publicação — mudar significa publicar outro app. Escolha agora, no formato de domínio invertido: `br.com.suaempresa.nomedoapp`.",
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
              title: "Instale a CLI e entre na sua conta",
              blocks: [
                {
                  type: "terminal",
                  steps: [
                    { command: "npm install -g eas-cli" },
                    { command: "eas login" },
                    { command: "eas whoami", output: "seu-usuario", note: "Confirma em qual conta os builds serão criados." },
                  ],
                },
              ],
            },
            {
              title: "Configure o projeto para o EAS",
              blocks: [
                {
                  type: "terminal",
                  steps: [{ command: "eas build:configure", output: "✔ Generated eas.json.", note: "Também liga o projeto local a um projeto na sua conta Expo." }],
                },
                {
                  type: "fileTree",
                  entries: [
                    { path: "app.json", status: "edit", note: "Nome, versão, ícone e identificadores" },
                    { path: "eas.json", status: "new", note: "Perfis de build e de envio" },
                    { path: "assets/icon.png", note: "Ícone quadrado, 1024×1024, sem transparência para iOS" },
                  ],
                },
                {
                  type: "code",
                  language: "json",
                  filename: "eas.json (gerado)",
                  code: easJson,
                  annotations: [
                    { lines: [4, 4], label: "Versão remota", text: "O EAS guarda o número de build nos servidores dele e o aplica a cada build — você não precisa lembrar de incrementar." },
                    { lines: [7, 13], label: "Perfis de teste", text: "`distribution: \"internal\"` gera builds instaláveis diretamente, sem passar pela loja." },
                    { lines: [14, 16], label: "Produção", text: "`autoIncrement` aumenta o número de build automaticamente a cada build de produção." },
                    { lines: [18, 20], label: "Envio", text: "Perfil usado pelo `eas submit`." },
                  ],
                },
              ],
            },
            {
              title: "Defina a identidade do app",
              blocks: [
                {
                  type: "code",
                  language: "json",
                  filename: "app.json",
                  code: appJson,
                  annotations: [
                    { lines: [3, 4], label: "Nome e slug", text: "O nome aparece no aparelho; o slug identifica o projeto na Expo." },
                    { lines: [5, 5], label: "Versão", text: "A versão visível para o usuário (1.0.0, 1.1.0…). Mude a cada lançamento; o número de build interno fica com o EAS." },
                    { lines: [7, 12], label: "Identificadores", text: "Definitivos depois da primeira publicação. Use o mesmo valor nas duas plataformas para facilitar." },
                  ],
                },
              ],
            },
            {
              title: "Gere um APK para testar no celular",
              blocks: [
                {
                  type: "paragraph",
                  text: "O formato padrão para Android é o AAB, aceito pelo Google Play mas não instalável diretamente. Para testar, peça um APK no perfil `preview`:",
                },
                { type: "diff", filename: "eas.json", language: "json", diff: apkDiff },
                {
                  type: "terminal",
                  steps: [
                    {
                      command: "eas build --platform android --profile preview",
                      output: "✔ Build finished\n🤖 Android app:\nhttps://expo.dev/artifacts/eas/….apk",
                      note: "O link e o QR code permitem instalar o APK no celular. Pode ser preciso autorizar \"fontes desconhecidas\".",
                    },
                  ],
                },
                {
                  type: "callout",
                  tone: "info",
                  text: "Para iOS, a distribuição interna exige registrar os aparelhos de teste; o caminho mais simples para testadores é o **TestFlight**, que recebe os builds enviados com `eas submit`.",
                },
              ],
            },
            {
              title: "Gere os builds de produção",
              blocks: [
                {
                  type: "terminal",
                  steps: [
                    {
                      command: "eas build --platform all",
                      note: "Sem `--profile`, o EAS usa o perfil `production`. Na primeira vez, ele pergunta se deve gerar e guardar as credenciais de assinatura — aceite, a menos que você já as tenha.",
                    },
                  ],
                },
                {
                  type: "callout",
                  tone: "tip",
                  text: "Guarde bem o acesso à conta Expo: ela passa a guardar as credenciais de assinatura do app. Perder a chave de upload do Android complica as próximas atualizações.",
                },
              ],
            },
            {
              title: "Envie para as lojas",
              blocks: [
                {
                  type: "list",
                  ordered: true,
                  items: [
                    "Crie o app no **App Store Connect** e no **Google Play Console**, com o mesmo identificador do `app.json`.",
                    "No Google Play, o envio automatizado usa uma **chave de conta de serviço** do Google Cloud com acesso ao Play Console. A Google pode exigir que o primeiro envio seja feito manualmente pelo Console.",
                    "No iOS, o `eas submit` pede o login da sua conta Apple Developer na primeira execução.",
                  ],
                },
                {
                  type: "terminal",
                  steps: [
                    { command: "eas submit --platform ios --latest", note: "Envia o build de iOS mais recente para o App Store Connect (e para o TestFlight)." },
                    { command: "eas submit --platform android --latest", note: "Envia o build de Android mais recente para o Google Play." },
                  ],
                },
                {
                  type: "callout",
                  tone: "tip",
                  text: "Depois que o fluxo estiver redondo, `eas build --platform all --auto-submit` gera e envia numa única etapa.",
                },
              ],
            },
            {
              title: "Prepare a página da loja e envie para revisão",
              blocks: [
                {
                  type: "table",
                  columns: ["Item", "App Store", "Google Play"],
                  rows: [
                    ["Capturas de tela", "Obrigatórias, nos tamanhos de tela exigidos", "Obrigatórias"],
                    ["Política de privacidade", "URL obrigatória", "URL obrigatória"],
                    ["Declaração de dados coletados", "Rótulos de privacidade", "Seção de segurança dos dados"],
                    ["Teste antes do público", "TestFlight", "Faixa de teste interno"],
                  ],
                },
                {
                  type: "paragraph",
                  text: "Publique primeiro para testadores (TestFlight e teste interno do Google Play), corrija o que aparecer e só então envie para revisão pública.",
                },
              ],
            },
          ],
        },
        {
          type: "quiz",
          questions: [
            {
              prompt: "O Google Play rejeitou o envio dizendo que o código da versão já foi usado. O que resolve?",
              options: [
                { text: "Mudar o `package` do app", explain: "Isso criaria outro app na loja — e perderia os usuários atuais." },
                { text: "Gerar um novo build com o número de build incrementado", correct: true, explain: "Cada envio precisa de um número de build maior. Com `appVersionSource: \"remote\"` e `autoIncrement`, o EAS faz isso a cada build de produção." },
                { text: "Esperar 24 horas e reenviar o mesmo arquivo", explain: "O mesmo arquivo terá sempre o mesmo número de build." },
              ],
            },
          ],
        },
      ],
    },
  ],
  mistakes: [
    {
      title: "Funciona no Expo Go, quebra no build",
      cause: "Bibliotecas com código nativo não incluídas no Expo Go, ou configurações (permissões, plugins) só aplicadas no build.",
      solution: [{ type: "paragraph", text: "Teste com um build de desenvolvimento (perfil `development`) ou de preview, que inclui exatamente o código nativo que vai para a loja." }],
    },
    {
      title: "Identificador errado publicado",
      cause: "`bundleIdentifier` ou `package` com nome provisório (`com.exemplo.app`) chegou à loja.",
      solution: [{ type: "paragraph", text: "Não há como trocar: publique um novo app com o identificador correto. Por isso, defina-o antes do primeiro envio." }],
    },
    {
      title: "Chaves de API dentro do app",
      cause: "Uma chave secreta (de IA, de pagamentos) foi colocada no código ou em variáveis embutidas no build.",
      solution: [{ type: "paragraph", text: "Tudo o que vai no app pode ser extraído. Chame os serviços pagos por um backend seu, que guarda as chaves." }],
    },
    {
      title: "Revisão recusada por privacidade",
      cause: "Política de privacidade ausente ou declarações de dados que não batem com o que o app coleta.",
      solution: [{ type: "paragraph", text: "Liste o que o app coleta (inclusive por bibliotecas de terceiros), publique a política numa URL e preencha as declarações de cada loja com o mesmo conteúdo." }],
    },
  ],
  bestPractices: [
    "Defina os identificadores definitivos antes do primeiro build de produção.",
    "Teste em aparelho real com builds de preview antes de cada lançamento.",
    "Deixe o EAS gerenciar a numeração de builds (`appVersionSource: remote`).",
    "Publique primeiro para testadores, depois para o público.",
    "Nenhum segredo dentro do app: use um backend.",
  ],
  checklist: [
    "`app.json` tem nome, versão, ícone e identificadores definitivos",
    "`eas.json` gerado, com versão remota e `autoIncrement` em produção",
    "Testei um build de preview num aparelho real",
    "Os builds de produção de Android e iOS foram gerados",
    "Os apps existem nas duas lojas com o mesmo identificador",
    "Página da loja, capturas e política de privacidade estão prontas",
  ],
  next: [
    { slug: "login-com-supabase", text: "Adicione autenticação com um backend que guarda as chaves." },
    { slug: "validar-ideia-antes-de-construir", text: "Valide com usuários reais antes de investir em novas funcionalidades." },
  ],
  resources: [
    { label: "Expo — configurar o EAS Build", url: "https://docs.expo.dev/build/setup/" },
    { label: "Expo — eas.json", url: "https://docs.expo.dev/build/eas-json/" },
    { label: "Expo — versões do app", url: "https://docs.expo.dev/build-reference/app-versions/" },
    { label: "Expo — EAS Submit", url: "https://docs.expo.dev/submit/introduction/" },
  ],
};
