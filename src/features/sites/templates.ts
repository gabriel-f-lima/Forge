import { prospectCategories } from "@/features/prospect/config";
import {
  cleanText,
  uid,
  type ButtonNode,
  type GroupNode,
  type ImageNode,
  type Section,
  type SectionType,
  type SiteDoc,
  type TextNode,
  type ThemeColors,
} from "./doc";

export const PALETTES: Record<string, { label: string; colors: ThemeColors }> = {
  rosa: { label: "Rosa", colors: { bg: "#fff7f5", surface: "#fde8e6", text: "#4a2c2a", muted: "#8a6662", primary: "#d9687a", accent: "#f3b6bf", onPrimary: "#ffffff" } },
  terra: { label: "Terra", colors: { bg: "#faf6f0", surface: "#efe4d6", text: "#3b2a1f", muted: "#7a6656", primary: "#b5653a", accent: "#e0b48a", onPrimary: "#ffffff" } },
  oliva: { label: "Oliva", colors: { bg: "#f6f7f1", surface: "#e6ead8", text: "#263025", muted: "#5f6b5c", primary: "#5d7a3a", accent: "#c9d6a3", onPrimary: "#ffffff" } },
  oceano: { label: "Oceano", colors: { bg: "#f4f8fb", surface: "#dfeaf3", text: "#14283a", muted: "#546b80", primary: "#1f6fb2", accent: "#9cc7ea", onPrimary: "#ffffff" } },
  vinho: { label: "Vinho", colors: { bg: "#fbf6f6", surface: "#f0e1e3", text: "#3a1720", muted: "#7b5a61", primary: "#8c2338", accent: "#d9a3ae", onPrimary: "#ffffff" } },
  menta: { label: "Menta", colors: { bg: "#f3fbf8", surface: "#dcf3ea", text: "#12332a", muted: "#50756a", primary: "#1f9d74", accent: "#9fe1c8", onPrimary: "#ffffff" } },
  lavanda: { label: "Lavanda", colors: { bg: "#f8f6fd", surface: "#ebe6f8", text: "#2a2340", muted: "#6b6386", primary: "#7257c9", accent: "#c6b8f0", onPrimary: "#ffffff" } },
  grafite: { label: "Grafite", colors: { bg: "#111214", surface: "#1c1e22", text: "#f2f2f0", muted: "#a3a6ad", primary: "#e9c46a", accent: "#3a3d44", onPrimary: "#111214" } },
  noite: { label: "Noite", colors: { bg: "#0e0d12", surface: "#1a1822", text: "#f5f1ea", muted: "#a49fb0", primary: "#c9a96e", accent: "#2b2836", onPrimary: "#0e0d12" } },
};
export const PALETTE_IDS = Object.keys(PALETTES);

// ── peças ────────────────────────────────────────────────────────────────

const ROLE_DEFAULTS: Record<TextNode["role"], Omit<TextNode, "id" | "kind" | "role" | "text">> = {
  eyebrow: { size: "sm", color: "primary", weight: "bold", align: "start", font: "body" },
  title: { size: "2xl", color: "text", weight: "bold", align: "start", font: "heading" },
  subtitle: { size: "lg", color: "muted", weight: "normal", align: "start", font: "body" },
  body: { size: "md", color: "muted", weight: "normal", align: "start", font: "body" },
  caption: { size: "sm", color: "muted", weight: "medium", align: "start", font: "body" },
  price: { size: "md", color: "primary", weight: "bold", align: "start", font: "body" },
};

export const text = (role: TextNode["role"], value: string, extra: Partial<TextNode> = {}): TextNode => ({
  id: uid(),
  kind: "text",
  role,
  text: value,
  ...ROLE_DEFAULTS[role],
  ...extra,
});

export const image = (role: ImageNode["role"], prompt: string, extra: Partial<ImageNode> = {}): ImageNode => ({
  id: uid(),
  kind: "image",
  role,
  src: null,
  alt: "",
  width: "full",
  ratio: role === "hero" ? "4:3" : "1:1",
  radius: "md",
  fit: "cover",
  prompt,
  ...extra,
});

