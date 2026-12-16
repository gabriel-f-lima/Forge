# FORGE

> Pare de apenas usar IA. Comece a construir com ela.

Plataforma para quem quer usar inteligência artificial, automações e ferramentas digitais para criar produtos,
serviços e projetos reais. Esta é a **etapa 1**: identidade, design system, navegação, arquitetura, Home e o
sistema visual de quadrados.

## E-mails da FORGE (contato@ e privacidade@)

Os endereços aparecem nos termos e na política de privacidade, então precisam receber mensagens. Sem o app ou a caixa de correio
própria, o caminho mais simples é o **Cloudflare Email Routing** (grátis), que encaminha para a sua caixa pessoal:

1. Cloudflare → o domínio `forgebuild.com.br` → **Email** → **Email Routing** → **Enable** (ele cria os registros MX e TXT sozinho).
2. Em **Destination addresses**, adicione a sua caixa e confirme o link que chega nela.
3. Em **Routes**, crie `contato@forgebuild.com.br` e `privacidade@forgebuild.com.br`, cada um com a ação **Send to** apontando para a sua caixa.
4. Teste: mande um e-mail de outra conta para cada endereço e confira se chegou.

Para responder **como** contato@ (e não com a sua caixa), é preciso uma caixa de envio (Google Workspace ou similar); o Email Routing só recebe.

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
| `/` | Página de vendas: abertura com o produto funcionando (site real rolando + cartões de prospecção, IA, site no ar e Agente), tecnologias, "a virada", como funciona em 4 passos, plataforma por dentro (abas), galeria de sites montados pelo criador real, recursos, planos e hospedagem, afiliados, perguntas frequentes e chamada final |
| `/explorar` | Diretório de todas as áreas, filtrável por módulo |
| `/planos` | Três planos (Explorer R$ 89, Builder e Forge) com as mesmas ferramentas — IA de prompt, IA construtora de sites e prospecção — e IA/alcance diferentes; seção "Não vendemos curso" com conhecimento recomendado por ferramenta |
| `/biblioteca` | Biblioteca: catálogo com busca, filtros facetados, ordenação e favoritos |
| `/biblioteca/[slug]` | Guias e conceitos com diagramas, código anotado, mocks de interface, playgrounds e checklist |
| `/guias` | Redireciona para a Biblioteca filtrada em guias (sem página duplicada) |
| `/prospeccao` | Busca de empresas por cidade e tipo (TomTom), com cota mensal em requisições e divisão de áreas saturadas. Planos Prospecção Básico e Avançado, Explorer, Builder e Forge |
| `/agente` | Agente FORGE: chat com IA (Haiku 5.5) que conhece a FORGE e os sites da pessoa; planeja, escreve propostas, recomenda stack (com o motor do Stack Builder) e destrava erros. Conversas salvas, atalhos prontos e limite por dia (Builder 25, respostas rápidas; Forge 75, raciocínio profundo). Lê os textos dos sites da pessoa quando ela pede e prepara sites novos com o estilo escolhido pelo nicho (link do formulário preenchido; a pessoa confirma); Stack Builder, Biblioteca, Projetos, Painel e Prospecção têm atalhos que abrem o Agente com a pergunta pronta (`/agente?pergunta=`, nunca envia sozinho) |
| `/ferramentas` | Catálogo curado (32 ferramentas em 11 categorias: IA, programar com IA, criar sem programar, frameworks, banco, hospedagem, pagamentos, automação, e-mail/WhatsApp, divulgação, monitoramento) com busca e filtros por categoria, custo, nível e "bom no Brasil"; kit inicial por tipo de projeto (com link para o Stack Builder), comparativos prontos e comparação lado a lado de até 3. O endereço guarda filtros e comparação. Preços iguais aos do Stack Builder. Planos Builder e Forge |
| `/laboratorios` | Shell da plataforma + tela da área (status, acesso, o que está planejado). Exige login e plano |
| `/stack-builder` | Seis perguntas (objetivo, recursos, escala, experiência, orçamento, mercado) → stack por camada com o porquê e alternativas, diagrama da arquitetura, custos mensais e únicos (referência nov/2026), complexidade, prazo, roteiro com guias da Biblioteca, e copiar prompt/resumo/link. Tudo no navegador, sem custo de IA; o link guarda as respostas. Planos Builder e Forge |
| `/projetos` | Sites da conta com miniatura, status (rascunho, no ar, fora do ar por falta de vaga), filtros, uso do plano e criação de site. Exige login |
| `/painel` | Uso da conta (prospecção, sites do dia, sites no ar, afiliado), vendas, funil (tarefas de hoje e atrasadas), sites recentes, próximos passos e atalhos. Exige login |
| `/funil` | Funil de clientes: quadro por etapas (Primeiro contato, Fazendo o site, Proposta enviada, Fechado; Perdido com motivo), arrastar ou "Mover para", janela com Detalhes (com dicas de venda e mensagem pelo Agente), Tarefas (data e lembrete para a agenda), Notas e Histórico. Avança sozinho quando o site é publicado e quando a cobrança do site é paga. Planos Builder e Forge |
| `/entrar` | Login sem senha: Google ou código por e-mail |
| `/termos`, `/privacidade`, `/compras` | Termos de uso, política de privacidade (LGPD) e termos de compra e reembolso. Dados do responsável em `src/config/legal.ts` |
| `/admin` | Panorama para administradores (exige o código do app autenticador): usuários, cadastros por dia, formas de entrada, assinaturas, exclusões pendentes, últimos cadastros, conteúdo, resumo dos afiliados e sites no ar (só leitura). Para quem não é admin, responde 404 |
| `/admin/afiliados` | Repasses dos dias 1 e 15: valor a pagar de cada afiliado, resumos, WhatsApp, e-mail e PIX para copiar. Única ação: pago / não pago. Detalhes em `/admin/afiliados/<id>` |
| `/afiliados`, `/afiliados/termos`, `/afiliados/cadastro`, `/afiliados/painel` | Programa de afiliados: apresentação, termos, cadastro em 4 etapas (tela cheia, cartão ao vivo com QR Code) e painel do afiliado (link, ganhos) |
| `/assinar?produto=…` | Assinatura de plano ou pacote de hospedagem: resumo do preço, cartão ou Pix, e vai para a página de pagamento do Asaas |
| `/configuracoes` | Configurações em seções: Perfil (nome de exibição; o e-mail nunca aparece como nome), Segurança (entradas recentes com aparelho e IP pela metade, sair deste aparelho, dos outros ou de todos), Notificações, Privacidade (sem rastreador de anúncio, modo privado, baixar meus dados em JSON, excluir conta), Plano (o que inclui, uso do mês, próxima cobrança, recibos, cancelar renovação e arrependimento em 7 dias), Integrações e Suporte (formulário com a tela e o navegador, perguntas frequentes). `/conta` redireciona para cá |
| `/vitrine/<endereço>` | Vitrine pública (portfólio): nome de exibição, apresentação, cidade, botão de WhatsApp e os sites no ar que a pessoa marcar, com miniatura da versão publicada. Desligada no começo; configurada em Configurações → Vitrine |
| `/admin/suporte` | Pedidos de suporte (nome de exibição, nunca o e-mail), resposta que aparece para a pessoa em Configurações → Suporte |
| `/sistema` | Design system vivo: cores, tipografia, formas da malha, glifos, componentes |

