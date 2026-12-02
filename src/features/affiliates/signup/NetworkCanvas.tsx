"use client";

import { useEffect, useRef } from "react";

/**
 * Rede de pontos e fios desenhada no canvas: faíscas saem do ponto central (o link
 * do afiliado) e acendem os pontos por onde passam, como indicações chegando.
 * Leve: até ~90 pontos, para fora da tela ou com a aba escondida, e com "menos
 * movimento" desenha um quadro parado.
 */

type Node = { x: number; y: number; z: number; phase: number; glow: number; children: number[] };
type Spark = { path: number[]; seg: number; t: number; speed: number };

const GREEN = [45, 255, 133] as const;

function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pontos espalhados (sem amontoar), ligados aos vizinhos; árvore a partir do centro. */
function build(w: number, h: number, hub: { x: number; y: number }) {
  const rand = prng(11);
  const count = Math.max(26, Math.min(90, Math.round((w * h) / 9000)));
  const minGap = Math.sqrt((w * h) / count) * 0.62;
  const nodes: Node[] = [{ x: hub.x * w, y: hub.y * h, z: 1, phase: 0, glow: 1, children: [] }];
  let tries = 0;
  while (nodes.length < count && tries < count * 60) {
    tries++;
    const x = rand() * w;
    const y = rand() * h;
    if (nodes.some((n) => (n.x - x) ** 2 + (n.y - y) ** 2 < minGap * minGap)) continue;
    nodes.push({ x, y, z: 0.35 + rand() * 0.65, phase: rand() * Math.PI * 2, glow: 0, children: [] });
  }
  const edges = new Set<string>();
  const near = (i: number, k: number) =>
    nodes
      .map((n, j) => ({ j, d: (n.x - nodes[i].x) ** 2 + (n.y - nodes[i].y) ** 2 }))
      .filter((o) => o.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, k)
      .map((o) => o.j);
  nodes.forEach((_, i) => near(i, i === 0 ? 6 : 3).forEach((j) => edges.add(i < j ? `${i}-${j}` : `${j}-${i}`)));
  const list = [...edges].map((e) => e.split("-").map(Number) as [number, number]);
  // árvore em largura a partir do centro: as faíscas andam sempre para fora
  const adj = nodes.map(() => [] as number[]);
  list.forEach(([a, b]) => {
    adj[a].push(b);
    adj[b].push(a);
  });
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const i = queue.shift()!;
    for (const j of adj[i]) {
      if (seen.has(j)) continue;
      seen.add(j);
      nodes[i].children.push(j);
      queue.push(j);
    }
  }
  return { nodes, edges: list };
}

function randomPath(nodes: Node[], rand: () => number) {
  const path = [0];
  let i = 0;
  while (nodes[i].children.length && path.length < 9) {
    i = nodes[i].children[Math.floor(rand() * nodes[i].children.length)];
    path.push(i);
  }
  return path;
}

