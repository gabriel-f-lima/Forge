"use client";

import dynamic from "next/dynamic";
import { useCallback, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import type { LonLat } from "@/integrations/tomtom";
import { prospectLocate, prospectSearch, prospectSplit, type ProspectResponse, type ProspectUsage } from "./actions";
import { prospectCategories, type ProspectLimits } from "./config";

// o mapa (Leaflet) só carrega para quem escolhe área no mapa
const ProspectMap = dynamic(() => import("./ProspectMap"), {
  ssr: false,
  loading: () => <div className="h-[360px] w-full bg-ink-950 md:h-[460px]" />,
});

const field =
  "h-12 w-full border border-ink-600 bg-void px-4 text-[0.9375rem] text-ink-50 outline-none transition-colors placeholder:text-ink-500 focus:border-signal";
const label = "label-sys text-[0.625rem] text-ink-400";
const km = (m: number) =>
  m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const PAGE = 60;

type Ok = Extract<ProspectResponse, { ok: true }>;

interface Props {
  limits: ProspectLimits;
  initialUsage: ProspectUsage;
  /** Chave pública do mapa; null = busca pelo nome do local. */
  mapKey: string | null;
}

export function ProspectSearch({ limits, initialUsage, mapKey }: Props) {
  const withMap = mapKey !== null;
  const [usage, setUsage] = useState(initialUsage);
  const [categoryId, setCategoryId] = useState<string>(prospectCategories[0].id);
  const [result, setResult] = useState<(Ok & { categoryId: string | null }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const [pending, start] = useTransition();
  // modo mapa
  const [picked, setPicked] = useState<LonLat | null>(null);
  const [areaLabel, setAreaLabel] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ center: LonLat; zoom: number } | null>(null);

  const remaining = Math.max(0, usage.quota - usage.used);
  const free = categoryId === "livre";
  const category = prospectCategories.find((c) => c.id === result?.categoryId);

  const apply = (res: ProspectResponse, catId: string | null) => {
    if (res.usage) setUsage(res.usage);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    setVisible(PAGE);
    setResult({ ...res, categoryId: catId });
  };

  // onSubmit (e não form action): o React 19 limparia os campos após cada envio
  const locate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const place = new FormData(e.currentTarget).get("place");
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
    const form = new FormData(e.currentTarget);
    const catId = free ? null : categoryId;
    start(async () => {
      const where = withMap ? { center: picked ?? undefined, areaLabel } : { place: form.get("place") };
      apply(await prospectSearch({ ...where, categoryId: catId ?? undefined, query: form.get("query") }), catId);
    });
  };

  const split = () =>
    result?.categoryId &&
    start(async () => {
      apply(await prospectSplit({ center: result.center, categoryId: result.categoryId, area: result.area }), result.categoryId);
    });

  const typeField = (
    <label className="grid gap-2">
      <span className={label}>Tipo de estabelecimento</span>
      <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={field}>
        {prospectCategories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
        <option value="livre">Outro (descrever)</option>
      </select>
    </label>
  );
  const freeField = free && (
    <label className="grid gap-2 md:col-span-2">
      <span className={label}>O que você procura?</span>
      <input name="query" required maxLength={60} placeholder="ex.: cafeteria, gráfica, autoescola" autoComplete="off" className={field} />
    </label>
  );
  const hint = (
    <p className="text-[0.8125rem] leading-relaxed text-ink-500 md:col-span-3">
      Raio de {km(limits.radius)} a partir do {withMap ? "ponto escolhido" : "centro do local"} · cada busca usa 1 requisição.
      {free && " Sem um tipo da lista, a busca mostra só as empresas mais próximas do centro."}
    </p>
  );

  return (
    <section aria-labelledby="buscar" className="mt-14 md:mt-20">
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
          <div aria-hidden="true" className="mt-2 h-1.5 bg-ink-800">
            <div className="h-full bg-signal-dim" style={{ width: `${usage.quota ? Math.min(100, (usage.used / usage.quota) * 100) : 0}%` }} />
          </div>
        </div>
      </div>

      {withMap ? (
        <div className="mt-6 border border-ink-700 bg-ink-950">
          <form onSubmit={locate} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-ink-700 p-4 md:p-5">
            <label className="sr-only" htmlFor="ir-para">
              Ir para cidade ou bairro
            </label>
            <input id="ir-para" name="place" required maxLength={80} placeholder="Ir para: Piracicaba, SP" autoComplete="off" className={field} />
            <Button type="submit" variant="secondary" disabled={pending} className="h-12">
              Ir
            </Button>
          </form>
          <ProspectMap
            mapKey={mapKey}
            center={picked}
            radius={limits.radius}
            leads={result?.leads ?? []}
            focus={focus}
            onPick={onPick}
            searching={pending}
          />
          <form onSubmit={search} className="grid grid-cols-1 gap-3 border-t border-ink-700 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:p-5">
            {typeField}
            <Button type="submit" disabled={pending || remaining === 0 || !picked} className="h-12 md:w-56">
              {pending ? "Buscando…" : picked ? "Buscar nesta área" : "Toque no mapa"}
            </Button>
            {freeField}
            {hint}
          </form>
        </div>
      ) : (
        <form onSubmit={search} className="mt-6 grid grid-cols-1 gap-3 border border-ink-700 bg-ink-950 p-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-end md:p-6">
          <label className="grid gap-2">
            <span className={label}>Cidade ou bairro</span>
            <input name="place" required maxLength={80} placeholder="Piracicaba, SP" autoComplete="off" className={field} />
          </label>
          {typeField}
          <Button type="submit" disabled={pending || remaining === 0} className="h-12 md:w-44">
            {pending ? "Buscando…" : "Buscar"}
          </Button>
          {freeField}
          {hint}
        </form>
      )}

      <p role="alert" className="mt-4 min-h-5 text-[0.875rem] text-danger">
        {error}
      </p>

      {result && (
        <div className="mt-2">
          <p aria-live="polite" className="text-[0.9375rem] text-ink-200">
            <span className="font-medium text-ink-50">{result.leads.length} empresas</span> perto de {result.area}
            <span className="text-ink-500">
              {" "}
              · usou {result.requests} {result.requests === 1 ? "requisição" : "requisições"}
            </span>
          </p>

          {result.saturated && (
            <div className="mt-4 border border-warn/40 bg-warn/5 p-4 text-[0.875rem] leading-relaxed text-ink-200 md:p-5">
              {!category ? (
                <p>Mostrando as empresas mais próximas do centro. Escolha um tipo da lista para buscar a área inteira.</p>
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

          <ul className="mt-6 grid grid-cols-1 gap-px border border-ink-700 bg-ink-700 md:grid-cols-2">
            {result.leads.slice(0, visible).map((lead) => (
              <li key={lead.id} className="flex min-w-0 flex-col gap-3 bg-ink-950 p-4 md:p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-[0.9375rem] font-medium text-ink-50">{lead.name}</p>
                  <span className="shrink-0 font-mono text-[0.6875rem] text-ink-500">{km(lead.distance)}</span>
                </div>
                {lead.category && <Tag className="self-start">{lead.category}</Tag>}
                {lead.address && <p className="text-[0.8125rem] leading-relaxed text-ink-400">{lead.address}</p>}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
                  {lead.phones.map((p) => (
                    <a key={p} href={tel(p)} className="text-signal hover:underline">
                      {p}
                    </a>
                  ))}
                  {lead.websites.map((w) => (
                    <a key={w} href={w} target="_blank" rel="noopener noreferrer nofollow" className="text-ink-200 underline underline-offset-2 hover:text-ink-50">
                      Site
                    </a>
                  ))}
                  {!lead.phones.length && !lead.websites.length && <span className="text-ink-500">Sem contato informado</span>}
                </div>
              </li>
            ))}
          </ul>
          {result.leads.length > visible && (
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={() => setVisible((v) => v + PAGE)}>
                Mostrar mais
              </Button>
            </div>
          )}

          <p className="mt-6 text-xs leading-relaxed text-ink-500">
            Dados de estabelecimentos: {result.attribution}. Os resultados não ficam salvos: refazer a busca usa uma nova
            requisição.
          </p>
        </div>
      )}
    </section>
  );
}
