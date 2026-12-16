/**
 * "Skills" de design da IA que cria os sites: o repertório de um estúdio de verdade
 * (direção de arte, tipografia, cor, ritmo, fotografia e texto) e a lista do que deixa
 * um site com cara de feito por IA. Entram nos prompts do diretor de arte e do redator
 * (ai.ts) e, resumidas, no Agente FORGE (preparar_site).
 *
 * Módulo puro: só textos, para os testes conferirem o que vai para a IA.
 */

/** Como pensar o site antes de decidir qualquer coisa. */
export const ART_DIRECTION_SKILL = `# Skill: direção de arte
Um site profissional nasce de UMA ideia forte, não de uma lista de seções.
1. Ache o que é específico deste negócio: um material, um gesto, um cheiro, um horário, um ritual do cliente (ex.: "o vapor do espresso às 7h", "a navalha quente no fim do corte", "a mesa posta de domingo"). O conceito sai daí, nunca de adjetivos genéricos como moderno, clean, inovador ou de qualidade.
2. Escolha um mundo de referência concreto e diga qual é no conceito: revista de gastronomia, hotel-butique, ateliê de costura, barbearia dos anos 50, farmácia de manipulação, galeria de arte, feira de bairro. Todas as decisões seguintes obedecem a esse mundo.
3. Traduza o mundo em decisões visíveis: contraste de escala nos títulos, ritmo de fundos claros e escuros, quanto respiro, onde a foto domina e onde o texto domina.
4. Crie hierarquia: cada seção tem um único protagonista (uma foto, um título grande ou uma lista). Se tudo chama atenção, nada chama.
5. Assimetria com intenção: alterne foto à esquerda e à direita, blocos largos e estreitos, seções densas e seções com muito respiro.`;

/** Escolha e escala das fontes. */
export const TYPOGRAPHY_SKILL = `# Skill: tipografia
- Títulos com personalidade e texto neutro e muito legível: serifa expressiva + sem serifa limpa, ou sem serifa forte + sem serifa neutra. Nunca duas fontes de personalidade forte juntas.
- Serifas pedem sofisticação, tradição ou acolhimento (restaurante, confeitaria, advocacia, moda); sem serifa geométrica ou grotesca pede energia e precisão (academia, tecnologia, estética, oficina); arredondada só para público infantil ou muito leve.
- A fonte do título é a voz da marca; escolha a que o cliente reconheceria na fachada do negócio:
  - impacto condensada em caixa-alta (anton, bebas, oswald) = lanchonete, academia, oficina, tatuagem, esportes;
  - desenhada à mão (lobster, pacifico, dancing, yellowtail, caveat, marker) = pizzaria, açaí, doceria, café artesanal, barbearia vintage. Só em títulos curtos de até 6 palavras;
  - monumental ou fina (cinzel, italiana) = joalheria, vinhos, estética premium, noivas;
  - larga e ousada (syne, unbounded) = estúdio criativo, fotografia, eventos;
  - retrô e placa (righteous, bungee, alfaslab, abril) = sorveteria, food truck, cervejaria, confeitaria chique.
- O texto corrido é sempre uma fonte de leitura (inter, dmsans, manrope, nunito, lora): nunca use a fonte de impacto ou desenhada no texto.
- Escala de títulos (typeScale): editorial = títulos enormes e poucas palavras, contraste dramático entre título e texto (moda, gastronomia autoral, beleza premium, arte); balanced = equilíbrio para a maioria dos negócios; compact = títulos contidos quando há muita informação prática (serviços técnicos, saúde, cursos).
- Sobretítulos (eyebrows), o texto pequeno em caixa-alta acima do título, são tempero: usados em todas as seções viram muleta de site feito por IA. Prefira "some" (só onde orientam a leitura) ou "none" em sites editoriais.`;

/** Cor, contraste e ritmo de fundos. */
export const COLOR_SKILL = `# Skill: cor e contraste
- Regra 60-30-10: fundo domina, superfície acompanha, o destaque (primary) aparece pouco e por isso chama atenção (botões, preços, detalhes).
- Ritmo de fundos por seção (tone): base = fundo principal; soft = fundo alternativo suave; inverse = faixa escura (cor do texto como fundo, os textos se invertem); brand = faixa na cor de destaque. Faixas fortes (inverse e brand) criam respiração e drama: use de 1 a 3 no site todo, nunca duas seguidas, e de preferência em seções de impacto (sobre com citação, diferenciais, contato, chamada final, rodapé). Um site inteiro no mesmo fundo parece rascunho.
- Contraste mínimo AA: texto principal 4.5:1 sobre o fundo; o sistema corrige o contraste das faixas automaticamente.`;

/** Paleta própria (só no modo livre). */
export const PALETTE_SKILL = `# Skill: paleta própria
- Tire as cores de um material real do negócio (madeira, terracota, couro, aço escovado, linho cru, mármore, folhas, café torrado, papel kraft) e diga qual no conceito.
- Neutros com temperatura: fundos levemente quentes (creme, areia, osso) ou frios (névoa, gelo), nunca #ffffff e #000000 puros; o texto é um neutro escuro da mesma família.
- Um único destaque saturado; o accent é um tom de apoio próximo dos neutros.
- Evite as paletas que denunciam IA: degradê roxo-azul, roxo neon, azul corporativo genérico, verde-limão com preto sem motivo.
- Paleta escura só quando o mundo pede (bar, barbearia, tatuagem, noite, luxo): fundo quase preto com um toque de cor, texto creme, destaque metálico ou quente.`;

