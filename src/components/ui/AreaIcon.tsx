import { cn } from "@/lib/utils/cn";
import type { AreaId } from "@/types/forge";

/**
 * Ícones da FORGE (24×24): peças sólidas de cantos arredondados, separadas por uma fenda, como os
 * blocos do F da marca. Cada ícone tem uma peça acesa (`ic-core`), verde por padrão; dentro de um
 * botão verde ela segue a cor do texto (ver `--ic-core` no globals.css).
 */
const PATHS: Record<AreaId | "conta" | "mais" | "sair" | "novo" | "admin" | "afiliados" | "privado" | "sino" | "ajuda", React.ReactNode> = {
  home: (
    <>
      <path d="M12 2.6L20.6 10H3.4Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" className="ic-core" />
      <path d="M6.3 12.2H17.7A1.8 1.8 0 0 1 19.5 14V19.7A1.8 1.8 0 0 1 17.7 21.5H6.3A1.8 1.8 0 0 1 4.5 19.7V14A1.8 1.8 0 0 1 6.3 12.2ZM11.1 16.2H12.9A1.2 1.2 0 0 1 14.1 17.4V21A1.2 1.2 0 0 1 12.9 22.2H11.1A1.2 1.2 0 0 1 9.9 21V17.4A1.2 1.2 0 0 1 11.1 16.2Z" fillRule="evenodd" />
    </>
  ),
  painel: (
    <>
      <rect x="2.5" y="2.5" width="8.5" height="11" rx="1.8" />
      <rect x="13" y="2.5" width="8.5" height="6.5" rx="1.8" className="ic-core" />
      <rect x="13" y="11" width="8.5" height="10.5" rx="1.8" />
      <rect x="2.5" y="15.5" width="8.5" height="6" rx="1.8" />
    </>
  ),
  projetos: (
    <>
      <rect x="2.5" y="3" width="4" height="4" rx="1.8" className="ic-core" />
      <rect x="8.5" y="3" width="13" height="4" rx="1.8" />
      <rect x="2.5" y="9" width="19" height="5.5" rx="1.8" />
      <rect x="2.5" y="16.5" width="8.5" height="5" rx="1.8" />
      <rect x="13" y="16.5" width="8.5" height="5" rx="1.8" />
    </>
  ),
  biblioteca: (
    <>
      <rect x="2.5" y="4.5" width="5" height="17" rx="1.8" />
      <rect x="9.5" y="2.5" width="5" height="19" rx="1.8" />
      <rect x="16.2" y="5.6" width="5" height="16.4" rx="1.8" transform="rotate(-14 18.7 22)" className="ic-core" />
    </>
  ),
  "stack-builder": (
    <>
      <rect x="7.75" y="2.5" width="8.5" height="8.5" rx="1.8" className="ic-core" />
      <rect x="2.5" y="13" width="8.5" height="8.5" rx="1.8" />
      <rect x="13" y="13" width="8.5" height="8.5" rx="1.8" />
    </>
  ),
  ferramentas: (
    <>
      <path d="M8 8.5V5.2A2.2 2.2 0 0 1 10.2 3H13.8A2.2 2.2 0 0 1 16 5.2V8.5H13.8V5.2H10.2V8.5Z" />
      <rect x="2.5" y="9.8" width="19" height="4" rx="1.8" className="ic-core" />
      <rect x="2.5" y="15.8" width="19" height="5.7" rx="1.8" />
    </>
  ),
  laboratorios: (
    <>
      <rect x="9.2" y="2.5" width="5.6" height="6.6" rx="1.8" />
      <path d="M9.2 10.9H14.8L16.9 14.6H7.1Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M6 16.6H18L20.6 21.4H3.4Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" className="ic-core" />
    </>
  ),
  agente: (
    <>
      <path d="M11 3.5L13.2 9.8L19.5 12L13.2 14.2L11 20.5L8.8 14.2L2.5 12L8.8 9.8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <rect x="16.3" y="2.3" width="4.6" height="4.6" rx="1.2" transform="rotate(45 18.6 4.6)" className="ic-core" />
    </>
  ),
  cobrancas: (
    <>
      <rect x="2" y="4" width="20" height="4.6" rx="1.8" className="ic-core" />
      <path d="M3.8 10.6H20.2A1.8 1.8 0 0 1 22 12.4V18.2A1.8 1.8 0 0 1 20.2 20H3.8A1.8 1.8 0 0 1 2 18.2V12.4A1.8 1.8 0 0 1 3.8 10.6ZM5.6 14.6H11A1 1 0 0 1 12 15.6V16.4A1 1 0 0 1 11 17.4H5.6A1 1 0 0 1 4.6 16.4V15.6A1 1 0 0 1 5.6 14.6Z" fillRule="evenodd" />
    </>
  ),
  funil: (
    <>
      <rect x="2.5" y="3" width="19" height="4.6" rx="1.8" />
      <rect x="6" y="9.6" width="12" height="4.6" rx="1.8" />
      <rect x="9.5" y="16.2" width="5" height="5.6" rx="1.8" className="ic-core" />
    </>
  ),
  prospeccao: (
    <>
      <path d="M12 22.2C12 22.2 3.8 15.6 3.8 9.9A8.2 8.2 0 0 1 20.2 9.9C20.2 15.6 12 22.2 12 22.2ZM9.9 6.3H14.1A1.6 1.6 0 0 1 15.7 7.9V12.1A1.6 1.6 0 0 1 14.1 13.7H9.9A1.6 1.6 0 0 1 8.3 12.1V7.9A1.6 1.6 0 0 1 9.9 6.3Z" fillRule="evenodd" />
      <rect x="10" y="8" width="4" height="4" rx="1" className="ic-core" />
    </>
  ),
  explorar: (
    <>
      <path d="M12 1.6L22.4 12L12 22.4L1.6 12ZM12 6.2L6.2 12L12 17.8L17.8 12Z" fillRule="evenodd" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M12 9.2L14.8 12L12 14.8L9.2 12Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" className="ic-core" />
    </>
  ),
  planos: (
    <>
      <rect x="2.5" y="14.5" width="5" height="7" rx="1.8" />
      <rect x="9.5" y="9.5" width="5" height="12" rx="1.8" />
      <rect x="16.5" y="2.5" width="5" height="19" rx="1.8" className="ic-core" />
    </>
  ),
  conta: (
    <>
      <rect x="7.8" y="2.5" width="8.4" height="8.4" rx="2.6" className="ic-core" />
      <path d="M3.6 21.5V17.6C3.6 15 5.6 13 8.2 13H15.8C18.4 13 20.4 15 20.4 17.6V21.5Z" />
    </>
  ),
  admin: (
    <>
      <path d="M12 2.2L20.4 5.2V11.6C20.4 16.4 17 19.9 12 21.8C7 19.9 3.6 16.4 3.6 11.6V5.2ZM9.8 7.6H14.2A1.4 1.4 0 0 1 15.6 9V13.4A1.4 1.4 0 0 1 14.2 14.8H9.8A1.4 1.4 0 0 1 8.4 13.4V9A1.4 1.4 0 0 1 9.8 7.6Z" fillRule="evenodd" />
      <rect x="10" y="9.2" width="4" height="4" rx="1" className="ic-core" />
    </>
  ),
  mais: (
    <>
      <rect x="2.5" y="9.5" width="5" height="5" rx="1.8" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1.8" className="ic-core" />
      <rect x="16.5" y="9.5" width="5" height="5" rx="1.8" />
    </>
  ),
  afiliados: (
    <>
      <rect x="8.5" y="2.5" width="7" height="6.5" rx="1.8" className="ic-core" />
      <path d="M10.9 10.5H13.1V12.4H19.4V16H17.2V14.6H6.8V16H4.6V12.4H10.9Z" />
      <rect x="2" y="17.4" width="7.2" height="4.6" rx="1.8" />
      <rect x="14.8" y="17.4" width="7.2" height="4.6" rx="1.8" />
    </>
  ),
  privado: (
    <>
      <path d="M2 12L7.3 5.6H16.7L22 12L16.7 18.4H7.3ZM9.8 8.4H14.2A1.4 1.4 0 0 1 15.6 9.8V14.2A1.4 1.4 0 0 1 14.2 15.6H9.8A1.4 1.4 0 0 1 8.4 14.2V9.8A1.4 1.4 0 0 1 9.8 8.4Z" fillRule="evenodd" />
      <rect x="10" y="10" width="4" height="4" rx="1" className="ic-core" />
    </>
  ),
  sair: (
    <>
      <path d="M3 4.8A1.8 1.8 0 0 1 4.8 3H11V5.6H5.6V18.4H11V21H4.8A1.8 1.8 0 0 1 3 19.2Z" />
      <path d="M8.6 10.6H15V6.8L21.4 12L15 17.2V13.4H8.6Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" className="ic-core" />
    </>
  ),
  novo: (
    <>
      <rect x="10" y="2.5" width="4" height="6" rx="1.8" />
      <rect x="10" y="15.5" width="4" height="6" rx="1.8" />
      <rect x="2.5" y="10" width="6" height="4" rx="1.8" />
      <rect x="15.5" y="10" width="6" height="4" rx="1.8" />
      <rect x="10" y="10" width="4" height="4" rx="1" className="ic-core" />
    </>
  ),
  sino: (
    <>
      <path d="M12 2.8C8.4 2.8 6.3 5.4 6.3 9.2V13.8L4 17.6H20L17.7 13.8V9.2C17.7 5.4 15.6 2.8 12 2.8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <rect x="9.4" y="19.4" width="5.2" height="2.8" rx="1.2" className="ic-core" />
    </>
  ),
  ajuda: (
    <>
      <path d="M6.5 9V7A4 4 0 0 1 10.5 3H13.5A4 4 0 0 1 17.5 7V8.4A4 4 0 0 1 14.6 12.2L13.5 12.6V15H10.5V11A1.6 1.6 0 0 1 11.6 9.5L13.6 8.9A1 1 0 0 0 14.4 7.9V7.3A1.3 1.3 0 0 0 13.1 6H10.9A1.3 1.3 0 0 0 9.6 7.3V9Z" />
      <rect x="10.5" y="17.4" width="3" height="3.4" rx="1" className="ic-core" />
    </>
  ),
};

export type AreaIconName = keyof typeof PATHS;

export function AreaIcon({ name, size = 18, className }: { name: AreaIconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" className={cn("shrink-0", className)}>
      {PATHS[name]}
    </svg>
  );
}
