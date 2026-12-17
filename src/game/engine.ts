import * as THREE from "three";
import { PALETTES, blendPalette, createArena, type Palette } from "./arena";
import { sfx } from "./audio";
import { applyLook, applyPose, createFighterView, setTelegraph, setWeapon, type FighterView } from "./fighter";
import {
  createSim,
  dampAngle,
  lobbyWeapon,
  startMatch,
  stepSim,
  weaponDashCd,
  weaponParry,
  type Sim,
} from "./sim";
import type { GameEvent, ModeId, Settings, TouchState, WeaponId } from "./types";
import { modeById } from "./types";

export interface GameHandle {
  preview: (mode: ModeId) => void;
  start: (mode: ModeId, weapon: WeaponId) => void;
  quit: () => void;
  rematch: () => void;
  setPaused: (paused: boolean) => void;
  setWeapon: (weapon: WeaponId) => void;
  touch: TouchState;
  dispose: () => void;
}

const LOBBY: Record<ModeId, { cam: [number, number, number]; look: [number, number, number]; fov: number }> = {
  duel: { cam: [-0.15, 1.44, 3.72], look: [-0.06, 1.24, -5.0], fov: 36 },
  gauntlet: { cam: [-0.36, 1.48, 3.92], look: [-0.14, 1.22, -5.0], fov: 37 },
  endless: { cam: [0.02, 1.42, 3.68], look: [-0.18, 1.25, -5.0], fov: 36 },
  training: { cam: [-0.22, 1.46, 3.84], look: [-0.08, 1.24, -5.0], fov: 36 },
};

const _fwd = new THREE.Vector3();
const _look = new THREE.Vector3();
const _proj = new THREE.Vector3();

