import { cn } from "@/lib/utils/cn";
import type { AreaId } from "@/types/forge";

/** Ícones de traço das áreas da plataforma (24×24, traço 1.7). */
const PATHS: Record<AreaId | "conta" | "mais" | "sair" | "novo" | "admin" | "afiliados" | "privado" | "sino" | "ajuda", React.ReactNode> = {
  home: <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />,
  painel: (
    <>
      <rect x="4" y="4" width="7" height="8" rx="1.8" />
      <rect x="13" y="4" width="7" height="5" rx="1.8" />
      <rect x="13" y="11" width="7" height="9" rx="1.8" />
      <rect x="4" y="14" width="7" height="6" rx="1.8" />
    </>
  ),
  projetos: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9h17" />
      <circle cx="6.5" cy="6.8" r=".6" fill="currentColor" />
      <circle cx="8.6" cy="6.8" r=".6" fill="currentColor" />
      <path d="M7.5 13h5M7.5 16h8" />
    </>
  ),
  biblioteca: (
    <>
      <path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v13H6.5A1.5 1.5 0 0 0 5 18.5z" />
      <path d="M5 18.5A1.5 1.5 0 0 0 6.5 20H19v-3" />
      <path d="M9 8h6" />
    </>
  ),
  "stack-builder": (
    <>
      <path d="m12 4 8 4-8 4-8-4z" />
      <path d="m4 12 8 4 8-4" />
      <path d="m4 16 8 4 8-4" />
    </>
  ),
  ferramentas: <path d="M14.5 5.5a4 4 0 0 0-5 5L4.5 15.5a2 2 0 0 0 2.8 2.8l5-5a4 4 0 0 0 5-5l-2.6 2.6-2.4-.6-.6-2.4z" />,
  laboratorios: (
    <>
      <path d="M9.5 4h5M10.5 4v5.2L5.6 17.6A1.6 1.6 0 0 0 7 20h10a1.6 1.6 0 0 0 1.4-2.4L13.5 9.2V4" />
      <path d="M8 14.5h8" />
    </>
  ),
  agente: (
    <>
      <path d="M12 4.5 13.6 9l4.4 1.6-4.4 1.6L12 16.7l-1.6-4.5L6 10.6 10.4 9z" />
      <path d="M18 15.5 18.7 17.3 20.5 18l-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7zM6 3.5l.5 1.2 1.2.5-1.2.5L6 7l-.5-1.3-1.2-.5 1.2-.5z" />
    </>
  ),
  cobrancas: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="M3.5 9.5h17" />
      <path d="M7 14.5h4M14.5 14.5h2.5" />
    </>
  ),
  funil: (
    <>
      <path d="M4 5h16l-6 7.5V18l-4 1.5v-7z" />
    </>
  ),
  prospeccao: (
    <>
      <path d="M12 20.5s6.5-5.6 6.5-10.6a6.5 6.5 0 0 0-13 0c0 5 6.5 10.6 6.5 10.6z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  explorar: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </>
  ),
  planos: (
    <>
      <path d="M4 12.6V5.5A1.5 1.5 0 0 1 5.5 4h7.1a1.5 1.5 0 0 1 1 .4l6 6a1.5 1.5 0 0 1 0 2.1l-7.1 7.1a1.5 1.5 0 0 1-2.1 0l-6-6a1.5 1.5 0 0 1-.4-1z" />
      <circle cx="8.5" cy="8.5" r="1.3" />
    </>
  ),
  conta: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5a7 7 0 0 1 14 0" />
    </>
  ),
  admin: (
    <>
      <path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  mais: (
    <>
      <circle cx="6" cy="12" r="1.4" fill="currentColor" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
      <circle cx="18" cy="12" r="1.4" fill="currentColor" />
    </>
  ),
  afiliados: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  privado: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  sair: <path d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H10M14 8l4 4-4 4M18 12H9.5" />,
  novo: <path d="M12 5v14M5 12h14" />,
  sino: <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5L19 18H5zM10 20.5a2 2 0 0 0 4 0" />,
  ajuda: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.7 9.7a2.4 2.4 0 0 1 4.6 1c0 1.7-2.3 2-2.3 3.5M12 17h.01" />
    </>
  ),
};

export type AreaIconName = keyof typeof PATHS;

export function AreaIcon({ name, size = 18, className }: { name: AreaIconName; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {PATHS[name]}
    </svg>
  );
}
