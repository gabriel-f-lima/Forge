# FORGE

> Pare de apenas usar IA. Comece a construir com ela.

Plataforma para quem quer usar inteligência artificial, automações e ferramentas digitais para criar produtos,
serviços e projetos reais. Esta é a **etapa 1**: identidade, design system, navegação, arquitetura, Home e o
sistema visual de quadrados.

## Rodando

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção
npm run lint
npm run typecheck
```

Requer Node 20+. Stack: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4. Sem dependências de UI ou
animação — o motor de quadrados é próprio.

## O que existe

| Rota | Estado |
| --- | --- |
| `/` | Home completa: hero com inicialização, seletor "O que você quer construir?", pipeline guiado por scroll, ecossistema, projetos reais e CTA final |
| `/explorar` | Diretório de todas as áreas, filtrável por módulo |
| `/planos` | Estrutura preliminar de planos com matriz de acesso (preços em `null` → "Em breve") |
| `/biblioteca` | Biblioteca: catálogo com busca, filtros facetados, ordenação e favoritos |
| `/biblioteca/[slug]` | Guias e conceitos com diagramas, código anotado, mocks de interface, playgrounds e checklist |
| `/guias` | O catálogo da Biblioteca filtrado por guias |
| `/ferramentas`, `/laboratorios`, `/stack-builder`, `/prospeccao`, `/agente`, `/projetos` | Shell da plataforma + tela da área (status, acesso, o que está planejado). Exigem login; as de plano mostram o requisito |
| `/painel` | Perfil/dashboard: estado vazio + atalhos. Exige login |
| `/entrar` | Login sem senha: Google ou código por e-mail |
| `/conta` | Nome, e-mail, plano e "Sair" |
| `/sistema` | Design system vivo: cores, tipografia, formas da malha, glifos, componentes |

## Login e banco (Supabase)

O código está pronto; falta ligar ao seu projeto Supabase. Sem isso, o site funciona e as telas
protegidas levam ao login, que avisa que ainda está indisponível.

1. **Variáveis** — copie `.env.example` para `.env.local` e preencha `SUPABASE_URL` e
   `SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys). Use só a chave publishable/anon;
   **nunca** a secret/service_role. Na Cloudflare, cadastre as duas como variáveis do Worker.
2. **Banco** — rode `supabase/migrations/20261127000000_subscriptions.sql` no SQL Editor.
3. **URLs** — Authentication → URL Configuration: *Site URL* = seu domínio; *Redirect URLs* =
   `https://SEU-DOMINIO/auth/callback` e `http://localhost:3000/auth/callback`.
4. **Código por e-mail** — Authentication → Emails → Templates: nos modelos *Magic Link* e
   *Confirm signup*, troque o link por `{{ .Token }}` (ex.: "Seu código da FORGE: {{ .Token }}").
   Em produção, configure um SMTP próprio (o envio padrão do Supabase é limitado e só serve para testes).
5. **Google** — no Google Cloud, crie um *OAuth client ID* do tipo Web application com o redirect
   `https://SEU-PROJETO.supabase.co/auth/v1/callback`; depois ative o provedor Google em
   Authentication → Sign In / Providers com o Client ID e o Client Secret.
6. **Conferir** — mantenha *Confirm email* ligado e o login anônimo desligado.

O desenho de segurança está em [ARCHITECTURE.md](./ARCHITECTURE.md#autenticação).

## Identidade visual

- **Cores** em `src/app/globals.css` (`@theme`). O verde de destaque é `--color-signal: #2dff85` — troque pelo hex exato
  do Nexo ali e tudo (inclusive o canvas) acompanha.
- **Tipografia**: Archivo variável (títulos expandidos), Geist (corpo), Geist Mono (rótulos de sistema).
- **Malha de quadrados**: ver [ARCHITECTURE.md](./ARCHITECTURE.md#malha-de-quadrados).

Detalhes de estrutura e convenções em **[ARCHITECTURE.md](./ARCHITECTURE.md)**.