export function mountGame(opts: {
  canvas: HTMLCanvasElement;
  hud: HTMLElement;
  getSettings: () => Settings;
  onEvent: (e: GameEvent) => void;
  onPhase: (phase: Sim["phase"], result: Sim["result"]) => void;
  onThumbs?: (shots: Record<ModeId, string>) => void;
}): GameHandle {
  const canvas = opts.canvas;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor("#16305a", 1);

  const scene = new THREE.Scene();
  const arena = createArena();
  scene.add(arena.group);
  scene.add(arena.hemi);
  scene.add(arena.sun);
  scene.add(arena.fill);
  scene.fog = arena.fog;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 320);
  camera.position.set(-0.15, 1.44, 3.72);

  const sim = createSim();
  const views = new Map<number, FighterView>();

  const sparks: { mesh: THREE.Mesh; life: number; vx: number; vy: number; vz: number }[] = [];
  const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  for (let i = 0; i < 28; i++) {
    const mesh = new THREE.Mesh(
      sparkGeo,
      new THREE.MeshBasicMaterial({ color: "#e8fbff", transparent: true, toneMapped: false }),
    );
    mesh.visible = false;
    scene.add(mesh);
    sparks.push({ mesh, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  const rings: { mesh: THREE.Mesh; life: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.32, 28),
      new THREE.MeshBasicMaterial({
        color: "#3be7ff",
        transparent: true,
        side: THREE.DoubleSide,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    rings.push({ mesh, life: 0 });
  }
  const trails: { mesh: THREE.Mesh; life: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 1.15),
      new THREE.MeshBasicMaterial({
        color: "#7aefff",
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    mesh.visible = false;
    scene.add(mesh);
    trails.push({ mesh, life: 0 });
  }

  const q = (name: string) => opts.hud.querySelector(`[data-hud="${name}"]`) as HTMLElement;
  const badge = q("badge");
  const waveEl = q("wave");
  const fpsEl = q("fps");
  const compass = q("compass") as HTMLCanvasElement;
  const compassCtx = compass.getContext("2d");
  const targetEl = q("target");
  const tname = q("tname");
  const thp = q("thp");
  const tpo = q("tpo");
  const map = q("map") as HTMLCanvasElement;
  const mapCtx = map.getContext("2d")!;
  const timerEl = q("timer");
  const killsEl = q("kills");
  const hpNum = q("hpnum");
  const poNum = q("ponum");
  const hpBar = q("hp");
  const poBar = q("po");
  const callout = q("callout");
  const feedEl = q("feed");
  const aliveEl = q("alive");
  const dashFill = q("dashfill");
  const parryFill = q("parryfill");
  const hitInd = q("hitind");
  const floats = q("floats");
  const names = q("names");
  const lockDot = q("lockdot");
  const dashCd = opts.hud.querySelector('[data-hud="dashcd"]') as SVGCircleElement | null;
  const parryCd = opts.hud.querySelector('[data-hud="parrycd"]') as SVGCircleElement | null;
  const slots = [...opts.hud.querySelectorAll<HTMLElement>("[data-slot]")];
  const abilitySlots = [...opts.hud.querySelectorAll<HTMLElement>("[data-ability]")];
  const floatPool = Array.from({ length: 16 }, () => {
    const el = document.createElement("div");
    el.className = "pz-float";
    floats.appendChild(el);
    return { el, life: 0, x: 0, y: 0, z: 0 };
  });
  const namePool = Array.from({ length: 4 }, () => {
    const el = document.createElement("div");
    el.className = "pz-name";
    names.appendChild(el);
    return el;
  });

  let camYaw = 0.66;
  let camPitch = 0.16;
  let mouseIdle = 1;
  let looking = false;
  let lookCandidate = false;
  let dragMoved = false;
  let downX = 0;
  let downY = 0;
  let pendingClick = false;
  let edgeLight = false;
  let edgeHeavy = false;
  let edgeParry = false;
  let edgeDash = false;
  let edgeLock = false;
  let edgeWeapon: WeaponId | null = null;
  let paused = false;
  let shake = 0;
  let fovPunch = 0;
  let hitStop = 0;
  let hitIndLife = 0;
  let hitAng = 0;
  let callLife = 0;
  let sentResult = false;
  let lastPhase: Sim["phase"] = "lobby";
  let blendFrom: Palette = PALETTES.duel;
  let blendTo: Palette = PALETTES.duel;
  let blendT = 1;
  let previewMode: ModeId = "duel";
  let pixelRatio = 1;
  let last = performance.now();
  let acc = 0;
  let fps = 60;
  let raf = 0;
  let alive = true;
  const keys = new Set<string>();
  let forced = new Set<string>();
  const prev = new Set<string>();
  let steer = 0;
  const touch: TouchState = { x: 0, y: 0, strike: false, heavy: false, parry: false, dash: false, lock: false };
  const touchPrev = { strike: false, heavy: false, parry: false, dash: false, lock: false };
  let weaponWant: WeaponId = "katana";
  let mapBg: HTMLCanvasElement | null = null;
  let mapDirty = true;
  const feedItems: { text: string; until: number }[] = [];
  const ortho = new THREE.OrthographicCamera(-22, 22, 21, -21, 1, 90);
  ortho.up.set(0, 0, -1);
  ortho.position.set(0, 48, -7);
  ortho.lookAt(0, 0, -7);
  const mapRT = new THREE.WebGLRenderTarget(192, 184);
  const mapBuf = new Uint8Array(192 * 184 * 4);

  const RIB = 8;
  const ribPts = Array.from({ length: RIB }, () => new THREE.Vector3());
  let ribN = 0;
  const ribPos = new Float32Array(RIB * 2 * 3);
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute("position", new THREE.BufferAttribute(ribPos, 3));
  const ribIndex: number[] = [];
  for (let i = 0; i < RIB - 1; i++) {
    const a = i * 2;
    ribIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  ribGeo.setIndex(ribIndex);
  ribGeo.setDrawRange(0, 0);
  const ribbon = new THREE.Mesh(
    ribGeo,
    new THREE.MeshBasicMaterial({
      color: "#8af6ff",
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  ribbon.frustumCulled = false;
  scene.add(ribbon);
  const _tip = new THREE.Vector3();
  const _side = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);

  const ghostBody = new THREE.CapsuleGeometry(0.22, 0.72, 4, 6);
  const ghostHead = new THREE.SphereGeometry(0.15, 8, 6);
  const ghosts = Array.from({ length: 4 }, () => {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: "#9af4ff",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    });
    const body = new THREE.Mesh(ghostBody, mat);
    body.position.y = 1.05;
    const head = new THREE.Mesh(ghostHead, mat);
    head.position.y = 1.72;
    g.add(body, head);
    g.visible = false;
    scene.add(g);
    return { g, life: 0, mat };
  });
  let ghostAcc = 0;
  let thumbsDone = false;

  function drawCompass(ctx: CanvasRenderingContext2D, w: number, h: number, yaw: number) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(6, 12, 22, 0.28)";
    ctx.fillRect(0, 6, w, h - 8);
    const deg = ((-yaw * 180) / Math.PI + 360) % 360;
    const span = 110;
    const px = w / span;
    ctx.font = "600 12px 'Barlow Condensed', Impact, sans-serif";
    ctx.textAlign = "center";
    const start = Math.floor(deg - span / 2);
    const end = Math.ceil(deg + span / 2);
    const cards: Record<number, string> = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
    for (let d = start; d <= end; d++) {
      const nd = ((d % 360) + 360) % 360;
      const x = w / 2 + (d - deg) * px;
      if (nd % 5 !== 0) continue;
      const major = nd % 15 === 0;
      ctx.fillStyle = major ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.45)";
      ctx.fillRect(x, major ? 8 : 12, major ? 1.5 : 1, major ? 12 : 7);
      if (major) {
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.fillText(cards[nd] ?? String(nd), x, h - 4);
      }
    }
    ctx.fillStyle = "#2ee6ff";
    ctx.beginPath();
    ctx.moveTo(w / 2, 2);
    ctx.lineTo(w / 2 - 6, 12);
    ctx.lineTo(w / 2 + 6, 12);
    ctx.fill();
  }

  function bakeMap() {
    const hidden: THREE.Object3D[] = [];
    for (const view of views.values()) {
      if (view.root.visible) {
        view.root.visible = false;
        hidden.push(view.root);
      }
    }
    ribbon.visible = false;
    for (const g of ghosts) g.g.visible = false;
    const prevFog = scene.fog;
    scene.fog = null;
    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(mapRT);
    renderer.render(scene, ortho);
    renderer.readRenderTargetPixels(mapRT, 0, 0, 192, 184, mapBuf);
    renderer.setRenderTarget(prevTarget);
    scene.fog = prevFog;
    for (const obj of hidden) obj.visible = true;
    ribbon.visible = true;
    for (const g of ghosts) g.g.visible = g.life > 0;
    const c = document.createElement("canvas");
    c.width = 192;
    c.height = 184;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(192, 184);
    for (let y = 0; y < 184; y++) {
      const src = (183 - y) * 192 * 4;
      img.data.set(mapBuf.subarray(src, src + 192 * 4), y * 192 * 4);
    }
    ctx.putImageData(img, 0, 0);
    mapBg = c;
  }

  function updateRibbon() {
    const f = sim.player;
    const view = views.get(f.id);
    const swinging = !!view && (f.state === "light" || f.state === "heavy" || f.state === "riposte");
    if (!swinging || !view) {
      ribN = 0;
      ribGeo.setDrawRange(0, 0);
      return;
    }
    const weapon = f.weapon === "odachi" ? view.odachi : f.weapon === "twin" ? view.twinR : view.katana;
    const tipObj = weapon.getObjectByName("tip");
    if (!tipObj) return;
    tipObj.getWorldPosition(_tip);
    if (ribN < RIB) ribPts[ribN++].copy(_tip);
    else {
      for (let i = 0; i < RIB - 1; i++) ribPts[i].copy(ribPts[i + 1]);
      ribPts[RIB - 1].copy(_tip);
    }
    for (let i = 0; i < ribN; i++) {
      const p = ribPts[i];
      const nxt = ribPts[Math.min(ribN - 1, i + 1)];
      const prv = ribPts[Math.max(0, i - 1)];
      _dir.subVectors(i === ribN - 1 ? p : nxt, i === ribN - 1 ? prv : p);
      if (_dir.lengthSq() < 1e-6) _dir.set(1, 0, 0);
      _side.crossVectors(_dir, _up);
      if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0);
      _side.normalize();
      const w = 0.03 + (i / RIB) * 0.16;
      const o = i * 6;
      ribPos[o] = p.x + _side.x * w;
      ribPos[o + 1] = p.y + _side.y * w;
      ribPos[o + 2] = p.z + _side.z * w;
      ribPos[o + 3] = p.x - _side.x * w;
      ribPos[o + 4] = p.y - _side.y * w;
      ribPos[o + 5] = p.z - _side.z * w;
    }
    ribGeo.attributes.position.needsUpdate = true;
    ribGeo.setDrawRange(0, Math.max(0, (ribN - 1) * 6));
  }

  function captureThumbs() {
    const w = 384;
    const h = 216;
    const rt = new THREE.WebGLRenderTarget(w, h);
    const cam = new THREE.PerspectiveCamera(42, w / h, 0.1, 320);
    const buf = new Uint8Array(w * h * 4);
    const canvas2 = document.createElement("canvas");
    canvas2.width = w;
    canvas2.height = h;
    const ctx = canvas2.getContext("2d");
    if (!ctx) return;
    const shots: Record<ModeId, { cam: [number, number, number]; look: [number, number, number] }> = {
      duel: { cam: [3.4, 2.4, 5.8], look: [0, 1.4, -15] },
      gauntlet: { cam: [0.4, 15.5, 6.5], look: [0, 0.2, -6] },
      endless: { cam: [-8.2, 2.6, 2.2], look: [1.5, 1.2, -13] },
      training: { cam: [7.2, 2.4, -1.5], look: [0, 1.2, -15] },
    };
    const order: ModeId[] = ["duel", "gauntlet", "endless", "training"];
    const out = {} as Record<ModeId, string>;
    const prev = renderer.getRenderTarget();
    for (const id of order) {
      blendPalette(arena, PALETTES[id], PALETTES[id], 1);
      const s = shots[id];
      cam.position.set(s.cam[0], s.cam[1], s.cam[2]);
      cam.lookAt(s.look[0], s.look[1], s.look[2]);
      renderer.setRenderTarget(rt);
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const src = (h - 1 - y) * w * 4;
        img.data.set(buf.subarray(src, src + w * 4), y * w * 4);
      }
      ctx.putImageData(img, 0, 0);
      out[id] = canvas2.toDataURL("image/jpeg", 0.72);
    }
    renderer.setRenderTarget(prev);
    blendPalette(arena, PALETTES[previewMode], PALETTES[previewMode], 1);
    blendT = 1;
    blendTo = PALETTES[previewMode];
    rt.dispose();
    opts.onThumbs?.(out);
    mapDirty = true;
  }

  const down = (code: string) => keys.has(code) || forced.has(code);
  const edge = (code: string) => down(code) && !prev.has(code);

  const audio = sfx();
  const unlock = () => audio.unlock();

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function setPalette(mode: ModeId, instant = false) {
    blendFrom = {
      ...blendTo,
      sunPos: [...blendTo.sunPos] as [number, number, number],
    };
    // snapshot current visual by copying blendTo (already applied when blendT is 1)
    blendTo = PALETTES[mode];
    blendT = instant ? 1 : 0;
    if (instant) blendPalette(arena, blendTo, blendTo, 1);
    arena.dojo.visible = mode === "training";
    previewMode = mode;
  }

  function burst(x: number, y: number, z: number, color: string, n: number, speed: number) {
    let left = n;
    for (const s of sparks) {
      if (left <= 0) break;
      if (s.life > 0) continue;
      s.life = 0.28 + Math.random() * 0.2;
      s.mesh.visible = true;
      s.mesh.position.set(x, y, z);
      (s.mesh.material as THREE.MeshBasicMaterial).color.set(color);
      const a = Math.random() * Math.PI * 2;
      const up = 1.5 + Math.random() * 3.5;
      s.vx = Math.cos(a) * speed;
      s.vz = Math.sin(a) * speed;
      s.vy = up;
      left--;
    }
  }

  function shock(x: number, z: number) {
    const ring = rings.find((r) => r.life <= 0);
    if (!ring) return;
    ring.life = 0.38;
    ring.mesh.visible = true;
    ring.mesh.position.set(x, 0.12, z);
    ring.mesh.scale.setScalar(0.4);
    (ring.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
  }

  function trailAt(x: number, z: number, yaw: number) {
    const t = trails.find((n) => n.life <= 0);
    if (!t) return;
    t.life = 0.26;
    t.mesh.visible = true;
    t.mesh.position.set(x, 0.9, z);
    t.mesh.rotation.y = yaw;
    (t.mesh.material as THREE.MeshBasicMaterial).opacity = 0.45;
  }

  function floatText(x: number, y: number, z: number, text: string, popup: string) {
    const slot = floatPool.find((f) => f.life <= 0) ?? floatPool[0];
    slot.life = 0.72;
    slot.x = x + (Math.random() - 0.5) * 0.3;
    slot.y = y;
    slot.z = z;
    slot.el.textContent = text;
    slot.el.dataset.popup = popup;
    slot.el.style.display = "block";
  }

  function showCallout(text: string, tone: string) {
    if (!text) return;
    callout.textContent = text;
    callout.dataset.tone = tone;
    callout.classList.remove("is-on");
    void callout.offsetWidth;
    callout.classList.add("is-on");
    callLife = tone === "red" ? 1.25 : 0.95;
  }

  function consumeFx() {
    let best: { text: string; tone: string; rank: number } | null = null;
    const rank: Record<string, number> = { gold: 3, cyan: 2, red: 2 };
    for (const fx of sim.fx) {
      if (fx.type === "hit") {
        floatText(fx.x, fx.y, fx.z, String(Math.max(1, Math.round(fx.amount))), fx.popup);
        burst(fx.x, fx.y, fx.z, fx.popup === "cyan" ? "#8af4ff" : fx.popup === "yellow" ? "#ffe14a" : "#ffffff", 6, 2.2);
        if (fx.popup === "yellow") audio.heavy();
        else audio.hit();
        if (fx.popup === "cyan") {
          hitStop = Math.max(hitStop, 0.07);
          shake = Math.min(1, shake + 0.75);
          fovPunch = Math.max(fovPunch, 1.25);
          shock(fx.x, fx.z);
        } else if (fx.popup === "yellow") {
          hitStop = Math.max(hitStop, 0.03);
          shake = Math.min(1, shake + 0.4);
          fovPunch = Math.max(fovPunch, 0.45);
        }
        if (fx.targetPlayer) {
          hitIndLife = 0.45;
          const dx = fx.fromX - sim.player.x;
          const dz = fx.fromZ - sim.player.z;
          const rx = Math.cos(camYaw);
          const rz = -Math.sin(camYaw);
          const fxw = -Math.sin(camYaw);
          const fzw = -Math.cos(camYaw);
          hitAng = Math.atan2(dx * rx + dz * rz, dx * fxw + dz * fzw);
        }
      } else if (fx.type === "parry" && fx.text !== "player") {
        shock(fx.x, fx.z);
        burst(fx.x, 1.2, fx.z, "#9af6ff", 10, 3.4);
        hitStop = Math.max(hitStop, 0.055);
        shake = Math.min(1, shake + 0.8);
        fovPunch = Math.max(fovPunch, 1);
      } else if (fx.type === "parry" && fx.text === "player") {
        opts.onEvent({ type: "parry" });
      } else if (fx.type === "break") {
        shock(fx.x, fx.z);
        burst(fx.x, 1.1, fx.z, "#ffe14a", 12, 3.8);
        shake = Math.min(1, shake + 0.7);
        audio.breakTone();
      } else if (fx.type === "whoosh") audio.whoosh();
      else if (fx.type === "clang") audio.clang();
      else if (fx.type === "shatter") audio.shatter();
      else if (fx.type === "chime") audio.chime();
      else if (fx.type === "dash") {
        audio.dash();
        const owner = sim.fighters.find((f) => Math.hypot(f.x - fx.x, f.z - fx.z) < 0.4);
        trailAt(fx.x, fx.z, owner ? owner.yaw : 0);
        burst(fx.x, 0.2, fx.z, "#e6d3b0", 8, 2.6);
      } else if (fx.type === "elim") {
        opts.onEvent({ type: "elim", name: fx.text });
        burst(fx.x, 1.2, fx.z, "#ffd0cc", 8, 2.4);
        feedItems.unshift({ text: fx.text, until: sim.time + 4.5 });
        if (feedItems.length > 3) feedItems.pop();
      } else if (fx.type === "callout" && fx.text) {
        const r = rank[fx.tone] ?? 1;
        if (!best || r >= best.rank) best = { text: fx.text, tone: fx.tone, rank: r };
      }
    }
    if (best) showCallout(best.text, best.tone);
    sim.fx.length = 0;
  }

  function project(x: number, y: number, z: number) {
    _proj.set(x, y, z).project(camera);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    return {
      x: (_proj.x * 0.5 + 0.5) * w,
      y: (-_proj.y * 0.5 + 0.5) * h,
      behind: _proj.z > 1,
    };
  }

  function updateHud(dt: number) {
    const fight = sim.phase === "fight" || sim.phase === "results";
    opts.hud.classList.toggle("is-off", !fight || sim.phase === "results");
    const mode = modeById(sim.phase === "lobby" ? previewMode : sim.mode);
    badge.textContent = mode.place;
    const secs = Math.floor(sim.timer);
    const clock = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
    const tag =
      sim.phase === "fight" || sim.phase === "results"
        ? sim.mode === "gauntlet"
          ? `WAVE ${sim.wave}/4`
          : sim.mode === "endless"
            ? `WAVE ${sim.wave}`
            : "SOLO"
        : "SOLO";
    waveEl.textContent = `${tag} / ${clock} / Esc Menu`;
    const settings = opts.getSettings();
    fpsEl.hidden = !settings.showFps;
    if (settings.showFps) fpsEl.textContent = `${Math.round(fps)} FPS · ${(1000 / Math.max(1, fps)).toFixed(1)} ms`;
    const secsLeft = Math.floor(sim.timer);
    timerEl.textContent = `${Math.floor(secsLeft / 60)}:${String(secsLeft % 60).padStart(2, "0")}`;
    const aliveN = sim.fighters.filter((f) => f.alive).length;
    if (aliveEl) aliveEl.textContent = String(aliveN);
    killsEl.textContent = String(sim.kills);
    const p = sim.player;
    const hp = Math.max(0, p.hp) / p.hpMax;
    const po = Math.max(0, Math.min(100, p.posture)) / 100;
    hpBar.style.transform = `scaleX(${hp})`;
    poBar.style.transform = `scaleX(${po})`;
    hpNum.textContent = String(Math.max(0, Math.ceil(p.hp)));
    poNum.textContent = String(Math.max(0, Math.ceil(p.posture)));
    const dashMax = weaponDashCd(p.weapon);
    const dashU = dashMax <= 0 ? 0 : p.cdDash / dashMax;
    const parryMax = 0.04 + weaponParry(p.weapon) + 0.18;
    const parryU = p.state === "parry" ? Math.max(0, 1 - p.stateT / parryMax) : 0;
    const c = 2 * Math.PI * 15;
    if (dashCd) {
      dashCd.style.strokeDasharray = `${c}`;
      dashCd.style.strokeDashoffset = `${c * (1 - dashU)}`;
    }
    if (parryCd) {
      parryCd.style.strokeDasharray = `${c}`;
      parryCd.style.strokeDashoffset = `${c * (1 - parryU)}`;
    }
    if (dashFill) dashFill.style.transform = `scaleY(${dashU})`;
    if (parryFill) parryFill.style.transform = `scaleY(${parryU})`;
    for (const slot of slots) slot.classList.toggle("is-on", slot.dataset.slot === p.weapon);
    for (const slot of abilitySlots) {
      const hot =
        (slot.dataset.ability === "parry" && p.state === "parry") ||
        (slot.dataset.ability === "dash" && p.state === "dash");
      slot.classList.toggle("is-on", hot);
    }

    if (compassCtx) drawCompass(compassCtx, compass.width, compass.height, camYaw);

    let threat: (typeof sim.fighters)[number] | null = null;
    let threatD = 1e9;
    for (const f of sim.fighters) {
      if (f.team !== "enemy" || !f.alive || !f.spec) continue;
      if (f.state !== "light" && f.state !== "heavy") continue;
      if (f.stateT > f.spec.startup) continue;
      const d = Math.hypot(f.x - p.x, f.z - p.z);
      if (d < f.spec.range + 1.4 && d < threatD) {
        threat = f;
        threatD = d;
      }
    }
    if (p.state === "parry") {
      hitIndLife = Math.max(hitIndLife, 0.25);
      hitInd.dataset.tone = "cyan";
      const aim = threat ?? sim.fighters.find((f) => f.team === "enemy" && f.alive);
      if (aim) {
        const dx = aim.x - p.x;
        const dz = aim.z - p.z;
        const rx = Math.cos(camYaw);
        const rz = -Math.sin(camYaw);
        const fxw = -Math.sin(camYaw);
        const fzw = -Math.cos(camYaw);
        hitAng = Math.atan2(dx * rx + dz * rz, dx * fxw + dz * fzw);
      }
    } else if (threat) {
      hitIndLife = Math.max(hitIndLife, 0.2);
      hitInd.dataset.tone = "red";
      const dx = threat.x - p.x;
      const dz = threat.z - p.z;
      const rx = Math.cos(camYaw);
      const rz = -Math.sin(camYaw);
      const fxw = -Math.sin(camYaw);
      const fzw = -Math.cos(camYaw);
      hitAng = Math.atan2(dx * rx + dz * rz, dx * fxw + dz * fzw);
    }

    const lock = sim.fighters.find((f) => f.id === sim.lockId && f.alive);
    targetEl.classList.toggle("is-off", !lock);
    if (lock) {
      tname.textContent = lock.name;
      thp.style.transform = `scaleX(${Math.max(0, lock.hp / lock.hpMax)})`;
      tpo.style.transform = `scaleX(${Math.max(0, Math.min(100, lock.posture)) / 100})`;
      const pt = project(lock.x, 1.35, lock.z);
      if (!pt.behind) {
        lockDot.classList.remove("is-off");
        lockDot.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%)`;
      } else lockDot.classList.add("is-off");
    } else lockDot.classList.add("is-off");

    let ni = 0;
    for (const f of sim.fighters) {
      if (f.team !== "enemy" || ni >= namePool.length) continue;
      const el = namePool[ni++];
      if (!f.alive && f.deadT > 0.8) {
        el.style.display = "none";
        continue;
      }
      const pt = project(f.x, 2.05 * f.scale, f.z);
      if (pt.behind) {
        el.style.display = "none";
        continue;
      }
      el.style.display = "block";
      el.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -100%)`;
      el.textContent = f.alive ? f.name : "";
    }
    for (; ni < namePool.length; ni++) namePool[ni].style.display = "none";

    for (const f of floatPool) {
      if (f.life <= 0) continue;
      f.life -= dt;
      f.y += dt * 1.1;
      const pt = project(f.x, f.y, f.z);
      f.el.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%)`;
      f.el.style.opacity = String(Math.max(0, Math.min(1, f.life * 2)));
      if (f.life <= 0) f.el.style.display = "none";
    }

    hitIndLife -= dt;
    hitInd.style.opacity = String(Math.max(0, hitIndLife / 0.45));
    hitInd.style.transform = `rotate(${hitAng}rad)`;
    callLife -= dt;
    if (callLife <= 0) callout.classList.remove("is-on");
    if (feedEl) {
      const live = feedItems.filter((item) => item.until > sim.time);
      feedEl.textContent = live.map((item) => item.text).join("   ");
      feedEl.classList.toggle("is-on", live.length > 0);
    }

    mapCtx.clearRect(0, 0, map.width, map.height);
    if (mapBg) mapCtx.drawImage(mapBg, 0, 0, map.width, map.height);
    else {
      mapCtx.fillStyle = "#3f7a3c";
      mapCtx.fillRect(0, 0, map.width, map.height);
    }
    const scaleX = map.width / 44;
    const scaleZ = map.height / 42;
    const mx = (x: number) => ((x - -22) / 44) * map.width;
    const mz = (z: number) => ((z - -28) / 42) * map.height;
    for (const f of sim.fighters) {
      if (f.team === "player" || !f.alive) continue;
      mapCtx.fillStyle = f.arch === "boss" ? "#ffe14a" : "#ff4d42";
      mapCtx.beginPath();
      mapCtx.arc(mx(f.x), mz(f.z), f.arch === "boss" ? 5 : 3.6, 0, Math.PI * 2);
      mapCtx.fill();
    }
    mapCtx.save();
    mapCtx.translate(mx(p.x), mz(p.z));
    mapCtx.rotate(-p.yaw);
    mapCtx.fillStyle = "#2ee6ff";
    mapCtx.beginPath();
    mapCtx.moveTo(0, -8);
    mapCtx.lineTo(5, 6);
    mapCtx.lineTo(-5, 6);
    mapCtx.fill();
    mapCtx.restore();
    void scaleX;
    void scaleZ;
  }

  function updateCamera(dt: number) {
    const settings = opts.getSettings();
    shake *= Math.exp(-4.5 * dt);
    fovPunch *= Math.exp(-6 * dt);
    if (sim.phase === "lobby") {
      const goal = LOBBY[previewMode];
      const k = 1 - Math.exp(-3.4 * dt);
      camera.position.x += (goal.cam[0] - camera.position.x) * k;
      camera.position.y += (goal.cam[1] - camera.position.y) * k;
      camera.position.z += (goal.cam[2] - camera.position.z) * k;
      _look.set(goal.look[0], goal.look[1], goal.look[2]);
      camera.lookAt(_look);
      if (Math.abs(camera.fov - goal.fov) > 0.05) {
        camera.fov = goal.fov;
        camera.updateProjectionMatrix();
      }
      return;
    }
    mouseIdle += dt;
    const follow = sim.lockId ? 6.5 : 2.3;
    if (mouseIdle > 0.28 && !looking) camYaw = dampAngle(camYaw, sim.player.yaw, follow, dt);
    const dist = 5.35 - Math.min(0.7, fovPunch * 0.35);
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    const height = 1.85 + camPitch * 1.15;
    _fwd.set(sim.player.x - fx * dist, height, sim.player.z - fz * dist);
    const k = 1 - Math.exp(-8 * dt);
    camera.position.x += (_fwd.x - camera.position.x) * k;
    camera.position.y += (_fwd.y - camera.position.y) * k;
    camera.position.z += (_fwd.z - camera.position.z) * k;
    const lock = sim.fighters.find((f) => f.id === sim.lockId && f.alive);
    if (lock) {
      _look.set(sim.player.x * 0.58 + lock.x * 0.42, 1.28, sim.player.z * 0.58 + lock.z * 0.42);
    } else {
      _look.set(sim.player.x + fx * 0.55, 1.22, sim.player.z + fz * 0.55);
    }
    camera.position.x += (Math.random() - 0.5) * shake * 0.16;
    camera.position.y += (Math.random() - 0.5) * shake * 0.1;
    camera.lookAt(_look);
    const fov = 46 + fovPunch * 7;
    if (Math.abs(camera.fov - fov) > 0.08) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    void settings;
  }

  function syncViews(dt: number) {
    const live = new Set(sim.fighters.map((f) => f.id));
    for (const [id, view] of views) {
      if (live.has(id)) continue;
      scene.remove(view.root);
      view.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material;
        if (!mat) return;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      });
      views.delete(id);
    }
    for (const f of sim.fighters) {
      let view = views.get(f.id);
      if (!view) {
        view = createFighterView(f.arch);
        views.set(f.id, view);
        scene.add(view.root);
      }
      if (view.arch !== f.arch) {
        view.arch = f.arch;
        // recolor via applyLook imported through set path
      }
      setWeapon(view, f.weapon);
      const telegraph =
        f.team === "enemy" &&
        f.alive &&
        f.spec &&
        (f.state === "light" || f.state === "heavy") &&
        f.stateT < f.spec.startup;
      setTelegraph(view, telegraph ? (f.spec && f.spec.kind === "heavy" ? 2 : 1) : 0);
      applyPose(view, f, sim.time, dt);
      view.root.visible = true;
    }
  }

  function ensureLook() {
    for (const f of sim.fighters) {
      const view = views.get(f.id);
      if (view && view.arch !== f.arch) applyLook(view, f.arch);
    }
  }

  function frame(now: number) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    fps = fps * 0.9 + (1 / Math.max(dt, 0.0008)) * 0.1;
    const settings = opts.getSettings();
    audio.volume = settings.volume;
    audio.muted = settings.muted;
    audio.apply();
    const nextRatio = settings.performance ? 1 : Math.min(1.6, window.devicePixelRatio || 1);
    const wantShadow = !settings.performance;
    if (nextRatio !== pixelRatio || arena.sun.castShadow !== wantShadow) {
      pixelRatio = nextRatio;
      arena.sun.castShadow = wantShadow;
      renderer.shadowMap.enabled = wantShadow;
      resize();
    }

    if (blendT < 1) {
      blendT = Math.min(1, blendT + dt * 1.8);
      blendPalette(arena, blendFrom, blendTo, blendT);
    }

    hitStop = Math.max(0, hitStop - dt);
    if (!paused && hitStop <= 0) {
      acc += dt;
      const step = 1 / 60;
      let n = 0;
      while (acc >= step && n < 4) {
        let ix = 0;
        let iz = 0;
        if (sim.phase === "fight") {
          if (down("KeyA") || down("ArrowLeft")) ix -= 1;
          if (down("KeyD") || down("ArrowRight")) ix += 1;
          if (down("KeyW") || down("ArrowUp")) iz += 1;
          if (down("KeyS") || down("ArrowDown")) iz -= 1;
          ix -= steer;
          ix += touch.x;
          iz += touch.y;
        }
        const mag = Math.hypot(ix, iz);
        if (mag > 1) {
          ix /= mag;
          iz /= mag;
        } else if (mag > 0.001 && (down("KeyA") || down("KeyD") || down("ArrowLeft") || down("ArrowRight")) && (down("KeyW") || down("KeyS") || down("ArrowUp") || down("ArrowDown"))) {
          ix /= mag;
          iz /= mag;
        }
        const fx = -Math.sin(camYaw);
        const fz = -Math.cos(camYaw);
        const rx = Math.cos(camYaw);
        const rz = -Math.sin(camYaw);
        const weapon =
          edgeWeapon ??
          (edge("Digit1") ? "katana" : edge("Digit2") ? "odachi" : edge("Digit3") ? "twin" : null);
        stepSim(
          sim,
          {
            mx: rx * ix + fx * iz,
            mz: rz * ix + fz * iz,
            light: edgeLight || edge("KeyJ") || (touch.strike && !touchPrev.strike),
            heavy: edgeHeavy || edge("KeyF") || (touch.heavy && !touchPrev.heavy),
            parry: edgeParry || edge("Space") || (touch.parry && !touchPrev.parry),
            dash: edgeDash || edge("ShiftLeft") || edge("ShiftRight") || (touch.dash && !touchPrev.dash),
            lock: edgeLock || edge("Tab") || edge("KeyQ") || (touch.lock && !touchPrev.lock),
            weapon,
          },
          step,
        );
        edgeLight = false;
        edgeHeavy = false;
        edgeParry = false;
        edgeDash = false;
        edgeLock = false;
        edgeWeapon = null;
        prev.clear();
        for (const k of keys) prev.add(k);
        for (const k of forced) prev.add(k);
        touchPrev.strike = touch.strike;
        touchPrev.heavy = touch.heavy;
        touchPrev.parry = touch.parry;
        touchPrev.dash = touch.dash;
        touchPrev.lock = touch.lock;
        consumeFx();
        acc -= step;
        n++;
      }
    } else if (hitStop > 0) {
      // keep the latest input edges for the next live step
    }

    if (sim.phase === "results" && sim.result && !sentResult) {
      sentResult = true;
      opts.onEvent({ type: sim.result === "win" ? "win" : "lose" });
    }
    if (lastPhase !== sim.phase) {
      lastPhase = sim.phase;
      opts.onPhase(sim.phase, sim.result);
    }

    for (const s of sparks) {
      if (s.life <= 0) continue;
      s.life -= dt;
      s.vy -= 9 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, s.life * 3);
      if (s.life <= 0) s.mesh.visible = false;
    }
    for (const r of rings) {
      if (r.life <= 0) continue;
      r.life -= dt;
      const u = 1 - r.life / 0.38;
      r.mesh.scale.setScalar(0.4 + u * 4.2);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - u));
      if (r.life <= 0) r.mesh.visible = false;
    }
    for (const t of trails) {
      if (t.life <= 0) continue;
      t.life -= dt;
      (t.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, t.life * 1.6);
      if (t.life <= 0) t.mesh.visible = false;
    }

    ensureLook();
    syncViews(dt);
    updateRibbon();
    if (sim.player.state === "dash") {
      ghostAcc += dt;
      if (ghostAcc > 0.045) {
        ghostAcc = 0;
        const slot = ghosts.find((g) => g.life <= 0);
        if (slot) {
          slot.life = 0.26;
          slot.g.visible = true;
          slot.g.position.set(sim.player.x, 0, sim.player.z);
          slot.g.rotation.y = sim.player.yaw;
          slot.mat.opacity = 0.38;
        }
      }
    }
    for (const g of ghosts) {
      if (g.life <= 0) continue;
      g.life -= dt;
      g.mat.opacity = Math.max(0, g.life * 1.3);
      g.g.visible = g.life > 0;
    }
    updateCamera(dt);
    updateHud(dt);
    if (!thumbsDone && sim.time > 0.05) {
      thumbsDone = true;
      try {
        captureThumbs();
      } catch {
        /* thumbnail capture is cosmetic */
      }
    }
    if (mapDirty && blendT >= 1) {
      mapDirty = false;
      try {
        bakeMap();
      } catch {
        /* minimap falls back to flat fill */
      }
    }
    if (blendT < 1) mapDirty = true;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.repeat) return;
    const block = ["Space", "Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    if (block.includes(e.code)) e.preventDefault();
    keys.add(e.code);
    unlock();
  }
  function onKeyUp(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  function onBlur() {
    keys.clear();
  }
  function onPointerDown(e: PointerEvent) {
    unlock();
    if (touchMode()) return;
    if (e.button === 2 || e.button === 1) {
      looking = true;
      dragMoved = false;
      downX = e.clientX;
      downY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button === 0 && sim.phase === "fight") {
      pendingClick = true;
      lookCandidate = true;
      dragMoved = false;
      downX = e.clientX;
      downY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    }
  }
  function onPointerMove(e: PointerEvent) {
    if (touchMode()) return;
    const sens = opts.getSettings().sensitivity;
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY) > 5;
    if (looking || (lookCandidate && moved && (e.buttons & 1 || e.buttons & 2))) {
      dragMoved = true;
      looking = true;
      camYaw -= e.movementX * 0.0025 * sens;
      camPitch = Math.max(-0.15, Math.min(0.9, camPitch - e.movementY * 0.0018 * sens));
      mouseIdle = 0;
    }
  }
  function onPointerUp(e: PointerEvent) {
    if (e.button === 0 && pendingClick && !dragMoved && sim.phase === "fight" && !touchMode()) edgeLight = true;
    if (e.button === 2 && !dragMoved && sim.phase === "fight" && !touchMode()) edgeHeavy = true;
    looking = false;
    lookCandidate = false;
    pendingClick = false;
    dragMoved = false;
  }
  function onContext(e: Event) {
    e.preventDefault();
  }
  function onHudPointer(e: Event) {
    const slot = (e.target as HTMLElement).closest<HTMLElement>("[data-slot]");
    if (!slot?.dataset.slot) return;
    edgeWeapon = slot.dataset.slot as WeaponId;
    weaponWant = edgeWeapon;
    if (sim.phase === "lobby") lobbyWeapon(sim, weaponWant);
    unlock();
    audio.click();
  }
  function touchMode() {
    const mode = opts.getSettings().touch;
    if (mode === "on") return true;
    if (mode === "off") return false;
    return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 800;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("pointerdown", unlock);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("contextmenu", onContext);
  opts.hud.addEventListener("pointerdown", onHudPointer);
  const onVis = () => {
    if (document.visibilityState === "visible") audio.resume();
    last = performance.now();
  };
  document.addEventListener("visibilitychange", onVis);
  const ro = new ResizeObserver(() => resize());
  ro.observe(canvas);
  resize();
  setPalette("duel", true);

  const probe = {
    getYaw: () => sim.player.yaw,
    getSpeed: () => sim.player.speed,
    setKeys: (codes: string[]) => {
      forced = new Set(codes);
    },
    setSteer: (v: number) => {
      steer = v;
    },
  };
  window.__controlsTest = probe;

  raf = requestAnimationFrame(frame);

  const handle: GameHandle = {
    touch,
    preview(mode) {
      if (sim.phase !== "lobby") return;
      setPalette(mode);
      sim.mode = mode;
    },
    start(mode, weapon) {
      weaponWant = weapon;
      setPalette(mode, false);
      startMatch(sim, mode, weapon);
      camYaw = sim.player.yaw;
      camPitch = 0.24;
      mouseIdle = 1;
      sentResult = false;
      paused = false;
      camera.position.set(sim.player.x, 2.3, sim.player.z + 6.2);
      audio.unlock();
    },
    quit() {
      sim.phase = "lobby";
      sim.result = null;
      sim.fighters = sim.fighters.filter((f) => f.team === "player");
      sim.lockId = null;
      sim.player.x = 0;
      sim.player.z = 0;
      sim.player.hp = sim.player.hpMax;
      sim.player.alive = true;
      sim.player.state = "idle";
      paused = false;
      setPalette(previewMode, false);
    },
    rematch() {
      handle.start(sim.mode, sim.player.weapon);
    },
    setPaused(v) {
      paused = v;
      if (!v) last = performance.now();
    },
    setWeapon(weapon) {
      weaponWant = weapon;
      if (sim.phase === "lobby") {
        lobbyWeapon(sim, weapon);
        const pv = views.get(sim.player.id);
        if (pv) setWeapon(pv, weapon);
      } else {
        edgeWeapon = weapon;
      }
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("contextmenu", onContext);
      opts.hud.removeEventListener("pointerdown", onHudPointer);
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      if (window.__controlsTest === probe) delete window.__controlsTest;
      renderer.dispose();
    },
  };
  return handle;
}

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getSpeed: () => number;
      setKeys?: (codes: string[]) => void;
      setSteer?: (v: number) => void;
    };
  }
}
