# Arquitetura

## Estrutura

```
src/
├── app/                    Rotas (Next.js App Router) — arquivos finos, só compõem
│   ├── (site)/             Páginas públicas: cabeçalho + rodapé
│   ├── (platform)/         Áreas da plataforma: sidebar (desktop) + tab bar (mobile)
│   ├── globals.css         Design tokens (@theme) e CSS do sistema
│   └── fonts.ts            Fontes (locais, sem requisição externa)
├── layouts/                SiteLayout, PlatformLayout
├── components/
│   ├── matrix/             Componentes da malha: MatrixField, MatrixGlyph, MatrixDivider, MatrixMeter, Corners
│   ├── navigation/         Cabeçalho, menu mobile, rodapé, sidebar, topbar, tab bar
│   └── ui/                 Button, Tag, SectionLabel, StatusDot, Logo, Reveal
├── features/               UI específica de cada área (home, explore, plans, platform, system)
├── config/                 site, registro de áreas, navegação, metadados
├── data/                   Conteúdo editorial (módulos, caminhos, pipeline, projetos, planos)
├── domain/                 Lógica de negócio pura (sem React): caminhos, acesso, planos, áreas
├── services/               Acesso a dados — hoje lê `data/`, amanhã uma API/CMS
├── auth/                   Contrato de autenticação + provedor visitante + regra de acesso
├── integrations/           Analytics (`track`) e contrato de provedores de IA
├── lib/
│   ├── matrix/             Motor da malha (canvas), formas, glifos, fonte bitmap
│   ├── hooks/              useInView, useScrollProgress, useMediaQuery
│   └── utils/
└── types/                  Tipos de domínio compartilhados
```

**Fluxo de dados:** `data/` → `services/` (async) → página (Server Component) → componentes de `features/`.
Componentes nunca importam `data/` diretamente para conteúdo de página — assim trocar a fonte não exige mexer na UI.

## Registro de áreas

`src/config/areas.ts` é a arquitetura de informação inteira. Cabeçalho, rodapé, sidebar, tab bar, diretório
(`/explorar`) e telas de área leem dali. Cada área tem `scope` (`site` | `platform`), `module`, `status`, `access`
(nível exigido) e `planned` (capacidades exibidas enquanto está em construção).

**Para implementar uma área** (ex.: Guias):
1. Crie `src/features/guides/` com a UI da feature.
2. Em `src/app/(platform)/guias/page.tsx`, renderize a feature no lugar de `<AreaScreen>`.
3. Mude `status` para `"available"` em `config/areas.ts`.

## Autenticação

`src/auth/index.ts` expõe `getSession()` e `checkAreaAccess()`. O provedor ativo é `guestProvider` (ninguém logado).
Para ativar login real, implemente `AuthProvider` em `auth/providers/` e troque o provedor em `auth/index.ts`.
`authConfig.enforce` está `false`: as telas mostram o requisito de acesso, mas não bloqueiam.

## Malha de quadrados

O elemento central da identidade. Três camadas:

- **`lib/matrix/engine.ts`** — `MatrixEngine`, renderizador em canvas 2D, sem dependências de React.
  Combina a malha base (pré-renderizada), energia transitória (ponteiro, ondas no toque/clique, pacotes de dados,
  faíscas, varredura de boot) e **formas** (padrões que se montam e se dissolvem célula por célula).
  - Formas em modo temporal (`setShape(factory, { order, duration })`) ou guiadas pelo scroll
    (`{ scrub: true }` + `setProgress(p)`).
  - Ordens de montagem: `random`, `sweep-x`, `sweep-y`, `radial`, `diagonal`.
  - Performance: typed arrays, células agrupadas por tom/intensidade, DPR limitado a 2, loop pausado fora da tela,
    em abas ocultas e quando nada se move. `prefers-reduced-motion` renderiza só o estado final.
  - Cores lidas de variáveis CSS (`--matrix-*`), então o design system é a fonte única.
- **`lib/matrix/forms.ts`** + **`painter.ts`** — biblioteca de formas resolução-independente (interface de produto,
  rede de integrações, stack, editor de código, rede neural, deploy, palavra em fonte bitmap, glifo ampliado).
- **`components/matrix/`** — `MatrixField` (canvas), e versões DOM leves: `MatrixGlyph` (ícones 7×7),
  `MatrixDivider`, `MatrixMeter`, `Corners`.

Presets em `lib/matrix/presets.ts` (`hero`, `stage`, `field`, `signature`, `still`) mantêm a linguagem consistente.

## Responsividade

Não é o desktop encolhido:
- Hero: no desktop a construção ocupa a direita; no tablet aparece abaixo do texto; no celular, onde não há
  espaço, só a malha ambiente — a região é medida no DOM em tempo real.
- Seletor de projetos: grade no desktop, trilho horizontal com snap no mobile.
- Pipeline: lista lateral de etapas no desktop, stepper horizontal no mobile.
- Ecossistema: hover no desktop, acordeão por toque no mobile.
- Plataforma: sidebar no desktop, tab bar inferior + folha "Mais" no mobile.
