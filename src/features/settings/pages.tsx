import Link from "next/link";
import type { Session } from "@/auth";
import { Button } from "@/components/ui/Button";
import { legal, legalRoutes } from "@/config/legal";
import { routes } from "@/config/site";
import { findPlan, hostingPackages, isProspectOnly } from "@/data/plans";
import { DeleteAccount } from "@/features/auth/DeleteAccount";
import { BillingStatus, PaymentNotice } from "@/features/billing/BillingStatus";
import { formatCents } from "@/features/billing/products";
import { getPayOverview } from "@/features/payments/server";
import { PushToggle } from "@/features/payments/PushToggle";
import { vapidKeys } from "@/lib/push/webpush";
import { LIST, ROW } from "@/components/ui/ListRow";
import { cn } from "@/lib/utils/cn";
import { SUPPORT_FAQ } from "./faq";
import { deviceLabel, maskEmail, whenDay, whenFull } from "./format";
import { NotifyPrefs } from "./NotifyPrefs";
import { DataExport, PrivacyModeToggle } from "./PrivacyControls";
import { ProfileForm } from "./ProfileForm";
import { settingsPath } from "./sections";
import { getNotifyPrefs, getSessions, getSettingsPlan, getTickets } from "./server";
import { SignOutButtons } from "./SignOutButtons";
import { SupportForm, TicketList } from "./Support";
import { Notice, Panel, SectionHead, UsageBar } from "./ui";
import { Withdraw } from "./Withdraw";
import { getShowcase } from "@/features/showcase/server";
import { ShowcaseForm } from "@/features/showcase/ShowcaseForm";

type Params = Record<string, string | string[] | undefined>;

const productName = (id: string) => {
  const plan = findPlan(id);
  if (plan) return `Plano ${plan.name}`;
  return `Hospedagem ${hostingPackages.find((h) => h.id === id)?.name ?? id}`;
};

// ── Perfil ──

export async function ProfileSection({ session }: { session: Session }) {
  return (
    <>
      <SectionHead title="Perfil">O nome que aparece para você no painel, no menu e nas conversas com o Agente.</SectionHead>
      <Panel>
        <ProfileForm initial={session.user.displayName} />
      </Panel>
    </>
  );
}

// ── Vitrine ──

export async function ShowcaseSection({ session }: { session: Session }) {
  const cfg = await getShowcase();
  return (
    <>
      <SectionHead title="Vitrine">
        Uma página pública com os seus sites no ar, para mandar a quem pergunta “tem trabalhos para eu ver?”. Começa desligada e só mostra o que você
        escolher.
      </SectionHead>
      <Panel>
        {cfg ? (
          <ShowcaseForm initial={cfg} profileName={session.user.displayName} />
        ) : (
          <Notice tone="warn">A vitrine ainda não está disponível. Tente de novo em instantes.</Notice>
        )}
      </Panel>
    </>
  );
}

// ── Segurança ──

