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
├── content/                Acervo da Biblioteca (documentos tipados) + taxonomia
├── data/                   Conteúdo editorial (módulos, caminhos, pipeline, projetos, planos)
├── domain/                 Lógica de negócio pura (sem React): caminhos, acesso, planos, áreas, busca da Biblioteca
├── services/               Acesso a dados — hoje lê `data/`, amanhã uma API/CMS
├── auth/                   Sessão (`getSession`), regra de acesso, Server Actions de login, destinos seguros
├── integrations/           Analytics (`track`)
├── lib/
│   ├── supabase/           Cliente Supabase de servidor + configuração de cookies
│   ├── matrix/             Motor da malha (canvas), formas, glifos, fonte bitmap
│   ├── hooks/              useInView, useScrollProgress, useMediaQuery
│   └── utils/
├── types/                  Tipos de domínio compartilhados
└── proxy.ts                Renova a sessão do Supabase a cada navegação

supabase/migrations/        SQL do banco (tabelas + RLS)
```

**Fluxo de dados:** `data/` → `services/` (async) → página (Server Component) → componentes de `features/`.
Componentes nunca importam `data/` diretamente para conteúdo de página — assim trocar a fonte não exige mexer na UI.

## Registro de áreas

`src/config/areas.ts` é a arquitetura de informação inteira. Cabeçalho, rodapé, sidebar, tab bar, diretório
(`/explorar`) e telas de área leem dali. Cada área tem `scope` (`site` | `platform`), `module`, `status`, `access`
(nível exigido) e `planned` (capacidades exibidas enquanto está em construção).

**Para implementar uma área** (ex.: Ferramentas):
1. Crie `src/features/guides/` com a UI da feature.
2. Em `src/app/(platform)/ferramentas/page.tsx`, renderize a feature no lugar de `<AreaScreen>`.
3. Mude `status` para `"available"` em `config/areas.ts`.

## Autenticação

Supabase Auth com **Google** e **código por e-mail** — sem senha. Todo acesso ao Supabase acontece no
servidor; o navegador não recebe chave nem cliente do Supabase.

| Peça | Arquivo | Papel |
| --- | --- | --- |
| Login | `app/(site)/entrar` + `features/auth/EmailSignIn.tsx` | Botão Google e formulário e-mail → código |
| Código por e-mail | `auth/actions.ts` (`emailSignIn`) | Server Action: `signInWithOtp` / `verifyOtp` |
| Google | `app/auth/google` → `app/auth/callback` | Fluxo OAuth com PKCE; troca o código pela sessão |
| Sessão | `auth/index.ts` (`getSession`) | `getClaims()` valida o token; o plano vem de `subscriptions` |
| Renovação | `proxy.ts` | Renova o token e regrava o cookie (Server Components não gravam cookies) |
| Acesso | `checkAreaAccess` + `AreaScreen` | Visitante vai para o login; plano insuficiente não recebe o conteúdo da área |
| Conta | `app/(platform)/conta` | Dados da sessão e "Sair" (Server Action) |
| Exclusão | `auth/actions.ts` (`deleteAccount`) + `request_account_deletion` | Código no e-mail + "EXCLUIR" agenda a exclusão para 15 dias e encerra todas as sessões; o banco exige código conferido há até 10 min e recusa se houver assinatura ativa |
| Admin | tabela `admins` + `is_verified_admin()` + `require_admin()` | Admin definido no banco por id (sem e-mail no código). Poder de admin só com TOTP confirmado há até 12 h (`aal2` + `amr` do token); sem isso, conta comum. `/admin` responde 404 para os demais. Tela do código em `features/admin/MfaGate.tsx` (cartão com etapas no primeiro acesso, QR em moldura branca, chave com "Copiar chave", 6 casas afundadas sobre um campo `one-time-code` real e a explicação ao lado); cadastro do app exige login por e-mail recente. Telas do admin em `AdminFrame` (`ScreenShell` + abas `chip-3d`) |
| Carência | `account_deletions` + `getSession` + `auth/reactivate.ts` | Conta pendente é tratada como deslogada; qualquer login chama `cancel_account_deletion`; um job diário do pg_cron apaga as vencidas |

**Decisões de segurança**

- Cookies de sessão `httpOnly`, `Secure` (produção) e `SameSite=Lax`: JavaScript da página não lê o token.
- Variáveis sem `NEXT_PUBLIC_` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`): nada do Supabase vai para o bundle.
  A chave secreta (service_role) **nunca** entra no app.
- `getClaims()` no servidor, nunca `getSession()`, para decidir acesso. Sessões anônimas são recusadas.
- Destino pós-login passa por `safeNext()`: só caminhos internos (bloqueia `//site`, `/\site`, `https://…`).
- Mensagens de erro genéricas: o login não revela se um e-mail tem conta.
- Sem configuração, o app falha fechado: telas protegidas levam ao login, que avisa que está indisponível.
- Telas que leem a sessão são sempre dinâmicas (`cookies()` antes de tudo); o site público segue estático.
- Banco: `subscriptions` com RLS — o usuário só **lê** a própria linha; escrita apenas pelo servidor de
  pagamentos com a chave secreta (webhook do Asaas, ainda não implementado).
- Cabeçalhos em `next.config.ts`: CSP sem origens externas, HSTS, `frame-ancestors 'none'`, `nosniff`,
  `Referrer-Policy`, `Permissions-Policy`. A CSP usa `'unsafe-inline'` em scripts porque nonces
  obrigariam todas as páginas a serem dinâmicas.

Biblioteca: o catálogo é público (vitrine, com etiquetas "Aberto"/"Assinantes"); o conteúdo completo exige o
plano Explorer ou superior, conferido no servidor em `features/library/access.ts`. Os guias do "Conhecimento
recomendado" (página de Planos) ficam abertos. Sem plano, `/biblioteca/[slug]` envia só a prévia.
Depois do login, quem não assina vai para `/planos` (exceto Projetos, editor, conta, Biblioteca e afiliados).

## Prospecção

| Peça | Arquivo | Papel |
| --- | --- | --- |
| Tela | `app/(platform)/prospeccao` + `features/prospect/ProspectPanel.tsx` / `ProspectSearch.tsx` | Formulário, resultados, aviso de área saturada. No modo mapa, um painel em etapas: 01 O que buscar (nicho), 02 Onde buscar (Ir para, "Usar minha localização", arredondada a ~10 m e enviada só ao buscar, ou toque no mapa), 03 Áreas (até 3, cada uma com número, nome e raio; arrastar o número move a área) e o botão de buscar com o custo em requisições; buscas salvas no fim do painel. No computador o painel e a lista ficam à esquerda e o mapa fica fixo à direita (sticky, na altura da tela); a tela usa `AreaScreen wide` (sem largura travada), então com o menu recolhido o mapa ocupa o espaço que sobra. No mapa: faixa da área no topo e, embaixo, o interruptor "Empresas da última busca" (desliga os pontos e deixa só as áreas; fica salvo com a busca e volta a ligar numa busca nova) com a legenda das chances. No celular a ordem é busca → mapa → resultados. Medidor de requisições no topo do painel |
| Ações | `features/prospect/actions.ts` | `prospectSearch` (1 requisição) e `prospectSplit` (divide a área) |
| TomTom | `integrations/tomtom.ts` | Geocoding, Discover e créditos; chave `TOMTOM_API_KEY` no cabeçalho |
| Regras | `features/prospect/config.ts` / `geo.ts` | Nichos visuais (por `poiTypes` ou pelo nome, conferidos na API), limites por plano, divisão em 4 células |
| Cota | `prospect_usage` + `consume_prospect_requests()` / `consume_prospect_geocode()` | Reserva atômica antes de chamar a TomTom; sem função de estorno. Geocodificação limitada a 3× a cota; leitura e gravação do cache limitadas a uma por requisição reservada — as funções se protegem sozinhas porque a API do banco também pode ser chamada fora do site |
| Mapa (Forge) | `features/prospect/ProspectMap.tsx` | Leaflet + peças escuras da TomTom (`street-dark`), carregado só nessa tela (nunca importar `pin.ts`/Leaflet no servidor: as cores das chances ficam em `chance-colors.ts`). Áreas em escala real (círculo tracejado com o raio verdadeiro) e o número da área arrastável; empresas como pontos acesos pela chance (`pin.ts`, menores quando há muitos), a escolhida com anel branco e o nome. Altura em `.prospect-map` (`globals.css`): 360/540 px e, no computador, a altura da tela ao lado da lista (até 72rem) |
| Cache | `features/prospect/cache.ts` + `prospect_cache` | 30 dias, chave = tipo + centro arredondado + raio; entradas assinadas com HMAC-SHA256; desligado sem `PROSPECT_CACHE_SECRET` |
| Projetos | `features/projects/store.ts` / `ProjectsBoard.tsx` / `NewSiteBrief.tsx` | "Começar a produzir" salva a empresa como projeto no aparelho (localStorage, até 50) e abre `/projetos?projeto=<id>`; tudo lido do navegador passa por `toBrief` (limites de tamanho) e é exibido só como texto |
| Pontuação | `features/prospect/score.ts` | No navegador, nada guardado: sem site (+45), WhatsApp (+30) ou fixo (+15), distância (+3 a +25); "Boa chance", "média" ou "baixa", sempre com o motivo escrito. Lista ordena por chance ou distância; números do topo (encontradas, sem site, com WhatsApp) filtram |
| Várias áreas (Forge) | `ProspectSearch.tsx` (`run`) + `ProspectMap.tsx` | Até 3 áreas no mapa; uma `prospectSearch` por área, juntando sem repetir empresa e somando as requisições. O custo aparece antes de buscar |
| Buscas salvas | `saved-actions.ts` + `prospect_saved_queries` (`20261218000000_prospect_saved.sql`) | Só o pedido (nome, nicho, texto do local, até 3 pontos); até 20 por conta; refazer chama a TomTom de novo e gasta a cota. Tabela fechada, acesso só por `prospect_saved_list/add/delete` |
| Última busca | `ProspectSearch.tsx` + `saved-search.ts` (localStorage, por conta) | Resultados, filtros, empresa escolhida e ponto do mapa ficam até a próxima busca, mesmo fechando a aba ou o navegador; descartados após 30 dias (termos da TomTom) e apagados ao sair da conta ou quando outra conta busca no mesmo navegador. A busca monta só no navegador para já nascer com eles |

