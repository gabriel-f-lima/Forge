import type { SocialNetwork } from "../config";

/** Ícones de traço simples (sem logos de marca) para as redes e os campos do cadastro. */
const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const NETWORK: Record<SocialNetwork, React.ReactNode> = {
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" {...P} />
      <circle cx="12" cy="12" r="3.6" {...P} />
      <circle cx="16.6" cy="7.4" r="0.6" fill="currentColor" />
    </>
  ),
  tiktok: <path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.4 2 4 4.5 4.3" {...P} />,
  youtube: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="3.5" {...P} />
      <path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor" />
    </>
  ),
  facebook: <path d="M14.5 20v-7h2.4l.4-2.8h-2.8V8.6c0-.8.3-1.4 1.4-1.4h1.5V4.7a19 19 0 0 0-2.2-.1c-2.2 0-3.6 1.3-3.6 3.7v1.9H9.3V13h2.3v7" {...P} />,
  x: <path d="m5 5 14 14M19 5 5 19" {...P} />,
  kwai: (
    <>
      <circle cx="9" cy="12" r="4.2" {...P} />
      <path d="M13.5 9.5 19 7v10l-5.5-2.5" {...P} />
    </>
  ),
  linkedin: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" {...P} />
      <path d="M8.5 10.5V16M8.5 7.8v.1M12 16v-3.2a2 2 0 0 1 4 0V16M12 10.5V16" {...P} />
    </>
  ),
  outra: (
    <>
      <circle cx="12" cy="12" r="8" {...P} />
      <path d="M4 12h16M12 4c2.4 2.6 2.4 13.4 0 16M12 4c-2.4 2.6-2.4 13.4 0 16" {...P} />
    </>
  ),
};

export function NetworkIcon({ network, className = "size-[18px]" }: { network: SocialNetwork; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      {NETWORK[network]}
    </svg>
  );
}

const FIELD = {
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" {...P} />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" {...P} />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" {...P} />
      <path d="M5 19.5c1.2-3.2 3.8-5 7-5s5.8 1.8 7 5" {...P} />
    </>
  ),
  pix: <path d="m12 3.5 8.5 8.5-8.5 8.5L3.5 12zM8 12h8" {...P} />,
  phone: <path d="M7.5 3.5h9a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1ZM11 17.5h2" {...P} />,
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" {...P} />
      <path d="m4.5 7 7.5 6 7.5-6" {...P} />
    </>
  ),
  at: (
    <>
      <circle cx="12" cy="12" r="3.5" {...P} />
      <path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8" {...P} />
    </>
  ),
} as const;

export function FieldIcon({ name }: { name: keyof typeof FIELD }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]">
      {FIELD[name]}
    </svg>
  );
}
