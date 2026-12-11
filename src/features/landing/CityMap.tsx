/**
 * Mapa da prospecção na página inicial: uma cidade fictícia desenhada em SVG (quarteirões, ruas,
 * avenidas, rio, parque e bairros) com a busca por cima: áreas, radar, pinos pela chance de fechar
 * e o cartão da empresa escolhida. Nada vem da TomTom: não custa peça de mapa por visita.
 * Os textos e cores seguem a tela real (Boa chance / Chance média / Chance baixa).
 */
import { cn } from "@/lib/utils/cn";

const W = 1200;
const H = 760;
/** Centro e raio da Área 1 (a busca principal) e da Área 2 (a busca dividida). */
export const AREA_1 = { x: 600, y: 450, r: 230 };
export const AREA_2 = { x: 985, y: 300, r: 125 };
/** A empresa escolhida (o cartão aparece ao lado). */
const PICK = { x: 548, y: 378 };
const CARD = { x: 574, y: 262, w: 248, h: 150 };

const C = {
  street: "#141b17",
  block: "#090d0b",
  lot: "#0c110f",
  avenue: "#1e2823",
  water: "#06120d",
  shore: "#0c1f15",
  park: "#09170f",
  tree: "#0f2619",
  label: "#4b5650",
  alta: "#2dff85",
  media: "#ffc94d",
  baixa: "#7d8781",
};

type Kind = "alta" | "media" | "baixa" | "site";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RIVER = "M-40 150 C 150 110, 300 210, 470 190 S 760 80, 920 120 S 1120 230, 1240 200";
const PARK = "M960 420 C 990 378, 1082 384, 1112 432 S 1100 546, 1040 550 S 948 502, 960 420Z";
/** Bairros: cada um com a sua grade (ângulo e tamanho de quarteirão). As avenidas ficam nas divisas. */
const DISTRICTS = [
  { id: "a", d: "M440 0 L840 0 L860 320 L902 630 L600 610 L392 624 L420 300Z" },
  { id: "b", d: "M0 0 L440 0 L420 300 L392 624 L0 650Z" },
  { id: "c", d: "M840 0 L1200 0 L1200 650 L902 630 L860 320Z" },
  { id: "d", d: "M0 650 L392 624 L600 610 L902 630 L1200 650 L1200 940 L0 940Z" },
];
const AVENUES = [
  { d: "M440 -10 L420 300 L368 920", w: 13 },
  { d: "M840 -10 L860 320 L938 920", w: 13 },
  { d: "M-10 650 L600 610 L1210 650", w: 13 },
  { d: "M-10 330 L600 452 L1210 382", w: 9 },
  { d: "M262 540 C 250 330, 452 214, 640 222 S 962 322, 950 476", w: 7 },
  { d: "M902 360 C 980 382, 1062 330, 1210 352", w: 5 },
  { d: "M936 560 C 1020 520, 1100 560, 1210 536", w: 5 },
  { d: "M70 920 C 150 720, 230 660, 392 624", w: 5 },
];
const LABELS = [
  { t: "VILA NOVA", x: 200, y: 470 },
  { t: "JARDIM EUROPA", x: 1060, y: 610 },
  { t: "BELA VISTA", x: 650, y: 702 },
  { t: "PORTO", x: 640, y: 78 },
  { t: "CENTRO", x: 600, y: 628 },
];

/** Pinos espalhados dentro de uma área, longe uns dos outros, do rio, do centro e do cartão. */
function scatter(seed: number, area: { x: number; y: number; r: number }, count: number, avoid: (x: number, y: number) => boolean) {
  const rand = rng(seed);
  const out: { x: number; y: number; kind: Kind }[] = [];
  let tries = 0;
  while (out.length < count && tries++ < 4000) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * (area.r - 14);
    const x = area.x + Math.cos(a) * d;
    const y = area.y + Math.sin(a) * d;
    if (avoid(x, y) || out.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < 19 ** 2)) continue;
    const k = rand();
    out.push({ x, y, kind: k < 0.36 ? "alta" : k < 0.66 ? "media" : k < 0.82 ? "baixa" : "site" });
  }
  return out;
}

