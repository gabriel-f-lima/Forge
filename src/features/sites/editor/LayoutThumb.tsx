import type { SectionType } from "../doc";

/** Desenho esquemático de cada layout (para escolher sem precisar imaginar). */

const T = "currentColor";
const line = (x: number, y: number, w: number, h = 2.2, o = 0.45) => <rect x={x} y={y} width={w} height={h} rx={1} fill={T} opacity={o} />;
const img = (x: number, y: number, w: number, h: number) => <rect x={x} y={y} width={w} height={h} rx={2} fill={T} opacity={0.85} />;
const card = (x: number, y: number, w: number, h: number) => <rect x={x} y={y} width={w} height={h} rx={2} fill="none" stroke={T} strokeOpacity={0.45} />;
const btn = (x: number, y: number, w = 12) => <rect x={x} y={y} width={w} height={4} rx={2} fill={T} opacity={0.9} />;
const head = (x: number, y: number, w: number, center = false) => (
  <>
    {line(center ? x + w * 0.35 : x, y, w * 0.3, 1.6, 0.6)}
    {line(center ? x + w * 0.15 : x, y + 4, w * 0.7, 3.4, 0.8)}
  </>
);

function draw(type: SectionType, layout: string) {
  const key = `${type}:${layout}`;
  switch (key) {
    case "hero:split":
      return (<>{head(6, 12, 26)}{line(6, 21, 22)}{btn(6, 27)}{img(36, 6, 22, 28)}</>);
    case "hero:split-left":
      return (<>{img(6, 6, 22, 28)}{head(34, 12, 26)}{line(34, 21, 22)}{btn(34, 27)}</>);
    case "hero:cover":
      return (<>{img(0, 0, 64, 40)}<rect x={0} y={20} width={64} height={20} fill="#000" opacity={0.35} />{line(6, 22, 10, 1.6, 0.9)}{line(6, 26, 30, 3.4, 1)}{btn(6, 32)}</>);
    case "hero:immersive":
      return (<>{img(0, 0, 64, 40)}<rect x={0} y={0} width={64} height={40} fill="#000" opacity={0.3} /><rect x={14} y={3} width={36} height={4} rx={2} fill="#fff" opacity={0.35} />{line(10, 13, 44, 4.4, 1)}{line(20, 20, 24, 1.6, 0.8)}{btn(26, 24)}<rect x={8} y={31} width={48} height={6} rx={3} fill="#fff" opacity={0.3} /></>);
    case "hero:center":
      return (<>{head(12, 5, 40, true)}{btn(26, 15)}{img(8, 22, 48, 14)}</>);
    case "about:split":
      return (<>{img(6, 6, 22, 28)}{head(34, 12, 24)}{line(34, 21, 24)}{line(34, 25, 18)}</>);
    case "about:split-right":
      return (<>{head(6, 12, 24)}{line(6, 21, 24)}{line(6, 25, 18)}{img(36, 6, 22, 28)}</>);
    case "about:overlap":
      return (<><rect x={6} y={12} width={18} height={22} rx={2} fill={T} opacity={0.3} />{img(10, 6, 18, 22)}{head(34, 12, 24)}{line(34, 21, 24)}</>);
    case "about:quote":
      return (<>{line(26, 7, 12, 1.6, 0.6)}{line(10, 12, 44, 3.4, 0.8)}{line(14, 18, 36, 3.4, 0.8)}{line(18, 25, 28)}{img(14, 30, 36, 7)}</>);
    case "features:cards":
      return (<>{head(14, 4, 36, true)}{card(5, 16, 16, 20)}{card(24, 16, 16, 20)}{card(43, 16, 16, 20)}</>);
    case "features:lines":
      return (<>{head(14, 4, 36, true)}{[5, 24, 43].map((x) => <g key={x}>{line(x, 17, 16, 1.4, 0.9)}{line(x, 22, 8, 4, 0.35)}{line(x, 29, 14)}</g>)}</>);
    case "features:split":
      return (<>{head(6, 8, 20)}{[8, 18, 28].map((y) => <g key={y}>{line(32, y, 26, 1, 0.3)}{line(32, y + 3, 20, 2.4, 0.7)}</g>)}</>);
    case "menu:list":
      return (<>{head(6, 4, 24)}{[16, 24, 32].map((y) => <g key={y}>{line(6, y, 10, 2.4, 0.8)}{line(18, y + 1, 8, 0.8, 0.4)}{line(28, y, 4, 2.4, 0.9)}{line(36, y, 10, 2.4, 0.8)}{line(48, y + 1, 4, 0.8, 0.4)}{line(54, y, 4, 2.4, 0.9)}</g>)}</>);
    case "menu:cards":
      return (<>{head(14, 4, 36, true)}{[5, 24, 43].map((x) => <g key={x}>{img(x, 15, 16, 10)}{card(x, 15, 16, 22)}{line(x + 2, 28, 10)}</g>)}</>);
    case "menu:center":
      return (<>{head(14, 4, 36, true)}{[16, 24, 32].map((y) => <g key={y}>{line(24, y, 16, 2.4, 0.8)}{line(27, y + 4, 10, 1.2, 0.4)}</g>)}</>);
    case "gallery:grid":
      return (<>{head(14, 3, 36, true)}{[5, 24, 43].map((x) => img(x, 14, 16, 16))}</>);
    case "gallery:mosaic":
      return (<>{head(14, 3, 36, true)}{img(5, 13, 26, 24)}{img(34, 13, 25, 11)}{img(34, 26, 25, 11)}</>);
    case "gallery:strip":
      return (<>{head(14, 3, 36, true)}{img(5, 13, 16, 22)}{img(24, 17, 16, 22)}{img(43, 13, 16, 22)}</>);
    case "testimonials:cards":
      return (<>{head(14, 4, 36, true)}{[5, 24, 43].map((x) => <g key={x}>{card(x, 16, 16, 20)}{line(x + 2, 19, 4, 3, 0.8)}{line(x + 2, 26, 12)}</g>)}</>);
    case "testimonials:quote":
      return (<>{line(28, 6, 8, 5, 0.8)}{line(10, 16, 44, 3, 0.75)}{line(16, 22, 32, 3, 0.75)}{line(26, 30, 12, 1.6, 0.6)}</>);
    case "contact:split":
      return (<>{head(6, 10, 24)}{btn(6, 22)}{[8, 16, 24].map((y) => <g key={y}><circle cx={38} cy={y + 2} r={2.4} fill={T} opacity={0.5} />{line(43, y + 1, 14)}</g>)}</>);
    case "contact:card":
      return (<><rect x={4} y={5} width={56} height={30} rx={3} fill={T} opacity={0.14} />{head(9, 11, 20)}{btn(9, 23)}{[10, 17, 24].map((y) => line(36, y, 18))}</>);
    case "contact:center":
      return (<>{head(14, 5, 36, true)}{[10, 28, 46].map((x) => <g key={x}><circle cx={x + 4} cy={24} r={3} fill={T} opacity={0.5} />{line(x, 30, 8)}</g>)}</>);
    case "cta:band":
      return (<><rect x={0} y={6} width={64} height={28} fill={T} opacity={0.75} />{line(16, 14, 32, 3.4, 1)}<rect x={26} y={23} width={12} height={4} rx={2} fill="#fff" /></>);
    case "cta:card":
      return (<><rect x={6} y={6} width={52} height={28} rx={4} fill={T} opacity={0.75} />{line(18, 14, 28, 3.4, 1)}<rect x={26} y={23} width={12} height={4} rx={2} fill="#fff" /></>);
    case "cta:split":
      return (<>{line(6, 16, 30, 3.4, 0.8)}{line(6, 22, 22)}{btn(44, 18, 14)}</>);
    case "footer:simple":
      return (<>{line(6, 18, 14, 3, 0.8)}{line(26, 19, 14)}{line(48, 19, 10)}</>);
    case "footer:columns":
      return (<>{line(6, 12, 14, 3, 0.8)}{line(6, 18, 10)}{[28, 46].map((x) => <g key={x}>{line(x, 12, 10, 1.6, 0.7)}{line(x, 17, 12)}{line(x, 21, 9)}{line(x, 25, 11)}</g>)}</>);
    default:
      return line(10, 18, 44);
  }
}

export function LayoutThumb({ type, layout, className }: { type: SectionType; layout: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true">
      {draw(type, layout)}
    </svg>
  );
}