## Login e banco (Supabase)

O código está pronto; falta ligar ao seu projeto Supabase. Sem isso, o site funciona e as telas
protegidas levam ao login, que avisa que ainda está indisponível.

1. **Variáveis** — copie `.env.example` para `.env.local` e preencha `SUPABASE_URL` e
   `SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys). Use só a chave publishable/anon;
   **nunca** a secret/service_role. Na Cloudflare, cadastre as duas como variáveis do Worker.
2. **Banco** — para saber o que já foi aplicado, rode `supabase/verificar-migracoes.sql` no SQL Editor (só lê; lista
   cada arquivo com "sim" ou "FALTA") e rode só os que faltam, na ordem. A ordem completa, arquivos de `supabase/migrations/`:
   `20261127000000_subscriptions.sql`, `20261128000000_account_deletion.sql` e
   `20261128010000_admin.sql`. Depois, `20261129000000_prospect_usage.sql` (cota da prospecção), `20261130000000_prospect_cache.sql` e
   `20261201000000_prospect_hardening.sql` (limites contra uso direto da API do banco), `20261202000000_sites.sql`,
   `20261203000000_affiliates.sql`, `20261204000000_admin_security.sql`, `20261205000000_hosting.sql`, `20261206000000_billing.sql`, `20261207000000_billing_secret.sql`, `20261208000000_billing_connect.sql`, `20261209000000_billing_card_ready.sql`, `20261210000000_billing_rate_limit.sql`, `20261211000000_billing_status_prices.sql`, `20261212000000_agent.sql`, `20261213000000_affiliate_profit.sql`, `20261214000000_labs.sql`, `20261215000000_cobrancas.sql`, `20261216000000_cobrancas_v2.sql`, `20261217000000_affiliate_signup.sql`, `20261218000000_prospect_saved.sql`, `20261219000000_cobrancas_v3.sql`, `20261220000000_funil.sql`, `20261221000000_configuracoes.sql`, `20261222000000_vitrine.sql`, `20261223000000_funil_site_cliente.sql`, `20261224000000_plano_explorer.sql`, `20261225000000_afiliado_taxa_combinada.sql`, `20261226000000_prospect_demo.sql`, `20261227000000_cotas_ia.sql`, `20261228000000_forge_enxuto.sql`, `20261229000000_planos_prospeccao.sql` e `20261230000000_video_abertura.sql` (sempre nessa ordem; todas podem rodar de novo). Para tornar alguém admin (depois do primeiro login dessa pessoa):
   `insert into public.admins (user_id) select id from auth.users where email = 'EMAIL';` O segundo usa o
   pg_cron; se ele não estiver ativo, ative em Database → Extensions e rode de novo.
3. **URLs** — Authentication → URL Configuration: *Site URL* = `https://forgebuild.com.br`
   (libera qualquer retorno nesse domínio); em *Redirect URLs*, adicione `http://localhost:3000/**`
   para testar localmente. O `/**` é necessário porque o retorno leva `?next=…` no endereço.
   Use um único endereço: redirecione `www.forgebuild.com.br` para `forgebuild.com.br` na Cloudflare.
4. **Código por e-mail** — Authentication → Emails → Templates: nos modelos *Magic Link* e
   *Confirm signup*, troque o link por `{{ .Token }}` (ex.: "Seu código da FORGE: {{ .Token }}").
   O código tem 8 números (Sign In / Providers → Email → *Email OTP Length*); se mudar lá, mude também
   `EMAIL_CODE_LENGTH` em `src/features/auth/EmailSignIn.tsx` para a tela mostrar o número certo de casas.
   O envio sai pela **Resend** via SMTP — o Supabase continua gerando e conferindo o código, e o app
   não guarda nenhuma chave de e-mail:
   - Na Resend, verifique o domínio (registros DNS na Cloudflare) e crie uma API key com permissão
     só de envio, restrita a esse domínio.
   - Em Authentication → Emails → SMTP Settings: host `smtp.resend.com`, porta `465`, usuário
     `resend`, senha = a API key, remetente `acesso@forgebuild.com.br`, nome `FORGE`.
   - Ajuste o limite de envios em Authentication → Rate Limits.
5. **Google** — no Google Cloud (Google Auth Platform):
   - *Branding*: domínio da página inicial `https://forgebuild.com.br`; em domínios autorizados,
     `forgebuild.com.br` e `nqpzgskbriklwvbfvyoi.supabase.co`.
   - *Clients* → criar cliente do tipo Web application: origem JavaScript `https://forgebuild.com.br`
     e URI de redirecionamento `https://nqpzgskbriklwvbfvyoi.supabase.co/auth/v1/callback`.
   - No Supabase, ative o Google em Authentication → Sign In / Providers com o Client ID e o Client Secret.
6. **Conferir** — mantenha *Confirm email* ligado e o login anônimo desligado.