const nearRiver = (x: number, y: number) => {
  // o rio passa perto de y≈190 no meio do mapa; uma faixa simples basta para afastar os pinos
  const riverY = x < 470 ? 150 + ((x + 40) / 510) * 40 : x < 920 ? 190 - Math.sin(((x - 470) / 450) * Math.PI) * 70 : 120 + ((x - 920) / 320) * 80;
  return Math.abs(y - riverY) < 44;
};
const inPark = (x: number, y: number) => (x - 1036) ** 2 + (y - 466) ** 2 < 70 ** 2;

const nearLabel = (x: number, y: number) => x > 540 && x < 660 && y > 608 && y < 642;
const PINS_1 = scatter(31, AREA_1, 30, (x, y) => nearRiver(x, y) || nearLabel(x, y) || (x - AREA_1.x) ** 2 + (y - AREA_1.y) ** 2 < 30 ** 2 || (x - PICK.x) ** 2 + (y - PICK.y) ** 2 < 26 ** 2);
const PINS_2 = scatter(57, AREA_2, 12, (x, y) => nearRiver(x, y) || inPark(x, y));
const ORDER: Kind[] = ["site", "baixa", "media", "alta"];
const ALL_PINS = [...PINS_1, ...PINS_2].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));

/** Contagens da busca de exemplo (o que os cartões em volta mostram). */
export const MAP_COUNTS = (() => {
  const all = ALL_PINS.length + 1;
  const noSite = ALL_PINS.filter((p) => p.kind !== "site").length + 1;
  // com WhatsApp: todas as de boa chance e metade das de chance média (como na busca de exemplo)
  const whats = ALL_PINS.filter((p) => p.kind === "alta").length + Math.floor(ALL_PINS.filter((p) => p.kind === "media").length / 2) + 1;
  return { all, noSite, whats };
})();

function Pin({ x, y, kind }: { x: number; y: number; kind: Kind }) {
  // aparecem em onda, do centro da área para fora (como o radar achando)
  const area = (x - AREA_2.x) ** 2 + (y - AREA_2.y) ** 2 < AREA_2.r ** 2 ? AREA_2 : AREA_1;
  const style = { ["--d" as string]: `${Math.round(150 + (Math.hypot(x - area.x, y - area.y) / area.r) * 1100 + (area === AREA_2 ? 500 : 0))}ms` };
  if (kind === "site")
    return <circle className="city-pin" style={style} cx={x} cy={y} r={4.5} fill={C.block} stroke="#59635d" strokeWidth={1.6} />;
  const color = C[kind];
  return (
    <g className="city-pin" style={style}>
      {kind !== "baixa" && <circle cx={x} cy={y} r={kind === "alta" ? 13 : 11} fill={color} opacity={kind === "alta" ? 0.16 : 0.1} />}
      <circle cx={x} cy={y} r={kind === "alta" ? 6.5 : kind === "media" ? 5.8 : 5} fill={color} stroke="#030403" strokeWidth={2} />
    </g>
  );
}

/** Varredura do radar: três fatias cada vez mais fracas atrás da borda que gira. */
function Sweep({ x, y, r }: { x: number; y: number; r: number }) {
  const wedge = (from: number, to: number) => {
    const a = (d: number) => [x + Math.cos((d * Math.PI) / 180) * r, y + Math.sin((d * Math.PI) / 180) * r].map((n) => n.toFixed(1)).join(" ");
    return `M${x} ${y} L${a(from)} A${r} ${r} 0 0 1 ${a(to)}Z`;
  };
  return (
    <g className="city-sweep" style={{ transformOrigin: `${x}px ${y}px` }}>
      <path d={wedge(-60, -40)} fill={C.alta} opacity={0.025} />
      <path d={wedge(-40, -20)} fill={C.alta} opacity={0.05} />
      <path d={wedge(-20, 0)} fill={C.alta} opacity={0.09} />
      <line x1={x} y1={y} x2={x + r} y2={y} stroke={C.alta} strokeOpacity={0.55} strokeWidth={1.5} />
    </g>
  );
}

