"use client";

import { maskEmail, maskInstagram, maskPhone } from "@/lib/utils/masks";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { routes } from "@/config/site";
import { segmentClass } from "@/components/ui/Chip";
import { cn } from "@/lib/utils/cn";
import {
  cancelInviteAction,
  deleteImageAction,
  inviteAction,
  listVersionsAction,
  membersAction,
  publishAction,
  removeMemberAction,
  restoreVersionAction,
  saveVersionAction,
  hostingStatusAction,
  unpublishAction,
  type HostingStatus,
  type SiteMembers,
  type SiteVersion,
} from "../actions";
import { findNode, LAYOUTS, MOTION_PLANS, SECTION_LABELS, SECTION_TYPES, walk, type Business, type SectionType } from "../doc";
import { newSection } from "../templates";
import { prepareImage } from "./compress";
import { LayoutThumb } from "./LayoutThumb";
import { insertSection, slugify } from "./mutations";
import { toggleFavorite, useFavorites } from "./favorites";
import { useEditor, type SettingsTab } from "./SiteEditor";
import { Button, Dialog, Field, Icon, inputClass, Note } from "./ui";

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

const SECTION_HINT: Record<SectionType, string> = {
  hero: "Primeira impressão: nome, chamada e foto.",
  about: "A história e o jeito de trabalhar.",
  features: "Três motivos para escolher o negócio.",
  menu: "Itens, descrições e preços.",
  gallery: "Fotos do lugar e dos produtos.",
  testimonials: "Depoimentos reais de clientes.",
  contact: "WhatsApp, endereço e horário.",
  cta: "Convite final com botão.",
  footer: "Nome, contatos e redes.",
};

// ── Adicionar seção ──────────────────────────────────────────────────────