O desenho de segurança está em [ARCHITECTURE.md](./ARCHITECTURE.md#autenticação).

## Prospecção (TomTom)

Busca ao vivo de estabelecimentos na API Places (Discover) da TomTom, só no servidor.

- **Chave:** crie em developer.tomtom.com uma chave só para o servidor, com apenas *Places Search API* e
  *Geocoding API*, e cadastre no Worker: `"SUA_CHAVE" | npx wrangler secret put TOMTOM_API_KEY` (PowerShell).
  Sem a chave, a tela avisa que a prospecção está indisponível.
- **Mapa (Forge):** crie uma segunda chave, só com *Map Display API*, com **Domain whitelist** ligado para
  `forgebuild.com.br`, e cadastre como `TOMTOM_MAP_KEY`. Ela é pública por natureza (o navegador carrega as
  peças do mapa), por isso precisa da restrição de domínio. Sem ela, o Forge usa o campo de cidade.
- **Termos da TomTom:** resultados não podem ser guardados nem reaproveitados entre usuários (cl. 11.4 e 11.6.1),
  e a chave "Evaluation" é só para teste interno. Antes de abrir para clientes, mude a chave para um plano pago.
  Listas salvas, exportação e cache compartilhado dependem de um acordo por escrito com a TomTom.
- **Cache de 30 dias (desligado por padrão):** buscas iguais (tipo + ponto arredondado a ~1 km + raio) reaproveitam
  o resultado, sem gastar a TomTom (a cota do usuário conta igual). Rode `supabase/migrations/20261130000000_prospect_cache.sql`
  e, **só depois da autorização por escrito da TomTom**, ligue com um texto aleatório de 32+ caracteres:
  `"TEXTO_ALEATORIO" | npx wrangler secret put PROSPECT_CACHE_SECRET`. Para desligar:
  `npx wrangler secret delete PROSPECT_CACHE_SECRET`.
- **Da lista ao site:** tocar numa empresa abre "Enviar no WhatsApp" (só celular, com mensagem que pede a
  ligação) e "Começar a produzir", que cria o site só com o nome da empresa e abre o editor.
- **Pontuação, números e várias áreas:** cada empresa ganha "Boa chance", "média" ou "baixa" com o motivo
  (sem site, WhatsApp, distância), calculado no navegador. No Forge dá para marcar até 3 áreas no mapa: uma
  requisição por área, e o custo aparece antes de buscar.
- **Buscas salvas:** guardam só o pedido (nicho, texto do local e pontos escolhidos), nunca resultados; refazer
  busca de novo na TomTom e gasta a cota. Rode `supabase/migrations/20261218000000_prospect_saved.sql`.
  Em teste local, `TOMTOM_BASE_URL=http://127.0.0.1:<porta>/tomtom` aponta para um servidor falso (só 127.0.0.1).
- **Última busca:** fica no navegador do usuário, por conta, até a próxima busca (mesmo fechando a aba), por no
  máximo 30 dias; sair da conta apaga. Os termos da TomTom não permitem guardar os resultados no nosso servidor.

## Sites (editor visual)

Ao criar um site (em **Projetos** ou em "Começar a produzir" na prospecção), a IA monta o site sozinha em duas
etapas e depois cria as fotos. Em seguida, tudo é editado clicando direto na página (`/editor/<id>`).

- **Estilos prontos:** na aba Estilo do editor, 18 combinações (paleta, fontes, botões, cantos e layout de cada
  seção) com prévia do próprio site; aplicar mantém textos e fotos e Ctrl+Z desfaz. "Baixar DESIGN.md" leva a
  direção visual em texto para outra ferramenta. Blocos favoritos ficam em "Adicionar seção".

- **Animações (Builder e Forge):** na aba Estilo, "Nenhuma", "Suaves" (a abertura entra com calma e o conteúdo
  sobe ao rolar) ou "Marcantes" (soma zoom e profundidade na foto da abertura e fotos que se revelam ao rolar). A IA
  escolhe o nível pelo clima do negócio ao gerar. É só CSS (sem custo por visita, vale também no .zip exportado) e
  quem pede menos movimento no aparelho vê o site parado. No Explorer o controle aparece bloqueado com o motivo, e a
  geração e o editor deixam o site sem animação. Um site publicado antes de o plano mudar mantém as animações até
  ser publicado de novo.

- **Vídeo da abertura (Builder e Forge):** com a abertura Imersiva ou Foto de fundo, clicar na foto da abertura mostra
  "Animar a foto da abertura". A IA (Kling 2.5 Turbo Pro, pela fal) transforma a foto num vídeo de 5 s em 2 a 5
  minutos; o editor deixa o vídeo leve (1280×720, H.264, quadro-chave a cada 0,25 s, ~1,5 MB) e guarda junto com a
  foto. No site, o vídeo anda com a rolagem (a abertura fica presa enquanto o vídeo avança, com suavização), só é
  baixado depois que a página abre, e quem pede menos movimento no aparelho, economia de dados ou internet 2G vê a
  foto parada. Cota por mês: Builder 5, Forge 10 (falha da IA devolve a cota). Banco:
  `supabase/migrations/20261230000000_video_abertura.sql`. Servidor: `"CHAVE" | npx wrangler secret put FAL_KEY`
  (fal.ai → Settings → API Keys; nunca em variável `NEXT_PUBLIC_`). Custo: ~US$ 0,35 por vídeo (R$ 1,93), mais
  ~US$ 0,01 quando o navegador não tem WebCodecs e a fal comprime. Os 10 sites de exemplo (`/exemplos/<nome>`) já
  vêm com vídeo (`public/landing/sites/<id>-hero.{mp4,webm}`).

- **Estilo escolhido pelo nicho:** ao criar (e em "Gerar com IA"), a pessoa escolhe entre "A IA escolhe" (padrão),
  um dos Estilos FORGE ou "Livre". No padrão, o diretor de arte recebe os estilos recomendados para o nicho (o
  indicado vem marcado: pizzaria → Cantina, barbearia → Barbearia clássica, pousada → Pousada natural…), escolhe um
  e diz por quê em uma frase, que aparece na tela da geração. Cores, fontes, botões, cantos e o layout de cada seção
  vêm do estilo; a IA decide o conceito, a ordem das seções, os textos e as fotos. "Livre" cria cores só para o site.
- **Pelo Agente:** "crie o site da Pizzaria X" faz o Agente escolher o estilo pelo nicho e devolver o link do Novo
  site já preenchido (nome, nicho, estilo e notas). Nada é criado sem a pessoa tocar em Criar site.
- **Geração em duas etapas (criação do site, o diretor de arte, com o modelo do plano: Forge e admin Claude Opus 5.5 com effort `medium` e teto de 10 mil tokens, Builder Claude Haiku 5.5 com effort `max`, Explorer Haiku 5.5 com effort `xhigh`; os textos, o redator, usam Haiku 5.5 com effort `xhigh` em todos os planos, e se ele pensar demais e não entregar o JSON, tenta de novo em `high`):** 1) o diretor de arte escreve o plano do site (conceito,
  estilo, ordem das seções, instruções para o redator e os pedidos das fotos); 2) o redator escreve
  todos os textos seguindo esse plano. O servidor monta e valida o site, corrige o contraste das cores e salva; depois
  as fotos são geradas (o limite do plano menos 1, guardado para trocar depois). Gerar de novo mantém os dados do negócio e reaproveita as fotos.
