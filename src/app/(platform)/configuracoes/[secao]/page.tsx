import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/auth";
import { signInPath } from "@/auth/paths";
import { IntegrationsSection, NotificationsSection, PlanSection, PrivacySection, ProfileSection, SecuritySection, ShowcaseSection, SupportSection } from "@/features/settings/pages";
import { SECTIONS, settingsPath, type SectionId } from "@/features/settings/sections";

type Props = { params: Promise<{ secao: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const find = (id: string) => SECTIONS.find((s) => s.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const section = find((await params).secao);
  return { title: section?.label ?? "Configurações" };
}

export default async function SettingsSectionPage({ params, searchParams }: Props) {
  const [{ secao }, query] = await Promise.all([params, searchParams]);
  const section = find(secao);
  if (!section) notFound();
  const id = section.id as SectionId;
  const session = await getSession();
  if (!session) redirect(signInPath(settingsPath(id)));

  switch (id) {
    case "perfil":
      return <ProfileSection session={session} />;
    case "vitrine":
      return <ShowcaseSection session={session} />;
    case "seguranca":
      return <SecuritySection session={session} />;
    case "notificacoes":
      return <NotificationsSection session={session} />;
    case "privacidade":
      return <PrivacySection session={session} params={query} />;
    case "plano":
      return <PlanSection session={session} params={query} />;
    case "integracoes":
      return <IntegrationsSection session={session} />;
    case "suporte":
      return <SupportSection params={query} />;
  }
}