export function AddSectionDialog() {
  const { doc, update, select, site, notify, selectedId, closeDialog } = useEditor();
  const favorites = useFavorites();
  const [tab, setTab] = useState<SectionType | "fav">(favorites.length ? "fav" : "about");
  const current = doc.sections.find((s) => s.id === selectedId || [...walk(s)].some((n) => n.id === selectedId));
  const add = (type: SectionType, layout: string) => {
    const section = newSection(type, layout, doc, site.niche);
    let ok = false;
    update((d) => (ok = insertSection(d, section, current?.id ?? null)));
    if (!ok) return notify("Limite de 30 seções atingido.", "error");
    closeDialog();
    select(section.id, true);
  };
  const items: { type: SectionType; id: string; label: string }[] =
    tab === "fav"
      ? favorites.map((f) => {
          const [type, id] = f.split(":") as [SectionType, string];
          return { type, id, label: `${SECTION_LABELS[type]}: ${LAYOUTS[type].find((l) => l.id === id)?.label.toLowerCase() ?? id}` };
        })
      : LAYOUTS[tab].map((l) => ({ type: tab, id: l.id, label: l.label }));
  const tabs: { id: SectionType | "fav"; label: string }[] = [
    { id: "fav", label: `Favoritos${favorites.length ? ` · ${favorites.length}` : ""}` },
    ...SECTION_TYPES.filter((t) => t !== "hero" && t !== "footer").map((t) => ({ id: t, label: SECTION_LABELS[t] })),
  ];
  return (
    <Dialog title="Adicionar seção" onClose={closeDialog} width="max-w-3xl">
      <div className="grid min-h-[22rem] md:grid-cols-[13rem_1fr]">
        <div role="tablist" aria-label="Tipo de seção" className="flex gap-1 overflow-x-auto border-b border-white/[0.06] p-2 md:flex-col md:border-r md:border-b-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("shrink-0 rounded-xl px-3 py-2 text-left text-[0.8125rem]", tab === t.id ? "bg-white/[0.07] text-ink-50 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]" : "text-ink-300 hover:bg-white/[0.03] hover:text-ink-50", t.id === "fav" && "flex items-center gap-1.5")}
            >
              {t.id === "fav" && <span aria-hidden="true" className="text-warn">★</span>}
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-4">
          <p className="text-[0.8125rem] text-ink-300">
            {tab === "fav" ? "Seus blocos marcados com a estrela, de qualquer tipo de seção." : `${SECTION_HINT[tab]} Escolha um layout:`}
          </p>
          {tab === "fav" && !favorites.length ? (
            <p className="mt-6 border border-dashed border-white/10 p-5 text-center text-[0.8125rem] text-ink-300 rounded-xl">
              Nenhum favorito ainda. Abra um tipo de seção e toque na estrela do layout que você mais usa.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((l) => {
                const fav = favorites.includes(`${l.type}:${l.id}`);
                return (
                  <div key={`${l.type}:${l.id}`} className="group relative border border-white/10 transition-colors hover:border-signal rounded-xl">
                    <button type="button" onClick={() => add(l.type, l.id)} className="block w-full p-3 text-left">
                      <LayoutThumb type={l.type} layout={l.id} className="h-16 w-full text-ink-400 group-hover:text-signal" />
                      <span className="mt-2 block pr-6 text-[0.75rem] text-ink-100">{l.label}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={fav}
                      aria-label={`${fav ? "Tirar dos favoritos" : "Favoritar"}: ${l.label}`}
                      title={fav ? "Tirar dos favoritos" : "Favoritar"}
                      onClick={() => toggleFavorite(favorites, `${l.type}:${l.id}`)}
                      className={cn("absolute right-1.5 bottom-1.5 grid size-7 place-items-center text-[0.9375rem] rounded-lg", fav ? "text-warn" : "text-ink-500 hover:text-ink-100")}
                    >
                      {fav ? "★" : "☆"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-4 text-[0.6875rem] text-ink-400">{current ? "Entra logo depois da seção selecionada." : "Entra antes do rodapé."}</p>
        </div>
      </div>
    </Dialog>
  );
}

// ── Configurações: dados, equipe, versões ────────────────────────────────

const FIELDS: { key: Exclude<keyof Business, "confirmed">; label: string; placeholder: string; multiline?: boolean; type?: string }[] = [
  { key: "name", label: "Nome", placeholder: "Nome do estabelecimento" },
  { key: "whatsapp", label: "WhatsApp", placeholder: "(19) 99999-0000", type: "tel" },
  { key: "phone", label: "Telefone", placeholder: "(19) 3333-0000", type: "tel" },
  { key: "email", label: "E-mail", placeholder: "contato@exemplo.com.br", type: "email" },
  { key: "instagram", label: "Instagram", placeholder: "perfil (sem @)" },
  { key: "address", label: "Endereço", placeholder: "Rua, número, bairro, cidade" },
  { key: "hours", label: "Horário", placeholder: "Seg a sex, 9h às 18h", multiline: true },
];

/** Formatação dos dados do negócio enquanto digita. */
const BIZ_MASK: Partial<Record<(typeof FIELDS)[number]["key"], (v: string) => string>> = {
  whatsapp: maskPhone,
  phone: maskPhone,
  email: maskEmail,
  instagram: maskInstagram,
};

function BusinessTab() {
  const { doc, update } = useEditor();
  const b = doc.business;
  return (
    <div>
      <Field>
        <Note>Da prospecção vem só o nome. Telefone, endereço, horários e preços você combina com o dono antes de publicar.</Note>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.key} className={cn("block text-[0.75rem] text-ink-400", (f.multiline || f.key === "address") && "sm:col-span-2")}>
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
                  type={f.type ?? "text"}
                  value={b[f.key]}
                  maxLength={f.key === "email" ? 254 : f.key === "address" ? 200 : 120}
                  placeholder={f.placeholder}
                  inputMode={f.type === "tel" ? "tel" : f.type === "email" ? "email" : undefined}
                  autoCapitalize={f.type === "email" || f.key === "instagram" ? "none" : undefined}
                  onChange={(e) => {
                    const value = BIZ_MASK[f.key]?.(e.target.value) ?? e.target.value;
                    update((d) => {
                      d.business[f.key] = value;
                      if (f.key !== "name") d.business.confirmed = false;
                    }, `biz-${f.key}`);
                  }}
                  className={`${inputClass} mt-1`}
                />
              )}
            </label>
          ))}
        </div>
      </Field>
      <Field label="Antes de publicar" className="border-t border-white/[0.06]">
        <ul className="mb-3 grid gap-1.5 text-[0.75rem] leading-relaxed text-ink-300">
          <li>• Confirme na conversa o telefone, o WhatsApp, o endereço e o horário.</li>
          <li>• Combine os preços e o que o dono quer destacar.</li>
          <li>• Peça a logo e fotos reais do lugar.</li>
        </ul>
        <label className="flex cursor-pointer items-start gap-2.5 border border-white/10 p-3 text-[0.8125rem] text-ink-100 rounded-xl">
          <input type="checkbox" checked={b.confirmed} onChange={(e) => update((d) => (d.business.confirmed = e.target.checked))} className="mt-0.5 size-4 accent-[#2dff85]" />
          Conversei com o responsável e confirmei estes dados.
        </label>
        {!b.confirmed && <p className="mt-2 text-[0.6875rem] text-warn">Sem essa confirmação o site não pode ser publicado.</p>}
      </Field>
    </div>
  );
}