- **Skills de design da IA (`src/features/sites/design-skills.ts`):** o diretor de arte e o redator recebem o
  repertório de um estúdio: direção de arte (uma ideia específica do negócio e um mundo de referência concreto, nada
  de "moderno e clean"), tipografia, cor e contraste, paleta própria (só no modo Livre), layout e ritmo, direção de
  fotografia (as 5 fotos como uma série, sem clichê de banco de imagens), texto/UX e a lista do que deixa um site com
  cara de IA (sobretítulo em todo título, tudo centralizado, roxo-azul, "Bem-vindo ao…", "Descubra…"). O Agente usa
  um resumo para escrever as notas do Novo site como direção de arte.
- **Direção de arte com efeito real (`src/features/sites/art.ts`):** além do estilo, a IA escolhe o tom de fundo de
  cada seção (base, suave, faixa escura ou faixa na cor de destaque; no máximo 3 faixas fortes e nunca coladas), a
  escala dos títulos (editorial, equilibrada ou compacta), o respiro entre seções e onde entram os sobretítulos.
  Tudo vira campos que o editor já tem. Nas faixas fortes o site troca as cores de dentro da seção para manter o
  contraste AA (vale também quando a pessoa escolhe esse fundo no editor). Sem esses campos, o site sai como antes.
- **Tela da geração:** etapas com progresso, conceito, estilo com o porquê, as cores da paleta e o número de seções
  aparecem ao vivo; dá para continuar editando enquanto as fotos são criadas.
- **Visual:** 27 layouts de seção, botão flutuante de WhatsApp, 18 paletas e 31 fontes hospedadas no próprio site
  (`src/assets/fonts/sites`, licenças OFL e Apache; cada site baixa só as que usa). Além das fontes de leitura, há
  fontes de título marcantes (de impacto, retrô, monumentais) e desenhadas à mão (Lobster, Pacifico, Dancing Script…),
  escolhidas pelo tipo de negócio (lanchonete com letreiro, pizzaria com letra de cantina, açaí com letra praiana) e
  que só entram nos títulos: o texto corrido é sempre uma fonte de leitura, e nos títulos pequenos a letra desenhada dá
  lugar à do texto.
- **Cabeçalho:** sobre a foto da abertura fica 100% transparente (texto branco e botão contornado que se preenche de
  branco no hover); nas outras aberturas, 100% sólido na cor do fundo. Os links ganham um sublinhado que cresce no
  hover. Sem vidro meio transparente.
- **Botões dos sites:** três formas com cara própria, escolhidas pelo estilo (e trocáveis no editor): **bloco com
  seta** (rótulo e um quadrado à parte com a seta em cores invertidas; no hover os dois viram um bloco só), **sombra
  marcada** (borda grossa e sombra dura deslocada; no hover o botão afunda nela) e **sublinhado** (texto grande
  sublinhado com a seta num círculo; no hover o sublinhado sobe e preenche). No lugar do ícone do WhatsApp, uma seta
  no fim (↗ quando sai do site, → quando leva a outra parte) que sai e volta no hover. Sobre a foto os botões ficam
  em branco e preto com a cor da marca no quadrado ou na sombra; nas faixas coloridas a borda e a sombra contrastam
  com o botão. Sites salvos com as formas antigas (pílula, arredondado, reto) são convertidos ao abrir.
- **Sem botão repetido:** a primeira tela tem só o botão do cabeçalho (contornado) e o da abertura (cheio); a barra
  de horário/endereço não leva botão; com chamada final, o contato lista WhatsApp, telefone e endereço sem repetir o
  botão; o botão flutuante do WhatsApp só aparece depois da abertura com foto e some quando o cabeçalho fixo já tem
  o contato.
- **Editor:** à esquerda, Seções (ordem, ocultar, adicionar com miniaturas) e Estilo (paleta, fontes, botões, cantos);
  à direita, o inspetor do que estiver selecionado (layout por miniaturas, texto, imagem, botão); no topo, Gerar com
  IA, Configurações (dados do negócio, equipe, versões) e Publicar. No celular, barra inferior com folha.
- **Erros da IA:** a tela diz o motivo (chave recusada, conta sem créditos, modelo indisponível, sobrecarga, tempo
  esgotado); o detalhe vai para o log do servidor (`wrangler tail`), sem a chave.

- **Banco:** rode `supabase/migrations/20261202000000_sites.sql` (cria o bucket `site-images` e as regras).
  Teste local das regras: `npm run test:db` (Postgres real em memória, sem tocar no Supabase).
- **Da prospecção ao site:** "Começar a produzir" cria o site só com o **nome** do estabelecimento. Telefone, endereço,
  horários e preços são combinados com o dono; a publicação só libera com a confirmação marcada.
- **Limites (no banco):** Explorer 1 site/dia; Builder 2; Forge 3. Cada site é gerado com IA **uma vez** (se a IA falhar ou o
  resultado não for salvo, a geração volta: só o servidor tem o código de devolução). Fotos com IA saem de uma **cota do dia por
  pessoa** (Explorer 3, Builder 10, Forge 18): a geração do site e a troca de foto depois usam a mesma cota. Salvamentos,
  envios, convites e publicações têm limite por minuto/hora/dia contra robôs.
- **Hospedagem (plano separado):** sites no ar = incluídos no plano (Explorer 0, Builder 0, Forge 2) + pacote de hospedagem
  (Essencial 1 site R$ 19, Crescimento 3 sites R$ 39, Negócios 10 sites R$ 99). O servidor de pagamentos grava o
  pacote em `public.hosting_subscriptions` (só com a chave service_role; o app não escreve nessa tabela). Pagamento
  pendente mantém no ar; cancelado tira os sites mais novos que passarem do limite (sem apagar nada; voltam ao
  reativar). Sem limite de visitas, com uso justo nos termos de compra. Hospedagem não gera comissão de afiliado.
