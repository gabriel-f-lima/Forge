import type { AccessLevel } from "@/types/forge";

/** Categorias da busca, ligadas aos tipos (poiTypes) da TomTom. IDs conferidos na API. */
export const prospectCategories = [
  { id: "restaurantes", label: "Restaurantes", query: "restaurante", poiTypes: ["restaurant"] },
  { id: "lanchonetes", label: "Lanchonetes", query: "lanchonete", poiTypes: ["fast_food"] },
  { id: "academias", label: "Academias", query: "academia", poiTypes: ["fitness_center", "fitness_club_and_center"] },
  { id: "saloes", label: "Salões de beleza", query: "salão de beleza", poiTypes: ["beauty_salon"] },
  { id: "oficinas", label: "Oficinas", query: "oficina mecânica", poiTypes: ["car_repair_and_service", "motorcycle_repair", "tire_service"] },
  { id: "clinicas", label: "Clínicas e médicos", query: "clínica", poiTypes: ["clinic", "doctor"] },
  { id: "dentistas", label: "Dentistas", query: "dentista", poiTypes: ["dentist"] },
  { id: "farmacias", label: "Farmácias", query: "farmácia", poiTypes: ["pharmacy"] },
  { id: "pet", label: "Pet shops", query: "pet shop", poiTypes: ["animal_service"] },
  { id: "imobiliarias", label: "Imobiliárias", query: "imobiliária", poiTypes: ["real_estate_agent"] },
  { id: "escolas", label: "Escolas e faculdades", query: "escola", poiTypes: ["school", "collegeoruniversity"] },
  { id: "hoteis", label: "Hotéis", query: "hotel", poiTypes: ["hotel", "hostel"] },
  { id: "roupas", label: "Lojas de roupas", query: "loja de roupas", poiTypes: ["clothing_shop", "specialty_clothing_shop", "women_s_clothing"] },
  { id: "mercados", label: "Mercados e empórios", query: "mercado", poiTypes: ["food_and_drinks_shop", "wholesale_club"] },
  { id: "construcao", label: "Materiais de construção", query: "material de construção", poiTypes: ["construction_material_and_equipment"] },
  { id: "concessionarias", label: "Concessionárias", query: "concessionária", poiTypes: ["car_dealer", "motorcycle_dealer"] },
  { id: "advocacia", label: "Advocacia", query: "advogado", poiTypes: ["legal_services"] },
  { id: "seguradoras", label: "Seguradoras", query: "seguradora", poiTypes: ["insurance_company"] },
] as const;

export type ProspectCategoryId = (typeof prospectCategories)[number]["id"];

export interface ProspectLimits {
  /** Raio a partir do centro do local, em metros. */
  radius: number;
  /** Requisições extras permitidas ao dividir uma área saturada (só com filtro de tipo). */
  splitBudget: number;
  /** Escolher o centro da busca no mapa (Forge). */
  mapSelection: boolean;
}

/** Limites por nível de acesso (admin entra como "pro"). */
export function prospectLimits(access: AccessLevel): ProspectLimits | null {
  if (access === "pro") return { radius: 15_000, splitBudget: 10, mapSelection: true };
  if (access === "builder") return { radius: 5_000, splitBudget: 4, mapSelection: false };
  return null;
}

/** A TomTom devolve no máximo 100 resultados por requisição: 100 = área saturada. */
export const SATURATED = 100;
