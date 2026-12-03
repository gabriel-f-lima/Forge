import type { Metadata } from "next";
import { Eyebrow } from "@/features/platform/ui";
import { SettingsFrame } from "@/features/settings/SettingsNav";

export const metadata: Metadata = {
  title: { default: "Configurações", template: "%s · Configurações" },
  robots: { index: false, follow: false },
};

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate px-(--gutter) py-8 md:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[380px] bg-[radial-gradient(60%_70%_at_30%_0%,rgb(12_90_50/0.28),transparent_75%)]" />
      <div className="mx-auto max-w-6xl">
        <Eyebrow>Conta</Eyebrow>
        <h1 className="font-headline mt-4 text-[clamp(2rem,4vw,3.25rem)] text-ink-50">Configurações</h1>
        <SettingsFrame>{children}</SettingsFrame>
      </div>
    </div>
  );
}