- **Publicar:** o diálogo oferece a FORGE (recomendada) ou hospedar por conta própria na Vercel ou na Cloudflare
  Pages: o botão "Baixar o site (.zip)" monta, no navegador, uma página estática (HTML, CSS, fontes e fotos, sem
  scripts; com vídeo na abertura, leva o vídeo e um script pequeno da rolagem) com um LEIA-ME de como subir.
- **Fotos em cache:** os sites mostram as fotos por `/img/<caminho>`, que busca no Storage uma vez e guarda no
  cache da Cloudflare por 7 dias. Só aceita caminhos de fotos de sites (não é um proxy aberto).
- **IA:** `"CHAVE" | npx wrangler secret put ANTHROPIC_API_KEY` (plano e textos dos sites, Opus 5.5 no Forge e Haiku 5.5 no Builder e no Explorer, e o Agente FORGE, Haiku 5.5; a conta da Anthropic
  precisa de créditos) e `"CHAVE" | npx wrangler secret put OPENAI_API_KEY` (imagens, GPT Image 2.5 Flare). Sem as
  chaves, o site começa com o modelo padrão do nicho e os botões de IA avisam que não está disponível. Tamanho e qualidade das imagens são fixos no servidor (abertura 1536×1024 medium,
  conteúdo 1024 low, miniaturas 1024 low).
- **Contra robôs nos sites publicados:** no painel da Cloudflare, em Security → WAF → Rate limiting rules, crie uma
  regra para `/sites/*` (por exemplo, 60 requisições por minuto por IP, ação Block por 10 minutos).
- **Moderação:** o painel admin lista os sites no ar, só para consulta (link "Denunciar" no rodapé de todo site
  publicado). Para tirar um site do ar, no SQL Editor:
  `update public.sites set published_version_id = null, published_at = null where slug = 'endereco-do-site';`

## Cotas de IA (custo previsível)

Banco: `supabase/migrations/20261227000000_cotas_ia.sql` e depois `20261228000000_forge_enxuto.sql` (depois de todas as outras, nessa ordem).

- **Agente por tokens, no mês:** cada resposta soma créditos pelo peso do preço (entrada 1, escrita em cache 1,25, leitura do
  cache 0,1, saída 5 por token); 1 "mensagem média" = 20.000 créditos. Explorer 50, Builder 120, Forge e admin 200 por mês.
  Mensagem longa gasta mais. O servidor registra o gasto mesmo se a IA falhar no meio (`agent_add_usage`). A tela mostra o % do mês.
- **Agente em partes:** a base das instruções vai sempre; as partes (sites, stack, clientes, FORGE, planos) e as ferramentas delas
  só entram quando a pergunta atual ou a anterior falam do assunto (`pickModules`, sem chamar a IA). Histórico curto (16 mil
  caracteres, respostas antigas encurtadas), até 2 rodadas de ferramenta e teto de 4.000 tokens (8.000 no Forge) por chamada.
- **Laboratórios:** 45 / 120 / 360 chamadas por mês.
- **Vídeo da abertura por mês:** Builder 5, Forge e admin 10 (a IA anima a foto; falha devolve a cota).
- **Fotos com IA por dia:** Explorer 3, Builder 10, Forge e admin 10 (trocar foto gasta do mesmo dia). Só a abertura sai em
  qualidade medium; fotos de conteúdo e miniaturas saem em low.
- **Prospecção:** Explorer 30, Prospecção Básico 50, Builder e Prospecção Avançado 100, Forge e admin 200 requisições por mês. Buscas de local (endereço → mapa) até 1,5×
  a cota do mês; com `PROSPECT_CACHE_SECRET` ligado, a busca de local também usa o cache (chave `g1|<local normalizado>`).

## Laboratórios

Em `/laboratorios` (planos Explorer, Builder e Forge): experimentos guiados com correção automática, playground de prompts e
receitas de integração. Usa a mesma chave `ANTHROPIC_API_KEY` do Agente (Claude Haiku 5.5).

- **Banco:** rode `supabase/migrations/20261214000000_labs.sql`. Cota por dia: Explorer 15 chamadas, Builder 40, Forge e admin 120;
  se a IA falhar, a chamada volta para a cota. Rodadas somem depois de 60 dias (precisa do pg_cron).
- **Custo:** cada chamada usa poucas centenas de tokens; no uso máximo, menos de US$ 1 por assinante por mês.

## Login contra robôs (Cloudflare Turnstile)

O login (`/entrar`) mostra a verificação da Cloudflare antes de enviar o código por e-mail, e o servidor confere o
token antes de mandar qualquer e-mail. É opcional: liga sozinha quando as duas chaves existem.

1. No painel da Cloudflare: **Turnstile → Add widget**, domínio `forgebuild.com.br`, modo **Managed**.
2. `npx wrangler secret put TURNSTILE_SECRET_KEY --name forge` (a secret key) e
   `npx wrangler secret put TURNSTILE_SITE_KEY --name forge` (a site key; é pública, mas assim fica junto).
3. Publique de novo. A CSP já libera `challenges.cloudflare.com` (script e frame).

## Cobranças (o Asaas de cada pessoa)

Em `/cobrancas` (planos Explorer, Builder e Forge) a pessoa conecta a **própria** conta Asaas e cobra os clientes dela por Pix ou
cartão, avulso ou todo mês (hospedagem). O dinheiro vai direto para a conta dela; a FORGE só cria as cobranças e mostra
o gráfico de vendas. A tela traz o passo a passo com as telas do Asaas e o aviso para **não marcar a permissão de saque**
na chave.

- **Banco:** rode `supabase/migrations/20261215000000_cobrancas.sql`, depois `20261216000000_cobrancas_v2.sql` e
  `20261219000000_cobrancas_v3.sql`.
- **Secret:** `npx wrangler secret put INTEGRATIONS_SECRET --name forge` com um valor de `openssl rand -base64 32`.
  Ele cifra as chaves de API das pessoas (o banco guarda só o texto cifrado). Sem ele, a tela avisa que as cobranças
  não estão ligadas. Se trocar o valor, as chaves antigas não abrem mais e cada pessoa precisa conectar de novo.
- **Webhook:** criado sozinho na conta de cada pessoa, com endereço próprio
  (`https://forgebuild.com.br/api/webhooks/cobrancas/<id da conexão>`) e token próprio (o banco guarda o hash). Se não
  der (o Asaas aceita até 10 por conta), a tela mostra o endereço, o token e como criar à mão.
