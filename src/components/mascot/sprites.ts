/**
 * Bit, o mascote da FORGE: feito dos mesmos quadrados brancos do logo, com o
 * "núcleo" verde no peito e nos olhos. Grade de 24 × 24 pixels.
 * Cada pose = corpo + olhos + uma camada fixa + até dois quadros que se alternam.
 */

export type Color = "h" | "b" | "s" | "d" | "e" | "v" | "V" | "g" | "G" | "m" | "a" | "A";
export type Px = readonly [x: number, y: number, c: Color];

export const SIZE = 24;

/** Corpo claro como o logo, visor escuro, olhos verdes; âmbar só em moeda, faísca e cabo do martelo. */
export const PALETTE: Record<Color, string> = {
  h: "#f7faf8", // luz
  b: "#dfe5e1", // corpo
  s: "#b3bcb6", // sombra
  d: "#7f8a83", // sombra funda / haste
  e: "#4d5651", // metal escuro
  v: "#07110b", // visor
  V: "#10261a", // reflexo do visor
  g: "#2dff85", // núcleo
  G: "#d6ffe8", // brilho
  m: "#1bb862", // núcleo escuro
  a: "#ffc94d", // âmbar
  A: "#c48c1c", // âmbar escuro
};

const OY = 2; // tudo desce 2 pixels para centralizar na grade

/** Pixels a partir de linhas de texto ("." = vazio). */
function draw(rows: readonly string[], ox: number, oy: number): Px[] {
  const out: Px[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = row[x];
      if (c !== ".") out.push([ox + x, oy + y + OY, c as Color]);
    }
  });
  return out;
}

const HEAD = draw(
  [
    "..hhhhhhhhhh..",
    ".hhbbbbbbbbbs.",
    "hhbVvvvvvvvVbs",
    "hbvvvvvvvvvvbs",
    "hbvvvvvvvvvvbs",
    "hbbVvvvvvvVbbs",
    "bbbbbbbbbbbsss",
    ".sssssssssssd.",
    "..dddddddddd..",
  ],
  5,
  5,
);
const TORSO = draw([".hbbbbs.", "hbbggbss", "hbbgmbss", ".sssssd."], 8, 14);
const FEET = [...draw(["hbs"], 8, 19), ...draw(["bss"], 13, 19)];
const STEM = draw(["...d", "...d", "..d."], 9, 2);

export const BODY: Px[] = [...STEM, ...HEAD, ...TORSO, ...FEET];
/** Faísca da antena (pulsa sozinha). */
export const SPARK: Px[] = draw(["gG", "gg"], 12, 0);

export const EYES = {
  open: draw(["Gg....Gg", "gg....gg"], 8, 8),
  happy: draw([".g....g.", "g.g..g.g"], 8, 8),
  closed: draw(["........", "gg....gg"], 8, 8),
  up: draw(["gG....gG", "gg....gg"], 9, 7),
  side: draw([".Gg....G", ".gg....g"], 8, 8),
  focus: draw(["GgG..GgG", "ggg..ggg"], 7, 8),
} as const;
export type Eyes = keyof typeof EYES;

const handL = (x: number, y: number) => draw(["hb", "bs"], x, y);
const handR = (x: number, y: number) => draw(["bs", "sd"], x, y);

export interface PoseDef {
  eyes: Eyes;
  /** Pisca de vez em quando (não faz sentido com olhos fechados ou sorrindo). */
  blink: boolean;
  fixed: Px[];
  frames?: readonly [Px[], Px[]];
  /** Duração de um ciclo dos dois quadros. */
  speed?: number;
}

const LENS = [".ddd.", "dVVGd", "dVVVd", "dVVVd", ".ddd."];

