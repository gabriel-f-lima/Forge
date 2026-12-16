/**
 * Sites de exemplo da página inicial: montados pelo mesmo motor dos sites dos clientes
 * (composeSite + SiteView). Negócios fictícios, textos escritos para a vitrine.
 */
import type { Business, FontId, SectionType, SiteDoc } from "@/features/sites/doc";
import { composeSite, defaultPlan, PALETTES, type SiteContent, type SitePlan } from "@/features/sites/templates";

interface Showcase {
  id: string;
  name: string;
  niche: string;
  label: string;
  palette: keyof typeof PALETTES;
  fontHeading: FontId;
  fontBody: FontId;
  buttons?: SitePlan["buttons"];
  radius?: SitePlan["radius"];
  sections: [SectionType, string][];
  content: Omit<SiteContent, "images" | "alts" | "gallery" | "footer"> & { footer?: string; gallery?: SiteContent["gallery"] };
  business: Partial<Business>;
  /** Fotos geradas para a vitrine (public/landing/sites/<id>-...). A abertura sempre tem. */
  photos?: { about?: boolean; gallery?: boolean };
}

/** Onde ficam as fotos dos exemplos (geradas com o mesmo modelo de imagens do site). */
export const SHOWCASE_IMAGES = "/landing/sites/";