export const button = (label: string, extra: Partial<ButtonNode> = {}): ButtonNode => ({
  id: uid(),
  kind: "button",
  label,
  action: "whatsapp",
  target: "",
  variant: "solid",
  color: "primary",
  size: "md",
  ...extra,
});

export const group = (...children: GroupNode["children"]): GroupNode => ({ id: uid(), kind: "group", children });

const section = (type: SectionType, nodes: Section["nodes"], extra: Partial<Section> = {}): Section => ({
  id: uid(),
  type,
  variant: "a",
  bg: "bg",
  padding: "md",
  hidden: false,
  nodes,
  ...extra,
});

// ── textos por nicho ─────────────────────────────────────────────────────

type Group = "Comida" | "Beleza" | "Moda e casa" | "Eventos e serviços" | "Geral";

interface Copy {
  eyebrow: string;
  subtitle: string;
  action: string;
  features: [string, string][];
  menu: string;
  menuHint: string;
  cta: string;
  palette: string;
  fontHeading: SiteDoc["theme"]["fontHeading"];
}

const COPY: Record<Group, Copy> = {
  Comida: {
    eyebrow: "Feito com carinho",
    subtitle: "Sabores preparados com ingredientes selecionados, do jeito que você gosta.",
    action: "Pedir pelo WhatsApp",
    features: [
      ["Ingredientes selecionados", "Escolhemos cada ingrediente para garantir sabor e frescor."],
      ["Feito na hora", "Preparado com cuidado para chegar perfeito até você."],
      ["Atendimento próximo", "Fale direto com a gente e faça seu pedido do seu jeito."],
    ],
    menu: "Cardápio",
    menuHint: "Alguns dos nossos destaques.",
    cta: "Bateu a vontade? Faça seu pedido.",
    palette: "terra",
    fontHeading: "serif",
  },
  Beleza: {
    eyebrow: "Cuidado e bem-estar",
    subtitle: "Atendimento atencioso para você sair se sentindo ainda melhor.",
    action: "Agendar pelo WhatsApp",
    features: [
      ["Atendimento dedicado", "Cada atendimento é feito com calma e atenção aos detalhes."],
      ["Produtos de qualidade", "Trabalhamos com produtos escolhidos para cuidar de você."],
      ["Ambiente acolhedor", "Um espaço pensado para você relaxar."],
    ],
    menu: "Serviços",
    menuHint: "Conheça o que fazemos.",
    cta: "Reserve seu horário.",
    palette: "rosa",
    fontHeading: "elegant",
  },
  "Moda e casa": {
    eyebrow: "Estilo com personalidade",
    subtitle: "Peças escolhidas com cuidado para o seu dia a dia.",
    action: "Falar pelo WhatsApp",
    features: [
      ["Curadoria própria", "Seleção feita a dedo para você encontrar o que procura."],
      ["Atendimento personalizado", "Tire dúvidas e receba indicações direto com a gente."],
      ["Novidades sempre", "Peças novas chegando com frequência."],
    ],
    menu: "Destaques",
    menuHint: "Algumas das nossas peças.",
    cta: "Venha conhecer de perto.",
    palette: "grafite",
    fontHeading: "elegant",
  },
  "Eventos e serviços": {
    eyebrow: "Do seu jeito",
    subtitle: "Atendimento próximo e cuidadoso, do primeiro contato ao resultado.",
    action: "Pedir orçamento",
    features: [
      ["Atendimento próximo", "Conversamos para entender exatamente o que você precisa."],
      ["Cuidado nos detalhes", "Cada trabalho é feito com atenção do começo ao fim."],
      ["Resposta rápida", "Fale com a gente pelo WhatsApp e receba retorno."],
    ],
    menu: "Serviços",
    menuHint: "Conheça o que oferecemos.",
    cta: "Vamos conversar?",
    palette: "oceano",
    fontHeading: "serif",
  },
  Geral: {
    eyebrow: "Bem-vindo",
    subtitle: "Conheça o nosso trabalho e fale com a gente.",
    action: "Falar pelo WhatsApp",
    features: [
      ["Atendimento próximo", "Fale direto com quem faz."],
      ["Qualidade", "Trabalho feito com cuidado."],
      ["Confiança", "Compromisso com cada cliente."],
    ],
    menu: "O que fazemos",
    menuHint: "Alguns destaques.",
    cta: "Vamos conversar?",
    palette: "oliva",
    fontHeading: "serif",
  },
};

