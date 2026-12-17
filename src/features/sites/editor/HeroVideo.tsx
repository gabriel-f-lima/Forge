"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { findNode, VIDEO_LAYOUTS, VIDEO_PLANS, type HeroVideo, type ImageNode, type SiteDoc } from "../doc";
import { cropPoster, lightVideo } from "./lightVideo";
import { useEditor } from "./SiteEditor";
import { Button, Field, Note } from "./ui";

/**
 * Vídeo da abertura no editor: a IA anima a foto (fal) e o navegador deixa o vídeo leve.
 * O pedido continua mesmo se a pessoa trocar de item ou recarregar a página (o editor retoma).
 */

export type VideoPhase = "idle" | "sending" | "animating" | "lightening" | "compressing" | "error";
export interface VideoJobState {
  used: number;
  limit: number;
  /** `fresh`: mexido nos últimos 30 minutos (o editor retoma). */
  latest: { id: string; status: string; mine: boolean; fresh: boolean } | null;
}
export interface HeroVideoApi {
  /** Plano do dono com vídeo e a fal configurada no servidor. */
  available: boolean;
  used: number;
  limit: number;
  phase: VideoPhase;
  /** 0 a 1 enquanto o navegador deixa o vídeo leve. */
  progress: number;
  error: string | null;
  start: (nodeId: string) => Promise<void>;
}

const POLL_MS = 6000;
const ACTIVE = new Set(["animating", "ready", "compressing"]);

/** Imagem da abertura com foto de fundo (onde o vídeo aparece). */
function heroImage(doc: SiteDoc, nodeId: string | null): ImageNode | null {
  const n = nodeId ? findNode(doc, nodeId)?.node : null;
  if (n?.kind === "image") return n;
  const hero = doc.sections.find((s) => s.type === "hero" && VIDEO_LAYOUTS.includes(s.variant));
  return (hero?.nodes.find((x) => x.kind === "image") as ImageNode | undefined) ?? null;
}

