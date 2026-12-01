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
  content: Omit<SiteContent, "images" | "alts" | "gallery" | "footer"> & { footer?: string };
  business: Partial<Business>;
}

const SECTIONS: [SectionType, string][] = [
  ["hero", "center"],
  ["features", "cards"],
  ["menu", "list"],
  ["about", "quote"],
  ["contact", "split"],
  ["cta", "band"],
  ["footer", "simple"],
];

const SHOWCASE: Showcase[] = [
  {
    id: "pastel",
    name: "Pastel do Zé",
    niche: "restaurantes",
    label: "Pastelaria",
    palette: "citrico",
    fontHeading: "bricolage",
    fontBody: "dmsans",
    buttons: "pill",
    sections: SECTIONS,
    content: {
      hero: { eyebrow: "Desde 1998 no Centro", title: "O pastel mais crocante do bairro", subtitle: "Massa feita todo dia, recheio generoso e caldo de cana gelado. Peça pelo WhatsApp e retire em 15 minutos.", button: "Pedir pelo WhatsApp" },
      features: { eyebrow: "Por que o Zé", title: "Feito na hora, do jeito certo", items: [{ title: "Massa artesanal", text: "Aberta toda manhã, fina e sequinha." }, { title: "Recheio de verdade", text: "Carne, queijo e palmito sem economia." }, { title: "Pronto em 15 min", text: "Peça antes e é só passar para buscar." }] },
      menu: { eyebrow: "Cardápio", title: "Os mais pedidos", subtitle: "Preços de balcão.", items: [{ name: "Pastel de carne", description: "Carne moída temperada e azeitona." }, { name: "Queijo com tomate", description: "Mussarela, tomate e orégano." }, { name: "Palmito cremoso", description: "Palmito com requeijão da casa." }, { name: "Caldo de cana 500 ml", description: "Moído na hora, com limão." }] },
      about: { eyebrow: "Nossa história", title: "Três gerações fritando o mesmo pastel", text: "A receita é a da Dona Cida. O resto é capricho." },
      contact: { eyebrow: "Visite", title: "Estamos na Praça Central", text: "Seg a sáb, das 10h às 20h. Domingo até às 15h.", button: "Chamar no WhatsApp" },
      cta: { title: "Bateu a fome?", text: "Mande seu pedido pelo WhatsApp e retire quentinho.", button: "Fazer pedido" },
    },
    business: { address: "Praça Central, 48", hours: "Seg a sáb, 10h às 20h" },
  },
  {
    id: "barbearia",
    name: "Navalha Barbearia",
    niche: "barbearias",
    label: "Barbearia",
    palette: "grafite",
    fontHeading: "dmserif",
    fontBody: "manrope",
    buttons: "square",
    radius: "none",
    sections: [["hero", "center"], ["menu", "cards"], ["features", "lines"], ["about", "quote"], ["contact", "center"], ["cta", "card"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Corte · Barba · Toalha quente", title: "Seu horário, sem espera.", subtitle: "Agende pelo WhatsApp e seja atendido na hora marcada, com café e conversa boa.", button: "Agendar horário" },
      features: { eyebrow: "A experiência", title: "Detalhe que se nota", items: [{ title: "Hora marcada", text: "Sem fila e sem correria." }, { title: "Navalha e toalha quente", text: "Barba feita do jeito clássico." }, { title: "Café e cerveja", text: "Para esperar com calma." }] },
      menu: { eyebrow: "Serviços", title: "Escolha o seu", subtitle: "Valores no balcão.", items: [{ name: "Corte masculino", description: "Tesoura ou máquina, com lavagem." }, { name: "Barba completa", description: "Toalha quente e navalha." }, { name: "Corte + barba", description: "O combo mais pedido." }] },
      about: { eyebrow: "Navalha", title: "Barbearia de bairro, padrão de capital.", text: "" },
      contact: { eyebrow: "Agenda", title: "Ter a sáb, das 9h às 20h", text: "Rua Treze de Maio, 210", button: "Agendar pelo WhatsApp" },
      cta: { title: "Garanta o seu horário", text: "Os sábados lotam rápido.", button: "Agendar agora" },
    },
    business: { address: "Rua Treze de Maio, 210", hours: "Ter a sáb, 9h às 20h" },
  },
  {
    id: "doces",
    name: "Doce Encanto",
    niche: "confeitarias",
    label: "Confeitaria",
    palette: "rosa",
    fontHeading: "playfair",
    fontBody: "manrope",
    buttons: "pill",
    radius: "lg",
    sections: SECTIONS,
    content: {
      hero: { eyebrow: "Bolos sob encomenda", title: "Bolos que viram a melhor parte da festa", subtitle: "Encomende com 3 dias de antecedência. Massa fofinha, recheio de verdade e decoração do seu jeito.", button: "Encomendar bolo" },
      features: { eyebrow: "Do forno para você", title: "Feito para o seu dia", items: [{ title: "Receitas da casa", text: "Massa e recheios feitos aqui." }, { title: "Decoração exclusiva", text: "Montada a partir da sua ideia." }, { title: "Entrega agendada", text: "Chega na hora certa da festa." }] },
      menu: { eyebrow: "Sabores", title: "Os queridinhos", subtitle: "Preço por quilo.", items: [{ name: "Ninho com morango", description: "Creme de leite Ninho e morango fresco." }, { name: "Chocolate belga", description: "Ganache meio amargo." }, { name: "Red velvet", description: "Cream cheese e frutas vermelhas." }, { name: "Doces finos", description: "Brigadeiros gourmet a partir de 50 un." }] },
      about: { eyebrow: "Doce Encanto", title: "Cada bolo começa com uma conversa.", text: "" },
      contact: { eyebrow: "Encomendas", title: "Fale com a confeiteira", text: "Atendimento de terça a sábado.", button: "Chamar no WhatsApp" },
      cta: { title: "Tem festa chegando?", text: "Garanta a data do seu bolo.", button: "Encomendar" },
    },
    business: { address: "Rua das Acácias, 77", hours: "Ter a sáb, 9h às 18h" },
  },
  {
    id: "estetica",
    name: "Lumi Estética",
    niche: "estetica",
    label: "Clínica de estética",
    palette: "lavanda",
    fontHeading: "cormorant",
    fontBody: "inter",
    buttons: "pill",
    radius: "lg",
    sections: [["hero", "center"], ["menu", "center"], ["features", "cards"], ["about", "quote"], ["contact", "card"], ["cta", "card"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Estética facial e corporal", title: "Cuidado que aparece no espelho", subtitle: "Protocolos personalizados, avaliação gratuita e acompanhamento a cada sessão.", button: "Agendar avaliação" },
      features: { eyebrow: "Como cuidamos", title: "Do diagnóstico ao resultado", items: [{ title: "Avaliação gratuita", text: "Entendemos sua pele antes de tudo." }, { title: "Protocolo seu", text: "Nada de pacote igual para todo mundo." }, { title: "Retorno incluso", text: "Acompanhamos cada etapa." }] },
      menu: { eyebrow: "Tratamentos", title: "Mais procurados", subtitle: "", items: [{ name: "Limpeza de pele profunda", description: "Extração, máscara e hidratação." }, { name: "Drenagem linfática", description: "Pacotes de 5 ou 10 sessões." }, { name: "Peeling de diamante", description: "Renovação e viço." }] },
      about: { eyebrow: "Lumi", title: "Beleza com calma, técnica e escuta.", text: "" },
      contact: { eyebrow: "Agende", title: "Seg a sex, das 9h às 19h", text: "Avenida Brasil, 1500, sala 12", button: "Falar no WhatsApp" },
      cta: { title: "Sua primeira avaliação é por nossa conta", text: "Agende e conheça o espaço.", button: "Quero agendar" },
    },
    business: { address: "Avenida Brasil, 1500, sala 12", hours: "Seg a sex, 9h às 19h" },
  },
  {
    id: "pet",
    name: "Pet Feliz",
    niche: "pet",
    label: "Pet shop",
    palette: "oceano",
    fontHeading: "bricolage",
    fontBody: "nunito",
    buttons: "rounded",
    radius: "md",
    sections: SECTIONS,
    content: {
      hero: { eyebrow: "Banho, tosa e rações", title: "Seu pet limpinho e feliz, com busca em casa", subtitle: "Agende o banho pelo WhatsApp. Buscamos e levamos de volta no seu bairro.", button: "Agendar banho" },
      features: { eyebrow: "Por que a Pet Feliz", title: "Carinho em cada detalhe", items: [{ title: "Leva e traz", text: "Busca e entrega no bairro." }, { title: "Produtos suaves", text: "Shampoo hipoalergênico." }, { title: "Fotos no WhatsApp", text: "Você acompanha o banho." }] },
      menu: { eyebrow: "Serviços", title: "Para cães e gatos", subtitle: "Valores por porte.", items: [{ name: "Banho completo", description: "Hidratação, secagem e perfume." }, { name: "Banho e tosa", description: "Tosa higiênica ou na tesoura." }, { name: "Rações e petiscos", description: "Entrega no mesmo dia." }] },
      about: { eyebrow: "Pet Feliz", title: "Tratamos seu pet como se fosse nosso.", text: "" },
      contact: { eyebrow: "Visite", title: "Rua Jacarandá, 32", text: "Seg a sáb, das 8h às 18h.", button: "Chamar no WhatsApp" },
      cta: { title: "Hora do banho?", text: "Agende em 1 minuto.", button: "Agendar" },
    },
    business: { address: "Rua Jacarandá, 32", hours: "Seg a sáb, 8h às 18h" },
  },
  {
    id: "flores",
    name: "Flor de Lis",
    niche: "flores",
    label: "Floricultura",
    palette: "menta",
    fontHeading: "fraunces",
    fontBody: "dmsans",
    buttons: "pill",
    radius: "md",
    sections: SECTIONS,
    content: {
      hero: { eyebrow: "Entrega no mesmo dia", title: "Flores que dizem o que você sente", subtitle: "Buquês e arranjos montados na hora, com entrega em toda a cidade.", button: "Encomendar flores" },
      features: { eyebrow: "Flor de Lis", title: "Frescas de verdade", items: [{ title: "Colhidas na semana", text: "Direto do produtor." }, { title: "Cartão escrito à mão", text: "Sua mensagem com carinho." }, { title: "Entrega em 3 horas", text: "Pedidos até às 15h." }] },
      menu: { eyebrow: "Buquês", title: "Para cada momento", subtitle: "", items: [{ name: "Buquê de rosas", description: "12 rosas com folhagens." }, { name: "Arranjo do campo", description: "Flores da estação em caixa." }, { name: "Orquídea em vaso", description: "Dura semanas em casa." }] },
      about: { eyebrow: "Desde 2009", title: "Arranjos feitos para emocionar.", text: "" },
      contact: { eyebrow: "Loja", title: "Rua das Palmeiras, 15", text: "Seg a sáb, das 8h às 19h.", button: "Pedir pelo WhatsApp" },
      cta: { title: "Surpreenda alguém hoje", text: "Encomende até às 15h e entregamos hoje.", button: "Encomendar" },
    },
    business: { address: "Rua das Palmeiras, 15", hours: "Seg a sáb, 8h às 19h" },
  },
  {
    id: "cafe",
    name: "Grão Nobre",
    niche: "cafeterias",
    label: "Cafeteria",
    palette: "creme",
    fontHeading: "fraunces",
    fontBody: "inter",
    buttons: "pill",
    sections: SECTIONS,
    content: {
      hero: { eyebrow: "Cafés especiais", title: "O café da manhã que faz o dia render", subtitle: "Grãos torrados aqui, pão de fermentação natural e um cantinho para trabalhar.", button: "Ver cardápio" },
      features: { eyebrow: "Grão Nobre", title: "Do grão à xícara", items: [{ title: "Torra própria", text: "Toda semana, em pequenos lotes." }, { title: "Pães da casa", text: "Fermentação natural de 24 h." }, { title: "Wi-Fi e tomada", text: "Fique o tempo que quiser." }] },
      menu: { eyebrow: "Cardápio", title: "Para começar bem", subtitle: "", items: [{ name: "Espresso da casa", description: "Notas de chocolate e caramelo." }, { name: "Cappuccino cremoso", description: "Com leite vaporizado na hora." }, { name: "Pão na chapa", description: "Fermentação natural e manteiga." }, { name: "Bolo do dia", description: "Pergunte o sabor no balcão." }] },
      about: { eyebrow: "Nossa casa", title: "Um café com cheiro de casa de vó.", text: "" },
      contact: { eyebrow: "Visite", title: "Rua XV de Novembro, 300", text: "Todos os dias, das 7h às 19h.", button: "Chamar no WhatsApp" },
      cta: { title: "Passa aqui amanhã?", text: "O primeiro espresso é por nossa conta.", button: "Como chegar" },
    },
    business: { address: "Rua XV de Novembro, 300", hours: "Todos os dias, 7h às 19h" },
  },
  {
    id: "foto",
    name: "Clique Fotografia",
    niche: "fotografia",
    label: "Fotografia",
    palette: "noite",
    fontHeading: "spacegrotesk",
    fontBody: "inter",
    buttons: "rounded",
    radius: "sm",
    sections: [["hero", "center"], ["features", "lines"], ["menu", "cards"], ["about", "quote"], ["contact", "center"], ["cta", "band"], ["footer", "simple"]],
    content: {
      hero: { eyebrow: "Casamentos · Ensaios · Eventos", title: "Momentos que você vai querer rever para sempre", subtitle: "Fotografia leve e espontânea. Peça seu orçamento e receba as datas disponíveis.", button: "Pedir orçamento" },
      features: { eyebrow: "Como trabalho", title: "Sem poses forçadas", items: [{ title: "Reunião antes", text: "Conhecemos a história de vocês." }, { title: "Galeria online", text: "Fotos tratadas em até 30 dias." }, { title: "Álbum impresso", text: "Para guardar de verdade." }] },
      menu: { eyebrow: "Pacotes", title: "Escolha o seu", subtitle: "", items: [{ name: "Ensaio externo", description: "2 horas, 60 fotos tratadas." }, { name: "Casamento", description: "Cerimônia e festa completas." }, { name: "Aniversário infantil", description: "Cobertura de 4 horas." }] },
      about: { eyebrow: "Clique", title: "Luz natural, gente de verdade.", text: "" },
      contact: { eyebrow: "Agenda 2027", title: "Datas abertas para o ano que vem", text: "Atendo toda a região.", button: "Consultar datas" },
      cta: { title: "Vamos marcar o seu ensaio?", text: "Respondo no mesmo dia.", button: "Pedir orçamento" },
    },
    business: { hours: "Atendimento com hora marcada" },
  },
];

export interface ShowcaseSite {
  id: string;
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
  };
  const content: SiteContent = {
    ...s.content,
    gallery: { eyebrow: "", title: "", subtitle: "" },
    footer: { tagline: s.content.footer ?? "Feito com a FORGE." },
    images: { hero: "", about: "", gallery: [] },
    alts: { hero: s.name, about: s.name, gallery: [] },
  };
  const business: Business = { name: s.name, phone: "", whatsapp: "5500000000000", email: "", address: "", instagram: "", hours: "", confirmed: true, ...s.business };
  return { id: s.id, name: s.name, label: s.label, slug: slug(s.name), doc: composeSite({ name: s.name, plan, content, business }) };
}

export const showcaseSites: ShowcaseSite[] = SHOWCASE.map(build);
export const heroSite = showcaseSites[0];

/** Só as primeiras seções (miniaturas: menos HTML na página). */
export const topOf = (doc: SiteDoc, sections = 2): SiteDoc => ({ ...doc, sections: doc.sections.slice(0, sections) });
