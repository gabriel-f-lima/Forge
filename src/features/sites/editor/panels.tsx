"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import {
  cancelInviteAction,
  deleteImageAction,
  generateImageAction,
  generateTextAction,
  inviteAction,
  listVersionsAction,
  membersAction,
  publishAction,
  removeMemberAction,
  restoreVersionAction,
  saveVersionAction,
  unpublishAction,
  type SiteMembers,
  type SiteVersion,
} from "../actions";
import { COLOR_LABELS, COLOR_TOKENS, FONTS, SECTION_LABELS, THEME_RADII, findNode, walk, type Business, type FontId, type ImageNode } from "../doc";
import { buildSection, PALETTES, SECTION_TEMPLATES } from "../templates";
import { prepareImage } from "./compress";
import { insertSection, moveSection, slugify } from "./mutations";
import { useEditor } from "./SiteEditor";
import { Group, inputClass, Note, PanelTitle, Segmented, ToolButton } from "./ui";

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

// ── Seções ───────────────────────────────────────────────────────────────

export function SectionsPanel() {
  const { doc, update, select, selectedId, site, notify } = useEditor();
  const [adding, setAdding] = useState(false);
  const selectedSection = doc.sections.find((s) => s.id === selectedId || [...walk(s)].some((n) => n.id === selectedId));
  return (
    <div>
      <PanelTitle hint="Clique para editar; use as setas para reordenar.">Seções do site</PanelTitle>
      <ol className="px-2 py-2">
        {doc.sections.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => select(s.id, true)}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left text-[0.8125rem]",
                selectedSection?.id === s.id ? "text-signal" : "text-ink-100 hover:text-ink-50",
              )}
            >
              <span className="font-mono text-[0.625rem] text-ink-500">{String(i + 1).padStart(2, "0")}</span>
              <span className="truncate">{SECTION_LABELS[s.type]}</span>
              {s.hidden && <span className="text-[0.625rem] text-ink-500">(oculta)</span>}
            </button>
            <button type="button" aria-label="Subir seção" onClick={() => update((d) => moveSection(d, s.id, -1))} className="px-1.5 text-ink-400 hover:text-ink-50">
              ↑
            </button>
            <button type="button" aria-label="Descer seção" onClick={() => update((d) => moveSection(d, s.id, 1))} className="px-1.5 text-ink-400 hover:text-ink-50">
              ↓
            </button>
          </li>
        ))}
      </ol>
      <Group>
        <ToolButton tone="primary" onClick={() => setAdding((a) => !a)} className="w-full">
          {adding ? "Fechar modelos" : "+ Adicionar seção"}
        </ToolButton>
        {adding && (
          <ul className="mt-3 flex flex-col gap-1.5">
            {SECTION_TEMPLATES.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => {
                    const section = buildSection(t.id, doc, site.niche);
                    if (!section) return;
                    let ok = false;
                    update((d) => (ok = insertSection(d, section, selectedSection?.id ?? null)));
                    if (!ok) return notify("Limite de 30 seções atingido.", "error");
                    setAdding(false);
                    select(section.id, true);
                  }}
                  className="w-full border border-ink-700 px-3 py-2 text-left transition-colors hover:border-signal"
                >
                  <span className="block text-[0.8125rem] text-ink-50">{t.label}</span>
                  <span className="block text-[0.6875rem] text-ink-500">{t.description}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Group>
    </div>
  );
}

// ── Aparência ────────────────────────────────────────────────────────────