export function useHeroVideo({
  siteId,
  plan,
  configured,
  initial,
  imageBase,
  docRef,
  update,
  notify,
}: {
  siteId: string;
  plan: string | null;
  configured: boolean;
  initial: VideoJobState | null;
  imageBase: string;
  docRef: React.RefObject<SiteDoc>;
  update: (fn: (d: SiteDoc) => void) => void;
  notify: (text: string, tone?: "ok" | "error") => void;
}): HeroVideoApi {
  const available = configured && VIDEO_PLANS.includes(String(plan)) && (initial?.limit ?? 0) > 0;
  const [used, setUsed] = useState(initial?.used ?? 0);
  const limit = initial?.limit ?? 0;
  const resume = initial?.latest?.mine && initial.latest.fresh && ACTIVE.has(initial.latest.status) ? initial.latest : null;
  const [job, setJob] = useState<{ id: string; nodeId: string | null } | null>(resume ? { id: resume.id, nodeId: null } : null);
  const [phase, setPhase] = useState<VideoPhase>(resume ? (resume.status === "compressing" ? "compressing" : "animating") : "idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const apply = useCallback(
    (nodeId: string | null, video: HeroVideo) => {
      update((d) => {
        const n = heroImage(d, nodeId);
        if (n) n.video = { poster: video.poster, mp4: video.mp4 };
      });
      setJob(null);
      setPhase("idle");
      notify("Vídeo da abertura pronto. Veja em Visualizar.");
    },
    [update, notify],
  );

  const failed = useCallback((text: string, refunded: boolean) => {
    if (refunded) setUsed((u) => Math.max(0, u - 1));
    setJob(null);
    setPhase("error");
    setError(text);
  }, []);

  // acompanha o pedido: a fal gera (2 a 5 min), o navegador deixa leve, o servidor guarda
  useEffect(() => {
    if (!job || phase === "lightening" || phase === "sending") return;
    let stop = false;
    const tick = async () => {
      if (stop || busy.current) return;
      busy.current = true;
      try {
        const res = await fetch(`/api/sites/${siteId}/video?job=${job.id}`, { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (stop) return;
        if (!res.ok) return failed(data.error ?? "Não foi possível acompanhar o vídeo.", false);
        if (data.status === "done") return apply(job.nodeId, data.video);
        if (data.status === "failed") return failed(data.error ?? "A IA não conseguiu animar esta foto.", true);
        if (data.status === "compressing") return setPhase("compressing");
        if (data.status === "ready" && data.source) {
          setPhase("lightening");
          setProgress(0);
          const light = await lightVideo(data.source, setProgress);
          let out = light ? await fetch(`/api/sites/${siteId}/video?job=${job.id}`, { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: light }) : null;
          // sem WebCodecs (ou o envio falhou): o servidor pede a versão leve à fal
          if (!out?.ok) out = await fetch(`/api/sites/${siteId}/video?job=${job.id}`, { method: "PATCH" });
          const result = await out.json().catch(() => ({}));
          if (!out.ok) {
            setPhase("animating"); // tenta de novo na próxima consulta
            return;
          }
          if (result.status === "done") return apply(job.nodeId, result.video);
          setPhase("compressing");
        }
      } catch {
        // rede instável: tenta de novo na próxima consulta
      } finally {
        busy.current = false;
      }
    };
    void tick();
    const t = setInterval(() => void tick(), POLL_MS);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [job, phase, siteId, apply, failed]);

  const start = useCallback(
    async (nodeId: string) => {
      const node = heroImage(docRef.current, nodeId);
      if (!node?.src || job) return;
      setError(null);
      setPhase("sending");
      try {
        const form = new FormData();
        form.append("poster", await cropPoster(imageBase + node.src), "abertura.jpg");
        const res = await fetch(`/api/sites/${siteId}/video`, { method: "POST", body: form });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Não foi possível começar o vídeo.");
        setUsed((u) => u + 1);
        setJob({ id: data.id, nodeId });
        setPhase("animating");
      } catch (e) {
        setPhase("error");
        setError(e instanceof Error ? e.message : "Não foi possível começar o vídeo.");
      }
    },
    [docRef, imageBase, job, siteId],
  );

  return { available, used, limit, phase, progress, error, start };
}

const PHASE_TEXT: Partial<Record<VideoPhase, string>> = {
  sending: "Enviando a foto…",
  animating: "A IA está animando a foto. Leva de 2 a 5 minutos; pode continuar editando.",
  compressing: "Terminando o vídeo…",
};

/** Campo no painel da imagem da abertura. */
export function HeroVideoField({ node }: { node: ImageNode }) {
  const { doc, site, video, update } = useEditor();
  const section = findNode(doc, node.id)?.section;
  if (section?.type !== "hero") return null;
  if (!VIDEO_PLANS.includes(String(site.plan))) {
    return (
      <Field label="Vídeo da abertura">
        <Note>A IA transforma a foto da abertura num vídeo que anda com a rolagem. Disponível nos planos Builder e Forge.</Note>
      </Field>
    );
  }
  if (!video.available) return null;
  if (!VIDEO_LAYOUTS.includes(section.variant)) {
    return (
      <Field label="Vídeo da abertura">
        <Note>O vídeo aparece nas aberturas Imersiva e Foto de fundo. Troque o layout da abertura para usar.</Note>
      </Field>
    );
  }
  const left = Math.max(0, video.limit - video.used);
  const working = video.phase !== "idle" && video.phase !== "error";
  return (
    <Field label="Vídeo da abertura" hint="A IA transforma a foto num vídeo curto que anda com a rolagem do site. Quem prefere menos movimento no aparelho vê a foto parada.">
      {node.video && !working ? (
        <>
          <Note tone="ok">Vídeo ativo na abertura. Veja em Visualizar.</Note>
          <button
            type="button"
            onClick={() =>
              update((d) => {
                const n = findNode(d, node.id)?.node;
                if (n?.kind === "image") delete n.video;
              })
            }
            className="mt-2 text-[0.75rem] text-ink-400 hover:text-danger"
          >
            Tirar o vídeo
          </button>
        </>
      ) : working ? (
        <div role="status" className="border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[0.75rem] leading-relaxed text-ink-200 rounded-xl">
          {video.phase === "lightening" ? `Deixando o vídeo leve para o site… ${Math.round(video.progress * 100)}%` : PHASE_TEXT[video.phase]}
          <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden bg-white/[0.07]">
            <span
              className="block h-full bg-signal transition-[width] duration-500"
              style={{ width: video.phase === "lightening" ? `${Math.max(8, video.progress * 100)}%` : video.phase === "compressing" ? "90%" : "45%" }}
            />
          </span>
        </div>
      ) : (
        <>
          <Button tone="primary" icon="sparkles" disabled={!node.src || left === 0} onClick={() => void video.start(node.id)}>
            Animar a foto da abertura
          </Button>
          <p className="mt-2 text-[0.6875rem] text-ink-400">
            {left === 0 ? "Você usou todos os vídeos do mês." : `${left} de ${video.limit} vídeos restantes este mês.`}
          </p>
        </>
      )}
      {video.phase === "error" && video.error && (
        <div className="mt-2">
          <Note tone="error">{video.error}</Note>
        </div>
      )}
    </Field>
  );
}
