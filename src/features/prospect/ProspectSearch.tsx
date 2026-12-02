"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { agentHref } from "@/features/agent/link";
import type { LonLat } from "@/integrations/tomtom";
import { cn } from "@/lib/utils/cn";
import { prospectLocate, prospectSearch, prospectSplit, type ProspectLead, type ProspectResponse, type ProspectUsage } from "./actions";
import { prospectCategories, type ProspectLimits } from "./config";
import { NichePicker } from "./NichePicker";
import { clearSavedSearches, SAVED_MAX_AGE, savedKey } from "./saved-search";
import { StartSiteButton } from "./StartSiteButton";
import { EmptyState } from "@/components/ui/EmptyState";

// o mapa (Leaflet) só carrega para quem escolhe área no mapa
const ProspectMap = dynamic(() => import("./ProspectMap"), {
  ssr: false,
  loading: () => <div className="h-[360px] w-full bg-ink-950 md:h-[460px]" />,
});

const field =
  "h-12 w-full rounded-xl border border-white/12 bg-void/60 px-4 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal/70";
const label = "text-[0.8125rem] text-ink-300";
const km = (m: number) =>
  m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
const digits = (phone: string) => phone.replace(/\D/g, "");
/** Celular brasileiro (+55 DDD 9XXXX-XXXX): oferece WhatsApp. */
const whatsapp = (phone: string) => {
  const d = digits(phone);
  return d.length === 13 && d.startsWith("55") && d[4] === "9" ? d : null;
};
/** Mensagem inicial: pede a ligação ou a visita, em vez de vender por texto. */
const waText = (name: string) =>
  `Olá, ${name}! Tudo bem? Preparei uma ideia de site para vocês e queria mostrar. Posso ligar rapidinho ou passar aí?`;
const PAGE = 60;

type Ok = Extract<ProspectResponse, { ok: true }>;
type Result = Ok & { categoryId: string | null };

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
}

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

