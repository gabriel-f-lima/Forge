import { cn } from "@/lib/utils/cn";

type IconName = "star" | "whatsapp" | "calendar" | "trash" | "plus" | "board" | "list" | "check" | "note" | "task" | "search" | "site" | "archive";

const PATHS: Record<IconName, React.ReactNode> = {
  star: <path d="m12 4.5 2.3 4.7 5.2.8-3.8 3.6.9 5.1L12 16.3l-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z" />,
  whatsapp: (
    <>
      <path d="M5.2 18.8 6 15.6a7.5 7.5 0 1 1 2.6 2.5z" />
      <path d="M9.6 9.2c.2-.5.5-.6.8-.6h.5l.8 1.8-.6.8c.5 1 1.3 1.8 2.3 2.3l.8-.6 1.8.8v.5c0 .3-.1.6-.6.8-.6.3-1.6.3-3-.5a7.5 7.5 0 0 1-2.4-2.4c-.8-1.4-.8-2.4-.4-3z" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  trash: <path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7M10.5 11v5M13.5 11v5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  board: (
    <>
      <rect x="4" y="4.5" width="4.5" height="15" rx="1.4" />
      <rect x="9.75" y="4.5" width="4.5" height="10" rx="1.4" />
      <rect x="15.5" y="4.5" width="4.5" height="12.5" rx="1.4" />
    </>
  ),
  list: <path d="M8.5 7h11M8.5 12h11M8.5 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01" />,
  check: <path d="m5.5 12.5 4 4 9-9" />,
  note: <path d="M6 4.5h9l3 3v12H6zM9 11h6M9 14.5h4" />,
  task: (
    <>
      <rect x="4.5" y="4.5" width="15" height="15" rx="3" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="m15.5 15.5 4 4" />
    </>
  ),
  site: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <path d="M3.5 9h17" />
    </>
  ),
  archive: (
    <>
      <rect x="4" y="5" width="16" height="4" rx="1.2" />
      <path d="M5.5 9v9.5h13V9M10 12.5h4" />
    </>
  ),
};

export function Icon({ name, size = 16, className, filled = false }: { name: IconName; size?: number; className?: string; filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      {PATHS[name]}
    </svg>
  );
}