export const POSES = {
  /** Parado, piscando. */
  idle: { eyes: "open", blink: true, fixed: [...handL(5, 15), ...handR(17, 15)] },
  /** Acenando: boas-vindas e primeiro uso. */
  wave: { eyes: "happy", blink: false, fixed: handL(5, 15), frames: [handR(20, 8), handR(21, 6)], speed: 0.7 },
  /** Pensando: Agente e Laboratórios. */
  think: {
    eyes: "up",
    blink: true,
    fixed: [...handL(5, 15), ...handR(19, 5)],
    frames: [draw(["g"], 21, 3), [...draw(["g"], 21, 3), ...draw(["g.g"], 19, 0)]],
    speed: 1.6,
  },
  /** Procurando com a lupa: Prospecção. */
  search: {
    eyes: "side",
    blink: true,
    fixed: handL(5, 15),
    frames: [
      [...draw(LENS, 19, 8), ...handR(17, 14)],
      [...draw(LENS, 18, 7), ...handR(17, 13)],
    ],
    speed: 1.8,
  },
  /** Martelando: sites, projetos e ferramentas. */
  build: {
    eyes: "focus",
    blink: false,
    fixed: handL(5, 15),
    frames: [
      [...draw(["deee", "eeee", "..A.", "..A.", "..A."], 17, 6), ...handR(18, 11)],
      [...draw(["..ee", "AAee", "..ee"], 18, 14), ...handR(17, 14), ...draw(["a.a", "...", "a.a"], 21, 12)],
    ],
    speed: 0.8,
  },
  /** Com a moeda girando: Cobranças. */
  coin: {
    eyes: "happy",
    blink: false,
    fixed: handL(5, 15),
    frames: [
      [...draw([".aaa.", "aAaAa", "aaaaa", "aAaAa", ".aaa."], 18, 10), ...handR(18, 15)],
      [...draw([".a.", "aAa", "aaa", "aAa", ".a."], 19, 10), ...handR(18, 15)],
    ],
    speed: 0.9,
  },
  /** Lendo: Biblioteca. */
  read: {
    eyes: "side",
    blink: true,
    fixed: [...handL(4, 16), ...handR(18, 16)],
    frames: [
      draw([".hhhh.hhhh.", "hssshdhsssh", "hhhhhdhhhhh", "hssshdhsssh", "mmmmmmmmmmm"], 7, 15),
      draw([".hhhh.hh...", "hssshdhhh..", "hhhhhdhhhh.", "hssshdhsssh", "mmmmmmmmmmm"], 7, 15),
    ],
    speed: 2.6,
  },
  /** Comemorando: deu certo. */
  celebrate: {
    eyes: "happy",
    blink: false,
    fixed: [],
    frames: [
      [...handL(2, 7), ...handR(20, 7), ...draw(["a...", "....", "..g."], 0, 1), ...draw([".g..", "....", "...a"], 20, 0)],
      [...handL(2, 5), ...handR(20, 5), ...draw(["..a.", "g...", "...."], 0, 0), ...draw(["a...", "...g", "...."], 19, 1)],
    ],
    speed: 0.55,
  },
  /** Dormindo: lista vazia, nada por aqui. */
  sleep: {
    eyes: "closed",
    blink: false,
    fixed: [...handL(5, 15), ...handR(17, 15)],
    frames: [draw(["ddddd", "...d.", "..d..", ".d...", "ddddd"], 18, 1), draw(["ddddd", "...d.", "..d..", ".d...", "ddddd"], 19, -1)],
    speed: 2.4,
  },
} satisfies Record<string, PoseDef>;

export type Pose = keyof typeof POSES;

/** Retângulos SVG (pixels vizinhos da mesma cor viram um só). */
export function rects(pixels: readonly Px[]): { x: number; y: number; w: number; c: Color }[] {
  const grid = new Map<number, Color>();
  for (const [x, y, c] of pixels) if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid.set(y * SIZE + x, c);
  const out: { x: number; y: number; w: number; c: Color }[] = [];
  for (let y = 0; y < SIZE; y++) {
    let x = 0;
    while (x < SIZE) {
      const c = grid.get(y * SIZE + x);
      if (!c) {
        x++;
        continue;
      }
      let end = x;
      while (end + 1 < SIZE && grid.get(y * SIZE + end + 1) === c) end++;
      out.push({ x, y, w: end - x + 1, c });
      x = end + 1;
    }
  }
  return out;
}
