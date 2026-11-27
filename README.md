# FORGE

> Pare de apenas usar IA. Comece a construir com ela.

Plataforma para quem quer usar inteligência artificial, automações e ferramentas digitais para criar produtos,
serviços e projetos reais. Esta é a **etapa 1**: identidade, design system, navegação, arquitetura, Home e o
sistema visual de quadrados.

## Rodando

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção (todas as rotas estáticas)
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
| `/ferramentas`, `/laboratorios`, `/stack-builder`, `/prospeccao`, `/agente`, `/projetos` | Shell da plataforma + tela da área (status, acesso, o que está planejado) |
| `/painel` | Perfil/dashboard: estado vazio + atalhos |
| `/sistema` | Design system vivo: cores, tipografia, formas da malha, glifos, componentes |

## Identidade visual

- **Cores** em `src/app/globals.css` (`@theme`). O verde de destaque é `--color-signal: #2dff85` — troque pelo hex exato
  do Nexo ali e tudo (inclusive o canvas) acompanha.
- **Tipografia**: Archivo variável (títulos expandidos), Geist (corpo), Geist Mono (rótulos de sistema).
- **Malha de quadrados**: ver [ARCHITECTURE.md](./ARCHITECTURE.md#malha-de-quadrados).

Detalhes de estrutura e convenções em **[ARCHITECTURE.md](./ARCHITECTURE.md)**.