export function ThemePanel() {
  const { doc, update } = useEditor();
  const fonts = Object.entries(FONTS) as [FontId, (typeof FONTS)[FontId]][];
  return (
    <div>
      <PanelTitle hint="Vale para o site inteiro.">Aparência</PanelTitle>
      <Group label="Paletas prontas">
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(PALETTES).map(([id, p]) => (
            <button
              key={id}
              type="button"
              onClick={() => update((d) => (d.theme = { ...d.theme, palette: id, colors: { ...p.colors } }))}
              className={cn("border p-1.5 text-left transition-colors", doc.theme.palette === id ? "border-signal" : "border-ink-700 hover:border-ink-500")}
            >
              <span className="flex h-5">
                {(["bg", "surface", "primary", "accent", "text"] as const).map((t) => (
                  <span key={t} className="flex-1" style={{ background: p.colors[t] }} />
                ))}
              </span>
              <span className="mt-1 block text-[0.6875rem] text-ink-200">{p.label}</span>
            </button>
          ))}
        </div>
      </Group>
      <Group label="Cores (livre)">
        <div className="grid gap-2">
          {COLOR_TOKENS.map((t) => (
            <label key={t} className="flex items-center gap-3 text-[0.75rem] text-ink-200">
              <input
                type="color"
                value={doc.theme.colors[t]}
                onChange={(e) =>
                  update((d) => {
                    d.theme.colors[t] = e.target.value.toLowerCase();
                    d.theme.palette = "";
                  }, `color-${t}`)
                }
                className="h-7 w-9 cursor-pointer border border-ink-600 bg-transparent"
              />
              <span className="flex-1">{COLOR_LABELS[t]}</span>
              <span className="font-mono text-[0.6875rem] text-ink-500">{doc.theme.colors[t]}</span>
            </label>
          ))}
        </div>
      </Group>
      <Group label="Fontes">
        <label className="block text-[0.75rem] text-ink-400">
          Títulos
          <select value={doc.theme.fontHeading} onChange={(e) => update((d) => (d.theme.fontHeading = e.target.value as FontId))} className={`${inputClass} mt-1`}>
            {fonts.map(([id, f]) => (
              <option key={id} value={id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-2 block text-[0.75rem] text-ink-400">
          Textos
          <select value={doc.theme.fontBody} onChange={(e) => update((d) => (d.theme.fontBody = e.target.value as FontId))} className={`${inputClass} mt-1`}>
            {fonts.map(([id, f]) => (
              <option key={id} value={id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
      </Group>
      <Group label="Cantos">
        <Segmented
          label="Cantos de botões e cards"
          value={doc.theme.radius}
          options={THEME_RADII.map((r) => ({ value: r, label: { none: "Retos", sm: "Leves", md: "Médios", lg: "Redondos" }[r] }))}
          onChange={(v) => update((d) => (d.theme.radius = v))}
        />
      </Group>
    </div>
  );
}

// ── Dados do estabelecimento ─────────────────────────────────────────────

const FIELDS: { key: Exclude<keyof Business, "confirmed">; label: string; placeholder: string; multiline?: boolean }[] = [
  { key: "name", label: "Nome", placeholder: "Nome do estabelecimento" },
  { key: "whatsapp", label: "WhatsApp", placeholder: "(19) 99999-0000" },
  { key: "phone", label: "Telefone", placeholder: "(19) 3333-0000" },
  { key: "email", label: "E-mail", placeholder: "contato@exemplo.com.br" },
  { key: "address", label: "Endereço", placeholder: "Rua, número, bairro, cidade" },
  { key: "instagram", label: "Instagram", placeholder: "perfil (sem @)" },
  { key: "hours", label: "Horário", placeholder: "Seg a sex, 9h às 18h", multiline: true },
];

export function BusinessPanel() {
  const { doc, update } = useEditor();
  const b = doc.business;
  return (
    <div>
      <PanelTitle hint="Da prospecção vem só o nome. Telefone, endereço, horários e preços você combina com o dono antes de publicar.">
        Dados do estabelecimento
      </PanelTitle>
      <Group>
        <div className="flex flex-col gap-3">
          {FIELDS.map((f) => (
            <label key={f.key} className="block text-[0.75rem] text-ink-400">
              {f.label}
              {f.multiline ? (
                <textarea
                  value={b[f.key]}
                  rows={2}
                  maxLength={200}
                  placeholder={f.placeholder}
                  onChange={(e) =>
                    update((d) => {
                      d.business[f.key] = e.target.value;
                      d.business.confirmed = false;
                    }, `biz-${f.key}`)
                  }
                  className={`${inputClass} mt-1`}
                />
              ) : (
                <input
                  value={b[f.key]}
                  maxLength={f.key === "email" ? 254 : f.key === "address" ? 200 : 120}
                  placeholder={f.placeholder}
                  onChange={(e) =>
                    update((d) => {
                      d.business[f.key] = e.target.value;
                      if (f.key !== "name") d.business.confirmed = false;
                    }, `biz-${f.key}`)
                  }
                  className={`${inputClass} mt-1`}
                />
              )}
            </label>
          ))}
        </div>
      </Group>
      <Group label="Antes de publicar">
        <ul className="mb-3 list-disc space-y-1 pl-4 text-[0.75rem] leading-relaxed text-ink-300">
          <li>Confirme na conversa o telefone, o WhatsApp, o endereço e o horário.</li>
          <li>Combine os preços e o que o dono quer destacar.</li>
          <li>Peça a logo e fotos reais do lugar.</li>
        </ul>
        <label className="flex cursor-pointer items-start gap-2 text-[0.8125rem] text-ink-100">
          <input type="checkbox" checked={b.confirmed} onChange={(e) => update((d) => (d.business.confirmed = e.target.checked))} className="mt-0.5 accent-[#2dff85]" />
          Conversei com o responsável e confirmei estes dados.
        </label>
        {!b.confirmed && <p className="mt-2 text-[0.6875rem] text-warn">Sem essa confirmação o site não pode ser publicado.</p>}
      </Group>
    </div>
  );
}

// ── Imagens (biblioteca) ─────────────────────────────────────────────────

export function ImagesPanel() {
  const { images, reloadImages, imageBase, pickTarget, setPickTarget, update, select, notify, site, doc } = useEditor();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const target = pickTarget ? findNode(doc, pickTarget)?.node : null;

  useEffect(() => {
    if (images === null) void reloadImages();
  }, [images, reloadImages]);

  const assign = (path: string) => {
    if (!pickTarget || target?.kind !== "image") return;
    update((d) => {
      const n = findNode(d, pickTarget)?.node;
      if (n?.kind === "image") n.src = path;
    });
    select(pickTarget);
    setPickTarget(null);
  };

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", await prepareImage(f), "imagem");
      const res = await fetch(`/api/sites/${site.id}/images`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Não foi possível enviar a imagem.");
      await reloadImages();
      if (pickTarget) assign(data.path);
      else notify("Imagem enviada para a biblioteca.");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Não foi possível enviar a imagem.", "error");
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  };

  const remove = async (id: string, path: string) => {
    const used = doc.sections.some((s) => [...walk(s)].some((n) => n.kind === "image" && n.src === path));
    if (!window.confirm(used ? "Esta imagem está no site. Apagar mesmo assim?" : "Apagar esta imagem da biblioteca?")) return;
    const res = await deleteImageAction(id);
    if (!res.ok) return notify(res.error, "error");
    if (used) update((d) => d.sections.forEach((s) => [...walk(s)].forEach((n) => n.kind === "image" && n.src === path && (n.src = null))));
    void reloadImages();
  };

  return (
    <div>
      <PanelTitle hint={target ? "Escolha a imagem para o espaço selecionado." : "Suas imagens (enviadas e geradas). Selecione uma imagem no site para trocar."}>
        Biblioteca de imagens
      </PanelTitle>
      <Group>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        <div className="flex gap-2">
          <ToolButton tone="primary" disabled={busy} onClick={() => file.current?.click()}>
            {busy ? "Enviando…" : "Enviar do computador"}
          </ToolButton>
          {pickTarget && <ToolButton onClick={() => setPickTarget(null)}>Cancelar escolha</ToolButton>}
        </div>
      </Group>
      <div className="grid grid-cols-3 gap-2 p-3">
        {images === null && <p className="col-span-3 text-[0.75rem] text-ink-500">Carregando…</p>}
        {images?.length === 0 && <p className="col-span-3 text-[0.75rem] text-ink-500">Nenhuma imagem ainda.</p>}
        {images?.map((img) => (
          <div key={img.id} className="group relative">
            <button
              type="button"
              onClick={() => assign(img.path)}
              disabled={!pickTarget}
              className={cn("block aspect-square w-full overflow-hidden border", pickTarget ? "border-ink-600 hover:border-signal" : "cursor-default border-ink-800")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- miniatura da biblioteca */}
              <img src={imageBase + img.path} alt="" loading="lazy" className="size-full object-cover" />
            </button>
            {img.source === "ai" && <span className="pointer-events-none absolute left-1 top-1 bg-void/80 px-1 text-[0.5625rem] text-signal">IA</span>}
            <button
              type="button"
              aria-label="Apagar imagem"
              onClick={() => void remove(img.id, img.path)}
              className="absolute right-1 top-1 hidden bg-void/85 px-1.5 text-[0.75rem] text-ink-200 hover:text-danger group-hover:block"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── IA ───────────────────────────────────────────────────────────────────

export function AiPanel() {
  const { ai, site, patchSite, flush, revision, replaceDoc, notify, doc, update } = useEditor();
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const textLeft = site.limits.ai_text_per_site - site.aiTextRuns;
  const imagesLeft = site.limits.ai_images_per_site - site.aiImages;
  const empty = doc.sections.flatMap((s) => [...walk(s)]).filter((n): n is ImageNode => n.kind === "image" && !n.src && n.prompt.length >= 8);

  if (!ai.text && !ai.images) {
    return (
      <div>
        <PanelTitle>IA</PanelTitle>
        <Group>
          <Note>A geração com IA ainda não está disponível. Enquanto isso, edite os textos e envie suas fotos.</Note>
        </Group>
      </div>
    );
  }

  const genText = async () => {
    setBusy("Escrevendo os textos…");
    if (!(await flush())) {
      setBusy(null);
      return notify("Aguarde salvar as alterações e tente de novo.", "error");
    }
    const res = await generateTextAction(site.id, notes, revision());
    setBusy(null);
    if (!res.ok) return notify(res.error, "error");
    replaceDoc(res.doc, res.revision);
    patchSite({ aiTextRuns: site.aiTextRuns + 1 });
    notify("Textos gerados. Revise e ajuste o que quiser.");
  };

  const genImages = async () => {
    const queue = empty.slice(0, imagesLeft);
    let used = site.aiImages;
    for (let i = 0; i < queue.length; i++) {
      setBusy(`Gerando imagem ${i + 1} de ${queue.length}… (até 1 min cada)`);
      const res = await generateImageAction(site.id, queue[i].role, queue[i].prompt);
      if (!res.ok) {
        notify(res.error, "error");
        break;
      }
      used++;
      patchSite({ aiImages: used });
      update((d) => {
        const n = findNode(d, queue[i].id)?.node;
        if (n?.kind === "image") n.src = res.path;
      });
    }
    setBusy(null);
  };

  return (
    <div>
      <PanelTitle hint="Só o nome e o tipo do negócio vão para a IA. Nada é inventado sobre endereço, preços ou depoimentos.">Gerar com IA</PanelTitle>
      {ai.text && (
        <Group label={`Textos · ${Math.max(0, textLeft)} de ${site.limits.ai_text_per_site} restantes`}>
          <textarea
            aria-label="Notas para a IA"
            value={notes}
            onChange={(e) => setNotes(e.target.value.slice(0, 500))}
            rows={3}
            placeholder="Opcional: estilo, público, o que destacar (ex.: tom divertido, foco em encomendas)"
            className={inputClass}
          />
          <ToolButton tone="primary" className="mt-2 w-full" disabled={!!busy || textLeft <= 0} onClick={() => void genText()}>
            Gerar textos
          </ToolButton>
          <p className="mt-2 text-[0.6875rem] text-ink-500">Substitui os textos das seções principais (dá para desfazer).</p>
        </Group>
      )}
      {ai.images && (
        <Group label={`Imagens · ${Math.max(0, imagesLeft)} de ${site.limits.ai_images_per_site} restantes`}>
          <p className="mb-2 text-[0.75rem] text-ink-300">
            {empty.length ? `${empty.length} espaço(s) de imagem vazio(s) com descrição.` : "Nenhum espaço de imagem vazio com descrição."}
          </p>
          <ToolButton className="w-full" disabled={!!busy || imagesLeft <= 0 || !empty.length} onClick={() => void genImages()}>
            Gerar imagens que faltam
          </ToolButton>
          <p className="mt-2 text-[0.6875rem] text-ink-500">Para uma imagem só, selecione-a no site e use “Gerar”.</p>
        </Group>
      )}
      {busy && (
        <Group>
          <Note tone="ok">{busy}</Note>
        </Group>
      )}
    </div>
  );
}

// ── Equipe (colaboração) ─────────────────────────────────────────────────

export function SharePanel() {
  const { site, notify } = useEditor();
  const router = useRouter();
  const [data, setData] = useState<SiteMembers | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const owner = site.role === "owner";

  const load = async () => {
    const res = await membersAction(site.id);
    if (res.ok) setData(res.members);
    else notify(res.error, "error");
  };
  useEffect(() => {
    void (async () => {
      const res = await membersAction(site.id);
      if (res.ok) setData(res.members);
    })();
  }, [site.id]);

  const run = async (p: Promise<{ ok: boolean; error?: string }>, done?: string) => {
    setBusy(true);
    const res = await p;
    setBusy(false);
    if (!res.ok) return notify(res.error ?? "Erro.", "error");
    if (done) notify(done);
    void load();
  };

  return (
    <div>
      <PanelTitle hint="Colaboradores editam o site; só o dono publica, apaga e convida.">Equipe</PanelTitle>
      {owner && (
        <Group label="Convidar por e-mail">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(inviteAction(site.id, email), "Convite criado. A pessoa vê o site ao entrar na FORGE com este e-mail.").then(() => setEmail(""));
            }}
            className="flex gap-2"
          >
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemplo.com" className={inputClass} />
            <ToolButton type="submit" tone="primary" disabled={busy}>
              Convidar
            </ToolButton>
          </form>
        </Group>
      )}
      <Group label="Pessoas">
        {!data ? (
          <p className="text-[0.75rem] text-ink-500">Carregando…</p>
        ) : (
          <ul className="flex flex-col gap-2 text-[0.8125rem]">
            <li className="flex justify-between gap-2">
              <span className="truncate text-ink-100">{data.owner}</span>
              <span className="text-[0.6875rem] text-ink-500">dono</span>
            </li>
            {data.members.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2">
                <span className="truncate text-ink-200">{m.email}</span>
                {owner ? (
                  <button type="button" onClick={() => void run(removeMemberAction(site.id, m.id))} className="text-[0.6875rem] text-ink-400 hover:text-danger">
                    remover
                  </button>
                ) : m.id === site.userId ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm("Sair deste site? Você perde o acesso.")) return;
                      const res = await removeMemberAction(site.id, m.id);
                      if (res.ok) router.push(routes.projects);
                      else notify(res.error, "error");
                    }}
                    className="text-[0.6875rem] text-ink-400 hover:text-danger"
                  >
                    sair
                  </button>
                ) : (
                  <span className="text-[0.6875rem] text-ink-500">editor</span>
                )}
              </li>
            ))}
            {data.invites.map((i) => (
              <li key={i} className="flex items-center justify-between gap-2">
                <span className="truncate text-ink-400">{i} (convite pendente)</span>
                <button type="button" onClick={() => void run(cancelInviteAction(site.id, i))} className="text-[0.6875rem] text-ink-400 hover:text-danger">
                  cancelar
                </button>
              </li>
            ))}
          </ul>
        )}
      </Group>
    </div>
  );
}

// ── Versões ──────────────────────────────────────────────────────────────

export function VersionsPanel() {
  const { site, notify, flush, revision, replaceDoc } = useEditor();
  const [versions, setVersions] = useState<SiteVersion[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const res = await listVersionsAction(site.id);
    if (res.ok) setVersions(res.versions);
    else notify(res.error, "error");
  };
  useEffect(() => {
    void (async () => {
      const res = await listVersionsAction(site.id);
      if (res.ok) setVersions(res.versions);
    })();
  }, [site.id]);

  return (
    <div>
      <PanelTitle hint="O rascunho salva sozinho. Versões são fotos do site para voltar depois; cada publicação cria uma.">Versões</PanelTitle>
      <Group>
        <ToolButton
          tone="primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await flush();
            const res = await saveVersionAction(site.id);
            setBusy(false);
            if (!res.ok) return notify(res.error, "error");
            notify(`Versão ${res.number} salva.`);
            void load();
          }}
        >
          Salvar versão agora
        </ToolButton>
      </Group>
      <ul className="p-2">
        {versions === null && <li className="px-2 text-[0.75rem] text-ink-500">Carregando…</li>}
        {versions?.length === 0 && <li className="px-2 text-[0.75rem] text-ink-500">Nenhuma versão ainda.</li>}
        {versions?.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-2 border-b border-ink-800 px-2 py-2">
            <span className="min-w-0">
              <span className="block text-[0.8125rem] text-ink-100">
                Versão {v.number} {v.live ? <span className="text-signal">· no ar</span> : v.kind === "published" ? "· publicada" : ""}
              </span>
              <span className="block truncate text-[0.6875rem] text-ink-500">
                {dateTime(v.created_at)}
                {v.author ? ` · ${v.author}` : ""}
              </span>
            </span>
            <ToolButton
              disabled={busy}
              onClick={async () => {
                if (!window.confirm(`Voltar o rascunho para a versão ${v.number}? (Dá para desfazer.)`)) return;
                setBusy(true);
                await flush();
                const res = await restoreVersionAction(v.id, revision());
                setBusy(false);
                if (!res.ok) return notify(res.error, "error");
                replaceDoc(res.doc, res.revision);
                notify(`Rascunho voltou para a versão ${v.number}.`);
              }}
            >
              Restaurar
            </ToolButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Publicar ─────────────────────────────────────────────────────────────

export function PublishPanel() {
  const { site, patchSite, doc, flush, notify, setPanel } = useEditor();
  const [slug, setSlug] = useState(site.slug ?? slugify(doc.business.name));
  const [busy, setBusy] = useState(false);
  const live = !!site.publishedAt && !!site.slug;
  const drafts = doc.sections.flatMap((s) => (s.hidden ? [] : [...walk(s)])).filter((n) => n.kind === "text" && n.draft).length;
  const contact = !!(doc.business.whatsapp || doc.business.phone);

  if (site.role !== "owner") {
    return (
      <div>
        <PanelTitle>Publicar</PanelTitle>
        <Group>
          <Note>Só o dono do site pode publicar. Suas alterações ficam no rascunho.</Note>
        </Group>
      </div>
    );
  }

  return (
    <div>
      <PanelTitle hint="O público vê a versão publicada; o rascunho continua só aqui até você publicar de novo.">Publicar</PanelTitle>
      {live && (
        <Group label="No ar">
          <a href={`/sites/${site.slug}`} target="_blank" rel="noopener noreferrer" className="break-all text-[0.8125rem] text-signal underline underline-offset-2">
            forgebuild.com.br/sites/{site.slug}
          </a>
          <p className="mt-1 text-[0.6875rem] text-ink-500">Versão {site.publishedNumber} publicada.</p>
        </Group>
      )}
      <Group label="Checklist">
        <ul className="flex flex-col gap-2 text-[0.75rem]">
          <li className={doc.business.confirmed ? "text-ink-200" : "text-warn"}>
            {doc.business.confirmed ? "✓ Dados confirmados com o responsável" : "✗ Dados não confirmados com o responsável"}{" "}
            {!doc.business.confirmed && (
              <button type="button" className="underline" onClick={() => setPanel("business")}>
                confirmar
              </button>
            )}
          </li>
          <li className={contact ? "text-ink-200" : "text-warn"}>{contact ? "✓ WhatsApp ou telefone informado" : "! Sem WhatsApp ou telefone: os botões levam ao contato"}</li>
          <li className="text-ink-400">{drafts ? `${drafts} texto(s) de exemplo não vão para o site publicado.` : "✓ Sem textos de exemplo"}</li>
        </ul>
      </Group>
      <Group label="Endereço do site">
        <div className="flex items-center gap-1 text-[0.75rem] text-ink-400">
          <span className="shrink-0">/sites/</span>
          <input
            aria-label="Endereço"
            value={slug}
            maxLength={48}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            className={inputClass}
          />
        </div>
      </Group>
      <Group>
        <div className="flex flex-wrap gap-2">
          <ToolButton
            tone="primary"
            disabled={busy || !doc.business.confirmed}
            onClick={async () => {
              setBusy(true);
              if (!(await flush())) {
                setBusy(false);
                return notify("Aguarde salvar as alterações e tente de novo.", "error");
              }
              const res = await publishAction(site.id, slug);
              setBusy(false);
              if (!res.ok) return notify(res.error, "error");
              patchSite({ slug: res.slug, publishedNumber: res.number, publishedAt: new Date().toISOString() });
              notify(`Site publicado em /sites/${res.slug}.`);
            }}
          >
            {live ? "Publicar alterações" : "Publicar site"}
          </ToolButton>
          {live && (
            <ToolButton
              tone="danger"
              disabled={busy}
              onClick={async () => {
                if (!window.confirm("Tirar o site do ar? O endereço para de funcionar até publicar de novo.")) return;
                setBusy(true);
                const res = await unpublishAction(site.id);
                setBusy(false);
                if (!res.ok) return notify(res.error, "error");
                patchSite({ publishedAt: null });
                notify("Site fora do ar.");
              }}
            >
              Tirar do ar
            </ToolButton>
          )}
        </div>
      </Group>
    </div>
  );
}
