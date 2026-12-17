"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { AreaIcon } from "@/components/ui/AreaIcon";
import { Button, buttonClass } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { agentHref } from "@/features/agent/link";
import type { LonLat } from "@/integrations/tomtom";
import { ROW } from "@/components/ui/ListRow";
import { segmentClass } from "@/components/ui/Chip";
import { cn } from "@/lib/utils/cn";
import { prospectLocate, prospectSearch, prospectSplit, type ProspectLead, type ProspectResponse, type ProspectUsage } from "./actions";
import { prospectCategories, prospectGroups, type ProspectLimits } from "./config";
import { prospectSavedAdd, prospectSavedDelete, prospectSavedList, type SavedQuery } from "./saved-actions";
import { digits, km, scoreLead, whatsapp, type LeadScore } from "./score";
import { PIN_COLOR } from "./chance-colors";
import { clearSavedSearches, SAVED_MAX_AGE, savedKey } from "./saved-search";
import { StartSiteButton } from "./StartSiteButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { TONE_CHIP, type Tone } from "@/components/ui/Tone";
import { Chevron, Select } from "@/components/ui/Select";

// o mapa (Leaflet) só carrega para quem escolhe área no mapa
const ProspectMap = dynamic(() => import("./ProspectMap"), {
  ssr: false,
  loading: () => <div className="prospect-map w-full bg-ink-950" />,
});

const field = "well-3d h-12 w-full rounded-xl px-4 text-[0.9375rem] text-ink-50 outline-none placeholder:text-ink-500";
const label = "text-[0.8125rem] text-ink-300";
/** Mensagem inicial: pede a ligação ou a visita, em vez de vender por texto. */
const waText = (name: string) =>
  `Olá, ${name}! Tudo bem? Preparei uma ideia de site para vocês e queria mostrar. Posso ligar rapidinho ou passar aí?`;
const PAGE = 60;
/** Hora da busca (fora do componente: só é chamada quando a resposta chega). */
const stamp = () => Date.now();

type Ok = Extract<ProspectResponse, { ok: true }>;
type Result = Ok & { categoryId: string | null };
/** Área escolhida no mapa (até 3; cada uma usa 1 requisição). */
type Area = { center: LonLat; label: string };
const MAX_AREAS = 3;
const MAP_LABEL = "área escolhida no mapa";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const CHANCE_TONE: Record<LeadScore["chance"], Tone> = { alta: "ok", media: "wait", baixa: "off" };
/** Arredonda a localização do aparelho (~10 m): basta para o centro da busca. */
const round4 = (n: number) => Math.round(n * 1e4) / 1e4;

/** Nichos agrupados numa lista só (no lugar da grade de botões), com "Outro" para digitar. */
const NICHE_GROUPS = [
  ...prospectGroups.map((group) => ({
    label: group,
    options: prospectCategories.filter((c) => c.group === group).map((c) => ({ value: c.id, label: c.label })),
  })),
  { label: "Outro", options: [{ value: "livre", label: "Outro: digitar o nicho" }] },
];
/** No modo mapa, o "Ir" tem o próprio formulário: os campos da busca apontam para este. */
const SEARCH_FORM = "prospect-busca";
const CHANCE_SHORT: Record<LeadScore["chance"], string> = { alta: "boa", media: "média", baixa: "baixa" };

/** Etapa numerada da caixa de busca (01 o quê, 02 onde, 03 áreas). */
function PanelStep({ n, title, aside, children }: { n: number; title: string; aside?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-white/[0.06] px-4 py-4 first-of-type:border-t-0 md:px-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2.5 text-[0.6875rem] font-semibold tracking-[0.14em] text-ink-200 uppercase">
          <span className="font-mono text-signal">{String(n).padStart(2, "0")}</span>
          {title}
        </h3>
        {aside && <span className="text-[0.75rem] text-ink-400 tabular-nums">{aside}</span>}
      </div>
      {children}
    </div>
  );
}

/** Última busca guardada no navegador (ver saved-search.ts). */
interface Saved {
  v: 1;
  /** Quando a busca foi feita (descartada depois de 30 dias). */
  at: number;
  categoryId: string;
  place: string;
  query: string;
  result: Result | null;
  filter: string;
  onlyPhone: boolean;
  noSite: boolean;
  selected: string | null;
  picked: LonLat | null;
  areaLabel: string | null;
  visible: number;
  areas?: Area[];
  sort?: "chance" | "dist";
  onlyWhats?: boolean;
  /** Empresas da última busca à vista no mapa (desligar deixa o mapa só com as áreas). */
  pins?: boolean;
}

/** Lista vazia estável: com as empresas desligadas, o mapa não refaz nada a cada render. */
const NO_LEADS: ProspectLead[] = [];