const PALETTE_BY_NICHE: Record<string, string> = { confeitarias: "rosa", acai: "lavanda", japones: "noite", tatuagem: "grafite", flores: "menta" };

export function nicheInfo(niche: string | null): { label: string; group: Group } {
  const category = prospectCategories.find((c) => c.id === niche);
  return { label: category?.label ?? "negócio local", group: (category?.group as Group) ?? "Geral" };
}

const photo = (label: string, what: string) =>
  `Fotografia profissional para o site de ${label.toLowerCase()}: ${what}. Luz natural, cores harmoniosas, sem texto, sem letreiros e sem logotipos.`;

// ── seções prontas (também usadas em "Adicionar seção") ───────────────────

export interface SectionTemplate {
  id: string;
  type: SectionType;
  label: string;
  description: string;
  build: (ctx: { name: string; label: string; group: Group }) => Section;
}

export const SECTION_TEMPLATES: SectionTemplate[] = [
  {
    id: "hero-imagem",
    type: "hero",
    label: "Abertura com imagem",
    description: "Título, chamada, botões e uma foto grande ao lado.",
    build: ({ name, label, group }) =>
      section("hero", [
        text("eyebrow", COPY[group].eyebrow),
        text("title", name, { size: "3xl" }),
        text("subtitle", COPY[group].subtitle),
        button(COPY[group].action, { size: "lg" }),
        image("hero", photo(label, "o produto ou o ambiente principal em destaque"), { ratio: "4:3" }),
      ]),
  },
  {
    id: "hero-centro",
    type: "hero",
    label: "Abertura centralizada",
    description: "Título grande no centro, sem foto.",
    build: ({ name, group }) =>
      section(
        "hero",
        [
          text("eyebrow", COPY[group].eyebrow, { align: "center" }),
          text("title", name, { size: "3xl", align: "center" }),
          text("subtitle", COPY[group].subtitle, { align: "center" }),
          button(COPY[group].action, { size: "lg" }),
        ],
        { bg: "surface", padding: "lg" },
      ),
  },
  {
    id: "sobre",
    type: "about",
    label: "Sobre",
    description: "A história do negócio, com uma foto.",
    build: ({ name, label }) =>
      section(
        "about",
        [
          text("eyebrow", "Sobre nós"),
          text("title", `Conheça a ${name}`, { draft: true }),
          text("body", "Conte aqui a história do negócio: como começou, o que faz de especial e quem está por trás. Combine esse texto com o dono.", { draft: true }),
          image("content", photo(label, "o ambiente ou os bastidores do trabalho")),
        ],
        { variant: "b" },
      ),
  },
  {
    id: "destaques",
    type: "features",
    label: "Destaques",
    description: "Três motivos para escolher o negócio.",
    build: ({ group }) =>
      section(
        "features",
        [
          text("title", "Por que escolher a gente", { align: "center" }),
          ...COPY[group].features.map(([t, b]) => group_(t, b)),
        ],
        { bg: "surface" },
      ),
  },
  {
    id: "cardapio",
    type: "menu",
    label: "Cardápio / serviços",
    description: "Lista de itens com descrição e preço (preços combinados com o dono).",
    build: ({ group: g }) =>
      section("menu", [
        text("title", COPY[g].menu),
        text("subtitle", COPY[g].menuHint),
        ...[1, 2, 3, 4].map((i) =>
          group(
            text("title", `Item ${i}`, { size: "lg", draft: true }),
            text("body", "Descrição curta do item.", { draft: true }),
            text("price", "R$ 0,00", { draft: true }),
          ),
        ),
      ]),
  },
  {
    id: "galeria",
    type: "gallery",
    label: "Galeria",
    description: "Três fotos lado a lado.",
    build: ({ label }) =>
      section("gallery", [
        text("title", "Galeria", { align: "center" }),
        image("content", photo(label, "detalhe de um produto ou serviço")),
        image("content", photo(label, "outro produto ou serviço em destaque")),
        image("content", photo(label, "o ambiente ou uma composição bonita")),
      ]),
  },
  {
    id: "depoimentos",
    type: "testimonials",
    label: "Depoimentos",
    description: "Depoimentos reais de clientes (nunca inventados).",
    build: () =>
      section(
        "testimonials",
        [
          text("title", "O que dizem os clientes", { align: "center" }),
          ...[1, 2, 3].map(() =>
            group(
              text("body", "Peça um depoimento real a um cliente e cole aqui.", { size: "lg", color: "text", draft: true }),
              text("caption", "Nome do cliente", { draft: true }),
            ),
          ),
        ],
        { bg: "surface", hidden: true },
      ),
  },
  {
    id: "contato",
    type: "contact",
    label: "Contato",
    description: "WhatsApp, telefone, endereço e horário (dados confirmados com o dono).",
    build: ({ group }) =>
      section("contact", [
        text("title", "Fale com a gente"),
        text("subtitle", "Tire dúvidas e faça seu pedido pelo WhatsApp."),
        button(COPY[group].action),
      ]),
  },
  {
    id: "chamada",
    type: "cta",
    label: "Chamada final",
    description: "Faixa colorida com um convite e um botão.",
    build: ({ group }) =>
      section(
        "cta",
        [
          text("title", COPY[group].cta, { color: "onPrimary", align: "center" }),
          button(COPY[group].action, { variant: "outline", color: "onPrimary", size: "lg" }),
        ],
        { bg: "primary" },
      ),
  },
  {
    id: "rodape",
    type: "footer",
    label: "Rodapé",
    description: "Nome, redes e contato no fim da página.",
    build: () => section("footer", [text("caption", "Todos os direitos reservados.")], { bg: "surface", padding: "sm" }),
  },
];

