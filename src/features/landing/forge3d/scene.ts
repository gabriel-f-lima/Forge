/**
 * A marca FORGE em 3D: o "F" de 3x3 do LogoMark (6 blocos, núcleo verde aceso), visto de frente na diagonal.
 * Porcelana com verniz, núcleo como caixa de luz, chão com reflexo fosco e a grade da marca.
 * Carregado só no navegador (import dinâmico) e só quando a abertura está na tela.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

export interface ForgeSceneOptions {
  /** Sem montagem, sem flutuar e sem seguir o ponteiro: um quadro parado e bonito. */
  reduced: boolean;
  /** A partir de que largura (px) o palco é "largo": a marca sai do meio e o texto fica do lado. */
  wideFrom?: number;
  /** No palco largo: quanto (px) o centro da marca fica à direita do meio, para a largura dada. */
  shiftX?: (width: number) => number;
  /** Começa com a marca já montada (a foto da marca estava na tela e o 3D só a substitui). */
  settled?: boolean;
}

export interface ForgeScene {
  /** Compila os materiais sem travar a página (quando o navegador permite). */
  prepare(): Promise<void>;
  start(): void;
  stop(): void;
  resize(): void;
  dispose(): void;
}

const C = { void: 0x030403, ink50: 0xf4f7f5, signal: 0x2dff85, bright: 0x9dffc6, dim: 0x1bb862 };

/* A mesma grade do SVG: quadrado de 4 com passo de 4,5. */
const P = 1;
const S = 4 / 4.5;
const CELLS = [
  { x: 0, y: 2 },
  { x: 0, y: 1 },
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
  { x: 1, y: 1, core: true },
] as const;
const FLOOR_Y = -P - S / 2 - 0.46;
const YAW = 0.64;
const PITCH = 0.2;
const LOOK = new THREE.Vector3(0.05, -0.32, 0);
const SCREEN_RIGHT = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW));
/** Pixels por quadro que o palco aceita desenhar (≈ 1440×900 com densidade 1,5). */
const PIXEL_BUDGET = 2.2e6;
/** Momento em que a montagem termina (blocos no lugar, câmera parada, anel do chão apagado). */
const SETTLED = 3.6;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const outQuart = (x: number) => 1 - Math.pow(1 - x, 4);
const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const inOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const outBack = (x: number, s: number) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);