function Search({ limits, initialUsage, mapKey, cacheOn, userId }: Props) {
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
  const [selected, setSelected] = useState<string | null>(saved?.selected ?? null);
  // modo mapa
  const [picked, setPicked] = useState<LonLat | null>(saved?.picked ?? null);
  const [areaLabel, setAreaLabel] = useState<string | null>(saved?.areaLabel ?? null);
  const [focus, setFocus] = useState<{ center: LonLat; zoom: number } | null>(
    saved?.picked && !saved.result ? { center: saved.picked, zoom: limits.radius > 10_000 ? 10 : 12 } : null,
  );
  const [place, setPlace] = useState(saved?.place ?? "");
  const [query, setQuery] = useState(saved?.query ?? "");

  const remaining = Math.max(0, usage.quota - usage.used);
  const free = categoryId === "livre";
  const category = prospectCategories.find((c) => c.id === result?.categoryId);

  const shown = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return (result?.leads ?? []).filter(
      (l: ProspectLead) =>
        (!term || l.name.toLowerCase().includes(term) || l.address.toLowerCase().includes(term)) &&
        (!onlyPhone || l.phones.length > 0) &&
        (!noSite || l.websites.length === 0),
    );
  }, [result, filter, onlyPhone, noSite]);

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
    const s: Saved = { v: 1, at: searchedAt || Date.now(), categoryId, place, query, result, filter, onlyPhone, noSite, selected, picked, areaLabel, visible };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(s));
      clearSavedSearches(storageKey); // buscas de outra conta neste navegador
    } catch {
      // sem armazenamento (modo privado, cheio): a busca só não sobrevive à saída da página
    }
  }, [storageKey, searchedAt, categoryId, place, query, result, filter, onlyPhone, noSite, selected, picked, areaLabel, visible]);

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
    setNoSite(false);
    setSelected(null);
    setSearchedAt(Date.now());
    setResult({ ...res, categoryId: catId });
  };

  // onSubmit (e não form action): o React 19 limparia os campos após cada envio
  const locate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    start(async () => {
      const res = await prospectLocate(place);
      if (!res.ok) return setError(res.error);
      setError(null);
      setPicked(res.center);
      setAreaLabel(res.title);
      setFocus({ center: res.center, zoom: limits.radius > 10_000 ? 10 : 12 });
    });
  };

  const onPick = useCallback((center: LonLat) => {
    setPicked(center);
    setAreaLabel("área escolhida no mapa");
  }, []);

  const search = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const catId = free ? null : categoryId;
    start(async () => {
      const where = withMap ? { center: picked ?? undefined, areaLabel } : { place };
      apply(await prospectSearch({ ...where, categoryId: catId ?? undefined, query }), catId);
    });
  };

  const split = () =>
    result?.categoryId &&
    start(async () => {
      apply(await prospectSplit({ center: result.center, categoryId: result.categoryId, area: result.area }), result.categoryId);
    });

  const typePicker = <NichePicker value={categoryId} onChange={setCategoryId} otherId="livre" name="tipo" className="md:col-span-full" />;
  const freeField = free && (
    <label className="grid gap-2 md:col-span-full">
      <span className={label}>O que você procura?</span>
      <input name="query" value={query} onChange={(e) => setQuery(e.target.value)} required maxLength={60} placeholder="ex.: dentista, gráfica, autoescola" autoComplete="off" className={field} />
    </label>
  );
  const hint = (
    <p className="text-[0.8125rem] leading-relaxed text-ink-400 md:col-span-full">
      Raio de {km(limits.radius)} a partir do {withMap ? "ponto escolhido" : "centro do local"} · cada busca usa 1 requisição.
      {free && " Fora da lista, a busca mostra só as empresas mais próximas do centro."}
    </p>
  );

  return (
    <section aria-labelledby="buscar" className="mt-10 md:mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="buscar" className="font-display text-2xl text-ink-50 md:text-3xl">
          Buscar empresas
        </h2>
        <div className="min-w-48">
          <p className="label-sys flex justify-between gap-4 text-[0.625rem] text-ink-400">
            <span>Requisições do mês</span>
            <span className="text-ink-100">
              {usage.used} / {usage.quota}
            </span>
          </p>
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-signal-dim" style={{ width: `${usage.quota ? Math.min(100, (usage.used / usage.quota) * 100) : 0}%` }} />
          </div>
        </div>
      </div>

      {withMap ? (
        <div className="card-glass mt-6 overflow-hidden rounded-[28px]">
          <form onSubmit={locate} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-white/[0.06] p-4 md:p-5">
            <label className="sr-only" htmlFor="ir-para">
              Ir para cidade ou bairro
            </label>
            <input id="ir-para" name="place" value={place} onChange={(e) => setPlace(e.target.value)} required maxLength={80} placeholder="Ir para: Piracicaba, SP" autoComplete="off" className={field} />
            <Button type="submit" variant="secondary" disabled={pending} className="h-12">
              Ir
            </Button>
          </form>
          <ProspectMap
            mapKey={mapKey}
            center={picked}
            radius={limits.radius}
            leads={shown}
            fitTo={result?.leads ?? null}
            focus={focus}
            onPick={onPick}
            selectedId={selected}
            onSelect={onSelect}
            searching={pending}
          />
          <form onSubmit={search} className="grid grid-cols-1 gap-4 border-t border-white/[0.06] p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:p-5">
            {typePicker}
            {freeField}
            {hint}
            <Button type="submit" disabled={pending || remaining === 0 || !picked} className="h-12 md:col-start-2 md:w-56">
              {pending ? "Buscando…" : picked ? "Buscar nesta área" : "Toque no mapa"}
            </Button>
          </form>
        </div>
      ) : (
        <form onSubmit={search} className="card-glass mt-6 grid grid-cols-1 gap-4 rounded-[28px] p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:p-7">
          <label className="grid gap-2 md:col-span-full">
            <span className={label}>Cidade ou bairro</span>
            <input name="place" value={place} onChange={(e) => setPlace(e.target.value)} required maxLength={80} placeholder="Piracicaba, SP" autoComplete="off" className={field} />
          </label>
          {typePicker}
          {freeField}
          {hint}
          <Button type="submit" disabled={pending || remaining === 0} className="h-12 md:col-start-2 md:w-44">
            {pending ? "Buscando…" : "Buscar"}
          </Button>
        </form>
      )}

      <p role="alert" className="mt-4 min-h-5 text-[0.875rem] text-danger">
        {error}
      </p>

      {result && (
        <div className="mt-2">
          <p aria-live="polite" className="text-[0.9375rem] text-ink-200">
            <span className="font-medium text-ink-50">{result.leads.length} empresas</span> perto de {result.area}
            <span className="text-ink-400">
              {" "}
              · usou {result.requests} {result.requests === 1 ? "requisição" : "requisições"}
              {result.cached > 0 && ` (${result.cached === result.requests ? "do cache" : `${result.cached} do cache`})`}
            </span>
          </p>
          {/* só o nicho escolhido vai para o Agente: nada dos resultados da busca */}
          {category && (
            <Link
              href={agentHref(
                `Vou oferecer site para ${category.label.toLowerCase()} que ainda não têm site. Escreva um roteiro curto de ligação, uma mensagem de WhatsApp para marcar a conversa e quanto cobrar por um site simples.`,
              )}
              className="mt-2 inline-block text-[0.8125rem] text-signal underline underline-offset-2"
            >
              Roteiro de abordagem com o Agente FORGE
            </Link>
          )}

          {result.saturated && (
            <div className="mt-4 rounded-2xl border border-warn/40 bg-warn/5 p-4 text-[0.875rem] leading-relaxed text-ink-200 md:p-5">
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

          {/* filtros da lista: só no navegador, não gastam requisição */}
          <div className="card-glass mt-6 flex flex-col gap-3 rounded-[22px] p-3 sm:flex-row sm:items-center sm:justify-between md:p-4">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Filtrar resultados por nome ou endereço</span>
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filtrar por nome ou rua"
                className="h-10 w-full rounded-full border border-white/12 bg-void/60 px-4 text-[0.875rem] text-ink-50 outline-none placeholder:text-ink-500 focus:border-signal/70"
              />
            </label>
            <div className="flex flex-wrap items-center gap-4 text-[0.8125rem] text-ink-300">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={onlyPhone} onChange={(e) => setOnlyPhone(e.target.checked)} className="accent-[#2dff85]" />
                Só com telefone
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={noSite} onChange={(e) => setNoSite(e.target.checked)} className="accent-[#2dff85]" />
                Sem site
              </label>
              <span className="font-mono text-[0.6875rem] text-ink-400">
                {shown.length} de {result.leads.length}
              </span>
            </div>
          </div>

          <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {shown.slice(0, visible).map((lead) => {
              const on = selected === lead.id;
              const wa = lead.phones.map(whatsapp).find(Boolean);
              const tel = lead.phones[0] && digits(lead.phones[0]);
              return (
                <li
                  key={lead.id}
                  id={`lead-${lead.id}`}
                  className={cn("card-glass relative flex min-w-0 flex-col overflow-hidden rounded-[22px]", on && "z-10 border-signal/60")}
                >
                  {/* tocar na empresa abre as ações; os contatos ficam fora do botão */}
                  <button
                    type="button"
                    aria-expanded={on}
                    onClick={() => setSelected(on ? null : lead.id)}
                    className="flex flex-col gap-3 p-4 pb-3 text-left transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal md:p-5 md:pb-3"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0 text-[0.9375rem] font-medium text-ink-50">{lead.name}</span>
                      <span className="shrink-0 font-mono text-[0.6875rem] text-ink-400">{km(lead.distance)}</span>
                    </span>
                    {lead.category && <Tag className="self-start">{lead.category}</Tag>}
                    {lead.address && <span className="text-[0.8125rem] leading-relaxed text-ink-400">{lead.address}</span>}
                  </button>
                  <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 px-4 pb-4 text-[0.8125rem] md:px-5 md:pb-5">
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
                        <a
                          href={`https://wa.me/${wa}?text=${encodeURIComponent(waText(lead.name))}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-forge btn-line h-11 px-4 text-sm font-medium [--cut:9px]"
                        >
                          Enviar no WhatsApp
                        </a>
                      ) : tel ? (
                        <a
                          href={`tel:+${tel}`}
                          className="btn-forge btn-line h-11 px-4 text-sm font-medium [--cut:9px]"
                        >
                          Ligar
                        </a>
                      ) : (
                        <span className="inline-flex h-11 items-center justify-center rounded-full border border-white/[0.06] px-4 text-[0.8125rem] text-ink-400">
                          Sem telefone: vá pessoalmente
                        </span>
                      )}
                      <StartSiteButton name={lead.name} niche={result.categoryId} />
                      {!wa && tel && <p className="text-[0.75rem] text-ink-400 sm:col-span-2">Número fixo: sem WhatsApp, ligue.</p>}
                    </div>
                  )}
                </li>
              );
            })}
            {shown.length === 0 && (
              <li className="card-glass rounded-[22px] p-5 md:col-span-2">
                <EmptyState inline icon="prospeccao" title="Nenhuma empresa com esses filtros.">
                  Tire um filtro ou procure por outro nome ou rua.
                </EmptyState>
              </li>
            )}
          </ul>
          {shown.length > visible && (
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={() => setVisible((v) => v + PAGE)}>
                Mostrar mais
              </Button>
            </div>
          )}

          <p className="mt-6 text-xs leading-relaxed text-ink-400">
            Dados de estabelecimentos: {result.attribution}.{" "}
            {cacheOn
              ? "Resultados podem ser reaproveitados por até 30 dias em buscas iguais."
              : "Os resultados não ficam salvos: refazer a busca usa uma nova requisição."}
          </p>
        </div>
      )}
    </section>
  );
}