- **Limites:** Explorer 3 km a partir do centro, 30 requisições/mês, divisão de até 2; Builder 5 km, 100 requisições/mês, divisão de até 4; Forge (e admin)
  15 km com área escolhida no mapa, 300/mês, até 10. "Ir para" (geocodificação) não gasta a cota.
- **Chaves:** `TOMTOM_API_KEY` (servidor, Places + Geocoding) e `TOMTOM_MAP_KEY` (pública, só Map Display,
  restrita ao domínio). A CSP libera `api.tomtom.com` só em `img-src`, para as peças do mapa.
  Texto livre (sem tipo da lista) nunca divide.
- **Divisão:** uma busca que volta 100 resultados está saturada (máximo da API, sem paginação). Com
  confirmação do usuário, o círculo vira 4 células de raio 0,71×; células que saturam são divididas de novo
  enquanto couber no limite. Resultados são deduplicados por id.
- **Termos da TomTom:** sem acordo por escrito, nada é guardado nem reaproveitado entre usuários (cl. 11.4 e
  11.6.1), por isso o cache só liga com `PROSPECT_CACHE_SECRET`. Créditos exibidos via API de copyright
  (cl. 17.3); os termos de uso citam os termos de terceiros da TomTom.
- **Cache:** `prospect_cache_get()` só responde a quem tem cota (> 0); `prospect_cache_put()` limita o tamanho;
  a tabela não é legível pelo navegador (RLS sem políticas). O conteúdo vai como texto exato (`{ body }`) porque
  o jsonb reordena chaves e quebraria a assinatura. Entrada que não confere é descartada e buscada de novo.
  A reserva da cota acontece antes, com ou sem cache. Limpeza diária via pg_cron.

## Sites