function readSaved(key: string): Saved | null {
  try {
    const s = JSON.parse(window.localStorage.getItem(key) ?? "null") as Saved | null;
    if (!s || s.v !== 1 || (s.result && !Array.isArray(s.result.leads))) return null;
    if (!(s.at > Date.now() - SAVED_MAX_AGE)) {
      window.localStorage.removeItem(key);
      return null;
    }
    // links só http(s), mesmo vindo do próprio navegador
    s.result?.leads.forEach((l) => (l.websites = l.websites.filter((w) => /^https?:\/\//i.test(w))));
    return s;
  } catch {
    return null;
  }
}

interface Props {
  limits: ProspectLimits;
  initialUsage: ProspectUsage;
  /** Chave pública do mapa; null = busca pelo nome do local. */
  mapKey: string | null;
  /** Cache de 30 dias ligado (muda só o texto do rodapé). */
  cacheOn: boolean;
  /** A busca guardada é da conta (outra pessoa no mesmo navegador não vê). */
  userId: string;
  /**
   * O plano cria sites e usa a IA. Nos planos só de prospecção é false: nada de "Começar a produzir"
   * nem de Agente (o banco também recusa), só o WhatsApp e o convite para subir de plano.
   */
  sitesIncluded: boolean;
}

const noop = () => () => {};

/**
 * A busca monta só no navegador: assim ela já nasce com a última busca da aba,
 * sem piscar vazia antes. No servidor (e só no primeiro carregamento) fica um espaço reservado.
 */
export function ProspectSearch(props: Props) {
  const browser = useSyncExternalStore(noop, () => true, () => false);
  return browser ? <Search {...props} /> : <div aria-busy="true" className="mt-10 min-h-[720px] md:mt-12" />;
}

function Search({ limits, initialUsage, mapKey, cacheOn, userId, sitesIncluded }: Props) {
  const withMap = mapKey !== null;
  const storageKey = savedKey(userId);
  const [saved] = useState(() => readSaved(storageKey));
  // data da busca atual: só muda quando chega uma busca nova
  const [searchedAt, setSearchedAt] = useState(saved?.at ?? 0);
  const [usage, setUsage] = useState(initialUsage);
  const [categoryId, setCategoryId] = useState<string>(saved?.categoryId ?? prospectCategories[0].id);
  const [result, setResult] = useState<Result | null>(saved?.result ?? null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(saved?.visible ?? PAGE);
  const [pending, start] = useTransition();
  // filtros da lista (no navegador, sem gastar requisição)
  const [filter, setFilter] = useState(saved?.filter ?? "");
  const [onlyPhone, setOnlyPhone] = useState(saved?.onlyPhone ?? false);
  const [noSite, setNoSite] = useState(saved?.noSite ?? false);
  const [onlyWhats, setOnlyWhats] = useState(saved?.onlyWhats ?? false);
  const [pins, setPins] = useState(saved?.pins ?? true);
  const [sort, setSort] = useState<"chance" | "dist">(saved?.sort ?? "chance");
  const [selected, setSelected] = useState<string | null>(saved?.selected ?? null);
  // modo mapa: até 3 áreas; o próximo toque troca a última (ou cria uma nova em "adicionar área")
  const [areas, setAreas] = useState<Area[]>(saved?.areas ?? (saved?.picked ? [{ center: saved.picked, label: saved.areaLabel ?? MAP_LABEL }] : []));
  const [adding, setAdding] = useState(false);
  const [locating, setLocating] = useState(false);
  const picked = areas.at(-1)?.center ?? null;
  // buscas salvas (só o pedido; refazer gasta a cota normal)
  const [savedList, setSavedList] = useState<SavedQuery[] | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ center: LonLat; zoom: number } | null>(
    saved?.picked && !saved.result ? { center: saved.picked, zoom: limits.radius >= 10_000 ? 10 : 12 } : null,
  );
  const [place, setPlace] = useState(saved?.place ?? "");
  const [query, setQuery] = useState(saved?.query ?? "");

  const remaining = Math.max(0, usage.quota - usage.used);
  const cost = withMap ? Math.max(1, areas.length) : 1;
  const free = categoryId === "livre";
  const category = prospectCategories.find((c) => c.id === result?.categoryId);

  // pontuação com motivo (no navegador, nada é guardado)
  const scores = useMemo(() => new Map<string, LeadScore>((result?.leads ?? []).map((l) => [l.id, scoreLead(l, limits.radius)])), [result, limits.radius]);
  const counts = useMemo(() => {
    const leads = result?.leads ?? [];
    return { all: leads.length, noSite: leads.filter((l) => !l.websites.length).length, whats: leads.filter((l) => l.phones.some((p) => whatsapp(p))).length };
  }, [result]);
  const shown = useMemo(() => {
    const term = filter.trim().toLowerCase();
    const list = (result?.leads ?? []).filter(
      (l: ProspectLead) =>
        (!term || l.name.toLowerCase().includes(term) || l.address.toLowerCase().includes(term)) &&
        (!onlyPhone || l.phones.length > 0) &&
        (!onlyWhats || l.phones.some((p) => whatsapp(p))) &&
        (!noSite || l.websites.length === 0),
    );
    return sort === "chance" ? [...list].sort((a, b) => (scores.get(b.id)?.score ?? 0) - (scores.get(a.id)?.score ?? 0) || a.distance - b.distance) : list;
  }, [result, filter, onlyPhone, onlyWhats, noSite, sort, scores]);
  // quantos pontos de cada chance estão no mapa (legenda)
  const chances = useMemo(() => {
    const n = { alta: 0, media: 0, baixa: 0 };
    shown.forEach((l) => n[scores.get(l.id)?.chance ?? "alta"]++);
    return n;
  }, [shown, scores]);

  // ponto tocado no mapa: abre a empresa na lista (mesmo que esteja além da página)
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);
  const onSelect = useCallback((id: string) => {
    const index = shownRef.current.findIndex((l) => l.id === id);
    setVisible((v) => (index >= v ? Math.ceil((index + 1) / PAGE) * PAGE : v));
    setSelected(id);
  }, []);
  useEffect(() => {
    if (selected) document.getElementById(`lead-${selected}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  useEffect(() => {
    if (!result && !picked) return;
    const s: Saved = {
      v: 1,
      at: searchedAt || Date.now(),
      categoryId,
      place,
      query,
      result,
      filter,
      onlyPhone,
      noSite,
      selected,
      picked,
      areaLabel: areas.at(-1)?.label ?? null,
      visible,
      areas,
      sort,
      onlyWhats,
      pins,
    };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(s));
      clearSavedSearches(storageKey); // buscas de outra conta neste navegador
    } catch {
      // sem armazenamento (modo privado, cheio): a busca só não sobrevive à saída da página
    }
  }, [storageKey, searchedAt, categoryId, place, query, result, filter, onlyPhone, noSite, selected, picked, areas, visible, sort, onlyWhats, pins]);

  useEffect(() => {
    prospectSavedList().then(setSavedList, () => setSavedList([]));
  }, []);

  const apply = (res: ProspectResponse, catId: string | null) => {
    if (res.usage) setUsage(res.usage);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    setVisible(PAGE);
    setFilter("");
    setOnlyPhone(false);
    setOnlyWhats(false);
    setNoSite(false);
    setSelected(null);
    setPins(true);
    setSearchedAt(stamp());
    setResult({ ...res, categoryId: catId });
  };

  // onSubmit (e não form action): o React 19 limparia os campos após cada envio
  const locate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    start(async () => {
      const res = await prospectLocate(place);
      if (!res.ok) return setError(res.error);
      setError(null);
      placeArea({ center: res.center, label: res.title });
      setFocus({ center: res.center, zoom: limits.radius >= 10_000 ? 10 : 12 });
    });
  };

  // novo ponto: em "adicionar área" vira mais uma área; senão troca a última
  const addingRef = useRef(adding);
  useEffect(() => {
    addingRef.current = adding;
  }, [adding]);
  const placeArea = useCallback((area: Area) => {
    setAreas((list) => (addingRef.current && list.length < MAX_AREAS ? [...list, area] : [...list.slice(0, -1), area]));
    setAdding(false);
  }, []);
  const onPick = useCallback((center: LonLat) => placeArea({ center, label: MAP_LABEL }), [placeArea]);
  // centro arrastado no mapa: a área vira "ponto no mapa" (o nome do lugar pode não valer mais)
  const moveArea = useCallback((index: number, center: LonLat) => {
    setAreas((list) => list.map((a, i) => (i === index ? { center, label: MAP_LABEL } : a)));
  }, []);

  // localização do aparelho: só vira o centro da área (vai ao servidor apenas ao buscar, como um toque no mapa)
  const locateMe = () => {
    if (!navigator.geolocation) return setError("Este navegador não informa a localização. Toque no mapa ou use “Ir”.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setError(null);
        const center: LonLat = [round4(pos.coords.longitude), round4(pos.coords.latitude)];
        placeArea({ center, label: "sua localização" });
        setFocus({ center, zoom: limits.radius >= 10_000 ? 11 : 13 });
      },
      () => {
        setLocating(false);
        setError("Não deu para usar sua localização. Toque no mapa ou use “Ir”.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  };

  /** Uma busca por área; com várias, junta tudo (sem repetir empresa) e soma as requisições. */
  const run = async (opts: { catId: string | null; text: string; place?: string; areas?: Area[] }) => {
    const base = { categoryId: opts.catId ?? undefined, query: opts.text };
    const list = opts.areas ?? [];
    if (list.length <= 1) {
      const where = list.length ? { center: list[0].center, areaLabel: list[0].label } : { place: opts.place };
      return apply(await prospectSearch({ ...where, ...base }), opts.catId);
    }
    const leads = new Map<string, ProspectLead>();
    let first: Ok | null = null;
    let lastUsage: ProspectUsage | undefined;
    let requests = 0;
    let cached = 0;
    let saturated = false;
    let failure: string | null = null;
    for (const a of list) {
      const res = await prospectSearch({ center: a.center, areaLabel: a.label, ...base });
      lastUsage = res.usage ?? lastUsage;
      if (!res.ok) {
        failure = res.error;
        break;
      }
      first ??= res;
      requests += res.requests;
      cached += res.cached;
      saturated ||= res.saturated;
      res.leads.forEach((l) => {
        const prev = leads.get(l.id);
        if (!prev || l.distance < prev.distance) leads.set(l.id, l);
      });
    }
    if (first) {
      const merged = [...leads.values()].sort((a, b) => a.distance - b.distance);
      apply({ ...first, area: `${list.length} áreas escolhidas`, leads: merged, requests, cached, saturated, usage: lastUsage ?? first.usage }, opts.catId);
    } else if (lastUsage) setUsage(lastUsage);
    if (failure) setError(first ? `Uma das áreas não pôde ser buscada: ${failure}` : failure);
  };

  const search = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const catId = free ? null : categoryId;
    start(() => run({ catId, text: query, place, areas: withMap ? areas : undefined }));
  };

  const saveQuery = () =>
    result &&
    start(async () => {
      const what = category?.label ?? (query.trim() || "Busca");
      const res = await prospectSavedAdd({
        label: `${what} · ${result.area}`.slice(0, 80),
        categoryId: result.categoryId,
        query: result.categoryId ? null : query,
        place: withMap ? null : place,
        areas: withMap ? areas.map((a) => ({ lon: a.center[0], lat: a.center[1], label: a.label })) : [],
      });
      if (res.ok) {
        setSavedList(res.list);
        setSavedMsg("Busca salva. Refazer gasta requisições como uma busca nova.");
      } else setSavedMsg(res.error);
    });

  const rerun = (q: SavedQuery) => {
    const catId = q.category_id && prospectCategories.some((c) => c.id === q.category_id) ? q.category_id : null;
    const nextAreas = q.areas.map((a) => ({ center: [a.lon, a.lat] as LonLat, label: a.label ?? MAP_LABEL }));
    setCategoryId(catId ?? "livre");
    setQuery(q.query ?? "");
    if (q.place) setPlace(q.place);
    if (withMap && nextAreas.length) {
      setAreas(nextAreas);
      setFocus({ center: nextAreas[0].center, zoom: limits.radius >= 10_000 ? 10 : 12 });
    }
    setSavedMsg(null);
    start(() => run({ catId, text: q.query ?? "", place: q.place ?? undefined, areas: withMap && nextAreas.length ? nextAreas : undefined }));
  };

  const split = () =>
    result?.categoryId &&
    start(async () => {
      apply(await prospectSplit({ center: result.center, categoryId: result.categoryId, area: result.area }), result.categoryId);
    });

  const nicheField = (
    <div className="grid gap-2">
      <span id="nicho-rotulo" className={label}>
        Nicho
      </span>
      <Select labelId="nicho-rotulo" value={categoryId} onChange={setCategoryId} groups={NICHE_GROUPS} name="tipo" className="h-12 rounded-xl" />
    </div>
  );
  const freeField = free && (
    <label className="grid gap-2">
      <span className={label}>O que você procura?</span>
      <input
        name="query"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        required
        maxLength={60}
        placeholder="ex.: dentista, gráfica, autoescola"
        autoComplete="off"
        // no modo mapa o botão de buscar fica em outro formulário (o "Ir" tem o dele)
        form={withMap ? SEARCH_FORM : undefined}
        className={field}
      />
    </label>
  );
  const hint = (
    <p className="text-[0.8125rem] leading-relaxed text-ink-400">
      Raio de {km(limits.radius)} a partir do {withMap ? "ponto escolhido" : "centro do local"} ·{" "}
      <span className={cn(cost > remaining ? "text-[#ff8f8f]" : "text-ink-100")}>
        esta busca usa {plural(cost, "requisição", "requisições")}
      </span>{" "}
      (restam {remaining}
      {remaining === 0 ? "; a cota renova no dia 1" : ""}).
      {free && " Fora da lista, a busca mostra só as empresas mais próximas do centro."}
    </p>
  );
  const usedPct = usage.quota ? Math.min(100, (usage.used / usage.quota) * 100) : 0;
  const quota = (
    <p className={cn("flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] py-1.5 pr-3 pl-2.5 text-[0.75rem] text-ink-300", usedPct >= 80 && "border-warn/40")}>
      <span aria-hidden="true" className="relative h-1.5 w-10 overflow-hidden rounded-full bg-white/10">
        <span className={cn("absolute inset-y-0 left-0 rounded-full", usedPct >= 80 ? "bg-warn" : "bg-signal")} style={{ width: `${usedPct}%` }} />
      </span>
      <span className="tabular-nums">
        <span className="sr-only">Requisições do mês: </span>
        <span className="font-medium text-ink-50">
          {usage.used} / {usage.quota}
        </span>{" "}
        no mês
      </span>
    </p>
  );
  const errorBox = (
    <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-[0.875rem] text-ink-50 empty:hidden">
      {error}
    </p>
  );
  // buscas salvas: dentro da caixa da busca, recolhidas
  const savedBox = savedList && savedList.length > 0 && (
    <details className="group border-t border-white/[0.06]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-[0.875rem] font-medium text-ink-100 hover:text-ink-50 md:px-5">
        <span>
          Buscas salvas <span className="font-normal text-ink-400">· {savedList.length}</span>
        </span>
        <Chevron className="group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4 md:px-5">
        <p className="text-[0.75rem] leading-relaxed text-ink-400">Guardamos só o pedido (nicho e área). Refazer busca de novo e usa requisições como uma busca nova.</p>
        <ul className="mt-3 grid gap-2">
          {savedList.map((q) => {
            const need = withMap && q.areas.length ? q.areas.length : 1;
            return (
              <li key={q.id} className={cn(ROW, "grid gap-2")}>
                <span className="min-w-0 truncate text-[0.875rem] text-ink-100">{q.label}</span>
                <span className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="secondary" disabled={pending || need > remaining} onClick={() => rerun(q)}>
                    Refazer · {plural(need, "requisição", "requisições")}
                  </Button>
                  <button
                    type="button"
                    onClick={() => start(async () => setSavedList(await prospectSavedDelete(q.id)))}
                    aria-label={`Apagar a busca salva ${q.label}`}
                    className="h-9 rounded-full px-3 text-[0.8125rem] text-ink-300 hover:bg-white/[0.05] hover:text-ink-50"
                  >
                    Apagar
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
  const panelHead = (
    <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 pt-4 pb-1 md:px-5 md:pt-5">
      <h2 id="buscar" className="text-[1.125rem] font-semibold tracking-tight text-ink-50">
        Buscar empresas
      </h2>
      {quota}
    </header>
  );

  const results = result && (
    <div className="grid min-w-0 gap-3">
      <div className="card-3d tint-mint rounded-[24px] p-4 md:p-5">
        <p aria-live="polite" className="text-[0.9375rem] leading-relaxed text-ink-200">
          <span className="font-headline mr-1 text-[1.5rem] leading-none text-ink-50">{result.leads.length} empresas</span> perto de {result.area}
          <span className="text-ink-400">
            {" "}
            · usou {result.requests} {result.requests === 1 ? "requisição" : "requisições"}
            {result.cached > 0 && ` (${result.cached === result.requests ? "do cache" : `${result.cached} do cache`})`}
          </span>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={saveQuery} disabled={pending} className="chip-3d inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[0.8125rem] text-ink-100 disabled:opacity-60">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M4 2.5h8v11l-4-2.6-4 2.6z" strokeLinejoin="round" />
            </svg>
            Salvar esta busca
          </button>
          {/* só o nicho escolhido vai para o Agente: nada dos resultados da busca */}
          {category && sitesIncluded && (
            <Link
              href={agentHref(
                `Vou oferecer site para ${category.label.toLowerCase()} que ainda não têm site. Escreva um roteiro curto de ligação, uma mensagem de WhatsApp para marcar a conversa e quanto cobrar por um site simples.`,
              )}
              className="chip-3d inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[0.8125rem] text-signal"
            >
              <AreaIcon name="agente" size={14} />
              Roteiro de abordagem com o Agente FORGE
            </Link>
          )}
          {savedMsg && (
            <span role="status" className="basis-full text-[0.8125rem] text-ink-300">
              {savedMsg}
            </span>
          )}
        </div>
      </div>

      {result.saturated && (
        <div className="rounded-2xl border border-warn/40 bg-warn/5 p-4 text-[0.875rem] leading-relaxed text-ink-200 md:p-5">
          {!category ? (
            <p>Mostrando as empresas mais próximas do centro. Escolha um nicho da lista para buscar a área inteira.</p>
          ) : result.requests > 1 ? (
            <p>
              Ainda há mais {category.label.toLowerCase()} do que esta busca alcança. Para ver o restante, escolha um ponto
              mais específico, como um bairro.
            </p>
          ) : (
            <>
              <p>
                Esta área tem mais de 100 {category.label.toLowerCase()}. Para buscar a área inteira, dividimos em áreas
                menores: usa até <strong className="text-ink-50">{limits.splitBudget} requisições</strong> (restam{" "}
                {remaining}).
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <Button onClick={split} disabled={pending || remaining < 4} size="sm">
                  {pending ? "Buscando…" : "Dividir e buscar"}
                </Button>
                {remaining < 4 && <span className="text-ink-400">São necessárias pelo menos 4 requisições.</span>}
              </div>
            </>
          )}
        </div>
      )}

      {/* números da busca: tocar filtra a lista (sem gastar requisição) */}
      <div role="group" aria-label="Resumo da busca" className="grid grid-cols-3 gap-2 md:gap-3">
        {[
          { id: "todas", label: "encontradas", value: counts.all, on: !noSite && !onlyWhats, act: () => (setNoSite(false), setOnlyWhats(false)) },
          { id: "sem-site", label: "sem site", value: counts.noSite, on: noSite, act: () => setNoSite((v) => !v) },
          { id: "whats", label: "com WhatsApp", value: counts.whats, on: onlyWhats, act: () => setOnlyWhats((v) => !v) },
        ].map((c) => (
          <button key={c.id} type="button" aria-pressed={c.on} onClick={c.act} className="chip-3d grid min-w-0 gap-1 rounded-[18px] px-3 py-3 text-left md:px-4">
            <span className="font-headline text-[1.5rem] leading-none text-ink-50 md:text-[1.875rem]">{c.value}</span>
            <span className={cn("truncate text-[0.75rem] md:text-[0.8125rem]", c.on ? "text-signal" : "text-ink-300")}>{c.label}</span>
          </button>
        ))}
      </div>

      {/* filtros da lista: só no navegador, não gastam requisição */}
      <div className="card-3d flex flex-col gap-3 rounded-[22px] p-3 sm:flex-row sm:flex-wrap sm:items-center md:p-3.5">
        <label className="min-w-0 sm:min-w-48 sm:flex-1">
          <span className="sr-only">Filtrar resultados por nome ou endereço</span>
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar por nome ou rua"
            className="well-3d h-10 w-full rounded-full px-4 text-[0.875rem] text-ink-50 outline-none placeholder:text-ink-500"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2 text-[0.8125rem]">
          <label className="chip-3d inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-ink-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal">
            <input type="checkbox" checked={onlyPhone} onChange={(e) => setOnlyPhone(e.target.checked)} className="sr-only" />
            Só com telefone
          </label>
          <span role="group" aria-label="Ordenar" className="well-3d flex rounded-full p-1">
            {(
              [
                ["chance", "Melhor chance"],
                ["dist", "Mais perto"],
              ] as const
            ).map(([id, text]) => (
              <button
                key={id}
                type="button"
                aria-pressed={sort === id}
                onClick={() => setSort(id)}
                className={cn("h-7 px-3 text-[0.75rem]", segmentClass(sort === id))}
              >
                {text}
              </button>
            ))}
          </span>
          <span className="px-1 text-[0.75rem] text-ink-400 tabular-nums">
            {shown.length} de {result.leads.length}
          </span>
        </div>
      </div>

      <ul className={cn("grid grid-cols-1 gap-3", withMap ? "md:grid-cols-2 xl:grid-cols-1" : "md:grid-cols-2")}>
        {shown.slice(0, visible).map((lead) => {
          const on = selected === lead.id;
          const wa = lead.phones.map(whatsapp).find(Boolean);
          const tel = lead.phones[0] && digits(lead.phones[0]);
          const sc = scores.get(lead.id);
          return (
            <li
              key={lead.id}
              id={`lead-${lead.id}`}
              data-hover=""
              data-on={on || undefined}
              className={cn("row-3d relative flex min-w-0 flex-col overflow-hidden rounded-[22px]", on && "z-10")}
            >
              {/* tocar na empresa abre as ações; os contatos ficam fora do botão */}
              <button
                type="button"
                aria-expanded={on}
                onClick={() => setSelected(on ? null : lead.id)}
                className="flex flex-col gap-2.5 p-4 pb-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal md:p-5 md:pb-3"
              >
                <span className="flex items-start gap-3">
                  <span className="min-w-0 flex-1 text-[0.9375rem] font-medium text-ink-50">{lead.name}</span>
                  {sc && <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-medium", TONE_CHIP[CHANCE_TONE[sc.chance]])}>{sc.label}</span>}
                </span>
                {sc && <span className="text-[0.75rem] text-ink-300">{sc.reasons.join(" · ")}</span>}
                {(lead.category || lead.address) && (
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    {lead.category && <Tag>{lead.category}</Tag>}
                    {lead.address && <span className="min-w-0 text-[0.8125rem] leading-relaxed text-ink-400">{lead.address}</span>}
                  </span>
                )}
              </button>
              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-4 text-[0.8125rem] md:px-5 md:pb-5">
                {lead.phones.map((p) => (
                  <a key={p} href={`tel:${digits(p) ? `+${digits(p)}` : p}`} className="text-signal hover:underline">
                    {p}
                  </a>
                ))}
                {lead.websites.map((w) => (
                  <a key={w} href={w} target="_blank" rel="noopener noreferrer nofollow" className="text-ink-200 underline underline-offset-2 hover:text-ink-50">
                    Site atual
                  </a>
                ))}
                {!lead.websites.length && <span className="rounded-full bg-signal/12 px-2.5 text-[0.75rem] leading-6 font-medium text-signal">Sem site</span>}
              </div>
              {on && (
                <div className="grid grid-cols-1 gap-2 border-t border-white/[0.06] p-4 sm:grid-cols-2 md:p-5">
                  {wa ? (
                    <a href={`https://wa.me/${wa}?text=${encodeURIComponent(waText(lead.name))}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md", "h-11")}>
                      Enviar no WhatsApp
                    </a>
                  ) : tel ? (
                    <a href={`tel:+${tel}`} className={buttonClass("secondary", "md", "h-11")}>
                      Ligar
                    </a>
                  ) : (
                    <span className="inline-flex h-11 items-center justify-center rounded-full border border-white/[0.06] px-4 text-[0.8125rem] text-ink-400">
                      Sem telefone: vá pessoalmente
                    </span>
                  )}
                  {sitesIncluded ? (
                    <StartSiteButton name={lead.name} niche={result.categoryId} />
                  ) : (
                    <Link href="/planos" className={buttonClass("primary", "md", "h-11")}>
                      Criar o site: ver planos com IA
                    </Link>
                  )}
                  {!wa && tel && <p className="text-[0.75rem] text-ink-400 sm:col-span-2">Número fixo: sem WhatsApp, ligue.</p>}
                </div>
              )}
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="card-3d rounded-[22px] p-5 md:col-span-2 xl:col-span-1">
            <EmptyState inline icon="prospeccao" title="Nenhuma empresa com esses filtros.">
              Tire um filtro ou procure por outro nome ou rua.
            </EmptyState>
          </li>
        )}
      </ul>
      {shown.length > visible && (
        <div className="mt-1">
          <Button variant="secondary" size="sm" onClick={() => setVisible((v) => v + PAGE)}>
            Mostrar mais
          </Button>
        </div>
      )}

      <p className="mt-3 text-xs leading-relaxed text-ink-400">
        Dados de estabelecimentos: {result.attribution}.{" "}
        {cacheOn ? "Resultados podem ser reaproveitados por até 30 dias em buscas iguais." : "Os resultados não ficam salvos: refazer a busca usa uma nova requisição."}
      </p>
    </div>
  );

  const searchLabel = pending ? "Buscando…" : !picked ? "Toque no mapa" : areas.length > 1 ? `Buscar nas ${areas.length} áreas` : "Buscar nesta área";
  const mapHud = (
    <>
      {/* território: o que o próximo toque faz e o tamanho real da busca */}
      <p className="map-hud absolute top-3 left-3 max-w-[calc(100%-5.5rem)] rounded-2xl px-3.5 py-2 text-[0.75rem] leading-snug text-ink-200">
        {adding ? (
          <span className="text-signal">Toque no mapa para marcar a área {areas.length + 1}</span>
        ) : areas.length === 0 ? (
          "Toque no mapa para marcar a área da busca"
        ) : (
          <>
            <span className="font-medium text-ink-50">{plural(areas.length, "área", "áreas")}</span> · raio de {km(limits.radius)} cada
            {result &&
              (pins ? (
                <>
                  {" "}
                  · <span className="font-medium text-ink-50">{shown.length}</span> no mapa
                </>
              ) : (
                " · empresas ocultas"
              ))}
          </>
        )}
      </p>
      {/* liga e desliga as empresas da última busca no mapa (a busca e a lista continuam) */}
      {result && (
        <div className="map-hud absolute bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-full py-1 pr-3 pl-1 text-[0.6875rem] text-ink-300">
          <button
            type="button"
            role="switch"
            aria-checked={pins}
            onClick={() => setPins((v) => !v)}
            className="group flex items-center gap-2 rounded-full py-0.5 pr-1 pl-0.5 text-[0.75rem] font-medium text-ink-100 hover:text-ink-50"
          >
            <span
              aria-hidden="true"
              className={cn(
                "relative h-5 w-9 rounded-full border transition-colors",
                pins ? "border-signal/60 bg-signal/25" : "border-white/15 bg-white/[0.06] group-hover:border-white/25",
              )}
            >
              <span className={cn("absolute top-[2px] size-3.5 rounded-full transition-[left,background-color] motion-reduce:transition-none", pins ? "left-[18px] bg-signal" : "left-[2px] bg-ink-300")} />
            </span>
            Empresas da última busca
          </button>
          {pins && shown.length > 0 && (
            <ul aria-label="Legenda do mapa" className="flex items-center gap-3">
              {(["alta", "media", "baixa"] as const).map((c) => (
                <li key={c} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: PIN_COLOR[c], boxShadow: c === "alta" ? `0 0 8px ${PIN_COLOR.alta}` : undefined }} />
                  <span className="font-medium text-ink-100 tabular-nums">{chances[c]}</span> {CHANCE_SHORT[c]}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );

  return (
    <section aria-labelledby="buscar" className="mt-8 md:mt-10 lg:mt-7">
      {withMap ? (
        // celular: busca → mapa → resultados; tablet: busca e mapa lado a lado, resultados embaixo;
        // computador: busca e resultados à esquerda e o mapa fixo à direita
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:gap-5 xl:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:grid-rows-[auto_1fr] xl:gap-6">
          <div className="card-3d min-w-0 self-start overflow-hidden rounded-[24px] md:col-start-1 md:row-start-1">
            {panelHead}
            <PanelStep n={1} title="O que buscar">
              {nicheField}
              {freeField}
            </PanelStep>
            <PanelStep n={2} title="Onde buscar">
              <form onSubmit={locate} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <label className="sr-only" htmlFor="ir-para">
                  Ir para cidade ou bairro
                </label>
                <input id="ir-para" name="place" value={place} onChange={(e) => setPlace(e.target.value)} required maxLength={80} placeholder="Ir para: Piracicaba, SP" autoComplete="off" className={field} />
                <Button type="submit" variant="secondary" disabled={pending} className="h-12">
                  Ir
                </Button>
              </form>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.8125rem] text-ink-400">
                <button
                  type="button"
                  onClick={locateMe}
                  disabled={locating}
                  className="chip-3d inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-ink-200 disabled:opacity-60"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <circle cx="8" cy="8" r="4.5" />
                    <path d="M8 1v2.5M8 12.5V15M1 8h2.5M12.5 8H15" strokeLinecap="round" />
                  </svg>
                  {locating ? "Localizando…" : "Usar minha localização"}
                </button>
                ou toque no mapa
              </p>
            </PanelStep>
            <PanelStep n={3} title="Áreas" aside={`${areas.length}/${MAX_AREAS} · raio de ${km(limits.radius)}`}>
              <ul aria-label="Áreas da busca" className="grid gap-2">
                {areas.length === 0 && <li className="text-[0.8125rem] leading-relaxed text-ink-300">Nenhuma área ainda. Toque no mapa, use “Ir” ou sua localização.</li>}
                {areas.map((a, i) => {
                  const last = i === areas.length - 1;
                  return (
                    <li
                      key={`${a.center.join(",")}-${i}`}
                      className={cn(
                        "flex min-w-0 items-center gap-3 rounded-xl border py-2 pr-1.5 pl-2.5",
                        last && !adding ? "border-signal/35 bg-signal/[0.06]" : "border-white/[0.07] bg-white/[0.02]",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full border-2 border-signal font-mono text-[0.75rem] font-semibold",
                          last ? "bg-signal text-void" : "text-signal",
                        )}
                      >
                        {i + 1}
                      </span>
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate text-[0.875rem] text-ink-50">{a.label === MAP_LABEL ? "Ponto no mapa" : a.label}</span>
                        <span className="text-[0.6875rem] text-ink-400">
                          Área {i + 1} · raio de {km(limits.radius)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setAreas((list) => list.filter((_, j) => j !== i))}
                        aria-label={`Tirar a área ${i + 1}`}
                        className="grid size-8 shrink-0 place-items-center rounded-full text-ink-300 hover:bg-white/[0.08] hover:text-ink-50"
                      >
                        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                          <path d="m4 4 8 8M12 4l-8 8" />
                        </svg>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {areas.length > 0 && areas.length < MAX_AREAS && (
                <button
                  type="button"
                  onClick={() => setAdding((v) => !v)}
                  aria-pressed={adding}
                  className={cn(
                    "flex h-10 items-center justify-center rounded-xl border border-dashed text-[0.8125rem] transition-colors",
                    adding ? "border-signal/60 bg-signal/[0.06] text-signal" : "border-white/15 text-ink-200 hover:border-white/30 hover:text-ink-50",
                  )}
                >
                  {adding ? "Toque no mapa para a nova área (cancelar)" : `+ Adicionar área (até ${MAX_AREAS})`}
                </button>
              )}
              {areas.length > 0 && !adding && <p className="text-[0.75rem] text-ink-400">Toque no mapa para mover a área {areas.length} ou arraste o número.</p>}
            </PanelStep>
            <form id={SEARCH_FORM} onSubmit={search} className="grid gap-3 border-t border-white/[0.06] bg-black/20 px-4 py-4 md:px-5">
              {hint}
              <Button type="submit" disabled={pending || cost > remaining || !picked} className="h-12 w-full">
                {searchLabel}
              </Button>
            </form>
            {savedBox}
          </div>

          <div className="min-w-0 md:col-start-2 md:row-start-1 xl:sticky xl:top-[calc(var(--header-h)+1rem)] xl:row-span-2 xl:self-start">
            <div className="card-glass overflow-hidden rounded-[24px]">
              <ProspectMap
                mapKey={mapKey}
                areas={areas.map((a) => ({ center: a.center, label: a.label === MAP_LABEL ? "" : a.label }))}
                radius={limits.radius}
                onMoveArea={moveArea}
                leads={pins ? shown : NO_LEADS}
                fitTo={result?.leads ?? null}
                focus={focus}
                onPick={onPick}
                selectedId={pins ? selected : null}
                onSelect={onSelect}
                searching={pending}
                scores={scores}
              >
                {mapHud}
              </ProspectMap>
            </div>
          </div>

          <div className="grid min-w-0 content-start gap-3 md:col-span-2 md:row-start-2 xl:col-span-1 xl:col-start-1">
            {errorBox}
            {results}
          </div>
        </div>
      ) : (
        <>
          <div className="card-3d overflow-hidden rounded-[24px]">
            {panelHead}
            <form onSubmit={search} className="grid grid-cols-1 gap-4 px-4 pt-3 pb-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end md:px-5 md:pb-5">
              {nicheField}
              <label className="grid gap-2">
                <span className={label}>Cidade ou bairro</span>
                <input name="place" value={place} onChange={(e) => setPlace(e.target.value)} required maxLength={80} placeholder="Piracicaba, SP" autoComplete="off" className={field} />
              </label>
              <Button type="submit" disabled={pending || remaining === 0} className="h-12 md:w-40">
                {pending ? "Buscando…" : "Buscar"}
              </Button>
              {free && <div className="md:col-span-full">{freeField}</div>}
              <div className="md:col-span-full">{hint}</div>
            </form>
            {savedBox}
          </div>
          <div className="mt-4 grid gap-3">
            {errorBox}
            {results}
          </div>
        </>
      )}
    </section>
  );
}