const SHOWCASE: Showcase[] = [
  {
    id: "pizzaria",
    name: "Lume Pizzaria",
    niche: "pizzarias",
    label: "Pizzaria",
    palette: "terra",
    fontHeading: "lobster",
    fontBody: "dmsans",
    buttons: "offset",
    sections: [["hero", "immersive"], ["features", "lines"], ["about", "overlap"], ["menu", "list"], ["gallery", "mosaic"], ["contact", "split"], ["cta", "band"], ["footer", "columns"]],
    content: {
      hero: { eyebrow: "Pizza napolitana · Forno a lenha", title: "Massa de 48 horas, forno a 450 °C", subtitle: "Fermentação natural, ingredientes italianos e borda que estala. Reserve sua mesa ou peça para levar.", button: "Reservar mesa" },
      features: { eyebrow: "O que nos move", title: "Feita com tempo", items: [{ title: "Fermentação de 48 h", text: "Massa leve, aerada e fácil de digerir." }, { title: "Forno a lenha", text: "Noventa segundos a 450 °C." }, { title: "Ingredientes italianos", text: "Tomate San Marzano e fior di latte." }] },
      menu: { eyebrow: "Cardápio", title: "As da casa", subtitle: "Massa e molho feitos aqui.", items: [{ name: "Margherita", description: "San Marzano, fior di latte e manjericão." }, { name: "Diavola", description: "Salame picante e mel de pimenta." }, { name: "Funghi e trufa", description: "Cogumelos frescos e azeite trufado." }, { name: "Tiramisù da casa", description: "Mascarpone e café coado na hora." }] },
      about: { eyebrow: "Lume", title: "Simples como em Nápoles. Com o tempo que a massa pede.", text: "A massa descansa 48 horas antes de ir ao forno a lenha. O resto é tomate San Marzano, fior di latte e manjericão colhido no dia." },
      contact: { eyebrow: "Visite", title: "Ter a dom, das 18h às 23h", text: "Reservas pelo WhatsApp até às 18h.", button: "Reservar pelo WhatsApp" },
      gallery: { eyebrow: "Galeria", title: "Da massa à mesa", subtitle: "" },
      cta: { title: "Mesa para hoje?", text: "Reserve em um minuto pelo WhatsApp.", button: "Reservar mesa" },
    },
    photos: { about: true, gallery: true },
    business: { address: "Rua dos Pinheiros, 410", hours: "Ter a dom, 18h às 23h" },
  },
  {
    id: "barbearia",
    name: "Ofício Barbearia",
    niche: "barbearias",
    label: "Barbearia",
    palette: "grafite",
    fontHeading: "dmserif",
    fontBody: "manrope",
    buttons: "block",
    radius: "none",
    sections: [["hero", "immersive"], ["menu", "cards"], ["about", "split-right"], ["gallery", "strip"], ["features", "lines"], ["contact", "center"], ["cta", "card"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Corte · Barba · Toalha quente", title: "Corte clássico, hora marcada.", subtitle: "Agende pelo WhatsApp e seja atendido no horário, com café, conversa boa e acabamento na navalha.", button: "Agendar horário" },
      features: { eyebrow: "A experiência", title: "Detalhe que se nota", items: [{ title: "Hora marcada", text: "Sem fila e sem correria." }, { title: "Navalha e toalha quente", text: "Barba feita do jeito clássico." }, { title: "Café e cerveja artesanal", text: "Para esperar com calma." }] },
      menu: { eyebrow: "Serviços", title: "Escolha o seu", subtitle: "Valores no balcão.", items: [{ name: "Corte masculino", description: "Tesoura ou máquina, com lavagem." }, { name: "Barba completa", description: "Toalha quente e navalha." }, { name: "Corte + barba", description: "O combo mais pedido." }] },
      about: { eyebrow: "Ofício", title: "Tradição de barbearia, atendimento de hoje.", text: "Navalha, toalha quente e tempo para conversar. Cada corte é feito com hora marcada, sem pressa e com acabamento à mão." },
      contact: { eyebrow: "Agenda", title: "Ter a sáb, das 9h às 20h", text: "Rua Treze de Maio, 210", button: "Agendar pelo WhatsApp" },
      gallery: { eyebrow: "Por dentro", title: "O ofício em detalhes", subtitle: "" },
      cta: { title: "Garanta o seu horário", text: "Os sábados lotam rápido.", button: "Agendar agora" },
    },
    photos: { about: true, gallery: true },
    business: { address: "Rua Treze de Maio, 210", hours: "Ter a sáb, 9h às 20h" },
  },
  {
    id: "confeitaria",
    name: "Maison Clara",
    niche: "confeitarias",
    label: "Confeitaria",
    palette: "rosa",
    fontHeading: "dancing",
    fontBody: "manrope",
    buttons: "line",
    radius: "lg",
    sections: [["hero", "cover"], ["features", "cards"], ["about", "overlap"], ["menu", "list"], ["gallery", "grid"], ["contact", "card"], ["cta", "card"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Confeitaria autoral · Sob encomenda", title: "Bolos autorais para celebrar o que importa", subtitle: "Receitas próprias, ingredientes selecionados e decoração pensada para a sua festa. Encomendas com 3 dias de antecedência.", button: "Encomendar bolo" },
      features: { eyebrow: "Do forno para você", title: "Feito para o seu dia", items: [{ title: "Receitas autorais", text: "Massas e recheios criados aqui." }, { title: "Decoração exclusiva", text: "Desenhada a partir da sua ideia." }, { title: "Entrega agendada", text: "Chega na hora certa da festa." }] },
      menu: { eyebrow: "Sabores", title: "Os mais pedidos", subtitle: "Preço por quilo.", items: [{ name: "Pistache e frutas vermelhas", description: "Creme de pistache e geleia da casa." }, { name: "Chocolate 70%", description: "Ganache meio amargo e flor de sal." }, { name: "Baunilha e doce de leite", description: "Fava de baunilha de Madagascar." }, { name: "Doces finos", description: "Bombons e brigadeiros a partir de 50 un." }] },
      about: { eyebrow: "Maison Clara", title: "Cada bolo começa com uma conversa.", text: "Entendemos a festa, o gosto de quem vai comemorar e criamos um bolo que é só seu, do recheio à decoração." },
      contact: { eyebrow: "Encomendas", title: "Fale com a confeiteira", text: "Atendimento de terça a sábado.", button: "Chamar no WhatsApp" },
      gallery: { eyebrow: "Vitrine", title: "Feitos à mão, todos os dias", subtitle: "" },
      cta: { title: "Tem festa chegando?", text: "Garanta a data do seu bolo.", button: "Encomendar" },
    },
    photos: { about: true, gallery: true },
    business: { address: "Rua das Acácias, 77", hours: "Ter a sáb, 9h às 18h" },
  },
  {
    id: "estetica",
    name: "Linha Pura Estética",
    niche: "estetica",
    label: "Clínica de estética",
    palette: "lavanda",
    fontHeading: "cormorant",
    fontBody: "inter",
    buttons: "line",
    radius: "lg",
    sections: [["hero", "immersive"], ["menu", "center"], ["about", "split"], ["gallery", "strip"], ["features", "cards"], ["contact", "card"], ["cta", "card"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Estética facial e corporal", title: "Cuidado que aparece no espelho", subtitle: "Protocolos personalizados, avaliação gratuita e acompanhamento a cada sessão.", button: "Agendar avaliação" },
      features: { eyebrow: "Como cuidamos", title: "Do diagnóstico ao resultado", items: [{ title: "Avaliação gratuita", text: "Entendemos sua pele antes de tudo." }, { title: "Protocolo seu", text: "Nada de pacote igual para todo mundo." }, { title: "Retorno incluso", text: "Acompanhamos cada etapa." }] },
      menu: { eyebrow: "Tratamentos", title: "Mais procurados", subtitle: "", items: [{ name: "Limpeza de pele profunda", description: "Extração, máscara e hidratação." }, { name: "Drenagem linfática", description: "Pacotes de 5 ou 10 sessões." }, { name: "Peeling de diamante", description: "Renovação e viço." }] },
      about: { eyebrow: "Linha Pura", title: "Beleza com calma, técnica e escuta.", text: "Antes de qualquer procedimento, uma avaliação completa da sua pele. Depois, um protocolo pensado para você e acompanhamento a cada sessão." },
      contact: { eyebrow: "Agende", title: "Seg a sex, das 9h às 19h", text: "Avenida Brasil, 1500, sala 12", button: "Falar no WhatsApp" },
      gallery: { eyebrow: "O espaço", title: "Um lugar para desacelerar", subtitle: "" },
      cta: { title: "Sua primeira avaliação é por nossa conta", text: "Agende e conheça o espaço.", button: "Quero agendar" },
    },
    photos: { about: true, gallery: true },
    business: { address: "Avenida Brasil, 1500, sala 12", hours: "Seg a sex, 9h às 19h" },
  },
  {
    id: "pet",
    name: "Bigode Pet Spa",
    niche: "pet",
    label: "Pet shop",
    palette: "oceano",
    fontHeading: "fredoka",
    fontBody: "nunito",
    buttons: "offset",
    radius: "md",
    sections: [["hero", "immersive"], ["features", "cards"], ["about", "split"], ["menu", "cards"], ["gallery", "grid"], ["contact", "split"], ["cta", "band"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Banho, tosa e boutique", title: "Banho e tosa com leva e traz no seu bairro", subtitle: "Agende pelo WhatsApp. Buscamos seu pet, cuidamos com calma e devolvemos cheiroso.", button: "Agendar banho" },
      features: { eyebrow: "Por que o Bigode", title: "Cuidado em cada detalhe", items: [{ title: "Leva e traz", text: "Busca e entrega no bairro." }, { title: "Produtos suaves", text: "Shampoo hipoalergênico." }, { title: "Fotos no WhatsApp", text: "Você acompanha o banho." }] },
      menu: { eyebrow: "Serviços", title: "Para cães e gatos", subtitle: "Valores por porte.", items: [{ name: "Banho completo", description: "Hidratação, secagem e perfume." }, { name: "Banho e tosa", description: "Tosa higiênica ou na tesoura." }, { name: "Rações e petiscos", description: "Entrega no mesmo dia." }] },
      about: { eyebrow: "Bigode Pet Spa", title: "Tratamos seu pet como se fosse nosso.", text: "Ambiente calmo, produtos suaves e profissionais que entendem de bicho. Você recebe fotos pelo WhatsApp durante o banho." },
      contact: { eyebrow: "Visite", title: "Rua Jacarandá, 32", text: "Seg a sáb, das 8h às 18h.", button: "Chamar no WhatsApp" },
      gallery: { eyebrow: "No dia a dia", title: "Banho tomado, rabo abanando", subtitle: "" },
      cta: { title: "Hora do banho?", text: "Agende em 1 minuto.", button: "Agendar" },
    },
    photos: { about: true, gallery: true },
    business: { address: "Rua Jacarandá, 32", hours: "Seg a sáb, 8h às 18h" },
  },
  {
    id: "flores",
    name: "Ramalhete Ateliê Floral",
    niche: "flores",
    label: "Floricultura",
    palette: "menta",
    fontHeading: "fraunces",
    fontBody: "dmsans",
    buttons: "offset",
    radius: "md",
    sections: [["hero", "immersive"], ["gallery", "mosaic"], ["features", "cards"], ["menu", "list"], ["about", "split-right"], ["contact", "split"], ["cta", "band"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Arranjos de autor · Entrega no mesmo dia", title: "Flores da estação, arranjadas à mão", subtitle: "Buquês e arranjos montados na hora, com cartão escrito à mão e entrega em toda a cidade.", button: "Encomendar flores" },
      features: { eyebrow: "Ramalhete", title: "Frescas de verdade", items: [{ title: "Colhidas na semana", text: "Direto do produtor." }, { title: "Cartão escrito à mão", text: "Sua mensagem com carinho." }, { title: "Entrega em 3 horas", text: "Pedidos até às 15h." }] },
      menu: { eyebrow: "Buquês", title: "Para cada momento", subtitle: "", items: [{ name: "Buquê de rosas", description: "Doze rosas com folhagens." }, { name: "Arranjo do campo", description: "Flores da estação em caixa." }, { name: "Orquídea em vaso", description: "Dura semanas em casa." }] },
      about: { eyebrow: "Desde 2009", title: "Arranjos feitos para emocionar.", text: "Escolhemos as flores toda manhã direto com produtores da região e montamos cada buquê na hora do pedido, com cartão escrito à mão." },
      contact: { eyebrow: "Loja", title: "Rua das Palmeiras, 15", text: "Seg a sáb, das 8h às 19h.", button: "Pedir pelo WhatsApp" },
      gallery: { eyebrow: "Arranjos", title: "Para cada momento", subtitle: "" },
      cta: { title: "Surpreenda alguém hoje", text: "Encomende até às 15h e entregamos hoje.", button: "Encomendar" },
    },
    photos: { about: true, gallery: true },
    business: { address: "Rua das Palmeiras, 15", hours: "Seg a sáb, 8h às 19h" },
  },
  {
    id: "cafe",
    name: "Grão Nobre Cafés Especiais",
    niche: "cafeterias",
    label: "Cafeteria",
    palette: "creme",
    fontHeading: "fraunces",
    fontBody: "inter",
    buttons: "block",
    sections: [["hero", "cover"], ["features", "lines"], ["about", "overlap"], ["menu", "list"], ["gallery", "mosaic"], ["contact", "split"], ["cta", "band"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Cafés especiais · Torra própria", title: "O café da manhã que faz o dia render", subtitle: "Grãos torrados aqui, pão de fermentação natural e um cantinho tranquilo para trabalhar.", button: "Ver cardápio" },
      features: { eyebrow: "Grão Nobre", title: "Do grão à xícara", items: [{ title: "Torra própria", text: "Toda semana, em pequenos lotes." }, { title: "Pães da casa", text: "Fermentação natural de 24 h." }, { title: "Wi-Fi e tomada", text: "Fique o tempo que quiser." }] },
      menu: { eyebrow: "Cardápio", title: "Para começar bem", subtitle: "", items: [{ name: "Espresso da casa", description: "Notas de chocolate e caramelo." }, { name: "Cappuccino cremoso", description: "Leite vaporizado na hora." }, { name: "Pão na chapa", description: "Fermentação natural e manteiga." }, { name: "Bolo do dia", description: "Pergunte o sabor no balcão." }] },
      about: { eyebrow: "Nossa casa", title: "Café bem feito, sem pressa.", text: "Torramos em pequenos lotes toda semana e moemos na hora de passar. O pão vem do nosso forno, com fermentação natural." },
      contact: { eyebrow: "Visite", title: "Rua XV de Novembro, 300", text: "Todos os dias, das 7h às 19h.", button: "Chamar no WhatsApp" },
      gallery: { eyebrow: "Por aqui", title: "Coado na hora, com calma", subtitle: "" },
      cta: { title: "Passa aqui amanhã?", text: "O primeiro espresso é por nossa conta.", button: "Como chegar" },
    },
    photos: { about: true, gallery: true },
    business: { address: "Rua XV de Novembro, 300", hours: "Todos os dias, 7h às 19h" },
  },
  {
    id: "foto",
    name: "Estúdio Âmbar",
    niche: "fotografia",
    label: "Fotografia",
    palette: "noite",
    fontHeading: "syne",
    fontBody: "inter",
    buttons: "line",
    radius: "sm",
    sections: [["hero", "immersive"], ["gallery", "strip"], ["features", "lines"], ["menu", "cards"], ["about", "split"], ["contact", "center"], ["cta", "band"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Casamentos · Ensaios · Eventos", title: "Momentos que você vai querer rever para sempre", subtitle: "Fotografia leve e espontânea. Peça seu orçamento e receba as datas disponíveis.", button: "Pedir orçamento" },
      features: { eyebrow: "Como trabalhamos", title: "Sem poses forçadas", items: [{ title: "Reunião antes", text: "Conhecemos a história de vocês." }, { title: "Galeria online", text: "Fotos tratadas em até 30 dias." }, { title: "Álbum impresso", text: "Para guardar de verdade." }] },
      menu: { eyebrow: "Pacotes", title: "Escolha o seu", subtitle: "", items: [{ name: "Ensaio externo", description: "2 horas, 60 fotos tratadas." }, { name: "Casamento", description: "Cerimônia e festa completas." }, { name: "Aniversário infantil", description: "Cobertura de 4 horas." }] },
      about: { eyebrow: "Âmbar", title: "Luz natural, gente de verdade.", text: "Fotografamos sem roteiro rígido: a gente conversa antes, entende a história de vocês e no dia só acompanha, procurando a melhor luz." },
      contact: { eyebrow: "Agenda 2027", title: "Datas abertas para o ano que vem", text: "Atendemos toda a região.", button: "Consultar datas" },
      gallery: { eyebrow: "Portfólio", title: "Histórias de verdade", subtitle: "" },
      cta: { title: "Vamos marcar o seu ensaio?", text: "Respondemos no mesmo dia.", button: "Pedir orçamento" },
    },
    photos: { about: true, gallery: true },
    business: { hours: "Atendimento com hora marcada" },
  },
  {
    id: "burger",
    name: "Fumaça Burger Bar",
    niche: "hamburguerias",
    label: "Hamburgueria",
    palette: "brasa",
    fontHeading: "anton",
    fontBody: "inter",
    buttons: "block",
    radius: "sm",
    sections: [["hero", "immersive"], ["menu", "list"], ["about", "split-right"], ["gallery", "mosaic"], ["features", "cards"], ["contact", "center"], ["cta", "band"], ["footer", "columns"]],
    content: {
      hero: { eyebrow: "Smash burger · Chapa quente · Chope gelado", title: "Smash na chapa, queijo escorrendo", subtitle: "Blend da casa moído todo dia, pão brioche selado na manteiga e batata cortada à mão. Peça pelo WhatsApp ou venha para o balcão.", button: "Pedir agora" },
      features: { eyebrow: "Do nosso jeito", title: "Sem atalho, só chapa", items: [{ title: "Blend moído no dia", text: "Acém e costela, 120 g por disco." }, { title: "Pão brioche da casa", text: "Selado na manteiga na hora." }, { title: "Entrega em 35 min", text: "No bairro, pelo WhatsApp." }] },
      menu: { eyebrow: "Cardápio", title: "Os que mais saem", subtitle: "Todos com batata da casa.", items: [{ name: "Smash duplo", description: "Dois discos, cheddar inglês e cebola na chapa." }, { name: "Fumaça BBQ", description: "Bacon crocante, cebola caramelizada e barbecue defumado." }, { name: "Clássico salada", description: "Alface, tomate, picles e maionese de alho." }, { name: "Batata rústica", description: "Cortada à mão, com maionese defumada." }] },
      about: { eyebrow: "Fumaça", title: "Nasceu num food truck. Cresceu no boca a boca.", text: "Começamos com uma chapa e uma fila na calçada. Hoje temos balcão, chope de cervejaria local e o mesmo cuidado: carne moída no dia e disco prensado na hora." },
      contact: { eyebrow: "Balcão aberto", title: "Ter a dom, das 18h à meia-noite", text: "Rua Augusta, 1180", button: "Pedir pelo WhatsApp" },
      gallery: { eyebrow: "Direto da chapa", title: "Fome de quê?", subtitle: "" },
      cta: { title: "Bateu a fome?", text: "Peça pelo WhatsApp e acompanhe a entrega.", button: "Pedir agora" },
    },
    photos: { about: true, gallery: true },
    business: { address: "Rua Augusta, 1180", hours: "Ter a dom, 18h às 0h" },
  },
  {
    id: "salao",
    name: "Margot Cabelo & Beleza",
    niche: "saloes",
    label: "Salão de beleza",
    palette: "rosa",
    fontHeading: "playfair",
    fontBody: "manrope",
    buttons: "offset",
    radius: "lg",
    sections: [["hero", "immersive"], ["features", "cards"], ["menu", "center"], ["about", "split-right"], ["contact", "card"], ["cta", "card"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Corte · Cor · Tratamentos", title: "O cabelo que você imaginou, feito com calma", subtitle: "Consultoria antes de cada serviço, produtos profissionais e horário marcado pelo WhatsApp.", button: "Agendar horário" },
      features: { eyebrow: "No Margot", title: "Cada detalhe pensado em você", items: [{ title: "Consultoria antes", text: "Conversamos sobre o que combina com você." }, { title: "Coloração sem amônia", text: "Cor bonita e fio saudável." }, { title: "Café e espumante", text: "Para relaxar enquanto cuida." }] },
      menu: { eyebrow: "Serviços", title: "Os mais agendados", subtitle: "Valores após a avaliação.", items: [{ name: "Corte e escova", description: "Lavagem, corte e finalização." }, { name: "Mechas e luzes", description: "Técnicas de iluminação sob medida." }, { name: "Hidratação profunda", description: "Reconstrução e brilho em uma sessão." }, { name: "Penteados", description: "Para festas, formaturas e noivas." }] },
      about: { eyebrow: "Margot", title: "Um salão leve, para sair se sentindo você.", text: "Atendemos com hora marcada e sem pressa. Antes de pegar a tesoura, a gente escuta: rotina, estilo e o tempo que você quer gastar arrumando o cabelo." },
      contact: { eyebrow: "Agende", title: "Ter a sáb, das 9h às 20h", text: "Alameda Santos, 455", button: "Agendar pelo WhatsApp" },
      cta: { title: "Que tal mudar?", text: "Agende sua consultoria, ela é por nossa conta.", button: "Agendar" },
    },
    photos: { about: true },
    business: { address: "Alameda Santos, 455", hours: "Ter a sáb, 9h às 20h" },
  },
];

export interface ShowcaseSite {
  id: string;
  /** Nicho (o mesmo id da prospecção: "pizzarias", "barbearias"...). */
  niche: string;
  name: string;
  label: string;
  slug: string;
  doc: SiteDoc;
}

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Exemplos com animações marcantes (os outros, suaves): a página do exemplo mostra o recurso do Builder e do Forge. */
const LIVELY = new Set(["burger", "foto", "barbearia", "pizzaria", "pet"]);

function build(s: Showcase): ShowcaseSite {
  const base = defaultPlan(s.niche);
  const plan: SitePlan = {
    ...base,
    palette: s.palette,
    colors: PALETTES[s.palette].colors,
    fontHeading: s.fontHeading,
    fontBody: s.fontBody,
    buttons: s.buttons ?? base.buttons,
    radius: s.radius ?? base.radius,
    sections: s.sections.map(([type, layout]) => ({ type, layout })),
    motion: LIVELY.has(s.id) ? "lively" : "soft",
  };
  const content: SiteContent = {
    ...s.content,
    gallery: s.content.gallery ?? { eyebrow: "", title: "", subtitle: "" },
    footer: { tagline: s.content.footer ?? "Feito com a FORGE." },
    images: { hero: "foto", about: "foto", gallery: s.photos?.gallery ? ["foto", "foto", "foto"] : [] },
    alts: { hero: s.name, about: s.name, gallery: s.photos?.gallery ? [s.name, s.name, s.name] : [] },
  };
  const business: Business = { name: s.name, phone: "", whatsapp: "(11) 90000-0000", email: "", address: "", instagram: "", hours: "", confirmed: true, ...s.business };
  const doc = composeSite({ name: s.name, plan, content, business });
  // fotos da vitrine: abertura, sobre e galeria (na ordem)
  for (const section of doc.sections) {
    let k = 0;
    for (const n of section.nodes.flatMap((x) => (x.kind === "group" ? x.children : [x]))) {
      if (n.kind !== "image") continue;
      if (section.type === "hero") {
        // 1º quadro do vídeo (16:9) + o vídeo da abertura que anda com a rolagem
        n.src = `${s.id}-hero.webp`;
        n.video = { poster: `${s.id}-hero.webp`, mp4: `${s.id}-hero.mp4`, webm: `${s.id}-hero.webm` };
      }
      else if (section.type === "about" && s.photos?.about) n.src = `${s.id}-sobre.webp`;
      else if (section.type === "gallery" && s.photos?.gallery && k < 3) n.src = `${s.id}-galeria-${++k}.webp`;
    }
  }
  return { id: s.id, niche: s.niche, name: s.name, label: s.label, slug: slug(s.name), doc };
}

/**
 * Ordem da vitrine: os exemplos mais fortes primeiro (foto grande e título marcante). A galeria mostra
 * os 5 primeiros na faixa de cima e os outros 5 na de baixo, então cada faixa começa por um dos melhores.
 */
const ORDER = ["burger", "foto", "confeitaria", "barbearia", "pet", "pizzaria", "flores", "cafe", "salao", "estetica"];

export const showcaseSites: ShowcaseSite[] = SHOWCASE.map(build).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
/** A abertura da página continua com a pizzaria. */
export const heroSite = showcaseSites.find((s) => s.id === "pizzaria")!;

/** Só as primeiras seções (miniaturas: menos HTML na página). */
export const topOf = (doc: SiteDoc, sections = 2): SiteDoc => ({ ...doc, sections: doc.sections.slice(0, sections) });