const FLOOR_SHADER = {
  name: "ChaoForge",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    strength: { value: 0.3 },
    glow: { value: new THREE.Color(0x1e2521).multiplyScalar(0.5) },
    gridColor: { value: new THREE.Color(0x1e2521) },
    signal: { value: new THREE.Color(C.signal) },
    ringR: { value: 0 },
    ringA: { value: 0 },
    coreGlow: { value: 0 },
    texel: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float strength;
    uniform vec3 glow;
    uniform vec3 gridColor;
    uniform vec3 signal;
    uniform float ringR;
    uniform float ringA;
    uniform float coreGlow;
    uniform vec2 texel;
    varying vec4 vUv;
    varying vec3 vWorld;
    #include <logdepthbuf_pars_fragment>
    float line(vec2 p) {
      vec2 d = abs(fract(p) - 0.5);
      vec2 w = fwidth(p) * 1.1;
      vec2 l = 1.0 - smoothstep(vec2(0.0), w, d);
      return max(l.x, l.y);
    }
    void main() {
      #include <logdepthbuf_fragment>
      vec2 uv = vUv.xy / vUv.w;
      float r = length(vWorld.xz);
      vec2 b = texel * 3.2;
      vec3 refl = texture2D(tDiffuse, uv).rgb * 0.16;
      for (int i = 0; i < 6; i++) {
        float a = float(i) * 1.0471976 + 0.3;
        vec2 o = vec2(cos(a), sin(a));
        refl += texture2D(tDiffuse, uv + o * b).rgb * 0.09;
        refl += texture2D(tDiffuse, uv + o.yx * b * 2.3).rgb * 0.05;
      }
      float near = 1.0 - smoothstep(0.8, 8.5, r);
      vec3 col = color + glow * (1.0 - smoothstep(0.0, 5.5, r));
      col += signal * exp(-dot(vWorld.xz, vWorld.xz) * 0.55) * coreGlow * 0.026;
      col += refl * strength * near;
      col = mix(col, gridColor, line(vWorld.xz) * (1.0 - smoothstep(1.2, 7.0, r)) * 0.4);
      float ring = exp(-pow((r - ringR) / 0.07, 2.0)) * ringA * 0.55 + exp(-pow((r - ringR) / 0.45, 2.0)) * ringA * 0.12;
      col += signal * ring * (1.0 - smoothstep(2.2, 4.2, r));
      gl_FragColor = vec4(col, 1.0 - smoothstep(3.5, 11.0, r));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function createForgeScene(canvas: HTMLCanvasElement, opts: ForgeSceneOptions): ForgeScene {
  const { reduced } = opts;
  const wideFrom = opts.wideFrom ?? 900;
  const shiftX = opts.shiftX ?? ((w: number) => w * 0.2);
  const rand = rng(4507);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(d: T) => (disposables.push(d), d);

  // "default": não acorda a placa de vídeo dedicada do notebook só para a abertura
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "default" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(C.void, 1);

  const scene = new THREE.Scene();
  const bg = new THREE.Color(C.void);
  scene.background = bg;

  /* estúdio para os reflexos (caixas de luz de foto de produto; um filete verde é a assinatura) */
  {
    const env = new THREE.Scene();
    const room = new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x040504, side: THREE.BackSide }));
    env.add(room);
    const quad = new THREE.PlaneGeometry(1, 1);
    const panel = (w: number, h: number, power: number, color: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.scale.set(w, h, 1);
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    panel(12, 7, 5.5, 0xffffff, -3, 13, 5);
    panel(11, 6, 1.9, 0xffffff, -7, -5.4, 9.5);
    panel(1.1, 14, 7, 0xffffff, 12, 2, -4);
    panel(16, 0.9, 3.2, C.ink50, 0, 12, -10);
    panel(10, 0.5, 2.2, C.signal, -12, -2.5, 1);
    panel(0.6, 8, 1.4, C.signal, 2, 0, -13);
    panel(11, 0.9, 2.6, 0xffffff, -7, 2.6, -9.5);
    panel(1.3, 9, 3, 0xffffff, 7.5, -2.4, -9.2);
    panel(11, 5, 0.45, 0xffffff, -7, 1, 9.5);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromScene(env, 0.03);
    scene.environment = rt.texture;
    track(rt);
    pmrem.dispose();
    env.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
  }

  /* materiais */
  const porcelain = track(
    new THREE.MeshPhysicalMaterial({ color: C.ink50, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.035, specularIntensity: 0.45, envMapIntensity: 0.62 }),
  );
  const glow = { value: 0 };
  const coreMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x06301a,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      specularIntensity: 0.9,
      emissive: new THREE.Color(C.signal),
      emissiveIntensity: 1,
      envMapIntensity: 1.1,
    }),
  );
  coreMat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glow;
    sh.uniforms.uHalf = { value: S / 2 };
    sh.uniforms.uHot = { value: new THREE.Color(C.bright) };
    sh.uniforms.uRim = { value: new THREE.Color(C.dim) };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;\nuniform float uGlow;\nuniform float uHalf;\nuniform vec3 uHot;\nuniform vec3 uRim;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 q = abs(vLocal) / uHalf;
        float hi = max(q.x, max(q.y, q.z));
        float lo = min(q.x, min(q.y, q.z));
        float mid = q.x + q.y + q.z - hi - lo;
        float c = 1.0 - smoothstep(0.3, 0.99, mid);
        float hot = c * c * (3.0 - 2.0 * c);
        totalEmissiveRadiance = (uRim * (0.1 + 0.8 * c) + uHot * hot * 1.9) * uGlow;`,
      );
  };

  /* a marca */
  const blockGeo = track(new RoundedBoxGeometry(S, S, S, 7, 0.068));
  const logo = new THREE.Group();
  scene.add(logo);
  const coreLight = new THREE.PointLight(C.signal, 0, 3.4, 2);
  const blocks = CELLS.map((cell, i) => {
    const core = "core" in cell;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(blockGeo, core ? coreMat : porcelain));
    if (core) g.add(coreLight);
    const home = new THREE.Vector3((cell.x - 1) * P, (1 - cell.y) * P, 0);
    const dir = new THREE.Vector3(home.x - 0.2, home.y + 0.6, 0).normalize();
    const from = home
      .clone()
      .add(dir.multiplyScalar(2.6 + rand() * 1.2))
      .add(new THREE.Vector3((rand() - 0.5) * 1.5, 2 + rand() * 1.4, 1.5 + rand() * 2.5))
      // vêm pela direita da tela, longe do texto da abertura
      .add(SCREEN_RIGHT.clone().multiplyScalar(1.8));
    const fromRot = new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 2.6, (rand() - 0.5) * 3.2, (rand() - 0.5) * 2.2));
    logo.add(g);
    return { g, core, home, from, fromRot, start: core ? 1.18 : 0.12 + i * 0.12, dur: core ? 1.05 : 1.3 };
  });
  const coreBlock = blocks.find((b) => b.core)!;
  const IGNITE = coreBlock.start + coreBlock.dur * 0.82;

  const key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(-2.5, 9, 4);
  const fill = new THREE.DirectionalLight(0xdfeee6, 0.22);
  fill.position.set(6, 1, 2);
  scene.add(key, fill);

  /* chão */
  const floor = new Reflector(track(new THREE.PlaneGeometry(80, 80)), {
    color: bg,
    textureWidth: 512,
    textureHeight: 512,
    clipBias: 0.003,
    multisample: 4,
    shader: FLOOR_SHADER,
  });
  const floorMat = floor.material as THREE.ShaderMaterial;
  floorMat.transparent = true;
  floorMat.depthWrite = false;
  floor.renderOrder = -1;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  scene.add(floor);

  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext("2d")!;
  const grad = sctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(0,0,0,0.9)");
  grad.addColorStop(0.35, "rgba(0,0,0,0.55)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 256, 256);
  const shadowTex = track(new THREE.CanvasTexture(shadowCanvas));
  const contactMat = track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  const contact = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1)), contactMat);
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0.25, FLOOR_Y + 0.004, -0.35);
  scene.add(contact);

  const haloMat = track(
    new THREE.ShaderMaterial({
      uniforms: { color: { value: new THREE.Color(0.016, 0.021, 0.018) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 color; varying vec2 vUv;
        void main(){ float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(color * pow(max(1.0 - d, 0.0), 2.2), 1.0); }`,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  );
  const halo = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1)), haloMat);
  halo.scale.setScalar(22);
  halo.renderOrder = -2;
  scene.add(halo);

  /* faíscas da forja */
  const SPARKS = 160;
  const pos = new Float32Array(SPARKS * 3);
  const seed = new Float32Array(SPARKS);
  const speed = new Float32Array(SPARKS);
  const size = new Float32Array(SPARKS);
  for (let i = 0; i < SPARKS; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1.8 + Math.pow(rand(), 0.7) * 7.5;
    pos.set([Math.cos(a) * r, rand() * 8, Math.sin(a) * r - 1.5], i * 3);
    seed[i] = rand();
    speed[i] = 0.08 + rand() * 0.22;
    size[i] = 0.6 + rand() * 1.6;
  }
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  sparkGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  sparkGeo.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
  sparkGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const sparkMat = track(
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, pr: { value: 1 }, floorY: { value: FLOOR_Y }, color: { value: new THREE.Color(C.signal) }, level: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float time; uniform float pr; uniform float floorY;
        attribute float aSeed; attribute float aSpeed; attribute float aSize;
        varying float vA;
        void main() {
          vec3 p = position;
          float y = mod(p.y + time * aSpeed, 8.0);
          p.y = floorY + y;
          p.x += sin(time * 0.31 + aSeed * 6.2831) * 0.22;
          p.z += cos(time * 0.27 + aSeed * 4.0) * 0.18;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * pr * (9.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
          float life = y / 8.0;
          vA = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.6, 1.0, life)) * (0.55 + 0.45 * sin(time * 1.7 + aSeed * 40.0));
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 color; uniform float level; varying float vA;
        void main() {
          float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(color * 1.4, a * a * vA * 0.5 * level);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  scene.add(sparks);

  /* o reflexo mostra só a marca */
  const mirrorOnly = [contact, sparks, halo];
  const mirrorRender = floor.onBeforeRender.bind(floor);
  floor.onBeforeRender = (...args: Parameters<typeof floor.onBeforeRender>) => {
    mirrorOnly.forEach((o) => (o.visible = false));
    mirrorRender(...args);
    mirrorOnly.forEach((o) => (o.visible = true));
  };

  /* câmera e pós */
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 120);
  let baseDist = 12;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.24, 1.0));
  composer.addPass(new OutputPass());
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vignette: { value: 0.45 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float vignette; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 q = vUv - 0.5; c.rgb *= 1.0 - dot(q, q) * vignette; gl_FragColor = c; }`,
  });
  composer.addPass(finish);

  /* movimento */
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let dragging = false;
  let dragYaw = 0;
  let dragVel = 0;
  let lastX = 0;
  let lastInput = -1e9;
  const onMove = (e: PointerEvent) => {
    lastInput = performance.now();
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      dragYaw += dx * 0.009;
      dragVel = dx * 0.009;
    }
  };
  const onDown = (e: PointerEvent) => {
    lastInput = performance.now();
    dragging = true;
    lastX = e.clientX;
  };
  const onUp = () => (dragging = false);
  // rolando a página: o F fica parado no último quadro (a placa de vídeo cuida só da rolagem)
  let scrollUntil = 0;
  const onScroll = () => (scrollUntil = performance.now() + 180);
  if (!reduced) {
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("pointerdown", onDown);
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onUp);
  }

  const q0 = new THREE.Quaternion();
  function pose(t: number, dt: number) {
    for (const b of blocks) {
      const p = clamp01((t - b.start) / b.dur);
      if (b.core) {
        b.g.position.copy(b.home);
        b.g.scale.setScalar(Math.max(outBack(p, 1.6), 0.0001));
        b.g.rotation.set(0, (1 - outCubic(p)) * Math.PI * 1.5, (1 - outCubic(p)) * 0.6);
      } else {
        b.g.position.lerpVectors(b.from, b.home, outQuart(p));
        b.g.quaternion.slerpQuaternions(b.fromRot, q0, outCubic(p));
        b.g.scale.setScalar(0.55 + 0.45 * outCubic(p));
      }
    }
    const since = t - IGNITE;
    const lit = clamp01(since / 0.35);
    const flash = since > 0 ? 2.6 * Math.exp(-since * 3.2) : 0;
    const breathe = reduced ? 1 : 1 + 0.1 * Math.sin((since * Math.PI * 2) / 2.4);
    glow.value = (breathe + flash) * lit;
    coreLight.intensity = (3.2 * breathe + flash * 6) * lit;
    floorMat.uniforms.coreGlow.value = glow.value;
    const rp = clamp01(since / 1.5);
    floorMat.uniforms.ringR.value = 0.5 + outCubic(rp) * 3.9;
    floorMat.uniforms.ringA.value = since > 0 && rp < 1 ? Math.pow(1 - rp, 1.6) * 0.9 : 0;
    sparkMat.uniforms.level.value = reduced ? 0.6 : clamp01((t - 1.4) / 1.5);

    const idle = reduced ? 0 : inOutCubic(clamp01((t - 1.6) / 1.6));
    const k = 1 - Math.exp(-dt * 3.2);
    pointer.sx += (pointer.x - pointer.sx) * k;
    pointer.sy += (pointer.y - pointer.sy) * k;
    if (!dragging) {
      dragYaw += dragVel;
      dragVel *= Math.exp(-dt * 5);
      dragYaw *= Math.exp(-dt * 1.4);
    }
    const bob = Math.sin(t * 0.8) * 0.07 * idle;
    logo.position.y = bob;
    logo.rotation.y = (Math.sin(t * 0.27) * 0.1 + pointer.sx * 0.2) * idle + dragYaw;
    logo.rotation.x = (pointer.sy * 0.06 + Math.sin(t * 0.21) * 0.02) * idle;
    contact.scale.set(3.6 - bob * 2, 1.7 - bob, 1);
    contactMat.opacity = 0.75 - bob * 1.5;

    const c = reduced ? 1 : inOutCubic(clamp01(t / 3.4));
    const yaw = YAW + (1 - c) * 0.32;
    const pitch = PITCH + (1 - c) * 0.06;
    const dist = baseDist * (0.9 + 0.1 * c);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist).add(LOOK);
    camera.lookAt(LOOK);
    halo.position.copy(camera.position).sub(LOOK).setY(0).normalize().multiplyScalar(-9).add(new THREE.Vector3(0, 0.2, 0));
    halo.quaternion.copy(camera.quaternion);
    sparkMat.uniforms.time.value = t;
  }

  /* tamanho: no palco largo a marca vai para a direita (deslocando a imagem, sem distorcer) */
  function resize() {
    const w = Math.max(canvas.clientWidth, 1);
    const h = Math.max(canvas.clientHeight, 1);
    // orçamento de pixels: nítido no notebook, sem pesar num monitor grande; cai sozinho se a placa sofrer
    const pr = Math.max(0.6, Math.min(devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (w * h))) * quality);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    const wide = w >= wideFrom && w / h > 1.05;
    const v = THREE.MathUtils.degToRad(camera.fov);
    const hf = 2 * Math.atan(Math.tan(v / 2) * camera.aspect);
    // palco largo: a marca ocupa no máximo metade da altura e 30% da largura (não invade o texto);
    // no estreito, ela preenche o bloco
    const fit = wide ? Math.max(2.9, 4.83 / camera.aspect) : camera.aspect < 0.8 ? 2.3 : 2.2;
    baseDist = fit / Math.sin(Math.min(v, wide ? v : hf) / 2);
    // no largo, desce um pouco (o menu fixo ocupa o topo) e vai para a direita
    if (wide) camera.setViewOffset(w, h, -shiftX(w), -0.06 * h, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    floor.getRenderTarget().setSize(Math.round(w * pr * 0.5), Math.round(h * pr * 0.5));
    floorMat.uniforms.texel.value.set(1 / (w * pr * 0.5), 1 / (h * pr * 0.5));
    sparkMat.uniforms.pr.value = pr;
    if (!running) draw(reduced ? 99 : lastT, 1);
  }

  let raf = 0;
  let running = false;
  let quality = 1;
  let slowSum = 0;
  let slowCount = 0;
  let lastNow = 0;
  const startAt = opts.settled ? SETTLED : 0;
  let elapsed = startAt; // tempo de animação acumulado (pausar não pula a montagem)
  let lastT = startAt;
  let wasCalm = false;
  function draw(t: number, dt: number) {
    pose(t, dt);
    composer.render();
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    // marca parada flutuando e ninguém mexendo: ~30 quadros por segundo bastam e poupam a placa
    if (now < scrollUntil && !dragging) {
      lastNow = now;
      return;
    }
    const calm = !dragging && Math.abs(dragVel) < 1e-3 && elapsed > SETTLED && now - lastInput > 1200;
    if (calm && now - lastNow < 30) return;
    if (calm !== wasCalm) {
      wasCalm = calm;
      slowSum = 0;
      slowCount = 0;
    }
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    elapsed += dt;
    lastT = elapsed;
    draw(elapsed, dt);
    // depois da montagem, com o ponteiro mexendo: abaixo de ~40 quadros por segundo, baixa a resolução (até duas vezes)
    if (!calm && elapsed > startAt + 1 && elapsed > SETTLED && quality > 0.65) {
      slowSum += dt;
      if (++slowCount === 90) {
        if (slowSum / slowCount > 1 / 40) {
          quality *= 0.8;
          resize();
        }
        slowSum = 0;
        slowCount = 0;
      }
    }
  }

  return {
    async prepare() {
      try {
        await renderer.compileAsync(scene, camera);
      } catch {
        /* sem compilação paralela: compila no primeiro quadro */
      }
    },
    start() {
      if (reduced) {
        draw(99, 1);
        return;
      }
      if (running) return;
      running = true;
      lastNow = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    resize,
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", onScroll);
      canvas.removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      disposables.forEach((d) => d.dispose());
      floor.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