function AreaTag({ x, y, text }: { x: number; y: number; text: string }) {
  const w = text.length * 6.6 + 26;
  return (
    <g transform={`translate(${x - w / 2} ${y - 13})`}>
      <rect width={w} height={26} rx={13} fill="#06100a" stroke={C.alta} strokeOpacity={0.45} />
      <circle cx={13} cy={13} r={3.5} fill={C.alta} />
      <text x={23} y={17.5} fontSize={11.5} fontWeight={600} fill="#e2e7e4">
        {text}
      </text>
    </g>
  );
}

/**
 * `uid` separa os ids internos (padrões, cortes) quando há mais de um mapa na página.
 * `view` recorta a cidade (viewBox) para caber em molduras menores; a imagem sempre cobre a moldura.
 */
export function CityMap({
  uid,
  view = `0 0 ${W} ${H}`,
  card = false,
  second = true,
  tags = true,
  className,
}: {
  uid: string;
  view?: string;
  card?: boolean;
  second?: boolean;
  tags?: boolean;
  className?: string;
}) {
  const id = (s: string) => `cm-${uid}-${s}`;
  const url = (s: string) => `url(#${id(s)})`;
  return (
    <svg aria-hidden="true" viewBox={view} preserveAspectRatio="xMidYMid slice" className={cn("block size-full select-none", className)}>
      <defs>
        {/* quarteirões: cada bairro com a sua grade */}
        <pattern id={id("a")} width={46} height={46} patternUnits="userSpaceOnUse">
          <rect x={3} y={3} width={40} height={40} rx={2.5} fill={C.block} />
          <rect x={3} y={22.5} width={40} height={1} fill={C.lot} />
        </pattern>
        <pattern id={id("b")} width={70} height={42} patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <rect x={4} y={4} width={62} height={34} rx={3} fill={C.block} />
          <rect x={34.5} y={4} width={1} height={34} fill={C.lot} />
        </pattern>
        <pattern id={id("c")} width={88} height={88} patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
          <rect x={5} y={5} width={78} height={78} rx={13} fill={C.block} />
          <rect x={20} y={20} width={48} height={48} rx={7} fill={C.lot} />
        </pattern>
        <pattern id={id("d")} width={60} height={52} patternUnits="userSpaceOnUse" patternTransform="rotate(9)">
          <rect x={4} y={4} width={52} height={44} rx={3} fill={C.block} />
          <rect x={4} y={25.5} width={52} height={1} fill={C.lot} />
        </pattern>
        <pattern id={id("t")} width={13} height={13} patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx={4} cy={4} r={1.6} fill={C.tree} />
          <circle cx={10} cy={10} r={1.2} fill={C.tree} />
        </pattern>
        <clipPath id={id("bridges")}>
          <rect x={0} y={40} width={W} height={240} />
        </clipPath>
        <radialGradient id={id("area")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={C.alta} stopOpacity={0.1} />
          <stop offset="100%" stopColor={C.alta} stopOpacity={0.03} />
        </radialGradient>
      </defs>

      {/* cidade */}
      <rect x={-200} y={-200} width={W + 400} height={H + 400} fill={C.street} />
      {DISTRICTS.map((d) => (
        <path key={d.id} d={d.d} fill={url(d.id)} />
      ))}
      <path d={PARK} fill={C.park} />
      <path d={PARK} fill={url("t")} />
      <rect x={516} y={398} width={40} height={40} rx={3} fill={C.park} />
      {AVENUES.map((a, i) => (
        <path key={i} d={a.d} fill="none" stroke={C.avenue} strokeWidth={a.w} strokeLinejoin="round" />
      ))}
      <path d={RIVER} fill="none" stroke={C.shore} strokeWidth={62} />
      <path d={RIVER} fill="none" stroke={C.water} strokeWidth={54} />
      <g clipPath={url("bridges")}>
        {AVENUES.slice(0, 2).map((a, i) => (
          <path key={i} d={a.d} fill="none" stroke={C.avenue} strokeWidth={a.w} />
        ))}
      </g>
      {LABELS.map((l) => (
        <text key={l.t} x={l.x} y={l.y} textAnchor="middle" fontSize={11} fontWeight={600} letterSpacing={3.2} fill={C.label}>
          {l.t}
        </text>
      ))}
      <text x={1036} y={470} textAnchor="middle" fontSize={10} fill="#3f6b51">
        Parque da Cidade
      </text>

      {/* busca: áreas, radar e pinos */}
      <circle cx={AREA_1.x} cy={AREA_1.y} r={AREA_1.r} fill={url("area")} stroke={C.alta} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="7 6" />
      <Sweep {...AREA_1} />
      {second && (
        <circle cx={AREA_2.x} cy={AREA_2.y} r={AREA_2.r} fill={C.alta} fillOpacity={0.035} stroke={C.alta} strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="7 6" />
      )}
      {(second ? ALL_PINS : ALL_PINS.filter((p) => PINS_1.includes(p))).map((p, i) => (
        <Pin key={i} {...p} />
      ))}

      {/* centro da busca */}
      <circle className="city-ping" cx={AREA_1.x} cy={AREA_1.y} r={12} fill="none" stroke="#f4f7f5" strokeOpacity={0.6} strokeWidth={1.5} />
      <circle cx={AREA_1.x} cy={AREA_1.y} r={10} fill="#f4f7f5" stroke="#030403" strokeWidth={2} />
      <circle cx={AREA_1.x} cy={AREA_1.y} r={3.2} fill="#030403" />

      {tags && <AreaTag x={AREA_1.x} y={AREA_1.y - AREA_1.r} text="Área 1 · Centro" />}
      {tags && second && <AreaTag x={AREA_2.x} y={AREA_2.y + AREA_2.r} text="Área 2 · Jardim Europa" />}

      {/* a empresa escolhida */}
      <circle className="city-ping" cx={PICK.x} cy={PICK.y} r={12} fill="none" stroke={C.alta} strokeWidth={2} />
      <circle cx={PICK.x} cy={PICK.y} r={18} fill={C.alta} opacity={0.18} />
      <circle cx={PICK.x} cy={PICK.y} r={9} fill={C.alta} stroke="#030403" strokeWidth={2.5} />
      {card && (
        <foreignObject x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} className="city-card max-sm:hidden">
          <LeadCard />
        </foreignObject>
      )}
    </svg>
  );
}

/** Cartão da empresa escolhida, com os mesmos dados e botões da tela real. */
export function LeadCard({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-[14px] border border-white/10 bg-[#0b0f0d]/95 p-3 text-left shadow-[0_18px_40px_-12px_rgb(0_0_0/0.9)] backdrop-blur", className)}>
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block truncate text-[13px] leading-tight font-semibold text-ink-50">Lume Pizzaria</span>
          <span className="mt-0.5 block truncate text-[10.5px] text-ink-400">Pizzaria · R. das Palmeiras, 210</span>
        </span>
        <span className="shrink-0 rounded-full bg-signal/15 px-2 py-0.5 text-[10px] font-semibold text-signal">Boa chance</span>
      </div>
      <p className="mt-2 text-[10.5px] leading-snug text-ink-300">sem site · tem WhatsApp · a 350 m</p>
      <div className="mt-2.5 flex gap-1.5">
        <span className="btn-forge flex-1 px-2 py-1.5 text-[10.5px] [--cut:5px]">Começar a produzir</span>
        <span className="btn-forge btn-line px-2.5 py-1.5 text-[10.5px] font-medium [--cut:5px]">WhatsApp</span>
      </div>
    </div>
  );
}