- **Só acompanhar:** quem não quer colar a chave conecta sem ela e cria o webhook à mão; vê as vendas (gráfico,
  lucro, avisos), mas não cria cobranças por aqui. Colar a chave depois passa para o modo completo.
- **Lucro e vendas fora do Asaas:** custo opcional por venda (lucro, margem e ticket médio do mês) e "Lançar venda"
  para dinheiro ou outra maquininha (não vai para o Asaas). Saldo real do Asaas no topo (só leitura, não é guardado).
  "Resumir com IA" manda só números para a IA (até 10 por dia).
- **Avisos no celular (opcional):** gere as chaves com `node scripts/vapid-keys.mjs` e cadastre
  `"CHAVE_PUBLICA" | npx wrangler secret put VAPID_PUBLIC_KEY` e `"CHAVE_PRIVADA" | npx wrangler secret put VAPID_PRIVATE_KEY`.
  Quando o Asaas avisa que uma cobrança foi paga, cada aparelho com os avisos ligados recebe a notificação (cifrada,
  RFC 8291, assinada com VAPID). No iPhone, só com o site instalado na tela inicial (iOS 16.4+).

## Funil de clientes

Em `/funil` (planos Explorer, Builder e Forge) cada cliente vira um cartão, do primeiro contato ao pagamento.

- **Banco:** rode `supabase/migrations/20261220000000_funil.sql` (depois das Cobranças: ele liga o funil às
  cobranças pagas). Para quem já tinha sites, a tela oferece "Trazer meus sites".
- **Avança sozinho:** criar um site cria o cartão em "Fazendo o site"; publicar o site leva para "Proposta enviada";
  uma cobrança desse site paga no Asaas leva para "Fechado" e soma o recebido (estorno desconta). Tudo por gatilhos no
  banco, então vale também para cobranças que chegam pelo webhook.
- **Histórico só com fatos:** criado, mudou de etapa (manual ou sozinho), site ligado/publicado, cobrança paga ou
  estornada, tarefa concluída, arquivado. Datas em pt-BR, no horário de Brasília.
- **Tarefas:** com data; atrasadas ficam em vermelho no cartão e no Painel (vermelho só aqui). "Agenda" baixa um `.ics`
  com alarme às 9h (Google Agenda, Apple Calendário, Outlook) sem a FORGE guardar nada fora do banco.
- **WhatsApp no cartão:** mensagem pronta de acordo com a etapa (na proposta, com o link do site no ar).
- **Dicas de venda:** a janela do cliente mostra até 3 próximos passos pela situação real do cartão (etapa, dias
  parado, site no ar ou não, valor, tarefas atrasadas, motivo da perda). Cada dica tem "Pedir a mensagem ao Agente",
  que abre o Agente com o pedido e o resumo do cliente (sem o telefone) na caixa; a pessoa revisa e envia. Regras em
  `src/features/crm/tips.ts`, sem números inventados. Sem site, a dica traz "Criar o site agora": o formulário de Novo
  site abre preenchido e o site nasce ligado ao cartão (migração `20261223000000_funil_site_cliente.sql`), sem cartão
  duplicado.
- **Prospecção:** não alimenta o funil. Os termos da TomTom não permitem guardar resultados sem acordo por escrito;
  sem ele, o cartão nasce ao criar o site ou digitando.
- **Limites:** 2.000 cartões por conta, 100 tarefas e 200 notas por cartão, 600 mudanças por hora.

## Configurações

Em `/configuracoes` (qualquer conta logada). Banco: rode `supabase/migrations/20261221000000_configuracoes.sql`
(depois do Funil).

- **Nome de exibição:** guardado em `profiles`; aparece no Painel, no menu e no Agente. Recusa e-mail e endereço de
  site. Sem nome, a saudação fica sem nome (nunca mostra o e-mail).
- **Entradas recentes:** o login acontece no servidor (código por e-mail e retorno do Google), então o Supabase
  guardaria o navegador e o IP do servidor. A FORGE grava a própria lista (`account_signins`): navegador da pessoa e
  IP pela metade (`189.40.x.x`), as 20 últimas. "Sair dos outros aparelhos" e "Sair de todos" usam os escopos
  `others` e `global` do Supabase; o botão "Sair" comum agora sai só deste aparelho.
- **Notificações:** "Cliente pagou" (ligado) e "Cobrança venceu" (desligado) valem para os avisos no celular.
- **Baixar meus dados:** JSON com tudo o que a conta tem, sem chaves cifradas, tokens nem identificadores do Asaas
  (3 por hora).
- **Arrependimento (art. 49 do CDC):** até 7 dias do primeiro pagamento de um plano ou pacote, uma vez a cada 12
  meses. Estorna 100% no Asaas (`POST /payments/{id}/refund`), para a renovação e encerra o plano na hora; a
  comissão do afiliado é desfeita. Se cair no meio, pedir de novo retoma de onde parou.
- **Recibos:** "Ver recibo" confere que o pagamento é da pessoa e abre o comprovante do Asaas (só endereços
  `asaas.com`).
- **Suporte:** até 6 pedidos por dia; a pessoa escolhe se manda a página em que estava e o navegador. Respostas em
  `/admin/suporte` (com os 2 fatores).

## Vitrine pública

Em Configurações → Vitrine a pessoa liga uma página `/vitrine/<endereço>` para mandar a clientes. Banco: rode
`supabase/migrations/20261222000000_vitrine.sql` (depois das Configurações).

- **Só o que ela escolhe:** nome de exibição, apresentação (até 280 letras), cidade e WhatsApp, todos opcionais menos o
  nome e o endereço. Nunca mostra e-mail nem id da conta.
- **Só sites no ar:** versão publicada (nunca o rascunho) e dentro das vagas da conta; um site que sai do ar some da
  vitrine sozinho. Dá para esconder sites específicos. Até 24 sites, o mais recente em destaque.
- **Endereço:** 3 a 32 letras minúsculas, números e hífen, único, com palavras reservadas (admin, api, vitrine…); a tela
  avisa se está livre antes de salvar. Conta em exclusão: a vitrine some na hora.

## Plano Explorer

O plano de entrada, a R$ 89/mês (`src/data/plans.ts`, nível de acesso `explorer`, abaixo do Builder). Banco: rode
`supabase/migrations/20261224000000_plano_explorer.sql` (depois de todas as outras).