| Peça | Onde | O quê |
| --- | --- | --- |
| Documento | `features/sites/doc.ts` | Tipos e `parseSiteDoc`: tudo que entra (navegador, banco, IA) é normalizado. Cores só hex, links só http(s) com domínio, imagens só caminhos `<dono>/<id>.<ext>`, limites de tamanho e quantidade |
| Renderizador | `features/sites/SiteView.tsx` | Mesmo componente no editor e no público, sem hooks e sem HTML cru; 28 layouts (`LAYOUTS` em `doc.ts`), incluindo a abertura **imersiva** (foto em tela cheia, título grande, menu em pílula de vidro e barra de vidro com horário, endereço e WhatsApp; padrão para a maioria dos nichos), cabeçalho com menu, responsivo por container queries (prévia de celular fiel). Seção só com textos de exemplo não aparece no publicado |
| Visual | `features/sites/fonts.ts`, `color.ts` | Fontes locais (sem pré-carregar); contraste corrigido automaticamente (`fixColors`) |
| Modelos | `features/sites/templates.ts` | Paletas, plano visual padrão por nicho, conteúdo padrão, `composeSite` (monta o site a partir de plano + conteúdo, da IA ou padrão), `applyLayout` (troca de layout ajusta alinhamento e cores), `carryOverImages`. Fatos (história, preços, depoimentos) começam como **exemplo** |
| Estilos e DESIGN.md | `features/sites/styles.ts`, `editor/StylesDialog.tsx` | 18 estilos FORGE sem foto (paleta + fontes + botões + cantos + layout de cada seção), os do nicho primeiro; prévia do próprio site reduzida a partir de 1180 px; "Usar no meu site" troca tema e layouts num passo só (Ctrl+Z desfaz) e mantém textos e fotos. `designMd` gera a direção visual em texto (cores com contraste, fontes, formas, seções, regras), sem dados do negócio além do nome |
| Fontes dos sites | `doc.ts` (`FONTS`, `BODY_FONT_IDS`), `fonts.ts`, `styles.ts`, `ai.ts` (`FONT_GUIDE`), `design-skills.ts` | Cada fonte tem um tipo: `serif` e `sans` servem para títulos e textos; `display` (impacto, retrô, monumental) e `script` (desenhadas à mão) só para títulos. O texto corrido só aceita fontes de leitura (documento, plano da IA e esquema), as de letreiro saem em caixa-alta (`caps`), as manuscritas ganham altura de linha (`lead`), não recebem espaçamento entre letras e, nos títulos com menos de 26px, dão lugar à fonte do texto (os números das listas também, via `--s-font-n`). `font-synthesis-weight: none` evita negrito falso nas fontes de um peso só. A IA recebe para que tipo de negócio cada fonte serve; os estilos do nicho já vêm com a combinação certa |
| Cabeçalho dos sites | `SiteView.tsx` (`SiteHeader`, `InfoBar`), `app/globals.css` (`.s-nav`, `.s-btn`) | Sobre a foto (abertura cover ou immersive) o cabeçalho é 100% transparente, com o botão contornado em branco; nas outras aberturas é 100% sólido. A barra de dados da abertura imersiva fica direto sobre a foto, com linhas finas e sem botão. Sublinhado dos links cresce no hover (sem transição para quem pede menos movimento) |
| Botões dos sites | `doc.ts` (`BUTTON_STYLES`, `buttonStyle`), `SiteView.tsx` (`buttonVars`, `ButtonView`, `Arrow`), `art.ts` (`--s-edge`), `app/globals.css` (`.s-btn[data-shape]`) | Três formas: `block` (rótulo + quadrado da seta invertido), `offset` (borda e sombra dura de 4px que afunda 2px no hover) e `line` (sublinhado grosso + seta em círculo, preenche no hover). Cores em variáveis `--b-*` por forma, variante e fundo (foto: branco/#111 com a cor da marca; faixa de destaque: `--s-edge` contrasta com o botão). Seta no fim no lugar do ícone do WhatsApp, sai e volta no hover (parada com menos movimento). Valores antigos (`pill`→`offset`, `rounded`/`square`→`block`) convertidos no `parseSiteDoc`. Sem repetição: com seção `cta`, `composeSections` tira o botão do contato; o flutuante (`data-wa-late`) só aparece depois da abertura com foto |
| Animações dos sites | `doc.ts` (`theme.motion`, `MOTION_PLANS`), `SiteView.tsx` (marcações `data-*`), `app/globals.css` ("Animações dos sites") | Três níveis: nenhuma, suaves (abertura entra em sequência, conteúdo sobe ao rolar, cartões e fotos reagem ao mouse, chamada no botão do WhatsApp) e marcantes (soma zoom lento e profundidade na foto da abertura, fotos que se revelam com zoom, linha do cardápio que se desenha, detalhes que flutuam). Só CSS: o que acompanha a rolagem usa `animation-timeline: view()` dentro de `@supports` (navegador sem suporte mostra tudo parado; o estado escondido só existe nos keyframes) e tudo fica dentro de `prefers-reduced-motion: no-preference`. Caixas que cortam fotos usam `overflow-clip` (overflow-hidden viraria a área de rolagem da animação). `SiteView` só anima com `animate` (site no ar, editor, .zip e páginas de exemplo); miniaturas ficam paradas. **Só Builder e Forge** (plano do dono, `limits.plan` de `get_site`): a geração zera o campo nos outros planos, o editor abre o site sem animação e mostra o controle bloqueado com o motivo. A IA escolhe o nível no plano (`motion`); trocar de estilo mantém a escolha |
| Vídeo da abertura | `doc.ts` (`ImageNode.video`, `VIDEO_PLANS`, `VIDEO_LAYOUTS`, `VIDEO_PATH`, `stripVideos`), `heroScrub.ts`, `HeroVideoLayer.tsx`, `editor/HeroVideo.tsx`, `editor/lightVideo.ts`, `app/api/sites/[id]/video/route.ts`, `integrations/fal.ts`, migração `20261230000000_video_abertura.sql` | A IA anima a foto da abertura (Builder 5 e Forge 10 vídeos por mês; só aberturas Imersiva e Foto de fundo). **Pedido:** o editor recorta a foto em 16:9 (JPEG, 960 a 1600 px) e envia; o servidor reserva (`reserve_site_video`: plano do dono, cota do mês de quem pede, 1 por site por vez, 12 por hora), guarda a foto e pede à fal (fila `queue.fal.run`, Kling 2.5 Turbo Pro, 5 s). Cada pedido tem um código `HMAC(FAL_KEY, jobId)` que só o servidor conhece (o banco guarda o md5): só ele avança, lê ou devolve. O banco guarda só o número do pedido da fal (UUID, nunca endereço), então a chave da fal só vai para `queue.fal.run` e o vídeo só é baixado de `*.fal.media`. **Leve:** o editor baixa o original pela própria rota (`&arquivo=1`, mesma origem, a CSP segue fechada) e converte com mediabunny/WebCodecs para 1280×720 H.264 com quadro-chave a cada 0,25 s (busca rápida ao rolar) e envia (PUT, até 8 MB); sem WebCodecs, o servidor pede `workflow-utilities/scale-video` à fal (PATCH). Falha da fal devolve a cota (`fail_site_video`). O Storage só aceita a foto e o vídeo nos caminhos reservados e no estado certo (`can_upload_site_image`). O editor acompanha a cada 6 s e retoma depois de recarregar (pedido mexido há menos de 30 min). **No site:** `HeroVideoLayer` mostra a foto e, com `animate` fora do editor, roda `heroScrub`: espera `load` + ocioso, pula com `prefers-reduced-motion`, economia de dados ou 2G, baixa o vídeo como blob (webm VP9 no computador, mp4 no celular), prende a abertura (`sticky`) com um espaço de 1,2 tela (0,9 no celular) e leva o tempo do vídeo pela rolagem com suavização (130 ms), sem pedir nova busca enquanto a anterior não terminou. Entrou no meio da abertura: só ativa no topo ou depois dela (compensando a rolagem). O .zip leva o vídeo e `heroScrub` como script. O editor tira o vídeo do documento para planos sem vídeo (como as animações) e trocar a foto tira o vídeo. |
| Blocos favoritos | `editor/favorites.ts` | Estrela nos layouts de "Adicionar seção" e aba Favoritos; guardado só neste navegador |
| Editor | `features/sites/editor/*` | Casca e estado (`SiteEditor`), painel esquerdo (seções e estilo), inspetor, diálogos (adicionar seção, configurações, publicar, biblioteca), fluxo de geração (`Generate`), barra flutuante sobre a seleção; autosave com revisão (conflito quando outra pessoa salvou) |
| Servidor | `features/sites/actions.ts`, `app/api/sites/[id]/{doc,images,generate}` | Ações com sessão; rotas de salvar (até 300 KB), upload (até 2 MB) e geração (progresso em linhas JSON), todas com checagem de origem |
| IA | `features/sites/ai.ts`, `features/sites/design-skills.ts`, `features/sites/art.ts`, `integrations/anthropic.ts`, `integrations/openai-images.ts` | Duas etapas com JSON Schema (Forge/admin: Sonnet 5.5 `high`; Builder: Haiku 5.5 `max`; Explorer: Haiku 5.5 `xhigh`; com nova tentativa em `high` se não vier o JSON) (diretor de arte → redator; só nome + nicho + notas), validadas de novo no servidor; erros do SDK viram códigos com mensagem própria; GPT Image 2.5 Flare com tamanho/qualidade por papel |
| Banco | `20261202000000_sites.sql` | Tabelas fechadas; tudo por funções que conferem dono/editor, plano, cotas e frequência; storage só aceita caminho reservado |
| Público | `app/sites/[slug]` | Só a versão publicada e só se o site couber nas vagas do dono; rodapé com "Denunciar"; tirar do ar é feito por SQL (o painel só lê) |
| Hospedagem | `20261205000000_hosting.sql` | `published_allowance` (plano + pacote), `site_within_allowance` (os mais antigos têm prioridade); `hosting_subscriptions` só é escrita pelo servidor de pagamentos |
| Fotos | `app/img/[...path]` | Busca no Storage e guarda no cache da Cloudflare (7 dias, imutável); só caminhos de fotos de sites (`IMAGE_PATH`), sem proxy aberto |
| Exportar | `features/sites/editor/exportSite.ts` | No navegador: HTML estático (`renderToStaticMarkup`), CSS da página, só as fontes usadas e as fotos, num .zip sem compressão |
| Projetos e Painel | `features/sites/overview/*`, `features/sites/projects/SitesPanel.tsx`, `features/platform/Dashboard.tsx` | `getSitesOverview` (uma leitura por pedido); cartões com miniatura da abertura em 1280 px reduzida (`ScaledFrame`, inerte e fora do fluxo) |

- **Imagens:** o navegador reduz (2048 px) e recodifica (remove GPS/EXIF); o servidor confere tipo pelos bytes e
  dimensões; o banco reserva o caminho e conta a cota. Imagens de IA: contador por site que nunca diminui.
- **Testes:** `npm run test:db` (53 testes SQL de sites, 69 de afiliados, 24 de hospedagem e 77 de pagamentos em PGlite com auth/storage do Supabase) e `npm run test:unit`
  (validador contra documentos maliciosos).

## Afiliados

| Peça | Onde | O quê |
| --- | --- | --- |
| Link | `app/r/[code]/route.ts` | Guarda o tópico num cookie httpOnly (30 dias) e leva à página inicial |
| Atribuição | `features/affiliates/referral.ts` | No login (`destinationAfterSignIn`): `attribute_account` liga a conta ao afiliado se ela for nova, ainda `dono` e não for o próprio afiliado; apaga o cookie |
| Cadastro | `features/affiliates/signup/*`, `app/(auth)/afiliados/cadastro`, `affiliate_code_status()` | Tela cheia em 4 etapas com validação dos dois lados; tópico conferido na hora (formato e reservados sem ir ao banco, consulta com limite); cartão ao vivo com QR (`components/ui/QrCode.tsx`, biblioteca `uqr`) sobre a rede animada em canvas (pausa fora da tela, quadro parado com menos movimento). Cabe sem rolar no computador de 1280×585 a 1920×940: usa as variantes `short:`/`shorter:` do login e `midh:` (altura ≤ 1040px) só na revisão, que esconde o aviso repetido do titular e aperta as confirmações. Todos os campos são obrigatórios |
| Painel e edição | `features/affiliates/*`, `app/(platform)/afiliados/painel` | Painel só com números, no design da plataforma (`ScreenShell`, `Panel`, `StatCard`): link em `.panel-forge` com QR, porcentagem em `.plate-3d` com a escada, repasse em `StatCard`, resumos por período (`Period`, em linhas para não cortar valores) e listas `LIST`/`ROW`. Editar dados de pagamento exige o código do e-mail |
| Banco | `20261203000000_affiliates.sql` | `account_origins`, `payments`, `affiliate_commissions` (gatilho no pagamento), `affiliate_payouts` (cópia do nome e PIX usados), `affiliate_events` (auditoria). Tudo fechado; acesso só por funções |
| Lucro (base da comissão) | `20261213000000_affiliate_profit.sql`, `features/admin/CostsForm.tsx` | `affiliate_profit()` = líquido − custo do plano − custos fixos ÷ clientes que pagaram nos últimos 31 dias (mínimo zero). Custos em `affiliate_costs`, editados pelo admin (`admin_set_affiliate_costs`, 2 fatores, auditado). Cada comissão grava líquido, custos e lucro |
| Porcentagem combinada | `20261225000000_afiliado_taxa_combinada.sql`, `features/admin/RateControl.tsx` | Acordo com afiliados específicos para começar com 40% ou 50%: `affiliates.min_rate`, gravado por `admin_set_affiliate_min_rate()` (2 fatores, auditado). A taxa usada é `affiliate_rate_for()` = a maior entre a combinada e a da escada; vale só para pagamentos novos. No admin, quadro "Porcentagem combinada" no detalhe (escolher, confirmar) e selo "50% combinado" na lista |
| Demonstração | `app/demo`, `features/demo/*`, `app/r/[code]/demo`, `20261226000000_prospect_demo.sql` | `prospect_demo()` (pública) escolhe a busca do cache (fixada pelo admin ou a mais recente de um nicho conhecido com 15+ empresas) e devolve só centro, raio, nicho, posições com 3 casas e a chance (mesma conta do `score.ts`); o conteúdo do cache não é confiado (só números, presos ao círculo). `DemoMap` é o Leaflet sem nenhuma interação, enquadrado no círculo, com o radar em CSS (`.demo-radar`) e os pontos acendendo quando o radar passa. A página guarda a busca 10 min na memória do servidor. Admin: `admin_prospect_demo_list()` / `admin_set_prospect_demo()` em `DemoSearchPicker` |
| Admin | `app/(platform)/admin/afiliados`, `admin_affiliates()`, `admin_mark_payout()` | Cada afiliado num `card-3d` (avatar, situação, métricas, contato e PIX em campo afundado); no detalhe, as comissões viram linhas com rótulo no celular e colunas no computador (sem rolagem para o lado). Lista por repasse (atual ou previsão do próximo), detalhes e a única ação: pago / não pago. O "pago" leva o valor que estava na tela; se mudou (estorno, nova comissão), o banco recusa. Só no dia do repasse ou depois; desfazer em até 7 dias; tudo auditado |

- **Dinheiro em centavos inteiros**, comissão arredondada para baixo. "Ganhos" por período contam pela data do
  pagamento (o estorno anula no mesmo período). Valor do repasse = comissões e estornos sem repasse, disponíveis até
  00:00 (horário de Brasília) do dia 1 ou 15.

## Pagamentos

| Peça | Onde | O quê |
| --- | --- | --- |
| Asaas | `integrations/asaas.ts` | Cliente, assinatura Pix, checkout recorrente no cartão, mudar valor, cancelar. Cabeçalhos `access_token` e `User-Agent`; sandbox por padrão |
| Pedido | `app/api/checkout`, `features/billing/checkout.ts`, `app/(platform)/assinar` | Mesma origem e login; nome e CPF/CNPJ só na 1ª compra (vão para o Asaas, não ficam aqui); preços de `data/plans.ts` |
| Webhook | `app/api/webhooks/asaas`, `features/billing/webhook.ts` | Token `asaas-access-token` em tempo constante; idempotente pelo id do pagamento; troca de plano cancela a assinatura antiga; reembolso corta o acesso e para a renovação |
| Banco | `20261206000000_billing.sql`, `20261207000000_billing_secret.sql`, `20261208000000_billing_connect.sql` | `billing_customers`, `billing_orders`, `billing_applied`; funções `billing_*` fechadas; o servidor entra só por `billing_server(segredo, ação, args)` (hash SHA-256 do segredo em `billing_private`); `billing_expire()` a cada minuto (pg_cron) |
| Admin | `features/admin/BillingHealth.tsx`, `billing.ts`, `billing-actions.ts` | Confere chave do Asaas (ambiente), token, segredo e conexão; "Conectar pagamentos ao banco" grava o hash do segredo do Worker (`billing_admin_connect`, exige 2 fatores); último aviso do Asaas |
| Conta | `features/billing/BillingStatus.tsx`, `actions.ts` | Até quando vale, como renova e "Cancelar renovação" (acesso segue até o fim do período) |

- **Sem a chave secreta do Supabase:** o servidor usa a chave publishable e o segredo `BILLING_DB_SECRET`
  (`lib/supabase/billing.ts`), que só abre as funções de pagamento. (A chave secreta, vinda de um Worker da
  Cloudflare, era recusada pelo portão do Supabase com 400 sem corpo.)

## Stack Builder

| Peça | Onde | O quê |
| --- | --- | --- |
| Catálogo | `features/stack/catalog.ts` | Perguntas, ferramentas (documentação, preços de referência por escala, como cobram), custos únicos, camadas e guias do roteiro |
| Motor | `features/stack/engine.ts` | `recommend()` determinístico e explicável; `parseAnswers()` saneia qualquer entrada (link adulterado vira o padrão); resumo em Markdown, prompt para IA e link com as respostas. Testes em `__tests__/engine.test.ts` (inclui checar que os guias citados existem) |
| Tela | `features/stack/StackBuilder.tsx`, `ArchitectureDiagram.tsx` | Atualiza na hora; o endereço guarda as respostas; diagrama em 3 colunas com setas numeradas e legenda (lista no celular). Visual da plataforma: perguntas em `option-3d`/`chip-3d`, números em `card-3d` com pastilha (`tile-3d`), peças e custos em cartões, roteiro com `step-3d`, avisos em cartão âmbar; caixas do diagrama arredondadas (o produto em verde) |

## Página inicial (landing)

| Peça | Onde | O quê |
| --- | --- | --- |
| Base visual | `app/globals.css` (seção "Site público"), `features/landing/ui.tsx` | Títulos `font-headline` (Archivo, largura normal), rótulos `eyebrow`, brilho verde (`bg-glow`), linhas (`bg-lines`), grão (`.grain`), cartões `.card-glass`, faixas (`.marquee`), chamadas `CtaLink` e moldura de navegador. Movimento reduzido para tudo. Movimento reduzido no aparelho = mais calmo, não parado: galeria (`marquee-track`) a metade da velocidade e site da vitrine (`site-scroll`) 1,6× mais lento; o radar e os anéis do mapa param (regra no fim de `globals.css`) |
| Botão FORGE | `app/globals.css` (`.btn-forge`), `components/ui/Button.tsx`, `components/ui/PixelArrow.tsx` | Vidro espelhado arredondado. O principal é esmeralda profundo (`#0f8045` → `#065a2e`) com texto branco (≈ 5:1 em média onde fica o texto); o verde aceso da marca fica só na borda de luz e no brilho em volta. A cor vai de um reflexo claro no canto de cima (`--plate-a`) ao tom do meio e a um tom mais fundo embaixo (`--plate-b`), com reflexo diagonal suave (`::before`), linha de luz fina na borda de cima (`--ring`) e sombra macia em volta (sem espessura sólida); no hover um reflexo atravessa a placa. Seta de pixels (`SlideArrow`, a linguagem do logo). Variações `btn-line` (vidro escuro translúcido: no verde do Painel fica verde-escuro), `btn-dark`, `btn-danger`; tamanho por altura/padding e `--cut` (que também define o canto). Usado no site, na plataforma e nas telas de exemplo |
| Relevo dos cartões | `app/globals.css` (`.card-3d`, `.tile-3d`, `.bar-3d`, `.panel-forge`, `.plate-3d`, `.pixel-dots`) | Cartões e pastilhas de ícone com a mesma luz de cima, só nos tons da marca (`tint-green`, `tint-mint`). O topo do Painel (`features/platform/Dashboard.tsx`) usa `.panel-forge` (verde em camadas) com a placa escura de números (recebido no Asaas ou previsto no funil, sites no ar, tarefas) e as ações rápidas |
| Relevo de listas e escolhas | `app/globals.css` (`.row-3d`, `.chip-3d`, `.option-3d`, `.well-3d`, `.step-3d`, `.doc-box`), `components/ui/ListRow.tsx` | Itens de lista viram placas finas com respiro entre elas (`LIST`, `ROW`, `ROW_ACTION`, `ListAvatar` com a cor pela situação), no lugar de linhas divisórias: Cobranças, vencimentos, Funil (quadro, lista, tarefas, notas), tarefas do Painel, Configurações (entradas, recibos, integrações, menu), Agente, Prospecção e repasses dos afiliados. Pílulas de nicho (`chip-3d`, verde e afundada quando marcada), cartões de estilo (`option-3d`, com ✓), campos afundados (`well-3d`) e números de etapa (`step-3d`). Situação "aguardando" em âmbar (`TONE_CHIP.wait`), sem azul |
| Gráficos do Painel | `features/platform/DashboardCharts.tsx` | Vendas: colunas por dia (7 e 30 dias, das 100 cobranças mais recentes, pela data do pagamento) ou por mês (6 e 12 meses, de `pay_overview`), comparação com o período anterior, melhor dia/mês, faixa e dica no mouse/dedo e nas setas do teclado, tabela "Ver em tabela"; a área cresce até a altura do cartão do lado. Funil: números do momento, clientes por etapa em barras (`crm_board`) e tarefas até amanhã num cartão só. Cor `#1bb862` validada no fundo escuro |
| Moldura das telas | `features/platform/ui.tsx` (`ScreenShell`, `Panel`, `KeyValue`, `StatCard`) | Cabeçalho com rótulo, título e resumo; seções em `card-3d` com título. Usada no admin (Panorama, Afiliados, Suporte), no painel do afiliado e na Biblioteca. As áreas usam `features/platform/AreaScreen.tsx` (pílulas `chip-3d`, cartão do ícone, aviso de plano em `.panel-forge`, itens planejados em `card-3d`) |
| Páginas públicas no visual novo | `app/(site)/afiliados/page.tsx`, `app/(site)/explorar/page.tsx`, `features/explore/AreaDirectory.tsx` | Quero ser afiliado: abertura com a escada 30/40/50 num `card-3d`, quatro passos numerados, regras de repasse com pastilhas e o quadro "Estritamente proibido" em vermelho. Explorar: filtros `chip-3d` e áreas em cartões com ícone, módulo e situação |
| Novo site (Projetos) | `features/sites/projects/SiteForms.tsx` | Quatro passos numerados (nome, nicho, estilo, como quer o site) ligados por uma linha; o passo preenchido ganha ✓. No fim, resumo do que foi escolhido e o botão Criar site |
| Cabeçalho e rodapé | `components/navigation/SiteHeader.tsx`, `SiteFooter.tsx` | Cabeçalho flutuante escuro e quase opaco (sem desfoque, ver "Rolagem leve") com menu em tela cheia no celular (Esc fecha, página não rola); rodapé com colunas e a marca grande |
| Sites de exemplo | `features/landing/showcase.ts`, `public/landing/sites/`, `app/exemplos/[slug]/page.tsx` | 10 negócios fictícios montados com `composeSite` (o mesmo motor dos clientes), com fotos geradas pelo mesmo modelo de imagens (webp otimizado, ~3,3 MB no total); `topOf()` corta as miniaturas. A galeria usa `LoadNear` para baixar as fotos antes de os cartões entrarem na tela; cada cartão leva a `/exemplos/<slug>` (site inteiro, gerado no build, com os links do site sem destino por ser fictício) |
| Prévia do site | `features/landing/AutoScrollSite.tsx` | Site de 1280px encolhido para a moldura; opcionalmente rola sozinho. `SiteView` com `preview`: sem links reais, sem h1, sem ids repetidos e com a foto da abertura `lazy`. O site só é montado perto da tela (ou quando o `LoadNear` da galeria avisa): a página inicial abre sem as fotos e as fontes dos 10 exemplos |
| F 3D da abertura | `features/landing/forge3d/scene.ts`, `ForgeStage.tsx`, `public/landing/forge-3d.webp` | O "F" de blocos em three.js, carregado sob demanda (só quando a abertura aparece, ~130 KB gzip), com brilho, piso que reflete e blocos que chegam pela direita. No desktop largo o F fica à direita do texto (`setViewOffset`). Pausa fora da tela e com a aba escondida; baixa a resolução sozinho se ficar lento. A foto da marca (`forge-3d.webp`, com o mesmo tamanho e lugar do F em 3D) aparece na hora; o three.js só baixa quando o navegador fica livre, compila os materiais sem travar (`compileAsync`) e entra por cima da foto já montado. Parado e sem ninguém mexendo, desenha a ~30 quadros por segundo. Celular (toque e menos de 768 px), aparelho modesto (≤ 4 GB ou ≤ 4 núcleos), sem WebGL2, com economia de dados ou se o contexto cair: fica só a foto |
| Vídeo de apresentação | `config/landing.ts`, `features/landing/VideoStage.tsx`, `Presentation.tsx`, `public/landing/apresentacao/`, `scripts/video-hls.sh` | Vídeo de 1:43 logo abaixo da abertura, com capa (`apresentacao.webp`) e 4 capítulos que pulam para o trecho. A hospedagem estática da Cloudflare não responde a pedidos em partes (Range), e sem isso o iPhone não toca .mp4 e não dá para pular; por isso o vídeo vai em pedaços HLS de 4 s, em 1080p e 720p (~43 MB no total, cada arquivo bem abaixo do limite de 25 MiB). Nada baixa antes do clique. O Safari (e o Chrome com HLS nativo) toca direto; os outros usam o hls.js light, importado só no clique (`media-src 'self' blob:` na CSP). Para trocar o vídeo: `bash scripts/video-hls.sh <video.mp4> public/landing/apresentacao` e ajuste capa, duração e capítulos em `config/landing.ts` |
| Mapa da prospecção | `features/landing/ProspectShowcase.tsx`, `MapReveal.tsx`, `public/landing/prospeccao/` | Print da tela real da prospecção (painel e mapa, sem o menu nem o topo), servido como imagem fixa: nada é cobrado por visita. No computador, `tela.webp` (e `tela-1024.webp` para telas médias); no celular, `painel.webp`, só o painel, para o texto continuar legível. Entra subindo quando chega na tela (`data-map`, `.shot-reveal`; parado com movimento reduzido). Para trocar o print, substitua os três arquivos mantendo os recortes. Só na seção própria (`#prospeccao`), para não repetir mapa na página: o passo 01 do Como funciona mostra a lista com a chance e o motivo, e a aba da Plataforma que era Prospecção virou Funil (`FunnelMock`, com as etapas de `features/crm/format.ts`) |
| Como funciona | `features/landing/HowItWorks.tsx`, `StepsTour.tsx`, `mocks.tsx` (`StepFind`, `StepBuild`, `StepEdit`, `StepPublish`) | Os 4 passos com a mesma empresa (Lume Pizzaria, um dos sites de exemplo) do começo ao fim: lista dos passos à esquerda (no celular, em grade em cima) e a tela do passo num palco grande. As 4 telas vêm do servidor e ficam empilhadas (`.tour-panel`, a inativa com `inert`); trocar de passo só cruza a opacidade. Avança sozinho a cada 7 s (`.tour-fill`, `onAnimationEnd`) só com a seção na tela; pausa com o mouse ou o foco em cima, para de vez quando a pessoa escolhe um passo e não anda com movimento reduzido. Abas com setas, Home e End |
| Tudo o que vem junto | `features/landing/Features.tsx`, `ToolWall.tsx`, `ToolGlyph.tsx`, `brand-paths.ts`, `StackMap.tsx` | Cartões com placa de ícone (`AreaIcon`); o título é o link e cobre o cartão (`::after`), e o que responde ao mouse fica por cima (`relative z-10`). Ferramentas: os 32 ícones do catálogo; passar o mouse, focar ou tocar mostra o nome e a categoria, e os outros apagam e desfocam (`.focus-grid`, `.focus-item`); setas, Home e End no teclado. Ícones das marcas do pacote simple-icons (CC0), em uma cor só, só para identificar a ferramenta (`brand-paths.ts`, gerado); sem desenho no pacote (OpenAI, Lovable, Canva, Asaas, Registro.br) vira monograma. Stack Builder: quem usa → seu produto → serviços, com um ponto levando os dados (`.stack-flow`); a peça ativa mostra o papel e como cobra, e sem nada ativo aparece o custo do mês por fase, somado do mesmo catálogo do Stack Builder (`TOOLS`, `USD_BRL`, `SCALES`) |
| Rolagem leve | `app/globals.css` (`.glow`), barras fixas, `AutoScrollSite.tsx`, `forge3d/scene.ts` | Regras para a página não travar ao rolar rápido: (1) nada de `backdrop-filter` em barras fixas ou grudadas (cabeçalho, topo e barra da plataforma, índice dos guias, bandeja das ferramentas): fundo quase opaco no lugar; o desfoque fica só nos fundos de janelas; (2) brilhos com `.glow` (degradê radial) em vez de `filter: blur()` grande; o `scale` dele passa da borda, por isso `main` tem `overflow-x-clip`; (3) prévias de site com `contain: strict` (não `content-visibility`, que remontava a prévia a cada entrada na tela) e montadas uma por vez quando o navegador fica livre (`enqueueMount`); (4) o F 3D não desenha enquanto a página rola (volta 180 ms depois) e só anda com 15% dele na tela. Medido no Chrome (DPR 2, 3.000 px de rolagem rápida): composição de ~1,5 s para ~0,5 s |
| Seções | `features/landing/*.tsx` | `Hero`, `Presentation`, `TechStrip` (placas com o nome e o papel de cada ferramenta), `Turn` e `Pricing` (bordas em pixel, `PixelEdge.tsx`), `ProspectShowcase`, `HowItWorks`, `Platform` (+ `PlatformTabs` e `mocks.tsx`, telas fiéis às reais), `Gallery` (exemplos mais fortes primeiro: `ORDER` em `showcase.ts`), `Features`, `Affiliates` (faixas de `TIERS`; antes dos preços, para quem chega até ali ver primeiro que dá para ganhar indicando), `Pricing` (dados de `data/plans.ts`), `Faq` (fiel aos termos de compra) e `FinalCta` |

## Ferramentas

| Peça | Onde | O quê |
| --- | --- | --- |
| Catálogo | `features/tools/catalog.ts` | Ferramentas com categoria, custo, nível, tipos de projeto, "bom no Brasil", melhor para, atenção, links e guias; kits por projeto e comparativos prontos. Quem está no Stack Builder (`stack`) usa o mesmo preço e os mesmos links de lá |
| Filtros | `features/tools/query.ts` | Lê e grava os filtros no endereço (valores inválidos ignorados; até 3 na comparação), busca sem acento, contagem por categoria. Testes em `__tests__/tools.test.ts` (inclui guias existentes e links em https) |
| Tela | `features/tools/ToolsCatalog.tsx` | Kit por projeto, comparativos, filtros (recolhidos no celular), cartões com "Perguntar ao Agente" e comparação lado a lado sem rolagem lateral; bandeja de comparação acompanha a rolagem. Só os títulos dos guias citados vão ao navegador. Visual da plataforma: kits e comparativos em `card-3d` com `chip-3d`, filtros num `card-3d` com busca afundada (`well-3d`), cartões das ferramentas em `card-3d` |

## Agente FORGE

| Peça | Onde | O quê |
| --- | --- | --- |
| Banco | `supabase/migrations/20261212000000_agent.sql` | Conversas e mensagens em tabelas fechadas; funções conferem dono, plano e limites (Explorer 10/dia, Builder 25, Forge 75, admin 75; 6 por minuto; 100 conversas; 200 mensagens por conversa). A resposta só é gravada se houver pergunta esperando; falha da IA tira a pergunta, mas não devolve o limite. Conversas paradas há 180 dias somem (pg_cron). Testes em `supabase/tests/agent.test.mjs` |
| Instruções | `features/agent/prompt.ts`, `server.ts` | Parte fixa (o que o agente faz, mapa da FORGE, guias publicados da Biblioteca, regras) em cache na Anthropic; contexto da pessoa separado: primeiro nome do perfil (nunca o e-mail), plano e sites. Histórico das últimas 24 mensagens, cortado em 80 mil caracteres |
| IA | `features/agent/chat.ts`, `integrations/anthropic.ts` | Haiku 5.5 em todos os planos, em streaming; muda o `effort`: Explorer e Builder `low`, Forge e admin `high`. Recusa e resposta cortada são tratadas; ferramenta com até 3 rodadas por mensagem |
| Ferramentas | `features/agent/tools.ts`, `server.ts` | `recomendar_stack` (esquema estrito) roda o motor do Stack Builder e devolve o resumo com o link do resultado completo. `ler_site` lê os textos de um site da pessoa (acha pelo nome na lista dela e lê com `get_site` na sessão dela: o banco confere o dono); sem contatos do estabelecimento |
| Integração | `features/agent/link.ts` | `/agente?pergunta=` só preenche a caixa (nunca envia sozinho; o endereço é limpo). Usado em: Stack Builder ("Levar para o Agente"), guias da Biblioteca ("Perguntar ao Agente"), cards de Projetos ("Pedir ao Agente"), Painel (pergunta rápida) e Prospecção (roteiro de abordagem, só com o nicho escolhido: nada dos resultados da TomTom). As instruções trazem os planos de `data/plans.ts` |
| Rota | `app/api/agente/route.ts` | Mesma origem + sessão; responde em linhas JSON (`start`, `delta`, `tool`, `done`, `error`). Se a pessoa sair da página, a resposta continua e é salva |
| Tela | `features/agent/AgentChat.tsx`, `Markdown.tsx`, `markdown.ts` | Lista de conversas (sem rolagem: "Mostrar mais"), atalhos, uso do dia, renomear e apagar. A tela inicial cresce com o conteúdo; só a conversa tem rolagem própria. Código e tabelas quebram linha (sem rolagem lateral). O Markdown da IA vira elementos React (nunca HTML); links só internos ou `https`. Testes em `__tests__/agent.test.ts` |

## Laboratórios

| Peça | Onde | O quê |
| --- | --- | --- |
| Banco | `20261214000000_labs.sql` | `lab_runs` (rodadas, 60 dias) e `lab_progress` (experimentos concluídos). `lab_start` confere o plano e desconta N chamadas da cota do dia (Explorer 15, Builder 40, Forge e admin 120); `lab_finish` fecha a rodada e, se a IA falhou, devolve as chamadas uma vez |
| Rota | `app/api/laboratorios/rodar/route.ts`, `features/labs/server.ts` | Claude Haiku 5.5 em paralelo (uma chamada por amostra, ou A e B). Playground: modo profundo só no Forge/admin; experimentos sempre no rápido |
| Experimentos | `features/labs/experiments.ts` | 7 desafios com amostras fixas e correção no servidor (funções puras, testadas). `mustKeep` impede “passar” apagando o segredo do desafio |
| Playground | `features/labs/Playground.tsx`, `code.ts` | Instrução + mensagem, A/B, tokens, tempo, custo na própria chave e código pronto (TypeScript e cURL, chave por variável de ambiente) |
| Tela | `features/labs/LabsPage.tsx`, `Experiments.tsx`, `Recipes.tsx`, `OutputCard.tsx`, `CodeBlock.tsx` | Abas num trilho afundado (`well-3d`) com a escolhida em relevo; uso do dia e progresso em pílulas. Experimentos em `card-3d` com número `step-3d` (verde quando concluído); regras, amostras e dicas (âmbar) em cartões; editor em `card-3d` com campo afundado. Código em `.doc-box` com abas `chip-3d` |
| Receitas | `features/labs/recipes.ts` | 6 receitas. As funções (`whatsappLink`, `safeEqual`, `validateContact`) rodam nos testes exatamente como aparecem; os SQL de RLS rodam no Postgres de teste |

## Login

| Peça | Onde | O quê |
| --- | --- | --- |
| Tela | `app/(auth)/entrar`, `features/auth/EmailSignIn.tsx` | Tela cheia (grupo `(auth)`, sem cabeçalho/rodapé). Duas etapas: Google ou e-mail → código em 6 caixas (um campo de verdade por cima: colar e preenchimento automático funcionam), reenviar depois de 60 s. Telas baixas (notebook com zoom): variantes `short:` (altura ≤ 920px) e `shorter:` (≤ 740px) em `globals.css` apertam os espaços; em `shorter` saem o trilho das etapas e o rótulo do widget da Cloudflare — cabe sem rolar a partir de 1280×585 mesmo com o Turnstile |
| Painel | `features/auth/MoltenPanel.tsx` | Shader WebGL de metal verde dobrado (meia resolução, pausa fora da tela/aba escondida; com movimento reduzido corre a 40% da velocidade e 30 quadros, sem congelar; sem WebGL fica o degradê), faíscas em CSS, frases com barra de progresso (com movimento reduzido a barra continua enchendo e as frases trocam) |
| Robôs | `lib/security/turnstile.ts`, `features/auth/Turnstile.tsx` | Cloudflare Turnstile opcional (`TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`): widget no formulário e verificação no servidor antes de enviar o código (falha fechada) |

## Cobranças (Asaas da pessoa)

> v3 (`20261219000000_cobrancas_v3.sql`): `cost_cents` e origem `manual` em `pay_charges` (`pay_charge_cost`,
> `pay_manual_add/delete`; `pay_totals` traz custo, quantidade e lançadas à mão); `mode` em `pay_connections`
> (`watch` sem chave, `pay_watch_connect`; `pay_connect` volta para `full`); avisos no celular: `push_subscriptions`,
> `push_outbox` preenchida pelo gatilho `pay_notify_paid` quando uma venda vira paga, `push_claim` (só com o token do
> webhook e só se houver aviso pendente) e `push_forget`. O envio é `lib/push/webpush.ts` (VAPID ES256 + aes128gcm,
> testado com o exemplo da RFC 8291) chamado pelo webhook e pela conferência; `public/sw.js` mostra o aviso.

| Peça | Onde | O quê |
| --- | --- | --- |
| Banco | `20261215000000_cobrancas.sql` | `pay_connections` (chave cifrada, 4 últimos caracteres, ambiente, hash e cifra do token do webhook) e `pay_charges` (cobranças e assinaturas, sem CPF/CNPJ). Tudo por RPC; `pay_overview` nunca devolve cifra nem hash; `pay_secret` devolve a cifra só para o servidor abrir. `pay_webhook` (anon) só aceita o token daquela conexão |
| Cofre | `lib/crypto/secret-box.ts` | AES-GCM 256 com `INTEGRATIONS_SECRET`; o contexto (`asaas-key:<id da pessoa>`) é dado autenticado, então a cifra não abre em outra conta |
| Asaas | `integrations/asaas-user.ts` | Chamadas com a chave da pessoa: testa a chave (ambiente pelo prefixo ou tentativa), clientes por CPF/CNPJ, cobrança avulsa, assinatura mensal, Pix copia e cola, webhook. Nunca usa saque |
| Ações | `features/payments/actions.ts` | Conectar (cria o webhook e apaga o antigo na troca), desconectar (tira o webhook e apaga chave e histórico), criar, cancelar, Pix e conferência ao abrir (até 10 cobranças em aberto) |
| Webhook | `app/api/webhooks/cobrancas/[id]/route.ts` | Endereço por conexão + cabeçalho `asaas-access-token`; vendas feitas direto no Asaas também entram no gráfico |
| Tela | `features/payments/*`, `app/(platform)/cobrancas` | Passo a passo com as telas do Asaas (`public/guias/asaas`, dados pessoais censurados), resumo, gráfico de 6 meses (cores validadas para daltonismo, tabela acessível), nova cobrança com link, Pix e WhatsApp, e lista. Resumo também no Painel |

## Funil de clientes

`20261220000000_funil.sql`: `crm_leads` (um por cliente; `site_id` único, que é como os gatilhos acham o cartão),
`crm_tasks`, `crm_notes` e `crm_events` (histórico). Tabelas fechadas (RLS sem políticas); tudo por funções
`security definer` que conferem `auth.uid()`, o plano (`pay_allowed()`) e o limite de escritas (`crm_guard`).

| Função | O que faz |
| --- | --- |
| `crm_board()` | Cartões (com tarefas abertas/atrasadas, próxima data e notas) e os sites da pessoa para ligar |
| `crm_lead(id)` | Tarefas, notas e os 100 fatos mais recentes de um cartão |
| `crm_summary()` | Painel: em aberto, previsto, fechados no mês, atrasadas e tarefas até amanhã |
| `crm_lead_save(p)` / `crm_lead_move(id, etapa, motivo)` | Cria/edita; muda de etapa (perdido guarda o motivo) |
| `crm_lead_archive`, `crm_lead_delete`, `crm_import_sites` | Arquivar, apagar, trazer sites sem cartão |
| `crm_task_*`, `crm_note_*` | Tarefas (com data) e notas |

Gatilhos: `crm_on_site_created` (site novo → cartão), `crm_on_site_published` (saiu do rascunho → Proposta enviada),
`crm_on_charge` em `pay_charges` (cobrança de um site paga → Fechado e soma o recebido; estorno desconta). O histórico
só recebe linhas desses caminhos, nunca do cliente: não dá para escrever um fato que não aconteceu.

Dicas de venda: `features/crm/tips.ts` (puro, testado em `crm/__tests__/tips.test.ts`). `salesTips(lead, hoje)` escolhe
até 3 dicas, urgentes primeiro; `tipQuestion` monta o texto para `agentHref` (só fatos do cartão, sem telefone, com o
nome do site para o Agente usar `ler_site`). Nada vai para o Agente sem a pessoa tocar em enviar.
`tipAction` dá o atalho da dica: "Criar o site agora" abre `/projetos?novo=1&cliente=<id>&de=funil`; o
`createSiteAction` cria o site e chama `crm_lead_take_site(cartão, site)` (`20261223000000_funil_site_cliente.sql`), que
liga o site ao cartão e apaga o cartão automático do gatilho, só se ele ainda estiver intocado (sem tarefa, nota, valor,
contato ou mudança de etapa). Se a ligação falhar, o site fica criado com o cartão automático de sempre.

## Configurações

`20261221000000_configuracoes.sql`: `profiles` (nome de exibição), `account_signins` (entradas: navegador, IP pela
metade, id da sessão do JWT), `notify_prefs`, `support_tickets` e `billing_withdrawals` (arrependimento). Mesma regra
do resto: RLS sem políticas, tudo por função `security definer`.

| Peça | Onde | O que faz |
| --- | --- | --- |
| Entradas | `auth/signin-log.ts`, `signin_record` | Chamado depois do `verifyOtp` e do `exchangeCodeForSession`; lê `user-agent` e `cf-connecting-ip`/`x-forwarded-for` (mascarado em `auth/ip.ts`). `settings_sessions()` cruza com `auth.sessions` para dizer quais continuam conectadas |
| Plano | `settings_plan()` | Status da assinatura, uso do mês (prospecção, Agente, laboratórios, sites), 36 recibos e se o arrependimento está aberto |
| Arrependimento | `features/settings/actions.ts`, `billing_server` (`withdrawal_start`/`withdrawal_done`) | Linha pendente com trava → estorno de cada pagamento no Asaas → apaga a assinatura → `billing_refund` em cada um (plano acaba, comissão desfeita). Repetir é seguro: estorno já feito é reconhecido |
| Recibo | `app/api/conta/recibo/[id]` | `my_receipt` confere o dono; só redireciona para `*.asaas.com` |
| Meus dados | `app/api/conta/dados`, `my_data_export()` | POST da mesma origem; JSON sem cifras, tokens, endpoints de push nem ids do Asaas |
| Suporte | `support_*`, `admin_support_*` | Pedido com página (só o caminho) e navegador opcionais; admin responde com 2 fatores e vê o nome de exibição |

## Vitrine

`20261222000000_vitrine.sql`: colunas `showcase_*` em `profiles` (ligada, endereço único, apresentação, cidade,
WhatsApp com 55, sites escondidos). `showcase_get`/`showcase_save`/`showcase_slug_free` para a dona;
`showcase_public(slug)` (anon) devolve só nome, textos escolhidos e, de cada site no ar (`site_within_allowance`), o
tema e a abertura da **versão publicada**. Página em `app/vitrine/[slug]` (miniaturas com `ScaledFrame` + `SiteView`),
configuração em `features/showcase/ShowcaseForm.tsx`.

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

## Peças base

- **Peças (`components/ui/`)**: `EmptyState` (ícone da área + frase + próxima ação), `Toggle` (interruptor que escreve
  "Ligado/Desligado"), `ReasonButton` (botão travado diz o motivo), `Tone.tsx` (cores com sentido: ok, em andamento,
  problema, neutro; vermelho só em problema; `Delta` e `Ratio` sempre com rótulo).
- **Campos de formulário (`components/ui/`)**: `Select` (botão + listbox; setas, Home/End, letra inicial, Enter, Esc,
  Tab segue o formulário; opções com `hint` e `disabled`; `labelId` faz o leitor de tela ler rótulo + opção; `name` envia
  num input oculto; `square` no editor de sites), `Combobox` (texto livre com sugestões filtradas sem acento),
  `DateField` (calendário pt-BR: setas mudam o dia, PageUp/PageDown o mês, `min`/`max` bloqueiam dias, "Hoje" e
  "Limpar"; valor AAAA-MM-DD num input oculto) e `Chip` (pílula `chip-3d` com `aria-pressed`, verde quando escolhida;
  `segmentClass` dá a mesma cor às opções em trilho). A janelinha (`popup.ts`) é desenhada no `<dialog>` aberto (o resto da
  página fica inerte) ou no `<body>`, com `position: fixed` colada ao campo (vira para cima quando não cabe) — por isso a
  animação de entrada da janela usa `backwards`: um `transform` preso no fim prenderia e cortaria a janelinha. Usados no
  Funil (cartão, Novo cliente, etapas que acendem na hora, tarefas), Cobranças (nova cobrança, filtros, gráfico), Lançar
  venda, Painel, Prospecção, Configurações (suporte), Biblioteca e editor de sites.
- **Busca e comandos (Ctrl/⌘+K)**: `components/navigation/CommandPalette.tsx`, montado no `PlatformLayout`. Áreas, ações
  (novo site, nova cobrança com `?nova=1`, prospectar, ocultar valores), sites da conta (`commandSitesAction`, só id e
  nome) e "Perguntar ao Agente" com o texto digitado (abre o Agente com a pergunta pronta, nunca envia sozinho).
  `<dialog>` nativo, setas/Enter/Esc, combobox acessível; botão no topo também abre.
- **Modo privado**: o olho do topo (`PrivacyToggle`) liga `data-private` no `<html>`; o CSS borra tudo que tem
  `data-money`. Fica no navegador (`features/platform/privacy.ts`) e um script curto no `PlatformLayout`
  (`privacy-boot.ts`) aplica antes de pintar, sem deixar as páginas dinâmicas. Só muda a tela, não os dados.
- **Leitura**: tons de texto secundários com contraste de pelo menos 4,5:1 sobre o fundo escuro (`--color-ink-400`,
  `--color-ink-300`) e nada menor que 10 px.

## Produção

- `app/robots.ts`: libera as páginas públicas e os sites publicados; bloqueia API, login, editor, admin e áreas logadas.
- `app/sitemap.ts`: páginas públicas e guias publicados da Biblioteca.
- `app/error.tsx` e `app/global-error.tsx`: erro inesperado mostra mensagem simples, "Tentar de novo" e o código (digest), sem detalhes técnicos.

## Barra de rolagem

`app/globals.css` (camada base): barra própria da FORGE no Chrome, Edge e Safari (10 px, reta, escura, sem setas; clareia
no hover e fica verde ao arrastar). O Firefox não aceita barra personalizada e usa a fina nas mesmas cores. `.no-scrollbar`
continua escondendo a barra nos trilhos do celular.

## Responsividade

Não é o desktop encolhido:
- Página inicial: no desktop o F 3D fica à direita do texto da abertura; no celular, abaixo dele. O mapa da
  prospecção troca os painéis por uma faixa de busca e o cartão da empresa embaixo. Abas da plataforma viram grade 2×2; telas de três colunas mostram só o essencial; nada rola de lado.
- Plataforma: menu lateral por tarefa no desktop (Seu espaço, Clientes, Aprender e construir; `config/navigation.ts`),
  barra flutuante de vidro + folha "Mais" no celular (áreas por grupo com uma linha do que cada uma faz, atalhos da conta
  e "Sair da conta"). O menu lateral recolhe para só os ícones (botão na borda; `forge:menu` no aparelho,
  aplicado antes de pintar por `menuBootScript`; largura em `--sb-w` e variante `sb-mini:`), cada ícone num botão
  com relevo (`btn-forge`, aceso no item atual). Ícones próprios em `components/ui/AreaIcon.tsx`: peças sólidas
  separadas por uma fenda, como os blocos do F, com uma peça acesa (`.ic-core`, verde; segue o texto no botão
  verde e fica branca em `tile-3d`);
  peças comuns das telas (cartão de uso, títulos, rótulo) em `features/platform/ui.tsx`.

## Biblioteca

Documentação prática, não um curso em vídeo. Filosofia: **Ler → Entender → Experimentar → Aplicar**.

```
src/content/
├── taxonomy.ts              Vocabulário controlado: categorias, tecnologias, ferramentas,
│                            objetivos, níveis, formatos, faixas de tempo, fases
├── samples.ts               Amostras compartilhadas entre conteúdos e playgrounds
└── library/
    ├── index.ts             Lista do acervo (uma linha por documento)
    ├── <slug>.ts            Um documento por arquivo
    └── em-producao.ts       Conteúdos catalogados, ainda sem corpo
src/types/library.ts         Esquema: LibraryDoc, DocSection, Block (união tipada)
src/domain/library/
├── query.ts                 Busca, filtros por faceta, contagens, ordenação, URL ↔ consulta
└── validate.ts              Validação do acervo (roda no build)
src/services/library.service.ts   Índice leve, documento, relacionados, estatísticas
src/features/library/
├── catalog/                 Catálogo com busca, facetas, favoritos e estado na URL
│                            (cabeçalho com StatCard e as 4 fases; conteúdos em cartões)
├── doc/                     Página do documento, sumário com progresso, checklist
│                            (metadados, seções e listas em card-3d/row-3d/step-3d)
├── blocks/                  Um componente por tipo de bloco + BlockRenderer
│                            (código, tabelas, diagramas e playgrounds na caixa .doc-box)
├── playgrounds/             Playgrounds carregados sob demanda + lógica pura em lib/
└── state/local-store.ts     Favoritos e checklists (por visitante, no navegador)
```

**Rotas:** `/biblioteca` (catálogo), `/biblioteca/[slug]` (dinâmico: confere o plano a cada acesso),
`/guias` (redireciona para `/biblioteca?formato=guia`).

### Escrevendo um conteúdo

1. Crie `src/content/library/<slug>.ts` exportando um `LibraryDoc` (use um dos existentes como modelo).
2. Adicione-o a `src/content/library/index.ts`.
3. `npm run build` — a validação aponta slugs duplicados, links para documentos inexistentes,
   anotações fora do código, marcadores sem legenda e documentos publicados sem checklist.

Nada mais muda: catálogo, filtros, contagens, sumário, metadados de SEO e páginas estáticas se ajustam.

Estrutura de um documento: metadados (nível, tempo, complexidade, categoria, tecnologias, ferramentas,
objetivos, popularidade) → "o que você vai aprender", pré-requisitos, ferramentas → seções (cada uma
com uma fase) → erros comuns com solução → boas práticas → checklist final → próximos passos →
documentação oficial. Vídeo é opcional (`video`), sempre apresentado como complemento.

### Blocos disponíveis

| Tipo | Uso |
| --- | --- |
| `paragraph`, `heading`, `list` | Texto. Aceita `**negrito**`, `` `código` `` e `[link](url)` |
| `callout` | Nota, dica, atenção ou cuidado |
| `code` | Código com botão de copiar e **anotações** que destacam linhas |
| `codeTabs` | Mesma tarefa em várias linguagens/sistemas |
| `diff` | Alteração em um arquivo (linhas `+`/`-`), copiando o resultado final |
| `fileTree` | Estrutura do projeto, marcando arquivos novos e alterados |
| `terminal` | Comandos copiáveis com a **saída esperada** de cada um |
| `config` | Variáveis de ambiente/configuração com descrição e marcação de segredo |
| `steps` | Passo a passo numerado; cada passo pode ser **marcado como concluído** (salvo no navegador) |
| `table` | Tabelas e comparativos, com coluna destacada |
| `flow` | Diagrama de fluxo interativo: o que acontece e **por quê** em cada etapa |
| `sequence` | Diagrama de sequência navegável (quem chama quem), lista vertical no celular |
| `interface` | Representação de uma interface externa com marcadores de "onde clicar" |
| `quiz` | Verificação de entendimento: cada alternativa explica por que está certa ou errada |
| `decision` | Assistente de decisão: perguntas que pontuam opções e recomendam um caminho |
| `image` | Capturas de tela reais (via `next/image`) |
| `video` | Vídeo complementar ("Resumo visual — 2 min") |
| `playground` | "Experimente agora" — embute um playground pelo id, com `preset` opcional |
| `definitions` | Glossário de termos |

A validação do build também confere: quizzes com exatamente uma alternativa correta, decisões
que só pontuam resultados declarados e sequências que só citam participantes existentes.

### Playgrounds

| Id | O que faz | Execução |
| --- | --- | --- |
| `ai-request` | Monta uma requisição à Messages API, gera curl/Node/Python e mostra a resposta no formato real, incluindo erros 400/401/429 | Simulada (sem chave, sem custo) |
| `agent-loop` | Percorre o ciclo de um agente com ferramentas (`tool_use` → `tool_result` → `end_turn`), inclusive com falha | Roteiro simulado, formatos reais |
| `prompt-template` | Editor de templates com variáveis detectadas, prévia e avisos; aceita `preset` do guia | Real |
| `json-extract` | Extrai campos de um payload por caminho e gera a expressão em n8n/JS/Python | Real |
| `rag-chunks` | Divide um documento em trechos, busca por relevância (BM25) e monta o prompt | Real |
| `rls-policy` | Simula políticas de RLS do Postgres por usuário: leitura e escrita | Simulação da regra |
| `webhook-signature` | Gera e verifica assinaturas HMAC-SHA256 no esquema `t=…,v1=…` | Real (Web Crypto) |
| `ai-cost` | Estima o custo mensal de um recurso com IA por modelo | Real, com preços de referência |

Novo playground: componente em `playgrounds/`, uma linha no registro de `PlaygroundBlock.tsx` e o id
em `PLAYGROUND_IDS` (`types/library.ts`). Para executar o `ai-request` de verdade no futuro, crie uma
rota de servidor que chame a API do modelo e troque a função `simulate` por uma chamada a ela — a
chave nunca vai ao navegador.

### Fontes e verificação

Comandos, formatos de API e nomes de configuração dos guias foram conferidos nas fontes oficiais
disponíveis no ambiente de desenvolvimento: a referência da API do Claude, a documentação embutida no
pacote do Next.js 16 e os próprios pacotes oficiais (`stripe`, `@supabase/ssr`, `@supabase/auth-js`,
`eas-cli`, `@opennextjs/cloudflare`, `wrangler` e o nó oficial do Asaas para n8n, `@asaasbr/n8n-nodes-asaas`,
publicado pelo próprio Asaas). Interfaces de terceiros aparecem como representações simplificadas, com aviso. Ao atualizar
um guia, revise contra a documentação oficial linkada em `resources`.

### Escala

O catálogo recebe só o índice leve (metadados) e filtra no cliente — confortável para centenas de
conteúdos. Para milhares, mova `runQuery`/`facetCounts` (funções puras) para um endpoint de busca.
A fonte do acervo fica isolada em `library.service.ts`: migrar para um CMS ou banco não altera páginas
nem componentes. `popularity` é um sinal editorial até existir telemetria de uso.

## Infraestrutura da plataforma

Decisões para a própria FORGE (não confundir com os temas dos guias da Biblioteca, que cobrem
várias ferramentas para os usuários):

| Camada | Escolha | Situação |
| --- | --- | --- |
| Domínio | `forgebuild.com.br` (padrão de `siteConfig.url`; `www` deve redirecionar para o domínio raiz) | Definido |
| Hospedagem | Cloudflare Workers, via adaptador OpenNext (`@opennextjs/cloudflare`) | A definir — o Next.js 16.4.6 do projeto é compatível com o adaptador (exige 16.4.5+). Configurar com `npx @opennextjs/cloudflare migrate` quando for publicar |
| Autenticação e banco | Supabase (Auth + Postgres com RLS) | Implementado — falta configurar o projeto (ver README) |
| Pagamentos | Asaas | A definir — entra quando os planos forem especificados (`src/data/plans.ts`); o webhook grava em `subscriptions` |

Pontos de atenção para a hospedagem na Cloudflare: não usar `export const runtime = "edge"`
(não suportado pelo adaptador), segredos via `wrangler secret put`, variáveis `NEXT_PUBLIC_`
disponíveis no ambiente de build e `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` como variáveis do Worker.