function group_(title: string, body: string): GroupNode {
  return group(text("title", title, { size: "lg" }), text("body", body));
}

const template = (id: string) => SECTION_TEMPLATES.find((t) => t.id === id)!;

export function buildSection(templateId: string, doc: SiteDoc, niche: string | null): Section | null {
  const t = SECTION_TEMPLATES.find((s) => s.id === templateId);
  if (!t) return null;
  const info = nicheInfo(niche);
  return t.build({ name: doc.business.name || "Seu negócio", ...info });
}

/** Site inicial a partir do nome e do nicho (os outros dados vêm da conversa com o dono). */
export function starterDoc(name: string, niche: string | null): SiteDoc {
  const info = nicheInfo(niche);
  const copy = COPY[info.group];
  const ctx = { name, ...info };
  const ids = ["hero-imagem", "sobre", "destaques", "cardapio", "galeria", "depoimentos", "contato", "chamada", "rodape"];
  const sections = ids.map((id) => template(id).build(ctx));
  const palette = PALETTE_BY_NICHE[niche ?? ""] ?? copy.palette;
  return {
    v: 1,
    theme: { palette, colors: { ...PALETTES[palette].colors }, fontHeading: copy.fontHeading, fontBody: "sans", radius: "md" },
    business: { name, phone: "", whatsapp: "", email: "", address: "", instagram: "", hours: "", confirmed: false },
    sections,
  };
}

// ── textos da IA ─────────────────────────────────────────────────────────

export interface AiCopy {
  palette: string;
  hero: { eyebrow: string; title: string; subtitle: string; button: string };
  about: { title: string; text: string };
  features: { title: string; items: { title: string; text: string }[] };
  menu: { title: string; subtitle: string; items: { name: string; description: string }[] };
  gallery: { title: string };
  cta: { title: string; button: string };
  images: { hero: string; about: string; gallery: string[] };
}