- **Limites:** sites com IA (Claude Haiku 5.5, effort `xhigh`) 1 por dia, gerado uma vez cada, e 3 fotos com IA por dia; Agente
  cerca de 50 mensagens médias por mês (`low`); Laboratórios 45 chamadas por mês; Prospecção 30 requisições por mês, raio de 3 km.
- **Incluído:** Biblioteca, Stack Builder, Ferramentas, Funil e Cobranças. Sem site no ar incluso (pacote de hospedagem à parte).
- **Assinatura e afiliados:** mesmo checkout do Asaas (`/assinar?produto=explorer`); gera comissão como os outros planos.
  O custo por assinante do Explorer entra no formulário de custos do admin (começa em R$ 15).

## Planos só de prospecção

Dois planos para quem só quer achar clientes (`src/data/plans.ts`, nível de acesso `prospect`, abaixo do Explorer). Banco: rode
`supabase/migrations/20261229000000_planos_prospeccao.sql` (depois de todas as outras).

- **Prospecção Básico (`prospect_basic`), R$ 39,90/mês:** 50 requisições por mês, raio de 3 km, até 2 divisões de área.
- **Prospecção Avançado (`prospect_pro`), R$ 69,90/mês:** 100 requisições por mês, raio de 10 km, até 6 divisões e área no mapa.
- **Incluído:** Prospecção, buscas salvas e o botão "Enviar no WhatsApp" com a mensagem pronta.
- **Bloqueado no banco (não só na tela):** sites (0 por dia), textos e fotos com IA, Agente e Laboratórios (`plan_required`),
  Funil e Cobranças. No lugar de "Começar a produzir", a Prospecção mostra o convite para os planos com IA.
- **Assinatura e afiliados:** `/assinar?produto=prospect_basic` ou `prospect_pro`; geram comissão. Custo por assinante no
  formulário de custos do admin (começa em R$ 15 e R$ 28). Trocar para Explorer, Builder ou Forge libera o resto na hora.

## Admin com 2 fatores

O painel `/admin` só mostra dados depois do código de um app autenticador (Google Authenticator, Microsoft
Authenticator, 1Password…). No primeiro acesso, o admin confirma um código no e-mail e escaneia o QR code; depois,
digita só os 6 números. O poder de admin (painel, cotas e acesso total) vale por 12 horas a partir do código; a
conta sem o código é tratada como conta comum. O banco confere isso em toda função de admin (`require_admin()`).

- **No Supabase:** Authentication → Multi-Factor → deixe **TOTP (app autenticador)** ativo.
- **Configure logo:** faça o primeiro acesso ao `/admin` assim que publicar.
- **Celular perdido:** no SQL Editor, `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'EMAIL');`
  e configure de novo no próximo acesso.
- **Limites:** 5 tentativas de código a cada 15 minutos por admin.

## Programa de afiliados

Apresentação em `/afiliados`, termos em `/afiliados/termos`, cadastro em `/afiliados/cadastro` e painel em
`/afiliados/painel` (quem ainda não é afiliado é levado ao cadastro). O link de cada afiliado é `forgebuild.com.br/r/<tópico>`.

- **Cadastro em 4 etapas:** link (o tópico é conferido na hora com `affiliate_code_status`, até 120 consultas por hora;
  rode `20261217000000_affiliate_signup.sql`), quem recebe (titular e PIX), onde divulga (aceita "@usuario") e revisão
  com as 4 confirmações (todos os campos são obrigatórios). Cabe sem rolar em notebooks (de 1280×585 a 1920×940). O envio usa a mesma `affiliate_register` de antes. O navegador guarda só tópico, rede e perfil
  como rascunho; nome e PIX nunca. Depois do cadastro, a tela "link no ar" tem QR Code para baixar.

- **Banco:** rode `supabase/migrations/20261203000000_affiliates.sql`. Toda conta passa a ter uma origem: `dono`
  (direta, padrão) ou o tópico do afiliado cujo link criou a conta (só contas novas, até 2 h depois de criadas).
- **Comissão:** 30%, 40% a partir de 3 assinaturas ativas, 50% a partir de 10, sobre o **lucro** de cada mensalidade
  recebida (`20261213000000_affiliate_profit.sql`): valor líquido (já sem a taxa do Asaas) − custo do plano por
  assinante − parte dos custos fixos do mês, dividida entre os clientes que pagaram nos últimos 31 dias. Lucro
  negativo vira comissão zero. Os custos ficam em `affiliate_costs` e o admin edita em `/admin/afiliados` (2 fatores,
  com registro); cada comissão grava o líquido, os custos e o lucro usados. A taxa fica gravada em cada comissão. 7 dias de carência; reembolso ou contestação geram
  estorno (descontado do próximo repasse se já tiver sido pago). Repasses nos dias 1 e 15.
- **Porcentagem combinada:** para afiliados com acordo de já começar com 40% ou 50%, abra o afiliado em
  `/admin/afiliados` → quadro "Porcentagem combinada" → escolha 50% (ou 40%, ou "Escada normal" para tirar) e confirme.
  Vale a maior entre a combinada e a da escada, só para pagamentos novos (comissões já geradas não mudam); fica no
  histórico. Rode `20261225000000_afiliado_taxa_combinada.sql`.
- **Demonstração para divulgar (`/demo`):** mostra uma busca real do cache da prospecção num mapa parado (sem
  arrastar nem zoom), com o radar e um ponto por empresa colorido pela chance, mais um site de exemplo da galeria.
  Do banco só saem centro, raio, nicho, posição arredondada (~110 m) e a chance: nome, telefone, endereço e site
  nunca chegam à página. Não chama a busca da TomTom nem a IA; só o mapa usa a cota de peças do `TOMTOM_MAP_KEY`.
  Aparece a busca mais recente de um nicho da prospecção com 15+ empresas, ou a que o admin fixar em
  `/admin/afiliados` → "Busca da demonstração". Sem cache, mostra um exemplo ilustrativo (avisado na tela).
  O afiliado tem no painel o link `/r/<tópico>/demo` (conta a indicação), o modo gravação (`?modo=gravacao`, sem
  botões) e o formato vertical (`?formato=vertical`). Rode `20261226000000_prospect_demo.sql` e ligue o cache.
- **Pagamentos recebidos:** o webhook do Asaas registra cada mensalidade de plano (`record_payment`); hospedagem não gera comissão.
- **Segurança:** troca de nome, PIX ou contatos exige código no e-mail (login de até 10 minutos) e fica registrada;
  o afiliado vê só números, nunca dados dos indicados.