function TeamTab() {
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
      <Field hint="Colaboradores editam o site; só o dono publica, apaga e convida.">
        {owner && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(inviteAction(site.id, email), "Convite criado. A pessoa vê o site ao entrar na FORGE com este e-mail.").then(() => setEmail(""));
            }}
            className="flex gap-2"
          >
            <input type="email" required value={email} onChange={(e) => setEmail(maskEmail(e.target.value))} autoCapitalize="none" spellCheck={false} placeholder="email@exemplo.com" aria-label="E-mail para convidar" className={inputClass} />
            <Button type="submit" tone="primary" disabled={busy}>
              Convidar
            </Button>
          </form>
        )}
      </Field>
      <Field label="Pessoas" className="border-t border-white/[0.06]">
        {!data ? (
          <p className="text-[0.75rem] text-ink-400">Carregando…</p>
        ) : (
          <ul className="grid gap-2 text-[0.8125rem]">
            <li className="flex justify-between gap-2">
              <span className="truncate text-ink-100">{data.owner}</span>
              <span className="text-[0.6875rem] text-ink-400">dono</span>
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
                  <span className="text-[0.6875rem] text-ink-400">editor</span>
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
      </Field>
    </div>
  );
}

function VersionsTab() {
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
      <Field hint="O rascunho salva sozinho. Versões são fotos do site para voltar depois; cada publicação cria uma.">
        <Button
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
        </Button>
      </Field>
      <ul className="border-t border-white/[0.06] px-2 py-2">
        {versions === null && <li className="px-2 py-2 text-[0.75rem] text-ink-400">Carregando…</li>}
        {versions?.length === 0 && <li className="px-2 py-2 text-[0.75rem] text-ink-400">Nenhuma versão ainda.</li>}
        {versions?.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-2 py-2.5 last:border-b-0">
            <span className="min-w-0">
              <span className="block text-[0.8125rem] text-ink-100">
                Versão {v.number} {v.live ? <span className="text-signal">· no ar</span> : v.kind === "published" ? "· publicada" : ""}
              </span>
              <span className="block truncate text-[0.6875rem] text-ink-400">
                {dateTime(v.created_at)}
                {v.author ? ` · ${v.author}` : ""}
              </span>
            </span>
            <Button
              size="sm"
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
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SettingsDialog() {
  const { settingsTab, closeDialog } = useEditor();
  const [tab, setTab] = useState<SettingsTab>(settingsTab);
  return (
    <Dialog title="Configurações do site" onClose={closeDialog} width="max-w-2xl">
      <div role="tablist" aria-label="Configurações" className="border-b border-white/[0.06] px-4 py-3">
        <div className="well-3d inline-flex rounded-full p-1">
        {(
          [
            ["business", "Dados do negócio"],
            ["team", "Equipe"],
            ["versions", "Versões"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn("h-8 px-3.5 text-[0.8125rem]", segmentClass(tab === id))}
          >
            {label}
          </button>
        ))}
        </div>
      </div>
      {tab === "business" ? <BusinessTab /> : tab === "team" ? <TeamTab /> : <VersionsTab />}
    </Dialog>
  );
}

// ── Publicar ─────────────────────────────────────────────────────────────

const PACKAGE_LABEL = { essencial: "Essencial", crescimento: "Crescimento", negocios: "Negócios" } as const;
const DOCS = {
  vercel: "https://vercel.com/docs/cli/deploy",
  cloudflare: "https://developers.cloudflare.com/pages/get-started/direct-upload/",
};
type Host = "forge" | "vercel" | "cloudflare";

function DownloadZip() {
  const { doc, imageBase, notify, openDialog, site } = useEditor();
  const [busy, setBusy] = useState(false);
  if (!doc.business.confirmed) {
    return (
      <Note tone="warn">
        Antes de baixar, confirme os dados do negócio com o responsável.{" "}
        <button type="button" className="text-signal underline underline-offset-2" onClick={() => openDialog("settings", { tab: "business" })}>
          Confirmar
        </button>
      </Note>
    );
  }
  return (
    <Button
      tone="primary"
      icon="download"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const { buildSiteZip } = await import("./exportSite");
          const blob = await buildSiteZip(doc, imageBase, MOTION_PLANS.includes(String(site.plan)));
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `${slugify(doc.business.name) || "site"}.zip`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
        } catch {
          notify("Não foi possível montar o arquivo. Tente de novo.", "error");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Montando o arquivo…" : "Baixar o site (.zip)"}
    </Button>
  );
}

function SelfHost({ host }: { host: "vercel" | "cloudflare" }) {
  const steps: React.ReactNode[] =
    host === "vercel"
      ? [
          "Baixe o site e descompacte a pasta.",
          <>
            Dentro da pasta, rode no terminal: <code className="bg-white/[0.03] px-1.5 py-0.5 font-mono text-[0.75rem]">npx vercel deploy --prod</code>
          </>,
          "Domínio próprio e atualizações ficam no painel da Vercel.",
        ]
      : ["Baixe o site (.zip).", "No painel da Cloudflare: Workers & Pages → Criar → Pages → Envio direto (Direct Upload), e envie o .zip.", "Domínio próprio e atualizações ficam no painel da Cloudflare."];
  return (
    <Field>
      <p className="text-[0.8125rem] leading-relaxed text-ink-300">
        Você hospeda por conta própria: grátis nos planos básicos deles, mas a configuração, o domínio e o suporte ficam com você. Para
        atualizar, baixe de novo e publique outra vez.
      </p>
      <ol className="mt-4 grid gap-2.5 text-[0.8125rem] text-ink-100">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-3">
            <span className="grid size-5 shrink-0 place-items-center rounded-full border border-white/15 text-[0.6875rem] text-ink-300">{i + 1}</span>
            <span className="min-w-0 break-words">{step}</span>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <DownloadZip />
        <a href={DOCS[host]} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[0.8125rem] text-signal underline underline-offset-2">
          Documentação {host === "vercel" ? "da Vercel" : "da Cloudflare"}
          <Icon name="external" size={13} />
        </a>
      </div>
    </Field>
  );
}

export function PublishDialog() {
  const { site, patchSite, doc, flush, notify, openDialog, closeDialog } = useEditor();
  const [host, setHost] = useState<Host>("forge");
  const [slug, setSlug] = useState(site.slug ?? slugify(doc.business.name));
  const [busy, setBusy] = useState(false);
  const [hosting, setHosting] = useState<HostingStatus | null>(null);
  const owner = site.role === "owner";
  const live = !!site.publishedAt && !!site.slug;
  const drafts = doc.sections.flatMap((s) => (s.hidden ? [] : [...walk(s)])).filter((n) => n.kind === "text" && n.draft).length;
  const contact = !!(doc.business.whatsapp || doc.business.phone);
  const emptyImages = doc.sections.flatMap((s) => (s.hidden ? [] : [...walk(s)])).filter((n) => n.kind === "image" && !n.src).length;

  useEffect(() => {
    if (!owner) return;
    void (async () => {
      const res = await hostingStatusAction();
      if (res.ok) setHosting(res.hosting);
    })();
  }, [owner]);

  const noSlots = !!hosting && (hosting.maxPublished === 0 || (!live && hosting.publishedTotal >= hosting.maxPublished));
  const check = (ok: boolean, warn: boolean, text: string, action?: { label: string; run: () => void }) => (
    <li className="flex items-start gap-2.5 text-[0.8125rem]">
      <Icon name={ok ? "check" : "alert"} size={16} className={cn("mt-0.5", ok ? "text-signal" : warn ? "text-warn" : "text-danger")} />
      <span className={ok ? "text-ink-200" : "text-ink-100"}>
        {text}
        {action && (
          <>
            {" "}
            <button type="button" className="text-signal underline underline-offset-2" onClick={action.run}>
              {action.label}
            </button>
          </>
        )}
      </span>
    </li>
  );

  const OPTIONS: { id: Host; title: string; text: string }[] = [
    { id: "forge", title: "FORGE", text: "Cuidamos de tudo para você" },
    { id: "vercel", title: "Vercel", text: "Hospede por conta própria" },
    { id: "cloudflare", title: "Cloudflare Pages", text: "Hospede por conta própria" },
  ];

  return (
    <Dialog
      title="Publicar o site"
      onClose={closeDialog}
      width="max-w-2xl"
      footer={
        host === "forge" && owner ? (
          <>
            {live && (
              <Button
                tone="danger"
                disabled={busy}
                onClick={async () => {
                  if (!window.confirm("Tirar o site do ar? O endereço para de funcionar até publicar de novo.")) return;
                  setBusy(true);
                  const res = await unpublishAction(site.id);
                  setBusy(false);
                  if (!res.ok) return notify(res.error, "error");
                  patchSite({ publishedAt: null });
                  setHosting((h) => (h ? { ...h, publishedTotal: Math.max(0, h.publishedTotal - 1) } : h));
                  notify("Site fora do ar.");
                }}
              >
                Tirar do ar
              </Button>
            )}
            <Button
              tone="primary"
              icon="globe"
              disabled={busy || !doc.business.confirmed || slug.length < 3 || noSlots}
              onClick={async () => {
                setBusy(true);
                if (!(await flush())) {
                  setBusy(false);
                  return notify("Aguarde salvar as alterações e tente de novo.", "error");
                }
                const res = await publishAction(site.id, slug);
                setBusy(false);
                if (!res.ok) return notify(res.error, "error");
                if (!live) setHosting((h) => (h ? { ...h, publishedTotal: h.publishedTotal + 1 } : h));
                patchSite({ slug: res.slug, publishedNumber: res.number, publishedAt: new Date().toISOString() });
                notify(`Site publicado em /sites/${res.slug}.`);
              }}
            >
              {busy ? "Publicando…" : live ? "Publicar alterações" : "Publicar"}
            </Button>
          </>
        ) : undefined
      }
    >
      <fieldset className="grid gap-2 border-b border-white/[0.06] p-4 sm:grid-cols-3">
        <legend className="sr-only">Onde hospedar</legend>
        {OPTIONS.map((o) => (
          <label
            key={o.id}
            className={cn(
              "relative cursor-pointer border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal rounded-xl",
              host === o.id ? "border-signal bg-signal-ghost/30" : "border-white/10 hover:border-white/25",
            )}
          >
            <input type="radio" name="host" value={o.id} checked={host === o.id} onChange={() => setHost(o.id)} className="sr-only" />
            {o.id === "forge" && <span className="absolute -top-2 right-2 rounded-full bg-signal px-2 py-0.5 text-[0.625rem] font-semibold text-void">Recomendado</span>}
            <span className="block text-[0.875rem] font-semibold text-ink-50">{o.title}</span>
            <span className="mt-0.5 block text-[0.75rem] text-ink-400">{o.text}</span>
          </label>
        ))}
      </fieldset>

      {host !== "forge" ? (
        <SelfHost host={host} />
      ) : !owner ? (
        <Field>
          <Note>Só o dono do site pode publicar na FORGE. Suas alterações ficam no rascunho.</Note>
        </Field>
      ) : (
        <>
          <Field label="Na FORGE, cuidamos de tudo para você">
            <ul className="grid gap-2 text-[0.8125rem] text-ink-200 sm:grid-cols-2">
              {["Hospedagem e HTTPS incluídos", "Atualização com um clique", "Fotos em cache e proteção contra robôs", "Sem limite de visitas (uso justo)"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Icon name="check" size={15} className="text-signal" />
                  {t}
                </li>
              ))}
            </ul>
            {hosting && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[0.8125rem] rounded-xl">
                <span className="text-ink-200">
                  Sites no ar: <strong className="text-ink-50">{hosting.publishedTotal}</strong> de <strong className="text-ink-50">{hosting.maxPublished}</strong>
                  <span className="text-ink-400">
                    {" "}
                    · {[hosting.includedPublished && `${hosting.includedPublished} do plano Forge`, hosting.hostingPackage && `pacote ${PACKAGE_LABEL[hosting.hostingPackage]}`].filter(Boolean).join(" + ") || "sem pacote de hospedagem"}
                  </span>
                </span>
                <a href="/planos#hospedagem" target="_blank" rel="noopener noreferrer" className="text-signal underline underline-offset-2">
                  {hosting.maxPublished === 0 ? "Ver pacotes" : "Mais vagas"}
                </a>
              </div>
            )}
            {noSlots && (
              <div className="mt-3">
                <Note tone="warn">
                  {hosting?.maxPublished === 0
                    ? "Sua conta ainda não tem sites no ar incluídos. Contrate um pacote de hospedagem (o plano Forge já inclui 2) ou hospede por conta própria na Vercel ou na Cloudflare."
                    : "Todas as vagas estão ocupadas. Tire outro site do ar, contrate um pacote maior ou hospede por conta própria."}
                </Note>
              </div>
            )}
          </Field>
          {live && (
            <Field label="No ar agora" className="border-t border-white/[0.06]">
              <a href={`/sites/${site.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 break-all text-[0.875rem] text-signal underline underline-offset-2">
                forgebuild.com.br/sites/{site.slug}
                <Icon name="external" size={14} />
              </a>
              <p className="mt-1 text-[0.6875rem] text-ink-400">Versão {site.publishedNumber}. O público só vê as mudanças depois de publicar de novo.</p>
            </Field>
          )}
          <Field label="Antes de publicar" className="border-t border-white/[0.06]">
            <ul className="grid gap-2.5">
              {check(doc.business.confirmed, false, doc.business.confirmed ? "Dados confirmados com o responsável." : "Dados do negócio ainda não confirmados com o responsável.", doc.business.confirmed ? undefined : { label: "Confirmar", run: () => openDialog("settings", { tab: "business" }) })}
              {check(contact, true, contact ? "WhatsApp ou telefone informado." : "Sem WhatsApp ou telefone: os botões levam à seção de contato.")}
              {check(!drafts, true, drafts ? `${drafts} texto(s) de exemplo ficam de fora do site publicado.` : "Sem textos de exemplo.")}
              {check(!emptyImages, true, emptyImages ? `${emptyImages} espaço(s) de foto vazio(s) não aparecem.` : "Todas as fotos preenchidas.")}
            </ul>
          </Field>
          <Field label="Endereço do site" className="border-t border-white/[0.06]">
            <div className="flex items-center border border-white/10 bg-[#060807] focus-within:border-signal rounded-xl">
              <span className="shrink-0 pl-3 text-[0.8125rem] text-ink-400">forgebuild.com.br/sites/</span>
              <input aria-label="Endereço" value={slug} maxLength={48} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} className="min-w-0 flex-1 bg-transparent px-1 py-2 text-[0.875rem] text-ink-50 outline-none" />
            </div>
          </Field>
        </>
      )}
    </Dialog>
  );
}

// ── Biblioteca de imagens ────────────────────────────────────────────────

export function LibraryDialog() {
  const { images, reloadImages, imageBase, pickTarget, update, select, notify, site, doc, closeDialog } = useEditor();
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
      if (n?.kind === "image" && n.src !== path) {
        n.src = path;
        delete n.video; // o vídeo era da foto antiga
      }
    });
    select(pickTarget);
    closeDialog();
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
    if (used)
      update((d) =>
        d.sections.forEach((s) =>
          [...walk(s)].forEach((n) => {
            if (n.kind !== "image" || n.src !== path) return;
            n.src = null;
            delete n.video;
          }),
        ),
      );
    void reloadImages();
  };

  return (
    <Dialog title={target ? "Escolher imagem" : "Biblioteca de imagens"} onClose={closeDialog} width="max-w-3xl">
      <Field hint={target ? "Clique numa imagem para usar no espaço selecionado." : "Suas imagens enviadas e geradas neste site."}>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        <Button tone="primary" icon="upload" disabled={busy} onClick={() => file.current?.click()}>
          {busy ? "Enviando…" : "Enviar do computador"}
        </Button>
      </Field>
      <div className="grid grid-cols-3 gap-2 px-4 pb-5 sm:grid-cols-4">
        {images === null && <p className="col-span-full text-[0.75rem] text-ink-400">Carregando…</p>}
        {images?.length === 0 && <p className="col-span-full text-[0.75rem] text-ink-400">Nenhuma imagem ainda.</p>}
        {images?.map((img) => (
          <div key={img.id} className="group relative">
            <button
              type="button"
              onClick={() => assign(img.path)}
              disabled={!target}
              aria-label="Usar esta imagem"
              className={cn("block aspect-square w-full overflow-hidden border rounded-xl", target ? "border-white/10 hover:border-signal" : "cursor-default border-white/[0.06]")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- miniatura da biblioteca */}
              <img src={imageBase + img.path} alt="" loading="lazy" className="size-full object-cover" />
            </button>
            {img.source === "ai" && <span className="pointer-events-none absolute left-1.5 top-1.5 bg-void/80 px-1.5 py-0.5 text-[0.625rem] text-signal">IA</span>}
            <button
              type="button"
              aria-label="Apagar imagem"
              onClick={() => void remove(img.id, img.path)}
              className="absolute right-1.5 top-1.5 grid size-7 place-items-center bg-void/85 text-ink-200 opacity-0 transition-opacity hover:text-danger focus:opacity-100 group-hover:opacity-100 rounded-lg"
            >
              <Icon name="trash" size={14} />
            </button>
          </div>
        ))}
      </div>
    </Dialog>
  );
}
