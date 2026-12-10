import type { AccessLevel } from "@/types/forge";

export const prospectGroups = ["Comida", "Beleza", "Moda e casa", "Eventos e serviços"] as const;

export interface ProspectCategory {
  id: string;
  label: string;
  group: (typeof prospectGroups)[number];
  query: string;
  /** Tipo da TomTom. Sem ele, a busca é pelo nome (`query`). */
  poiTypes?: readonly string[];
}

/**
 * Nichos visuais (quem mais ganha com um site bonito), conferidos na API em nov/2026.
 * No Brasil a TomTom quase não usa tipos como pizzaria, cafeteria ou japonês (cai tudo em
 * "restaurant") e não tem tipo para ótica, joalheria, tatuagem etc.: esses vão pelo nome.
 */
export const prospectCategories: readonly ProspectCategory[] = [
  { id: "restaurantes", label: "Restaurantes", group: "Comida", query: "restaurante", poiTypes: ["restaurant"] },
  { id: "hamburguerias", label: "Hamburguerias", group: "Comida", query: "hamburgueria" },
  { id: "pizzarias", label: "Pizzarias", group: "Comida", query: "pizzaria" },
  { id: "japones", label: "Japonês e sushi", group: "Comida", query: "sushi" },
  { id: "confeitarias", label: "Confeitarias e doces", group: "Comida", query: "confeitaria" },
  { id: "cafeterias", label: "Cafeterias", group: "Comida", query: "cafeteria" },
  { id: "acai", label: "Açaí", group: "Comida", query: "açaí" },
  { id: "saloes", label: "Salões de beleza", group: "Beleza", query: "salão de beleza", poiTypes: ["beauty_salon"] },
  { id: "barbearias", label: "Barbearias", group: "Beleza", query: "barbearia" },
  { id: "esmalterias", label: "Esmalterias", group: "Beleza", query: "esmalteria" },
  { id: "estetica", label: "Clínicas de estética", group: "Beleza", query: "clínica de estética" },
  { id: "tatuagem", label: "Tatuagem", group: "Beleza", query: "tattoo" },
  { id: "moda", label: "Moda e boutiques", group: "Moda e casa", query: "loja de roupas", poiTypes: ["clothing_shop", "specialty_clothing_shop", "women_s_clothing", "men_s_clothing", "children_s_clothes"] },
  { id: "oticas", label: "Óticas", group: "Moda e casa", query: "ótica" },
  { id: "joias", label: "Joias e semijoias", group: "Moda e casa", query: "joalheria" },
  { id: "flores", label: "Floriculturas", group: "Moda e casa", query: "floricultura", poiTypes: ["florists"] },
  { id: "moveis", label: "Móveis planejados", group: "Moda e casa", query: "móveis planejados" },
  { id: "fotografia", label: "Fotografia", group: "Eventos e serviços", query: "fotografia" },
  { id: "eventos", label: "Festas e eventos", group: "Eventos e serviços", query: "eventos" },
  { id: "hoteis", label: "Hotéis e pousadas", group: "Eventos e serviços", query: "pousada", poiTypes: ["hotel", "hostel", "bandb_or_guest_house"] },
  { id: "pet", label: "Pet shops", group: "Eventos e serviços", query: "pet shop", poiTypes: ["animal_service", "pet_supplies"] },
];

export interface ProspectLimits {
  /** Raio a partir do centro do local, em metros. */
  radius: number;
  /** Requisições extras permitidas ao dividir uma área saturada (só com filtro de tipo). */
  splitBudget: number;
  /** Escolher o centro da busca no mapa (Forge). */
  mapSelection: boolean;
}

/** Parte "o que buscar" da chave do cache (tipos da TomTom em ordem, ou o texto). */
export const cacheWhat = ({ query, poiTypes }: { query: string; poiTypes?: readonly string[] }) =>
  poiTypes?.length ? [...poiTypes].sort().join(",") : `q:${query.toLowerCase().normalize("NFC")}`;

/**
 * Limites pelo nível de acesso e pelo plano (admin entra como "pro").
 * Os planos só de prospecção têm o mesmo nível ("prospect") e diferem no alcance.
 */
export function prospectLimits(access: AccessLevel, plan?: string | null): ProspectLimits | null {
  if (access === "pro") return { radius: 15_000, splitBudget: 10, mapSelection: true };
  if (access === "prospect") {
    if (plan === "prospect_pro") return { radius: 10_000, splitBudget: 6, mapSelection: true };
    if (plan === "prospect_basic") return { radius: 3_000, splitBudget: 2, mapSelection: false };
    return null;
  }
  if (access === "builder") return { radius: 5_000, splitBudget: 4, mapSelection: false };
  if (access === "explorer") return { radius: 3_000, splitBudget: 2, mapSelection: false };
  return null;
}

/** A TomTom devolve no máximo 100 resultados por requisição: 100 = área saturada. */
export const SATURATED = 100;
