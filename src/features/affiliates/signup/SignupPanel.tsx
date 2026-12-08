"use client";

import { LogoMark } from "@/components/ui/Logo";
import { QrCode } from "@/components/ui/QrCode";
import { cn } from "@/lib/utils/cn";
import { handleFromUrl, SOCIAL_NETWORKS, TIERS, type SocialNetwork } from "../config";
import { NetworkIcon } from "./icons";
import { NetworkCanvas } from "./NetworkCanvas";

export interface CardData {
  code: string;
  codeOk: boolean;
  name: string;
  network: SocialNetwork;
  profileUrl: string | null;
  link: string;
  host: string;
  live: boolean;
}

// centros fixos (identidade estável: a rede só é recriada ao trocar de layout)
const HUB_DESKTOP = { x: 0.5, y: 0.4 };
const HUB_STRIP = { x: 0.86, y: 0.5 };

const HINTS: Record<number, string> = {
  1: "Seu link é o ponto de partida: cada assinatura que vier dele acende um ponto da sua rede.",
  2: "O PIX cai nos dias 1 e 15. Cada comissão espera 7 dias de garantia antes do repasse.",
  3: "Informe o perfil onde você vai divulgar. Ele precisa ser seu.",
  4: "Confira com calma. Ao cadastrar, o seu link acende na hora.",
  5: "Seu link está no ar. Compartilhe e acompanhe tudo no painel.",
};

/** Cartão do afiliado em vidro: muda ao vivo enquanto a pessoa preenche. */
export function AffiliateCard({ data, compact = false }: { data: CardData; compact?: boolean }) {
  const handle = handleFromUrl(data.profileUrl);
  const net = SOCIAL_NETWORKS.find((n) => n.id === data.network)!;
  return (
    <div
      data-testid="cartao-afiliado"
      className={cn(
        "relative isolate overflow-hidden rounded-[22px] border border-white/12 bg-[linear-gradient(140deg,rgb(255_255_255/0.09),rgb(255_255_255/0.02)_45%,rgb(45_255_133/0.05))] shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_30px_80px_-30px_rgb(0_0_0/0.9)] backdrop-blur-xl",
        compact ? "p-4" : "p-5 sm:p-6",
      )}
    >
      <span aria-hidden="true" className="card-sheen pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-mono text-[0.625rem] tracking-[0.18em] text-ink-300 uppercase">
          <LogoMark size={14} /> Afiliado FORGE
        </span>
        <span className={cn("flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[0.625rem] font-medium", data.live ? "border-signal/40 text-signal" : "border-white/12 text-ink-400")}>
          <span className={cn("size-1.5 rounded-full", data.live ? "live-ping bg-signal" : "bg-ink-500")} />
          {data.live ? "no ar" : "rascunho"}
        </span>
      </div>

      <div className={cn("flex items-end justify-between gap-4", compact ? "mt-4" : "mt-7")}>
        <div className="min-w-0">
          <p className={cn("truncate text-[0.75rem] tracking-wide uppercase", data.name.trim() ? "text-ink-200" : "text-ink-400")}>{data.name.trim() || "Seu nome completo"}</p>
          <p className={cn("font-display mt-1 truncate leading-none", compact ? "text-[1.5rem]" : "text-[2rem] sm:text-[2.25rem]", data.codeOk ? "text-ink-50" : "text-ink-400")}>
            @{data.code || "seutopico"}
          </p>
          <p className="mt-3 flex min-w-0 items-center gap-1.5 text-[0.75rem] text-ink-300">
            <NetworkIcon network={data.network} className="size-[14px] shrink-0" />
            <span className="truncate">{handle ?? net.label}</span>
          </p>
        </div>
        {!compact && (
          <div className="shrink-0 rounded-[14px] bg-white/5 p-1.5 ring-1 ring-white/10">
            <QrCode value={data.link} className={cn("size-[76px] transition-opacity", data.codeOk ? "opacity-100" : "opacity-30")} label={`QR Code do link ${data.link}`} />
          </div>
        )}
      </div>
      <p className="mt-4 truncate border-t border-white/[0.08] pt-3 font-mono text-[0.6875rem] text-ink-400">
        {data.host}/r/<span className={data.codeOk ? "text-signal" : undefined}>{data.code || "seutopico"}</span>
      </p>
    </div>
  );
}

/** Escada da porcentagem: só as regras (os termos proíbem prometer valores). */
function Ladder() {
  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-ink-950/80 p-4 backdrop-blur-md sm:p-5">
      <p className="font-mono text-[0.625rem] tracking-[0.18em] text-ink-400 uppercase">Sua porcentagem</p>
      <ol className="mt-3 grid grid-cols-3 items-end gap-2">
        {TIERS.map((t, i) => (
          <li key={t.rate} className="grid gap-2">
            <span className="step-light block rounded-t-md border-t-2 border-warn/80 bg-gradient-to-t from-warn/0 to-warn/20" style={{ height: `${12 + i * 14}px`, animationDelay: `${i * 0.5}s` }} />
            <span className="font-display text-[1.375rem] leading-none text-warn">{t.rate}%</span>
            <span className="text-[0.6875rem] leading-snug text-ink-400">{t.min ? `com ${t.min} assinaturas ativas` : "desde o início"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Painel da direita no computador: rede animada, cartão ao vivo e escada. */
export function SignupPanel({ data, step, burst }: { data: CardData; step: number; burst: number }) {
  return (
    <div className="relative isolate flex h-full min-h-[40rem] flex-col overflow-hidden short:min-h-0 rounded-[34px] border border-white/[0.08] bg-[radial-gradient(120%_80%_at_50%_35%,#0c1a12,#050706_70%)]">
      <NetworkCanvas hub={HUB_DESKTOP} burst={burst} className="absolute inset-0 -z-10 size-full" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_45%_at_50%_40%,transparent,rgb(3_4_3/0.65))]" />
      <div className="flex items-center justify-between px-7 pt-6 shorter:pt-4 font-mono text-[0.625rem] tracking-[0.18em] text-ink-400 uppercase">
        <span>Rede FORGE</span>
        <span>{step <= 4 ? `Etapa ${step} de 4` : "Link no ar"}</span>
      </div>
      <div className="flex flex-1 items-center justify-center px-8">
        <div className="w-full max-w-[25rem]">
          <AffiliateCard data={data} />
          <p aria-live="polite" className="mt-5 shorter:mt-3 text-center text-[0.8125rem] leading-relaxed text-ink-300">
            {HINTS[step]}
          </p>
        </div>
      </div>
      <div className="px-6 pb-6 shorter:pb-4">
        <Ladder />
      </div>
    </div>
  );
}

/** No celular: faixa compacta no topo com o link. */
export function SignupStrip({ data, burst }: { data: CardData; burst: number }) {
  return (
    <div className="relative isolate overflow-hidden rounded-[24px] border border-white/[0.08] bg-[radial-gradient(120%_120%_at_85%_50%,#0c1a12,#050706_70%)] px-4 py-3.5">
      <NetworkCanvas hub={HUB_STRIP} burst={burst} className="absolute inset-0 -z-10 size-full" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-void/90 via-void/60 to-transparent" />
      <p className="font-mono text-[0.625rem] tracking-[0.18em] text-ink-400 uppercase">Seu link</p>
      <p className="mt-1 truncate pr-14 font-mono text-[0.8125rem] text-ink-100">
        {data.host}/r/<span className={data.codeOk ? "text-signal" : "text-ink-400"}>{data.code || "seutopico"}</span>
      </p>
    </div>
  );
}