## Pagamentos (Asaas)

Cartão de crédito (renova sozinho) e Pix (o Asaas manda uma cobrança por mês). O cliente paga na página do próprio
Asaas: a FORGE nunca recebe dados de cartão. Cada pagamento confirmado libera 1 mês; o acesso vale até o fim exato do
período pago (o banco confere a cada minuto). Os sites publicados ficam mais 7 dias no ar depois disso.

1. **Banco:** rode `supabase/migrations/20261206000000_billing.sql`, `20261207000000_billing_secret.sql`,
   `20261208000000_billing_connect.sql`, `20261209000000_billing_card_ready.sql`, `20261210000000_billing_rate_limit.sql` e
   `20261211000000_billing_status_prices.sql` (depois da `20261205`). Usa o pg_cron.
   O checkout de cartão do Asaas exige celular e endereço no cadastro do cliente: na 1ª compra no cartão o site pede
   celular, CEP e número (rua e bairro vêm do CEP pelo ViaCEP; CEP geral da cidade pede rua e bairro) e manda ao Asaas.
   No Pix, a conta do Asaas precisa de uma chave Pix cadastrada (o quadro do /admin confere).
2. **No Asaas** (comece pelo sandbox, `sandbox.asaas.com`):
   - Integrações → Chaves de API: gere a chave.
   - Integrações → Webhooks: URL `https://forgebuild.com.br/api/webhooks/asaas`, versão v3, envio sequencial, um
     token de autenticação aleatório (32+ caracteres, diferente da chave) e os eventos `PAYMENT_CONFIRMED`,
     `PAYMENT_RECEIVED`, `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED`, `SUBSCRIPTION_CREATED`,
     `SUBSCRIPTION_DELETED` e `SUBSCRIPTION_INACTIVATED`.
3. **Secrets do Worker** (nunca no código; o terminal pede o valor):
   `npx wrangler secret put ASAAS_API_KEY --name forge`, `npx wrangler secret put ASAAS_WEBHOOK_TOKEN --name forge` e
   `npx wrangler secret put BILLING_DB_SECRET --name forge` (qualquer valor aleatório com 32+ caracteres, de um gerador
   de senhas). O site **não** usa a chave secreta do Supabase: o servidor fala com o banco pela chave publishable e esse
   segredo só abre as funções de pagamento.
   Se o wrangler disser que a última versão não está publicada, use o painel (Settings → Variables and Secrets → Deploy).
4. **Conectar:** entre em `/admin` (com o código de 2 fatores). O quadro **Pagamentos (Asaas)** confere a chave do Asaas
   (e se é sandbox ou produção), o token do webhook, o segredo e a conexão com o banco. Clique em **Conectar pagamentos
   ao banco**: o servidor ensina ao banco o segredo que tem (o banco guarda só o hash). Trocou o segredo no Worker? Clique
   em **Reconectar**. O quadro também mostra o último aviso recebido do Asaas.
   O ambiente sai da própria chave: `$aact_hmlg_…` vai para o sandbox e `$aact_prod_…` cobra de verdade.
5. **Desconto no 1º pagamento** (hoje nenhum plano tem; o Forge saiu da promoção e custa R$ 399,90 desde a 1ª cobrança.
   Quem assinou com o desconto segue nesta regra): depois do 1º pagamento, o servidor muda a assinatura para o mensal. No
   cartão, o Asaas só deixa mudar o valor com a tokenização de cartão ativa na conta (peça ao suporte do Asaas). Se
   não der, o log mostra `VALOR NÃO AJUSTADO` e a assinatura segue com o valor do 1º pagamento. Para conferir:
   `select id, user_id from public.billing_orders where status = 'active' and first_cents <> monthly_cents and not price_updated;`
6. **Teste:** `npm run test:db` cobre as regras (pagamento repetido, renovação, fim do período, troca de plano,
   reembolso). No sandbox, assine com um cartão de teste do Asaas e confira a conta em `/conta`.

Liberar um plano à mão (sem data de fim, não expira):
`insert into public.subscriptions (user_id, plan, status) select id, 'forge', 'active' from auth.users where email = lower('EMAIL') on conflict (user_id) do update set plan = excluded.plan, status = 'active', current_period_end = null, updated_at = now();`

## Publicação (Cloudflare Workers)

O projeto já está configurado (`wrangler.jsonc`, `open-next.config.ts`). Pelo painel, sem terminal:

1. **Workers & Pages → Create → Import a repository**, conecte o GitHub e escolha este repositório.
2. Nome do projeto: `forge` (igual ao `name` do `wrangler.jsonc`).
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
3. Depois do primeiro deploy, em **Settings → Variables and Secrets**, adicione como **Secret**
   `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`.
4. O deploy liga `forgebuild.com.br` e `www.forgebuild.com.br` ao Worker; o `www` redireciona
   para o domínio raiz. Não há endereço `*.workers.dev`.

Pelo terminal: `npx wrangler login`, `npx wrangler secret put SUPABASE_URL`,
`npx wrangler secret put SUPABASE_PUBLISHABLE_KEY` e `npm run deploy`. `npm run preview` roda o
Worker localmente.

## Identidade visual

- **Cores** em `src/app/globals.css` (`@theme`). O verde de destaque é `--color-signal: #2dff85` — troque pelo hex exato
  do Nexo ali e tudo (inclusive o canvas) acompanha.
- **Tipografia**: Archivo variável (títulos expandidos), Geist (corpo), Geist Mono (rótulos de sistema).
- **Malha de quadrados**: ver [ARCHITECTURE.md](./ARCHITECTURE.md#malha-de-quadrados).
- **Campos de formulário com um visual só** (`src/components/ui/`): `Select` (lista), `Combobox` (texto livre com
  sugestões), `DateField` (calendário em português) e `Chip` (pílula de escolha). Nada de `<select>`, `<datalist>` ou
  `<input type="date">` nativos, que cada navegador desenha de um jeito. Escolhido é sempre **verde** (Chip, opções em
  trilho com `segmentClass`, cartões `option-3d`), e só um fica aceso por vez. As listas e o calendário abrem por cima de
  tudo, inclusive dentro das janelas, sem criar rolagem dentro delas.

Detalhes de estrutura e convenções em **[ARCHITECTURE.md](./ARCHITECTURE.md)**.