export async function SecuritySection({ session }: { session: Session }) {
  const data = await getSessions();
  const list = data?.signins ?? [];
  return (
    <>
      <SectionHead title="Segurança">Veja onde e quando sua conta foi aberta e saia dos aparelhos que você não reconhece.</SectionHead>
      <div className="grid gap-5">
        <Panel title="Entradas recentes" id="entradas">
          {list.length > 0 ? (
            <ul className={LIST}>
              {list.map((s, i) => (
                <li key={i} className={cn(ROW, "flex flex-wrap items-center justify-between gap-x-4 gap-y-1")} data-on={s.current || undefined}>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-[0.9375rem] text-ink-50">
                      {deviceLabel(s.user_agent)}
                      {s.current ? (
                        <span className="rounded-full bg-signal/12 px-2 py-0.5 text-[0.6875rem] font-medium text-signal">Este aparelho</span>
                      ) : s.active === true ? (
                        <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[0.6875rem] font-medium text-ink-100">Conectado</span>
                      ) : s.active === false ? (
                        <span className="rounded-full px-2 py-0.5 text-[0.6875rem] text-ink-400 ring-1 ring-white/10">Saiu</span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-[0.8125rem] text-ink-400">
                      {whenFull(s.created_at)} · {s.method === "google" ? "com o Google" : "com código no e-mail"}
                    </p>
                  </div>
                  {s.ip && <p className="shrink-0 font-mono text-[0.75rem] text-ink-400">IP {s.ip}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.875rem] leading-relaxed text-ink-300">
              As entradas aparecem aqui a partir do seu próximo login.
              {data?.last_sign_in_at ? ` A última foi em ${whenFull(data.last_sign_in_at)}.` : ""}
            </p>
          )}
          <p className="mt-3 text-[0.75rem] text-ink-500">Guardamos só as 20 últimas entradas e só o começo do IP.</p>
          <div className="mt-5">
            <SignOutButtons others={data?.others ?? null} />
          </div>
        </Panel>
        <Panel title="Como você entra" id="entrada">
          <p className="text-[0.875rem] leading-relaxed text-ink-300">
            Por um código de uso único enviado para <strong className="font-medium text-ink-100">{maskEmail(session.user.email)}</strong>. A FORGE não usa senha, então não
            existe senha para vazar ou ser adivinhada. Nunca compartilhe o código: a equipe da FORGE nunca pede.
          </p>
          {(session.isAdmin || session.adminPending) && (
            <p className="mt-3 text-[0.875rem] leading-relaxed text-ink-300">
              Como administrador, você também confirma um código de 2 fatores no{" "}
              <Link href={routes.admin} className="text-signal underline underline-offset-2">
                painel administrativo
              </Link>
              .
            </p>
          )}
        </Panel>
      </div>
    </>
  );
}

// ── Notificações ──

export async function NotificationsSection({ session }: { session: Session }) {
  const keys = vapidKeys();
  const prefs = session.plan || session.isAdmin ? await getNotifyPrefs() : null;
  return (
    <>
      <SectionHead title="Notificações">Avisos no celular (ou no computador) sobre as suas vendas. A FORGE não manda e-mail de propaganda.</SectionHead>
      {!prefs ? (
        <Panel>
          <p className="text-[0.875rem] leading-relaxed text-ink-300">Os avisos são das vendas feitas nas Cobranças, que fazem parte dos planos Explorer, Builder e Forge.</p>
          <div className="mt-4">
            <Button href={routes.plans} variant="secondary" size="sm">
              Ver planos
            </Button>
          </div>
        </Panel>
      ) : (
        <div className="grid gap-5">
          <Panel title="Neste aparelho" id="aparelho">
            {keys ? (
              <PushToggle pushKey={keys.publicKey} />
            ) : (
              <p className="text-[0.875rem] text-ink-300">Os avisos no celular ainda não foram ligados neste servidor da FORGE.</p>
            )}
            <p className="mt-3 text-[0.8125rem] text-ink-400">
              {prefs.devices === 0 ? "Nenhum aparelho recebe avisos ainda." : prefs.devices === 1 ? "1 aparelho recebe avisos." : `${prefs.devices} aparelhos recebem avisos.`} No
              iPhone, instale o site na tela inicial antes de ligar (iOS 16.4 ou mais novo).
            </p>
          </Panel>
          <Panel title="O que avisar" id="o-que-avisar">
            <NotifyPrefs initial={prefs} />
          </Panel>
          <Panel title="E-mails" id="emails">
            <p className="text-[0.875rem] leading-relaxed text-ink-300">
              Por e-mail, você recebe só os códigos para entrar. As cobranças do seu plano chegam pelo Asaas, que processa os pagamentos da FORGE.
            </p>
          </Panel>
        </div>
      )}
    </>
  );
}

// ── Privacidade ──

export async function PrivacySection({ session, params }: { session: Session; params: Params }) {
  return (
    <>
      <SectionHead title="Privacidade">O que a FORGE guarda, como baixar uma cópia e como apagar sua conta.</SectionHead>
      <div className="grid gap-5">
        {params.reativada === "1" && <Notice>Que bom ter você de volta: a exclusão da sua conta foi cancelada.</Notice>}
        <Panel title="Sem rastreador de anúncio" id="rastreador">
          <ul className="grid gap-2.5 text-[0.875rem] leading-relaxed text-ink-300">
            {[
              "Dentro da plataforma não há pixel nem rastreador de anúncio (Meta, Google Ads, TikTok ou outros).",
              "Seus dados e os dos seus clientes não são vendidos nem usados para publicidade.",
              "Os cookies são só os essenciais: manter você conectado, proteger o login e registrar a indicação de um afiliado.",
              "Os textos que você manda para a IA são usados só para responder você, pelos fornecedores descritos na política.",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <span aria-hidden="true" className="mt-[0.55rem] block size-1.5 shrink-0 rounded-full bg-signal" />
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[0.8125rem] text-ink-400">
            Detalhes na{" "}
            <Link href={legalRoutes.privacy} className="text-signal underline underline-offset-2">
              política de privacidade
            </Link>
            . Dúvidas: {legal.privacyEmail}.
          </p>
        </Panel>
        <Panel title="Modo privado" id="modo-privado">
          <PrivacyModeToggle />
        </Panel>
        <Panel title="Seus dados" id="seus-dados">
          <p className="mb-4 text-[0.875rem] leading-relaxed text-ink-300">
            Baixe uma cópia de tudo o que a FORGE guarda sobre você: perfil, plano e pagamentos, sites, funil, cobranças, conversas com o Agente, prospecções salvas e pedidos de
            suporte. Chaves de integração e segredos ficam de fora.
          </p>
          <DataExport />
        </Panel>
        <Panel title="Excluir conta" id="excluir" tone="danger">
          <p className="mb-4 text-[0.875rem] leading-relaxed text-ink-300">
            A conta fica desativada na hora e é apagada de vez em 15 dias, junto com os sites e os dados dos seus clientes. Entrar de novo nesse prazo cancela a exclusão.
            {session.plan ? " Antes, cancele a renovação do plano em Plano." : ""}
          </p>
          <DeleteAccount email={maskEmail(session.user.email)} />
        </Panel>
      </div>
    </>
  );
}

// ── Plano ──

function PlanUsage({ usage, prospectOnly }: { usage: NonNullable<Awaited<ReturnType<typeof getSettingsPlan>>>["usage"]; prospectOnly: boolean }) {
  const s = usage.sites;
  // plano só de prospecção: só a cota de buscas (sites, Agente e Laboratórios não fazem parte dele)
  if (prospectOnly) {
    return (
      <div className="grid gap-4">
        <UsageBar label="Prospecção no mês" used={usage.prospect.used} limit={usage.prospect.quota} hint="Volta a zero no dia 1." />
        <p className="text-[0.875rem] leading-relaxed text-ink-300">
          Sites com IA, Agente FORGE, Laboratórios, Funil e Cobranças fazem parte dos planos Explorer, Builder e Forge.{" "}
          <Link href={routes.plans} className="text-signal underline underline-offset-2">
            Ver planos
          </Link>
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <UsageBar label="Prospecção no mês" used={usage.prospect.used} limit={usage.prospect.quota} hint="Volta a zero no dia 1." />
        <UsageBar label="Agente no mês (mensagens médias)" used={usage.agent_today.used} limit={usage.agent_today.limit} hint="Medido em tokens: respostas longas gastam mais. Volta a zero no dia 1." />
        <UsageBar label="Sites criados hoje" used={s.sites_today} limit={s.sites_per_day} hint={`${s.sites_total} de ${s.max_sites} sites guardados.`} />
        <UsageBar
          label="Sites no ar"
          used={s.published_total}
          limit={s.max_published}
          hint={s.max_published > 0 ? (s.hosting_package ? `Inclui a hospedagem ${hostingPackages.find((h) => h.id === s.hosting_package)?.name ?? ""}.` : undefined) : "Contrate um pacote de hospedagem para pôr sites no ar."}
        />
        <UsageBar label="Chamadas nos Laboratórios no mês" used={usage.labs_today.used} limit={usage.labs_today.limit} hint="Volta a zero no dia 1." />
        <UsageBar label="Imagens guardadas" used={s.images_total} limit={s.max_images} />
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] md:grid-cols-4">
        {[
          ["Sites criados", usage.month.sites_created],
          ["Pedidos ao Agente", usage.month.agent_messages],
          ["Laboratórios", usage.month.lab_runs],
          ["Cobranças criadas", usage.month.charges],
        ].map(([label, value]) => (
          <div key={label} className="bg-[#0d110f] p-4">
            <dt className="text-[0.75rem] text-ink-400">{label} no mês</dt>
            <dd className="mt-1 text-[1.375rem] font-semibold tabular-nums text-ink-50">{Number(value).toLocaleString("pt-BR")}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export async function PlanSection({ session, params }: { session: Session; params: Params }) {
  const data = await getSettingsPlan();
  const plan = findPlan(session.plan);
  const status = data?.status ?? null;
  const w = data?.withdrawal;
  const open = w && !w.blocked ? w.orders : [];
  const amount = open.reduce((n, o) => n + o.cents, 0);
  const deadline = open.length ? whenFull(open.map((o) => o.deadline).sort()[0]) : "";

  return (
    <>
      <SectionHead title="Plano">Tudo à vista: o que o plano inclui, quanto você já usou, a próxima cobrança e os recibos.</SectionHead>
      <div className="grid gap-5">
        {params.pagamento === "ok" && <PaymentNotice status={status} />}
        {params.desistencia === "ok" && (
          <Notice>
            Pronto: pedimos o estorno de 100% do valor e seu plano foi encerrado. No cartão, o valor volta na fatura (pode levar até duas faturas); no Pix, volta para a conta
            que pagou.
          </Notice>
        )}
        {params.recibo === "indisponivel" && <Notice tone="warn">O recibo não está disponível agora. Tente de novo em alguns minutos ou fale com o suporte.</Notice>}
        {!data && <Notice tone="warn">Não deu para carregar o plano agora. Recarregue a página.</Notice>}

        <Panel>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[0.8125rem] text-ink-400">Seu plano</p>
              <p className="mt-1 text-[1.5rem] font-semibold tracking-tight text-ink-50">{session.isAdmin ? "Administrador" : plan ? plan.name : "Sem plano"}</p>
              {plan && (
                <p className="mt-1 text-[0.875rem] text-ink-300">
                  {plan.price && (
                    <>
                      <span data-money>{formatCents(Math.round(plan.price.monthly * 100))}</span>/mês ·{" "}
                    </>
                  )}
                  {plan.prospectOnly ? "Só prospecção, sem IA" : `IA ${plan.ai}`}
                </p>
              )}
              {!plan && !session.isAdmin && <p className="mt-1 text-[0.875rem] text-ink-300">Biblioteca e ferramentas abertas. Assine para criar sites, prospectar e cobrar.</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button href={routes.plans} variant={plan ? "secondary" : "primary"} size="sm">
                {plan ? "Trocar de plano" : "Ver planos"}
              </Button>
              <Button href={`${routes.plans}#hospedagem`} variant="secondary" size="sm">
                Hospedagem
              </Button>
            </div>
          </div>
          {plan && (
            <details className="group mt-5 border-t border-white/[0.06] pt-4">
              <summary className="cursor-pointer text-[0.875rem] font-medium text-ink-100 hover:text-ink-50">O que o {plan.name} inclui</summary>
              <ul className="mt-3 grid gap-2 text-[0.875rem] text-ink-300 md:grid-cols-2">
                {[...plan.tools.map((t) => `${t.name}: ${t.detail}`), ...plan.features].map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-[0.55rem] block size-1.5 shrink-0 rounded-full bg-signal" />
                    {f}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Panel>

        {data && (session.plan || session.isAdmin) && (
          <Panel title="Uso" id="uso">
            <PlanUsage usage={data.usage} prospectOnly={!session.isAdmin && isProspectOnly(session.plan)} />
          </Panel>
        )}

        {status && (status.plan || status.hosting) && (
          <BillingStatus status={status} className="" />
        )}

        {w && (open.length > 0 || w.pending) && (
          <Panel title="Arrependimento (7 dias)" id="arrependimento">
            <p className="mb-4 text-[0.875rem] leading-relaxed text-ink-300">
              {w.pending
                ? "Seu pedido de desistência começou mas não terminou. Conclua para receber o estorno."
                : `Você ainda pode desistir e receber 100% de volta (${formatCents(amount)}), como previsto no art. 49 do Código de Defesa do Consumidor. O plano é encerrado na hora.`}
            </p>
            <Withdraw amount={formatCents(amount)} deadline={deadline} resume={w.pending} />
          </Panel>
        )}
        {w?.blocked && open.length > 0 && (
          <Notice tone="warn">
            Você já usou o arrependimento nos últimos 12 meses. Para pedir de novo, fale com o{" "}
            <Link href={settingsPath("suporte")} className="underline underline-offset-2">
              suporte
            </Link>
            .
          </Notice>
        )}

        <Panel title="Pagamentos e recibos" id="recibos">
          {data && data.receipts.length > 0 ? (
            <ul className={LIST}>
              {data.receipts.map((r) => (
                <li key={r.payment} className={cn(ROW, "flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5")}>
                  <div className="min-w-0">
                    <p className="text-[0.9375rem] text-ink-50">{productName(r.product)}</p>
                    <p className="text-[0.8125rem] text-ink-400">
                      {whenDay(r.paid_at)} · {r.method === "card" ? "Cartão" : "Pix"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span data-money className={cn("text-[0.9375rem] font-semibold tabular-nums", r.refunded ? "text-ink-400 line-through" : "text-ink-50")}>
                      {formatCents(r.cents)}
                    </span>
                    {r.refunded ? (
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[0.6875rem] text-ink-300">Estornado</span>
                    ) : (
                      <a href={`/api/conta/recibo/${encodeURIComponent(r.payment)}`} target="_blank" rel="noopener noreferrer" className="text-[0.8125rem] text-signal underline underline-offset-2">
                        Ver recibo
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.875rem] text-ink-300">Nenhum pagamento ainda.</p>
          )}
          <p className="mt-4 text-[0.8125rem] text-ink-400">
            Regras de cobrança, cancelamento e reembolso nos{" "}
            <Link href={legalRoutes.purchases} className="text-signal underline underline-offset-2">
              termos de compra
            </Link>
            .
          </p>
        </Panel>
      </div>
    </>
  );
}

// ── Integrações ──

function Integration({ name, status, tone, children, action }: { name: string; status: string; tone: "ok" | "off"; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <li className="row-3d grid min-w-0 gap-2 rounded-2xl p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.9375rem] font-medium text-ink-50">{name}</p>
        <span className={cn("rounded-full px-2.5 py-0.5 text-[0.6875rem] font-medium", tone === "ok" ? "bg-signal/12 text-signal" : "bg-white/[0.06] text-ink-300")}>{status}</span>
      </div>
      <p className="text-[0.875rem] leading-relaxed text-ink-300">{children}</p>
      {action && <div className="pt-1">{action}</div>}
    </li>
  );
}

export async function IntegrationsSection({ session }: { session: Session }) {
  const paid = !!session.plan || session.isAdmin;
  // Cobranças não fazem parte dos planos só de prospecção
  const payIncluded = session.isAdmin || (!!session.plan && !isProspectOnly(session.plan));
  const [pay, prefs] = paid ? await Promise.all([payIncluded ? getPayOverview() : null, getNotifyPrefs()]) : [null, null];
  const conn = pay?.connection ?? null;
  return (
    <>
      <SectionHead title="Integrações">Os serviços ligados à sua conta e o que cada um pode fazer. A FORGE não guarda senhas de outros serviços.</SectionHead>
      <ul className="grid gap-3">
        <Integration
          name="Asaas (suas cobranças)"
          tone={conn ? "ok" : "off"}
          status={conn ? (conn.mode === "watch" ? "Só acompanhando" : "Ligado") : payIncluded ? "Não ligado" : "Nos planos com IA"}
          action={
            <Button href="/cobrancas" variant="secondary" size="sm">
              {conn ? "Abrir Cobranças" : "Ligar nas Cobranças"}
            </Button>
          }
        >
          {conn
            ? `${conn.account_name ?? "Sua conta"}${conn.key_hint ? ` · chave terminada em ${conn.key_hint}` : ""}${conn.environment === "sandbox" ? " · ambiente de testes" : ""}. A chave fica cifrada e só é usada para criar e conferir as suas cobranças.`
            : "Ligue a sua conta do Asaas para cobrar seus clientes por Pix ou cartão. O dinheiro cai direto para você."}
        </Integration>
        <Integration
          name="Avisos no celular"
          tone={prefs && prefs.devices > 0 ? "ok" : "off"}
          status={prefs && prefs.devices > 0 ? (prefs.devices === 1 ? "1 aparelho" : `${prefs.devices} aparelhos`) : "Desligado"}
          action={
            <Button href={settingsPath("notificacoes")} variant="secondary" size="sm">
              Notificações
            </Button>
          }
        >
          Pelo serviço de avisos do próprio navegador (Google, Apple ou Mozilla). Só vai o texto do aviso, cifrado.
        </Integration>
        <Integration name="Publicar na Vercel ou na Cloudflare" tone="off" status="Sem chave guardada">
          No editor do site, “Publicar” gera um .zip para você enviar à sua conta. A FORGE não pede nem guarda o acesso dessas contas.
        </Integration>
        <Integration name="WhatsApp" tone="off" status="Só links">
          Os botões de WhatsApp abrem a conversa com a mensagem pronta (wa.me). A FORGE não acessa a sua conta do WhatsApp.
        </Integration>
        <Integration name="Agenda (Google, Outlook, Apple)" tone="off" status="Arquivo .ics">
          As tarefas do Funil podem ser baixadas como evento de agenda. Nada é sincronizado sem você baixar.
        </Integration>
      </ul>
    </>
  );
}

// ── Suporte ──

export async function SupportSection({ params }: { params: Params }) {
  const tickets = (await getTickets()) ?? [];
  const from = typeof params.de === "string" ? params.de : null;
  return (
    <>
      <SectionHead title="Suporte">Fale com a equipe da FORGE. A resposta aparece aqui mesmo.</SectionHead>
      <div className="grid gap-5">
        <Panel title="Novo pedido" id="novo-pedido">
          <SupportForm from={from} />
          <p className="mt-4 text-[0.8125rem] text-ink-400">Prefere e-mail? Escreva para {legal.contactEmail}.</p>
        </Panel>
        {tickets.length > 0 && (
          <Panel title="Seus pedidos" id="pedidos">
            <TicketList tickets={tickets} />
          </Panel>
        )}
        <Panel title="Perguntas frequentes" id="perguntas">
          <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] [&_a]:text-signal [&_a]:underline [&_a]:underline-offset-2">
            {SUPPORT_FAQ.map((f) => (
              <details key={f.q} className="group bg-[#0d110f] px-4 py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[0.9375rem] text-ink-50 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="shrink-0 text-ink-400 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="mt-2 text-[0.875rem] leading-relaxed text-ink-300">{f.a}</div>
              </details>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