export function NetworkCanvas({ hub = { x: 0.5, y: 0.45 }, burst = 0, className }: { hub?: { x: number; y: number }; burst?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef(burst);

  useEffect(() => {
    burstRef.current = burst;
  }, [burst]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rand = prng(29);
    let graph = build(1, 1, hub);
    let sparks: Spark[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    let last = 0;
    let spawnIn = 0;
    let seenBurst = burstRef.current;

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = Math.max(1, box.width);
      h = Math.max(1, box.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      graph = build(w, h, hub);
      sparks = [];
      if (still) {
        // quadro parado: alguns caminhos já acesos
        for (let k = 0; k < 7; k++) randomPath(graph.nodes, rand).forEach((i, n) => (graph.nodes[i].glow = Math.max(graph.nodes[i].glow, 1 - n * 0.12)));
        draw(0);
      }
    };

    const pos = (n: Node, time: number) => ({
      x: n.x + Math.sin(time * 0.0004 + n.phase) * 2.2 * n.z,
      y: n.y + Math.cos(time * 0.00033 + n.phase) * 1.8 * n.z,
    });

    function draw(time: number) {
      const { nodes, edges } = graph;
      ctx!.clearRect(0, 0, w, h);
      const p = nodes.map((n) => pos(n, time));
      // fios
      ctx!.lineWidth = 1;
      for (const [a, b] of edges) {
        const g = Math.max(nodes[a].glow, nodes[b].glow);
        const z = (nodes[a].z + nodes[b].z) / 2;
        ctx!.strokeStyle = g > 0.02 ? `rgba(${GREEN[0]},${GREEN[1]},${GREEN[2]},${0.05 + g * 0.32 * z})` : `rgba(210,230,220,${0.075 * z})`;
        ctx!.beginPath();
        ctx!.moveTo(p[a].x, p[a].y);
        ctx!.lineTo(p[b].x, p[b].y);
        ctx!.stroke();
      }
      // faíscas: cabeça brilhante com rastro
      for (const s of sparks) {
        const a = p[s.path[s.seg]];
        const b = p[s.path[s.seg + 1]];
        if (!a || !b) continue;
        const hx = a.x + (b.x - a.x) * s.t;
        const hy = a.y + (b.y - a.y) * s.t;
        const tail = Math.max(0, s.t - 0.45);
        const tx = a.x + (b.x - a.x) * tail;
        const ty = a.y + (b.y - a.y) * tail;
        const grad = ctx!.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, `rgba(${GREEN[0]},${GREEN[1]},${GREEN[2]},0)`);
        grad.addColorStop(1, `rgba(190,255,215,0.95)`);
        ctx!.strokeStyle = grad;
        ctx!.lineWidth = 1.6;
        ctx!.beginPath();
        ctx!.moveTo(tx, ty);
        ctx!.lineTo(hx, hy);
        ctx!.stroke();
        ctx!.fillStyle = "rgba(220,255,235,1)";
        ctx!.beginPath();
        ctx!.arc(hx, hy, 1.6, 0, Math.PI * 2);
        ctx!.fill();
      }
      // pontos
      nodes.forEach((n, i) => {
        if (i === 0) return;
        const r = 0.9 + n.z * 1.3 + n.glow * 1.4;
        if (n.glow > 0.05) {
          const halo = ctx!.createRadialGradient(p[i].x, p[i].y, 0, p[i].x, p[i].y, r * 7);
          halo.addColorStop(0, `rgba(${GREEN[0]},${GREEN[1]},${GREEN[2]},${0.35 * n.glow})`);
          halo.addColorStop(1, `rgba(${GREEN[0]},${GREEN[1]},${GREEN[2]},0)`);
          ctx!.fillStyle = halo;
          ctx!.beginPath();
          ctx!.arc(p[i].x, p[i].y, r * 7, 0, Math.PI * 2);
          ctx!.fill();
        }
        const mix = n.glow;
        ctx!.fillStyle = `rgba(${Math.round(170 + (GREEN[0] - 170) * mix + 60 * mix)},${Math.round(190 + (GREEN[1] - 190) * mix)},${Math.round(180 + (GREEN[2] - 180) * mix)},${0.36 + 0.24 * n.z + 0.4 * mix})`;
        ctx!.beginPath();
        ctx!.arc(p[i].x, p[i].y, r, 0, Math.PI * 2);
        ctx!.fill();
      });
      // centro (o link): anel que pulsa
      const c = p[0];
      const pulse = still ? 0.5 : (Math.sin(time * 0.0025) + 1) / 2;
      ctx!.strokeStyle = `rgba(${GREEN[0]},${GREEN[1]},${GREEN[2]},${0.25 + pulse * 0.35})`;
      ctx!.lineWidth = 1.2;
      ctx!.beginPath();
      ctx!.arc(c.x, c.y, 9 + pulse * 5, 0, Math.PI * 2);
      ctx!.stroke();
      ctx!.fillStyle = `rgba(${GREEN[0]},${GREEN[1]},${GREEN[2]},0.95)`;
      ctx!.beginPath();
      ctx!.arc(c.x, c.y, 3.2, 0, Math.PI * 2);
      ctx!.fill();
    }

    const spawn = () => sparks.push({ path: randomPath(graph.nodes, rand), seg: 0, t: 0, speed: 0.09 + rand() * 0.06 });

    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) {
        last = time;
        return;
      }
      const dt = Math.min(64, time - (last || time));
      last = time;
      if (burstRef.current !== seenBurst) {
        seenBurst = burstRef.current;
        for (let k = 0; k < 26; k++) spawn();
      }
      spawnIn -= dt;
      if (spawnIn <= 0 && sparks.length < 22) {
        spawn();
        spawnIn = 160 + rand() * 240;
      }
      const { nodes } = graph;
      for (const n of nodes) n.glow = Math.max(0, n.glow - dt / 2400);
      nodes[0].glow = 1;
      sparks = sparks.filter((s) => {
        const a = nodes[s.path[s.seg]];
        const b = nodes[s.path[s.seg + 1]];
        if (!a || !b) return false;
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        s.t += (s.speed * dt) / (len / 10);
        if (s.t >= 1) {
          b.glow = 1;
          s.seg++;
          s.t = 0;
          return s.seg < s.path.length - 1;
        }
        return true;
      });
      draw(time);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    if (!still) raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
    // o centro só muda de layout (computador ↔ celular); recriar a rede nessa hora é o esperado
  }, [hub]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
