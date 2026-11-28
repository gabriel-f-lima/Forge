import type {
  GridInfo,
  MatrixConfig,
  RevealOrder,
  ShapeFactory,
  ShapeMask,
  ShapeTransition,
  Tone,
} from "./types";
import { TONE } from "./types";

/**
 * MatrixEngine — renderizador em canvas 2D da malha de quadrados da FORGE.
 *
 * Princípios de performance:
 *  - estado em typed arrays (sem objetos por célula);
 *  - malha base pré-renderizada em um canvas offscreen;
 *  - células ativas agrupadas por tom/intensidade (poucas trocas de estado no contexto);
 *  - o loop para sozinho quando nada se move, quando sai da tela ou quando a aba fica oculta;
 *  - respeita prefers-reduced-motion (renderiza estados finais, sem efeitos contínuos).
 */

const LEVELS = 12;
const FRAME = 1000 / 60;

interface Packet {
  x: number;
  y: number;
  dx: number;
  dy: number;
  cx: number;
  cy: number;
  life: number;
}

interface Ripple {
  x: number;
  y: number;
  t: number;
}

interface Palette {
  base: string;
  neutral: string;
  signal: string;
  bright: string;
}

const FALLBACK_PALETTE: Palette = {
  base: "#9aa59f",
  neutral: "#c9d2cc",
  signal: "#2dff85",
  bright: "#effff5",
};

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export class MatrixEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private config: MatrixConfig;
  private palette: Palette = FALLBACK_PALETTE;

  private grid: GridInfo = { cols: 0, rows: 0, cell: 0, pitch: 0, width: 0, height: 0, offsetX: 0, offsetY: 0 };
  private dpr = 1;
  private count = 0;

  // Estado por célula
  private energy = new Float32Array(0);
  private energyTone = new Uint8Array(0);
  private value = new Float32Array(0);
  private target = new Float32Array(0);
  private tone = new Uint8Array(0);
  private fromLevel = new Float32Array(0);
  private toLevel = new Float32Array(0);
  private fromTone = new Uint8Array(0);
  private toTone = new Uint8Array(0);
  private order = new Float32Array(0);
  private pulse = new Uint8Array(0);
  private jitter = new Float32Array(0);
  private powerAt = new Float32Array(0);

  private baseLayer: HTMLCanvasElement | null = null;
  private buckets: number[][] = Array.from({ length: 3 * LEVELS }, () => []);
  private bloomCells: number[] = [];

  // Forma
  private factory: ShapeFactory | null = null;
  private transition: Required<Omit<ShapeTransition, "instant">> = {
    duration: 1200,
    order: "sweep-x",
    dissolve: "random",
    scrub: false,
    flash: true,
  };
  private transitionStart = 0;
  private progress = 1;
  private hasPulse = false;

  // Efeitos
  private packets: Packet[] = [];
  private ripples: Ripple[] = [];
  private pointer = { clientX: 0, clientY: 0, x: -1, y: -1, lastX: -1, lastY: -1, inside: false, dirty: false };

  // Ciclo de vida
  private raf = 0;
  private running = false;
  private last = 0;
  private bootStart = -1;
  private booted = true;
  private visible = true;
  private pageVisible = true;
  private reduced = false;
  private destroyed = false;
  private settled = false;

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private motionQuery: MediaQueryList | null = null;

  constructor(canvas: HTMLCanvasElement, config: MatrixConfig) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("MatrixEngine: canvas 2D indisponível");
    this.canvas = canvas;
    this.ctx = ctx;
    this.config = config;
  }

  // ───────────────────────────────────────────── ciclo de vida

  mount() {
    this.motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reduced = this.motionQuery.matches;
    this.motionQuery.addEventListener("change", this.onMotionChange);

    this.readPalette();
    this.resize();

    if (this.config.boot && !this.reduced) {
      this.booted = false;
      this.bootStart = -1;
    }

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);

    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting;
        if (this.visible) this.wake();
        else this.stop();
      },
      { rootMargin: "120px" },
    );
    this.intersectionObserver.observe(this.canvas);

    document.addEventListener("visibilitychange", this.onPageVisibility);
    if (this.config.pointer) {
      window.addEventListener("pointermove", this.onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", this.onPointerLeave);
    }
    if (this.config.ripple) {
      window.addEventListener("pointerdown", this.onPointerDown, { passive: true });
    }

    this.wake();
  }

  destroy() {
    this.destroyed = true;
    this.stop();
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.motionQuery?.removeEventListener("change", this.onMotionChange);
    document.removeEventListener("visibilitychange", this.onPageVisibility);
    window.removeEventListener("pointermove", this.onPointerMove);
    document.documentElement.removeEventListener("pointerleave", this.onPointerLeave);
    window.removeEventListener("pointerdown", this.onPointerDown);
  }

  getGrid(): GridInfo {
    return { ...this.grid };
  }

  isReducedMotion() {
    return this.reduced;
  }

  /** Lê as cores do design system a partir de variáveis CSS no canvas. */
  readPalette() {
    const s = getComputedStyle(this.canvas);
    const read = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
    this.palette = {
      base: read("--matrix-base", FALLBACK_PALETTE.base),
      neutral: read("--matrix-neutral", FALLBACK_PALETTE.neutral),
      signal: read("--matrix-signal", FALLBACK_PALETTE.signal),
      bright: read("--matrix-bright", FALLBACK_PALETTE.bright),
    };
  }

  // ───────────────────────────────────────────── API de formas

  /**
   * Define a forma (padrão persistente). A transição monta as novas células
   * e dissolve as que deixam de existir, na ordem configurada.
   */
  setShape(factory: ShapeFactory | null, transition: ShapeTransition = {}) {
    this.factory = factory;
    this.transition = {
      duration: transition.duration ?? 1200,
      order: transition.order ?? "sweep-x",
      dissolve: transition.dissolve ?? "random",
      scrub: transition.scrub ?? false,
      flash: transition.flash ?? true,
    };
    const instant = transition.instant || this.reduced;
    this.applyShape(instant);
    this.wake();
  }

  /** Progresso (0..1) para formas em modo scrub. */
  setProgress(p: number) {
    const next = clamp01(p);
    if (Math.abs(next - this.progress) < 0.0005) return;
    this.progress = next;
    if (this.reduced) this.syncTargets(false);
    this.wake();
  }

  /** Reconstrói a forma atual (ex.: após mudança de layout externo), sem animação. */
  refreshShape() {
    this.applyShape(true);
    this.wake();
  }

  /** Dispara uma onda a partir de coordenadas locais (px CSS). */
  ripple(x: number, y: number) {
    if (this.reduced) return;
    this.ripples.push({ x, y, t: performance.now() });
    this.wake();
  }

  // ───────────────────────────────────────────── layout

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let { cell, gap } = this.config;
    if (this.config.breakpoints) {
      const bp = [...this.config.breakpoints]
        .sort((a, b) => a.maxWidth - b.maxWidth)
        .find((b) => width <= b.maxWidth);
      if (bp) {
        cell = bp.cell;
        gap = bp.gap;
      }
    }
    const pitch = cell + gap;
    const cols = Math.max(1, Math.floor((width + gap) / pitch));
    const rows = Math.max(1, Math.floor((height + gap) / pitch));
    const offsetX = Math.floor((width - (cols * pitch - gap)) / 2);
    const offsetY = Math.floor((height - (rows * pitch - gap)) / 2);

    const sizeChanged = width !== this.grid.width || height !== this.grid.height || dpr !== this.dpr;
    const gridChanged = cols !== this.grid.cols || rows !== this.grid.rows || pitch !== this.grid.pitch;
    if (!sizeChanged && !gridChanged) return;

    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.grid = { cols, rows, cell, pitch, width, height, offsetX, offsetY };

    if (gridChanged) this.allocate();
    this.buildBaseLayer();
    if (this.factory) this.applyShape(true);
    this.settled = false;
    this.wake();
  }

  private allocate() {
    const n = this.grid.cols * this.grid.rows;
    this.count = n;
    this.energy = new Float32Array(n);
    this.energyTone = new Uint8Array(n);
    this.value = new Float32Array(n);
    this.target = new Float32Array(n);
    this.tone = new Uint8Array(n);
    this.fromLevel = new Float32Array(n);
    this.toLevel = new Float32Array(n);
    this.fromTone = new Uint8Array(n);
    this.toTone = new Uint8Array(n);
    this.order = new Float32Array(n);
    this.pulse = new Uint8Array(n);
    this.jitter = new Float32Array(n);
    this.powerAt = new Float32Array(n);

    const { cols, rows } = this.grid;
    const origin = this.config.boot ? this.config.boot.origin : "top";
    for (let i = 0; i < n; i++) {
      this.jitter[i] = 1 - this.config.baseJitter * Math.random();
      const x = i % cols;
      const y = (i / cols) | 0;
      let o: number;
      if (origin === "left") o = x / cols;
      else if (origin === "center") o = Math.hypot(x / cols - 0.5, y / rows - 0.5) / 0.71;
      else o = y / rows;
      this.powerAt[i] = o * 0.55 + Math.random() * 0.45;
    }
    this.packets = [];
  }

  private buildBaseLayer() {
    const { width, height, cols, rows, cell, pitch, offsetX, offsetY } = this.grid;
    const layer = this.baseLayer ?? document.createElement("canvas");
    layer.width = Math.round(width * this.dpr);
    layer.height = Math.round(height * this.dpr);
    const c = layer.getContext("2d");
    if (!c) return;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    c.fillStyle = this.palette.base;
    const a = this.config.baseAlpha;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        c.globalAlpha = a * this.jitter[y * cols + x];
        c.fillRect(offsetX + x * pitch, offsetY + y * pitch, cell, cell);
      }
    }
    c.globalAlpha = 1;
    this.baseLayer = layer;
  }

  // ───────────────────────────────────────────── formas (interno)

  private orderValue(kind: RevealOrder, x: number, y: number) {
    const { cols, rows } = this.grid;
    const j = Math.random() * 0.12;
    switch (kind) {
      case "random":
        return Math.random();
      case "sweep-x":
        return clamp01((x / cols) * 0.88 + j);
      case "sweep-y":
        return clamp01((y / rows) * 0.88 + j);
      case "diagonal":
        return clamp01(((x / cols + y / rows) / 2) * 0.88 + j);
      case "radial":
      default:
        return clamp01((Math.hypot(x / cols - 0.5, y / rows - 0.5) / 0.71) * 0.88 + j);
    }
  }

  private applyShape(instant: boolean) {
    const n = this.count;
    if (!n) return;
    const mask: ShapeMask | null = this.factory ? this.factory(this.getGrid()) : null;
    const { cols } = this.grid;
    const { order, dissolve, scrub } = this.transition;

    this.hasPulse = false;
    for (let i = 0; i < n; i++) {
      const lvl = mask ? mask.levels[i] : 0;
      const tn = mask ? mask.tones[i] : 0;
      const x = i % cols;
      const y = (i / cols) | 0;

      if (scrub) {
        this.fromLevel[i] = 0;
        this.fromTone[i] = 0;
        this.toLevel[i] = lvl;
        this.toTone[i] = tn;
        this.order[i] = lvl > 0 ? this.orderValue(order, x, y) : 0;
      } else {
        this.fromLevel[i] = this.target[i];
        this.fromTone[i] = this.tone[i];
        this.toLevel[i] = lvl;
        this.toTone[i] = tn;
        const turningOn = lvl > this.target[i] || (lvl > 0 && tn !== this.tone[i]);
        this.order[i] = turningOn
          ? 0.2 + this.orderValue(order, x, y) * 0.8
          : this.orderValue(dissolve, x, y) * 0.55;
      }
      const p = mask?.pulse ? mask.pulse[i] : 0;
      this.pulse[i] = p;
      if (p) this.hasPulse = true;
    }

    if (!scrub) {
      this.transitionStart = performance.now();
      this.progress = instant ? 1 : 0;
    }

    if (instant) {
      this.syncTargets(false);
      for (let i = 0; i < n; i++) this.value[i] = this.target[i];
    }
    this.settled = false;
  }

  /** Atualiza o alvo de cada célula a partir do progresso atual. */
  private syncTargets(allowFlash: boolean) {
    const n = this.count;
    const p = this.progress;
    const flash = allowFlash && this.transition.flash && !this.reduced;
    for (let i = 0; i < n; i++) {
      const done = p >= this.order[i];
      const desired = done ? this.toLevel[i] : this.fromLevel[i];
      const desiredTone = done ? this.toTone[i] : this.fromTone[i];
      if (desired !== this.target[i] || (desired > 0 && desiredTone !== this.tone[i])) {
        if (flash && desired > this.target[i] + 0.2) {
          this.energy[i] = Math.max(this.energy[i], 0.95);
          this.energyTone[i] = TONE.bright;
        }
        this.target[i] = desired;
        if (desired > 0) this.tone[i] = desiredTone;
      }
    }
    if (this.reduced) for (let i = 0; i < n; i++) this.value[i] = this.target[i];
  }

  // ───────────────────────────────────────────── loop

  private wake() {
    if (this.destroyed || this.running || !this.visible || !this.pageVisible) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private frame = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(64, now - this.last || FRAME);
    this.last = now;

    this.update(now, dt);
    this.render(now);

    if (this.needsFrame()) {
      this.raf = requestAnimationFrame(this.frame);
    } else {
      this.running = false;
    }
  };

  private needsFrame() {
    if (this.reduced) return false;
    if (!this.booted) return true;
    if (this.config.ambient || this.config.packets) return true;
    if (this.hasPulse || this.ripples.length || this.pointer.dirty) return true;
    return !this.settled;
  }

  private update(now: number, dt: number) {
    const n = this.count;
    if (!n) return;
    const k = dt / FRAME;

    // Boot
    if (!this.booted && this.config.boot) {
      if (this.bootStart < 0) this.bootStart = now;
      const t = (now - this.bootStart) / this.config.boot.duration;
      if (t < 0.7) this.injectScan(t / 0.7);
      if (t >= 1.15) this.booted = true;
    }

    // Transição temporal
    if (!this.transition.scrub && this.progress < 1) {
      this.progress = clamp01((now - this.transitionStart) / this.transition.duration);
    }
    this.syncTargets(true);

    if (this.reduced) {
      this.settled = true;
      return;
    }

    // Efeitos transitórios
    if (this.config.ambient) this.injectAmbient(dt);
    if (this.config.packets) this.updatePackets(dt);
    if (this.ripples.length) this.updateRipples(now);
    if (this.config.pointer && this.pointer.dirty) this.updatePointer();

    // Integração
    const decay = Math.pow(this.config.decay, k);
    const ease = 1 - Math.pow(1 - this.config.shapeEase, k);
    let active = false;
    for (let i = 0; i < n; i++) {
      const e = this.energy[i];
      if (e > 0.003) {
        this.energy[i] = e * decay;
        active = true;
      } else if (e !== 0) {
        this.energy[i] = 0;
      }
      const d = this.target[i] - this.value[i];
      if (d > 0.002 || d < -0.002) {
        this.value[i] += d * ease;
        active = true;
      } else {
        this.value[i] = this.target[i];
      }
    }
    this.settled = !active && this.progress >= 1;
  }

  private stamp(i: number, v: number, tone: Tone) {
    if (v > this.energy[i]) {
      this.energy[i] = v;
      this.energyTone[i] = tone;
    }
  }

  private injectScan(t: number) {
    const { cols, rows } = this.grid;
    const origin = this.config.boot ? this.config.boot.origin : "top";
    if (origin === "top") {
      const row = Math.floor(t * rows);
      for (let y = row - 1; y <= row; y++) {
        if (y < 0 || y >= rows) continue;
        for (let x = 0; x < cols; x++) {
          if (Math.random() < 0.55) this.stamp(y * cols + x, 0.25 + Math.random() * 0.4, TONE.signal);
        }
      }
    } else if (origin === "left") {
      const col = Math.floor(t * cols);
      for (let y = 0; y < rows; y++) {
        if (Math.random() < 0.55 && col < cols) this.stamp(y * cols + col, 0.3 + Math.random() * 0.4, TONE.signal);
      }
    } else {
      const r = t * 0.75;
      const samples = Math.ceil(2 * Math.PI * r * Math.max(cols, rows));
      for (let s = 0; s < samples; s++) {
        const a = (s / samples) * Math.PI * 2;
        const x = Math.round(cols / 2 + Math.cos(a) * r * cols);
        const y = Math.round(rows / 2 + Math.sin(a) * r * rows);
        if (x >= 0 && y >= 0 && x < cols && y < rows) this.stamp(y * cols + x, 0.5, TONE.signal);
      }
    }
  }

  private injectAmbient(dt: number) {
    const amb = this.config.ambient;
    if (!amb) return;
    const { cols, rows } = this.grid;
    const expected = (amb.density * (this.count / 1000) * dt) / 1000;
    let spawns = Math.floor(expected);
    if (Math.random() < expected - spawns) spawns++;
    const [lo, hi] = amb.intensity;
    for (let s = 0; s < spawns; s++) {
      const x = (Math.random() * cols) | 0;
      const y = (Math.random() * rows) | 0;
      const tone: Tone = Math.random() < amb.signalRatio ? TONE.signal : TONE.neutral;
      const v = lo + Math.random() * (hi - lo);
      if (Math.random() < amb.clusters) {
        // pequeno padrão: segmento horizontal, vertical ou bloco 2x2
        const kind = (Math.random() * 3) | 0;
        const len = 3 + ((Math.random() * 4) | 0);
        for (let k = 0; k < len; k++) {
          const cx = kind === 0 ? x + k : kind === 1 ? x : x + (k % 2);
          const cy = kind === 1 ? y + k : kind === 0 ? y : y + ((k / 2) | 0);
          if (cx < cols && cy < rows) this.stamp(cy * cols + cx, v * (1 - k * 0.08), tone);
          if (kind === 2 && k >= 3) break;
        }
      } else {
        this.stamp(y * cols + x, v, tone);
      }
    }
  }

  private spawnPacket(): Packet {
    const { cols, rows } = this.grid;
    const horizontal = Math.random() < 0.6;
    const forward = Math.random() < 0.5;
    const x = horizontal ? (forward ? 0 : cols - 1) : (Math.random() * cols) | 0;
    const y = horizontal ? (Math.random() * rows) | 0 : forward ? 0 : rows - 1;
    return {
      x,
      y,
      cx: x,
      cy: y,
      dx: horizontal ? (forward ? 1 : -1) : 0,
      dy: horizontal ? 0 : forward ? 1 : -1,
      life: 40 + Math.random() * 80,
    };
  }

  private updatePackets(dt: number) {
    const cfg = this.config.packets;
    if (!cfg) return;
    const { cols, rows } = this.grid;
    while (this.packets.length < cfg.count) this.packets.push(this.spawnPacket());
    const step = (cfg.speed * dt) / 1000;
    for (let p = 0; p < this.packets.length; p++) {
      const pk = this.packets[p];
      pk.x += pk.dx * step;
      pk.y += pk.dy * step;
      const nx = Math.round(pk.x);
      const ny = Math.round(pk.y);
      if (nx !== pk.cx || ny !== pk.cy) {
        pk.cx = nx;
        pk.cy = ny;
        pk.life--;
        if (Math.random() < cfg.turnChance) {
          const turn = Math.random() < 0.5 ? 1 : -1;
          const odx = pk.dx;
          pk.dx = -pk.dy * turn;
          pk.dy = odx * turn;
          pk.x = nx;
          pk.y = ny;
        }
      }
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || pk.life <= 0) {
        this.packets[p] = this.spawnPacket();
        continue;
      }
      this.stamp(ny * cols + nx, 0.9, TONE.signal);
    }
  }

  private updateRipples(now: number) {
    const { cols, rows, pitch, offsetX, offsetY } = this.grid;
    const speed = 0.55; // px por ms
    const maxR = Math.max(this.grid.width, this.grid.height) * 0.45;
    this.ripples = this.ripples.filter((r) => (now - r.t) * speed < maxR);
    for (const r of this.ripples) {
      const radius = (now - r.t) * speed;
      const strength = 0.85 * (1 - radius / maxR);
      const samples = Math.max(8, Math.ceil((2 * Math.PI * radius) / (pitch * 0.8)));
      for (let s = 0; s < samples; s++) {
        const a = (s / samples) * Math.PI * 2;
        const x = Math.floor((r.x + Math.cos(a) * radius - offsetX) / pitch);
        const y = Math.floor((r.y + Math.sin(a) * radius - offsetY) / pitch);
        if (x >= 0 && y >= 0 && x < cols && y < rows) this.stamp(y * cols + x, strength, TONE.signal);
      }
    }
  }

  private updatePointer() {
    const cfg = this.config.pointer;
    if (!cfg) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = this.pointer.clientX - rect.left;
    const y = this.pointer.clientY - rect.top;
    const inside = x >= -cfg.radius && y >= -cfg.radius && x <= rect.width + cfg.radius && y <= rect.height + cfg.radius;
    this.pointer.dirty = false;
    if (!inside || !this.pointer.inside) {
      this.pointer.lastX = x;
      this.pointer.lastY = y;
      return;
    }
    const lx = this.pointer.lastX < -9000 ? x : this.pointer.lastX;
    const ly = this.pointer.lastY < -9000 ? y : this.pointer.lastY;
    const dist = Math.hypot(x - lx, y - ly);
    const steps = Math.min(24, Math.max(1, Math.ceil(dist / (this.grid.pitch * 1.5))));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      this.stampPointer(lx + (x - lx) * t, ly + (y - ly) * t, cfg.radius, cfg.intensity);
    }
    this.pointer.lastX = x;
    this.pointer.lastY = y;
  }

  private stampPointer(px: number, py: number, radius: number, intensity: number) {
    const { cols, rows, pitch, offsetX, offsetY, cell } = this.grid;
    const half = cell / 2;
    const x0 = Math.max(0, Math.floor((px - radius - offsetX) / pitch));
    const x1 = Math.min(cols - 1, Math.ceil((px + radius - offsetX) / pitch));
    const y0 = Math.max(0, Math.floor((py - radius - offsetY) / pitch));
    const y1 = Math.min(rows - 1, Math.ceil((py + radius - offsetY) / pitch));
    for (let y = y0; y <= y1; y++) {
      const cy = offsetY + y * pitch + half;
      for (let x = x0; x <= x1; x++) {
        const cx = offsetX + x * pitch + half;
        const d = Math.hypot(cx - px, cy - py) / radius;
        if (d >= 1) continue;
        const f = (1 - d) * (1 - d);
        const v = f * intensity * (0.75 + Math.random() * 0.25);
        this.stamp(y * cols + x, v, d < 0.38 ? TONE.signal : TONE.neutral);
      }
    }
  }

  // ───────────────────────────────────────────── render

  private colorFor(tone: number) {
    return tone === TONE.signal ? this.palette.signal : tone === TONE.bright ? this.palette.bright : this.palette.neutral;
  }

  private render(now: number) {
    const ctx = this.ctx;
    const { width, height, cols, cell, pitch, offsetX, offsetY } = this.grid;
    const n = this.count;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Base
    if (this.booted || !this.config.boot || this.reduced) {
      if (this.baseLayer) ctx.drawImage(this.baseLayer, 0, 0, width, height);
    } else {
      const t = this.bootStart < 0 ? 0 : (now - this.bootStart) / this.config.boot.duration;
      ctx.fillStyle = this.palette.base;
      const a = this.config.baseAlpha;
      for (let i = 0; i < n; i++) {
        const pw = clamp01((t - this.powerAt[i]) / 0.12);
        if (pw <= 0) continue;
        ctx.globalAlpha = a * this.jitter[i] * pw;
        ctx.fillRect(offsetX + (i % cols) * pitch, offsetY + ((i / cols) | 0) * pitch, cell, cell);
      }
    }

    // Classificação das células ativas
    for (const b of this.buckets) b.length = 0;
    this.bloomCells.length = 0;
    const pulseT = now * 0.0025;
    for (let i = 0; i < n; i++) {
      let s = this.value[i];
      const e = this.energy[i];
      if (s < 0.02 && e < 0.02) continue;
      if (s > 0 && this.pulse[i]) s *= 0.62 + 0.38 * Math.sin(pulseT + (i % 7) * 0.9);
      let a: number;
      let tn: number;
      if (s >= e) {
        a = s;
        tn = this.tone[i] || TONE.neutral;
      } else {
        a = e;
        const et = this.energyTone[i];
        tn = et === TONE.bright ? TONE.bright : s > 0.1 ? this.tone[i] || et : et || TONE.neutral;
      }
      if (a < 0.02) continue;
      const lvl = Math.min(LEVELS - 1, (a * LEVELS) | 0);
      this.buckets[(tn - 1) * LEVELS + lvl]?.push(i);
      if (this.config.bloom && tn !== TONE.neutral && a > 0.72) this.bloomCells.push(i);
    }

    // Halo
    if (this.bloomCells.length) {
      ctx.fillStyle = this.palette.signal;
      ctx.globalAlpha = 0.1;
      const g = Math.max(2, Math.round((pitch - cell) * 0.9));
      for (const i of this.bloomCells) {
        ctx.fillRect(offsetX + (i % cols) * pitch - g, offsetY + ((i / cols) | 0) * pitch - g, cell + g * 2, cell + g * 2);
      }
    }

    // Células
    for (let tn = 1; tn <= 3; tn++) {
      ctx.fillStyle = this.colorFor(tn);
      for (let lvl = 0; lvl < LEVELS; lvl++) {
        const bucket = this.buckets[(tn - 1) * LEVELS + lvl];
        if (!bucket.length) continue;
        ctx.globalAlpha = (lvl + 1) / LEVELS;
        for (const i of bucket) {
          ctx.fillRect(offsetX + (i % cols) * pitch, offsetY + ((i / cols) | 0) * pitch, cell, cell);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ───────────────────────────────────────────── eventos

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    this.pointer.clientX = e.clientX;
    this.pointer.clientY = e.clientY;
    if (!this.pointer.inside) {
      this.pointer.inside = true;
      this.pointer.lastX = -99999;
      this.pointer.lastY = -99999;
    }
    this.pointer.dirty = true;
    this.wake();
  };

  private onPointerLeave = () => {
    this.pointer.inside = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    // tocar num botão ou link navega: a onda só reage a toques na superfície
    if (e.target instanceof Element && e.target.closest("a, button, input, select, textarea, label, [role='button']")) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    this.ripple(x, y);
  };

  private onPageVisibility = () => {
    this.pageVisible = document.visibilityState === "visible";
    if (this.pageVisible) this.wake();
    else this.stop();
  };

  private onMotionChange = (e: MediaQueryListEvent) => {
    this.reduced = e.matches;
    if (this.reduced) {
      this.booted = true;
      this.packets = [];
      this.ripples = [];
      this.energy.fill(0);
      this.progress = 1;
      this.syncTargets(false);
      this.render(performance.now());
    } else {
      this.wake();
    }
  };
}