/** Composição e variedade de layouts. */
export const LAYOUT_SKILL = `# Skill: layout e ritmo
- Abertura (hero): immersive quando há uma cena forte para fotografar (comida, ambiente, serviço feito); split ou split-left quando o produto precisa aparecer ao lado do texto; center só para marcas tipográficas, com título curto.
- Não repita o mesmo tipo de composição em seções vizinhas: depois de cartões, use linhas ou lista; depois de foto à esquerda, foto à direita ou bloco só de texto.
- Densidade alternada (spacing): airy = muito respiro, sensação premium e calma; regular = padrão; tight = mais informação por tela (serviços práticos, cardápios longos).
- A galeria mostra trabalho real: mosaic para variedade, strip para sequência, grid para catálogo.
- Ordem com narrativa: promessa (hero) → prova sensorial (sobre ou galeria) → oferta (cardápio/serviços) → motivos (diferenciais) → ação (contato, chamada final).`;

/** Pedidos de foto que parecem de fotógrafo, não de banco de imagens. */
export const PHOTOGRAPHY_SKILL = `# Skill: direção de fotografia (descrições em inglês)
- Cada pedido descreve: assunto + cenário + materiais e texturas + luz (direção, hora do dia, dura ou suave) + enquadramento e lente (overhead flat lay, 35mm environmental, 85mm close-up, macro detail) + paleta e tratamento de cor coerentes com as cores do site.
- As 5 fotos são uma série: mesma luz, mesmo tratamento de cor e mesmos materiais, como se fossem do mesmo ensaio.
- Variedade de planos: hero = plano aberto e atmosférico com espaço negativo para o título; about = processo ou bastidor (mãos trabalhando, ferramentas, ingredientes); gallery = um close de textura, um produto em destaque e um ambiente.
- Proibido o clichê de banco de imagens: aperto de mãos, pessoas sorrindo para a câmera, notebook com gráfico, fundo branco infinito sem contexto, flat genérico. Nada de texto, letreiro, logotipo ou marca; pessoas só de costas, desfocadas ou com o rosto fora do quadro.`;

/** Texto que vende sem parecer escrito por robô. */
export const COPY_SKILL = `# Skill: texto e experiência (UX writing)
- Específico vence genérico: diga o que é, para quem e o que muda para o cliente. Prefira um detalhe concreto ("massa aberta na hora", "corte com toalha quente") a um elogio ("excelência", "qualidade").
- Título da abertura: o nome ou uma frase curta com o benefício principal; o subtítulo explica em uma frase o que a pessoa encontra e como pedir.
- Varie o tamanho das frases. Escreva como o dono falaria com um cliente no balcão.
- Botões dizem a ação exata deste negócio: "Reservar mesa", "Agendar horário", "Pedir orçamento", "Ver cardápio no WhatsApp". Nunca "Saiba mais" ou "Clique aqui".
- Cada seção responde a uma pergunta do cliente (o que é, por que aqui, o que tem, como pedir). Textos curtos, fáceis de escanear.`;

/** O que denuncia um site feito por IA (vale para o diretor e para o redator). */
export const ANTI_AI_SKILL = `# Skill: evitar a cara de site feito por IA
Visual:
- sobretítulo em caixa-alta em cima de todo título;
- todas as seções centralizadas, com o mesmo fundo e o mesmo espaçamento;
- três cartões iguais com ícone em todas as seções;
- o mesmo botão repetido em toda seção e na mesma tela (um botão principal por tela basta; o contato já lista WhatsApp e telefone);
- degradê roxo-azul, brilho neon e sombras exageradas;
- fotos de banco de imagens sem relação com o negócio.
Texto (não use estas fórmulas):
- "Bem-vindo(a) ao/à...", "Descubra...", "Venha conhecer...", "Experiência única", "Transforme", "Eleve", "Muito mais que...", "Seu/sua X dos sonhos", "Feito com amor/paixão", "Qualidade e excelência", "O melhor da cidade", "Momentos inesquecíveis";
- trios de adjetivos ("moderno, elegante e sofisticado"), pontos de exclamação, emojis, travessões em excesso e perguntas retóricas no título;
- promessas vagas que serviriam para qualquer negócio.`;

/** Tudo o que o diretor de arte recebe. Paleta própria só no modo livre. */
export function directorSkills(free: boolean): string {
  return [ART_DIRECTION_SKILL, TYPOGRAPHY_SKILL, COLOR_SKILL, ...(free ? [PALETTE_SKILL] : []), LAYOUT_SKILL, PHOTOGRAPHY_SKILL, ANTI_AI_SKILL].join("\n\n");
}

/** O que o redator recebe. */
export function writerSkills(): string {
  return [COPY_SKILL, ANTI_AI_SKILL].join("\n\n");
}

/** Resumo para o Agente FORGE escrever as notas do preparar_site como um diretor de arte. */
export const AGENT_DESIGN_GUIDE = `Ao preparar um site, pense como diretor de arte e escreva nas notas uma direção curta e específica (até 300 caracteres), juntando o que a pessoa pediu com o que você sugere:
- um mundo de referência concreto (ex.: "clima de cantina de família", "barbearia clássica dos anos 50", "ateliê de linho cru") em vez de "moderno e clean";
- um material ou cor do próprio negócio para guiar a paleta (madeira, terracota, couro, mármore);
- a ação principal do site (reservar, agendar, pedir orçamento) e o que destacar;
- o que evitar, se fizer sentido (ex.: "sem cara de template", "nada de roxo").
Nunca coloque telefone, endereço ou outros dados pessoais nas notas.`;