/** Resposta da IA validada e cortada nos limites (nunca confiamos no formato). */
export function parseAiCopy(raw: unknown): AiCopy | null {
  const o = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
  const t = (v: unknown, max = 200) => cleanText(v, max);
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const r = o(raw);
  const hero = o(r.hero);
  const copy: AiCopy = {
    palette: PALETTES[t(r.palette, 24)] ? t(r.palette, 24) : "",
    hero: { eyebrow: t(hero.eyebrow, 60), title: t(hero.title, 120), subtitle: t(hero.subtitle, 300), button: t(hero.button, 40) },
    about: { title: t(o(r.about).title, 120), text: cleanText(o(r.about).text, 900, true) },
    features: {
      title: t(o(r.features).title, 120),
      items: arr(o(r.features).items).slice(0, 3).map((i) => ({ title: t(o(i).title, 80), text: t(o(i).text, 300) })),
    },
    menu: {
      title: t(o(r.menu).title, 80),
      subtitle: t(o(r.menu).subtitle, 200),
      items: arr(o(r.menu).items).slice(0, 8).map((i) => ({ name: t(o(i).name, 80), description: t(o(i).description, 240) })),
    },
    gallery: { title: t(o(r.gallery).title, 80) },
    cta: { title: t(o(r.cta).title, 120), button: t(o(r.cta).button, 40) },
    images: {
      hero: t(o(r.images).hero, 400),
      about: t(o(r.images).about, 400),
      gallery: arr(o(r.images).gallery).slice(0, 6).map((p) => t(p, 400)),
    },
  };
  return copy.hero.title ? copy : null;
}

const setTexts = (nodes: Section["nodes"], role: TextNode["role"], values: string[]) => {
  let i = 0;
  for (const n of nodes) {
    if (n.kind === "text" && n.role === role && i < values.length) {
      if (values[i]) {
        n.text = values[i];
        delete n.draft;
      }
      i++;
    }
  }
};
const setButtons = (nodes: Section["nodes"], label: string) =>
  nodes.forEach((n) => n.kind === "button" && label && (n.label = label));
const setPrompts = (nodes: Section["nodes"], prompts: string[]) => {
  let i = 0;
  for (const n of nodes) if (n.kind === "image" && i < prompts.length) n.prompt = prompts[i++] || n.prompt;
};

/** Aplica os textos da IA no site, sem tocar em imagens já escolhidas nem nos dados do estabelecimento. */
export function applyAiCopy(doc: SiteDoc, copy: AiCopy): SiteDoc {
  const next: SiteDoc = structuredClone(doc);
  const first = (type: SectionType) => next.sections.find((s) => s.type === type);
  if (PALETTES[copy.palette] && next.theme.palette !== copy.palette) {
    next.theme = { ...next.theme, palette: copy.palette, colors: { ...PALETTES[copy.palette].colors } };
  }
  const hero = first("hero");
  if (hero) {
    setTexts(hero.nodes, "eyebrow", [copy.hero.eyebrow]);
    setTexts(hero.nodes, "title", [copy.hero.title]);
    setTexts(hero.nodes, "subtitle", [copy.hero.subtitle]);
    setButtons(hero.nodes, copy.hero.button);
    setPrompts(hero.nodes, [copy.images.hero]);
  }
  const about = first("about");
  if (about) {
    setTexts(about.nodes, "title", [copy.about.title]);
    setTexts(about.nodes, "body", [copy.about.text]);
    setPrompts(about.nodes, [copy.images.about]);
  }
  const features = first("features");
  if (features) {
    setTexts(features.nodes, "title", [copy.features.title]);
    features.nodes
      .filter((n): n is GroupNode => n.kind === "group")
      .forEach((g, i) => {
        const item = copy.features.items[i];
        if (item) {
          setTexts(g.children, "title", [item.title]);
          setTexts(g.children, "body", [item.text]);
        }
      });
  }
  const menu = first("menu");
  if (menu) {
    setTexts(menu.nodes, "title", [copy.menu.title]);
    setTexts(menu.nodes, "subtitle", [copy.menu.subtitle]);
    const groups = menu.nodes.filter((n): n is GroupNode => n.kind === "group");
    copy.menu.items.slice(0, 8).forEach((item, i) => {
      let g = groups[i];
      if (!g) {
        // preço continua como exemplo: só o dono sabe o valor
        g = group(text("title", "", { size: "lg" }), text("body", ""), text("price", "R$ 0,00", { draft: true }));
        menu.nodes.push(g);
      }
      setTexts(g.children, "title", [item.name]);
      setTexts(g.children, "body", [item.description]);
    });
  }
  const gallery = first("gallery");
  if (gallery) {
    setTexts(gallery.nodes, "title", [copy.gallery.title]);
    setPrompts(gallery.nodes, copy.images.gallery);
  }
  const cta = first("cta");
  if (cta) {
    setTexts(cta.nodes, "title", [copy.cta.title]);
    setButtons(cta.nodes, copy.cta.button);
  }
  return next;
}
