import * as THREE from "three";
import type { ModeId } from "./types";
import { basic, pbr, textured } from "./materials";

export interface Palette {
  skyTop: string;
  skyHorizon: string;
  fog: string;
  fogDensity: number;
  sun: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  grass: string;
  stone: string;
  stone2: string;
  water: string;
  ring: string;
  gold: string;
  wood: string;
  torii: string;
  leaf: string;
  leaf2: string;
  trunk: string;
}

export const PALETTES: Record<ModeId, Palette> = {
  duel: {
    skyTop: "#1a2d6b",
    skyHorizon: "#8eb4e4",
    fog: "#7f9ec8",
    fogDensity: 0.016,
    sun: "#ffe2b4",
    sunIntensity: 3.15,
    sunPos: [-16, 22, 14],
    hemiSky: "#9ec0ee",
    hemiGround: "#3e6a34",
    grass: "#5eaf45",
    stone: "#d9cbb4",
    stone2: "#b7a88e",
    water: "#2f8fd0",
    ring: "#3ad7f0",
    gold: "#f0c14a",
    wood: "#c98446",
    torii: "#d4543c",
    leaf: "#2f8a3e",
    leaf2: "#1f6a30",
    trunk: "#6a4630",
  },
  gauntlet: {
    skyTop: "#3a2a62",
    skyHorizon: "#f0b56a",
    fog: "#e2b888",
    fogDensity: 0.018,
    sun: "#ffd09a",
    sunIntensity: 2.9,
    sunPos: [10, 16, -8],
    hemiSky: "#ffd0a0",
    hemiGround: "#8a6238",
    grass: "#c49a4e",
    stone: "#e6d2ae",
    stone2: "#c8ae80",
    water: "#3f8eae",
    ring: "#ffd15a",
    gold: "#fff1c2",
    wood: "#c48a48",
    torii: "#c53632",
    leaf: "#3c7434",
    leaf2: "#2a5428",
    trunk: "#6a4328",
  },
  endless: {
    skyTop: "#4a2458",
    skyHorizon: "#ff9a72",
    fog: "#e8a088",
    fogDensity: 0.02,
    sun: "#ffb088",
    sunIntensity: 2.55,
    sunPos: [-18, 12, 6],
    hemiSky: "#ffc2a8",
    hemiGround: "#a86848",
    grass: "#d48458",
    stone: "#e8cbb4",
    stone2: "#c8a48c",
    water: "#d25a68",
    ring: "#ffd0a4",
    gold: "#ffe08a",
    wood: "#b87448",
    torii: "#8a3038",
    leaf: "#3a6440",
    leaf2: "#274830",
    trunk: "#5c3a28",
  },
  training: {
    skyTop: "#6aa4e0",
    skyHorizon: "#e7f3ff",
    fog: "#d5e6ea",
    fogDensity: 0.014,
    sun: "#fff6e4",
    sunIntensity: 2.45,
    sunPos: [14, 26, 12],
    hemiSky: "#e7f3ff",
    hemiGround: "#c5d6b0",
    grass: "#8ec46a",
    stone: "#efe4d2",
    stone2: "#d9cbb6",
    water: "#7eb8d0",
    ring: "#8fd8ea",
    gold: "#e7d7a4",
    wood: "#c4a078",
    torii: "#d7a898",
    leaf: "#6eae62",
    leaf2: "#4e8a48",
    trunk: "#a07a58",
  },
};

export interface Arena {
  group: THREE.Group;
  skyMat: THREE.ShaderMaterial;
  fog: THREE.FogExp2;
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  mats: {
    grass: THREE.MeshStandardMaterial;
    stone: THREE.MeshStandardMaterial;
    stone2: THREE.MeshStandardMaterial;
    water: THREE.MeshStandardMaterial;
    wood: THREE.MeshStandardMaterial;
    torii: THREE.MeshStandardMaterial;
    leaf: THREE.MeshStandardMaterial;
    leaf2: THREE.MeshStandardMaterial;
    trunk: THREE.MeshStandardMaterial;
    ring: THREE.MeshBasicMaterial;
    gold: THREE.MeshBasicMaterial;
    dojo: THREE.MeshStandardMaterial;
  };
  dojo: THREE.Object3D;
}

function paint(mats: Arena["mats"], p: Palette) {
  mats.grass.color.set(p.grass);
  mats.stone.color.set(p.stone);
  mats.stone2.color.set(p.stone2);
  mats.water.color.set(p.water);
  mats.water.emissive.set(p.water);
  mats.wood.color.set(p.wood);
  mats.torii.color.set(p.torii);
  mats.leaf.color.set(p.leaf);
  mats.leaf2.color.set(p.leaf2);
  mats.trunk.color.set(p.trunk);
  mats.ring.color.set(p.ring);
  mats.gold.color.set(p.gold);
  mats.dojo.color.set(p.wood);
}

function tierGeo() {
  return new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.02, 0),
      new THREE.Vector2(1.06, 0.12),
      new THREE.Vector2(0.8, 0.46),
      new THREE.Vector2(0.38, 0.86),
      new THREE.Vector2(0.02, 1.22),
    ],
    8,
  );
}

function addBridge(group: THREE.Group, wood: THREE.Material) {
  const z0 = -22.2;
  const span = 12.2;
  const yArch = (t: number) => Math.sin(t * Math.PI) * 5.35;
  const yDeck = (t: number) => Math.sin(t * Math.PI) * 0.85 + 0.45;
  const curve = (side: number, lift: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      pts.push(new THREE.Vector3(side * 1.85, yArch(t) * lift + 0.35, z0 + span * t));
    }
    return new THREE.CatmullRomCurve3(pts);
  };
  for (const side of [-1, 1]) {
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve(side, 1), 28, 0.085, 5, false), wood));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve(side, 0.22), 20, 0.05, 4, false), wood));
  }
  const plankGeo = new THREE.BoxGeometry(3.5, 0.08, 0.72);
  const railGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 4);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const z = z0 + span * t;
    const y = yDeck(t);
    const plank = new THREE.Mesh(plankGeo, wood);
    plank.position.set(0, y, z);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
    const yTop = yArch(t) + 0.35;
    for (const side of [-1, 1]) {
      const h = Math.max(0.3, yTop - y);
      const v = new THREE.Mesh(railGeo, wood);
      v.scale.y = h;
      v.position.set(side * 1.85, y + h * 0.5, z);
      group.add(v);
    }
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.7, 4), wood);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, yTop, z);
    group.add(cross);
    if (i < 16) {
      const zMid = z + (span / 16) * 0.5;
      const yMid = (y + yTop) * 0.5;
      const diagLen = Math.min(2.6, Math.hypot(span / 16, Math.max(0.4, yTop - y)) * 0.72);
      for (const side of [-1, 1]) {
        const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, diagLen, 4), wood);
        brace.rotation.x = i % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
        brace.position.set(side * 1.85, yMid, zMid);
        group.add(brace);
      }
    }
  }
}

function cabin(wood: THREE.Material, roofMat: THREE.Material, x: number, z: number, rot: number) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.05, 2.5), wood);
  wall.position.y = 1.05;
  wall.castShadow = true;
  wall.receiveShadow = true;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.85, 0);
  roofShape.lineTo(0, 1.05);
  roofShape.lineTo(1.85, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 3.1, bevelEnabled: false }), roofMat);
  roof.rotation.y = Math.PI / 2;
  roof.position.set(1.55, 2.05, 0);
  roof.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.15, 0.08), roofMat);
  door.position.set(0, 0.62, -1.28);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), wood);
  post.position.set(1.15, 1.7, -1.5);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    new THREE.MeshBasicMaterial({ color: "#ffd27a", toneMapped: false }),
  );
  lantern.position.set(1.15, 1.15, -1.5);
  g.add(wall, roof, door, post, lantern);
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  return g;
}

export function createArena(): Arena {
  const p0 = PALETTES.duel;
  const group = new THREE.Group();
  const mats = {
    grass: textured("grass", p0.grass, 10, 0.96),
    stone: textured("stone", p0.stone, 3.2, 0.88),
    stone2: textured("rock", p0.stone2, 2.2, 0.9),
    water: pbr(p0.water, 0.18, 0.08, p0.water, 0.25),
    wood: textured("wood", p0.wood, 1.4, 0.78),
    torii: pbr(p0.torii, 0.55, 0.08),
    leaf: pbr(p0.leaf, 0.9, 0.0),
    leaf2: pbr(p0.leaf2, 0.9, 0.0),
    trunk: textured("bark", p0.trunk, 1, 0.92),
    ring: basic(p0.ring),
    gold: basic(p0.gold),
    dojo: textured("wood", p0.wood, 2, 0.8),
  };
  mats.water.transparent = true;
  mats.water.opacity = 0.92;

  const grass = new THREE.Mesh(new THREE.CircleGeometry(86, 48), mats.grass);
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  group.add(grass);

  const plaza = new THREE.Mesh(new THREE.CircleGeometry(11.4, 48), mats.stone);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.025;
  plaza.receiveShadow = true;
  group.add(plaza);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(11.35, 0.16, 6, 48), mats.stone2);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.05;
  group.add(lip);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(8.15, 0.045, 8, 64), mats.ring);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.055;
  group.add(ring);

  // Shimmering river ribbon flowing visibly beneath the truss bridge
  const riverBank = new THREE.Mesh(new THREE.PlaneGeometry(130, 9.8), mats.stone2);
  riverBank.rotation.x = -Math.PI / 2;
  riverBank.position.set(0, 0.008, -16.8);
  riverBank.receiveShadow = true;
  group.add(riverBank);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(130, 7.6), mats.water);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.015, -16.8);
  group.add(water);

  const shimmerMat = basic("#9ee8ff", 0.34);
  for (let i = 0; i < 9; i++) {
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(5.5 + (i % 3) * 2.8, 0.22), shimmerMat);
    streak.rotation.x = -Math.PI / 2;
    streak.position.set(-28 + i * 7.2, 0.02, -15.4 - (i % 3) * 1.35);
    group.add(streak);
  }

  const bankGeo = new THREE.SphereGeometry(1, 10, 8);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const rock = new THREE.Mesh(bankGeo, mats.stone2);
      rock.scale.set(1.8 + (i % 3) * 0.45, 0.55, 1.35);
      rock.position.set(side * (7.2 + i * 6.2), 0.05, -12.6 - (i % 2) * 1.1);
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
    }
  }

  addBridge(group, mats.wood);

  const hillGeo = new THREE.SphereGeometry(1, 12, 8);
  const hills: [number, number, number, number, number][] = [
    [-28, 1.2, -34, 16, 5.5],
    [-8, 1.6, -40, 22, 7],
    [14, 1.1, -38, 18, 6],
    [32, 0.8, -32, 14, 4.5],
    [-40, 0.4, -18, 12, 3.5],
    [40, 0.5, -14, 11, 3.2],
  ];
  for (const [x, y, z, sx, sy] of hills) {
    const h = new THREE.Mesh(hillGeo, mats.grass);
    h.scale.set(sx, sy, sx * 0.72);
    h.position.set(x, y, z);
    h.receiveShadow = true;
    group.add(h);
  }

  // Layered misty blue-violet mountain ridge peaks rising behind the green valley hills
  const mountGeo = new THREE.ConeGeometry(1, 1, 5);
  const mounts: [number, number, number, number, number][] = [
    [-64, 26, -74, 30, 0.4],
    [-38, 32, -78, 34, 0.9],
    [-14, 38, -84, 40, 0.2],
    [12, 34, -80, 36, 1.1],
    [36, 29, -76, 32, 0.6],
    [62, 25, -72, 28, 0.3],
    // Secondary softer mid-distance ridges
    [-48, 20, -64, 24, 1.4],
    [-22, 22, -66, 26, 0.7],
    [4, 24, -68, 28, 0.1],
    [28, 21, -64, 24, 1.2],
  ];
  const mountMat = pbr("#6073a6", 0.98, 0);
  const mountMat2 = pbr("#4a5c8f", 0.98, 0);
  mounts.forEach(([x, h, z, s, rot], i) => {
    const m = new THREE.Mesh(mountGeo, i % 2 ? mountMat2 : mountMat);
    m.scale.set(s, h, s * 0.78);
    m.position.set(x, h * 0.42, z);
    m.rotation.y = rot;
    group.add(m);
  });

  const trees = pineSpots();
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.32, 1.5, 6);
  const puff = tierGeo();
  const trunk = new THREE.InstancedMesh(trunkGeo, mats.trunk, trees.length);
  const tiers = [0, 1, 2, 3].map((i) => new THREE.InstancedMesh(puff, i % 2 ? mats.leaf2 : mats.leaf, trees.length));
  const dummy = new THREE.Object3D();
  trees.forEach((t, n) => {
    dummy.position.set(t.x, 0.72 * t.s, t.z);
    dummy.scale.set(t.w, t.s, t.w);
    dummy.rotation.set(0, t.r, 0);
    dummy.updateMatrix();
    trunk.setMatrixAt(n, dummy.matrix);
    const lifts = [1.02, 1.62, 2.18, 2.7];
    const scales = [1.12, 0.9, 0.7, 0.48];
    tiers.forEach((mesh, i) => {
      dummy.position.set(t.x, lifts[i] * t.s, t.z);
      dummy.scale.set(t.w * scales[i], t.s * scales[i], t.w * scales[i]);
      dummy.rotation.set(0, t.r + i * 0.7, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
    });
  });
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk, ...tiers);

  const tuft = new THREE.ConeGeometry(0.08, 0.42, 4);
  const tufts = new THREE.InstancedMesh(tuft, mats.leaf, 70);
  let ti = 0;
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2;
    const r = 12.2 + (i % 6) * 0.85;
    dummy.position.set(Math.sin(a) * r, 0.18, Math.cos(a) * r);
    dummy.scale.setScalar(0.7 + (i % 4) * 0.2);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    tufts.setMatrixAt(ti++, dummy.matrix);
  }
  group.add(tufts);

  const gate = new THREE.Group();
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.1, 6), mats.torii);
    pillar.position.set(side * 2.15, 1.55, -10.6);
    pillar.castShadow = true;
    gate.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.28, 0.36), mats.torii);
  beam.position.set(0, 3.15, -10.6);
  beam.castShadow = true;
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.16, 0.26), mats.torii);
  beam2.position.set(0, 2.6, -10.6);
  gate.add(beam, beam2);
  group.add(gate);

  group.add(cabin(mats.wood, mats.torii, -15.5, 3.4, 0.4));
  group.add(cabin(mats.wood, mats.torii, 16.2, -4.2, -0.6));

  const logGeo = new THREE.CylinderGeometry(0.22, 0.24, 1.8, 7);
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(logGeo, mats.trunk);
    log.rotation.z = Math.PI / 2;
    log.position.set(12.4, 0.26 + i * 0.32, 6.4);
    log.castShadow = true;
    group.add(log);
  }

  const lampCore = basic("#ffd27a");
  for (const side of [-1, 1]) {
    for (const z of [-6.2, 2.4, 7.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 6), mats.wood);
      post.position.set(side * 10.6, 0.68, z);
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 5), mats.torii);
      cap.position.set(side * 10.6, 1.42, z);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), lampCore);
      glow.position.set(side * 10.6, 1.18, z);
      group.add(post, cap, glow);
    }
  }

  const dojo = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.08, 24), mats.dojo);
  dojo.position.y = 0.06;
  dojo.visible = false;
  dojo.receiveShadow = true;
  group.add(dojo);

  const skyGeo = new THREE.SphereGeometry(180, 32, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(p0.skyTop) },
      horizon: { value: new THREE.Color(p0.skyHorizon) },
      sunDir: { value: new THREE.Vector3(...p0.sunPos).normalize() },
      sunColor: { value: new THREE.Color(p0.sun) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPos;
      uniform vec3 top;
      uniform vec3 horizon;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p);
        vec2 f = fract(p);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      float fbm(vec2 p){
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }
      void main() {
        vec3 dir = normalize(vPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizon, top, smoothstep(0.0, 0.72, pow(h, 0.65)));
        vec3 sunN = normalize(sunDir);
        float sun = pow(max(dot(dir, sunN), 0.0), 90.0);
        float glow = pow(max(dot(dir, sunN), 0.0), 6.0);
        col += sunColor * sun * 1.15;
        col = mix(col, sunColor, glow * 0.28 * (1.0 - h));
        vec2 uv = dir.xz / max(dir.y + 0.12, 0.08);
        float clouds = fbm(uv * 0.85);
        float puff = smoothstep(0.48, 0.78, clouds);
        puff *= smoothstep(0.02, 0.28, dir.y);
        vec3 cloudCol = mix(vec3(0.62, 0.7, 0.84), vec3(1.0, 0.93, 0.84), glow);
        col = mix(col, cloudCol, puff * 0.82);
        float haze = pow(1.0 - max(dir.y, 0.0), 1.8);
        col = mix(col, horizon, haze * 0.55);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  group.add(sky);

  const fog = new THREE.FogExp2(p0.fog, p0.fogDensity);
  const hemi = new THREE.HemisphereLight(p0.hemiSky, p0.hemiGround, 0.95);
  const sun = new THREE.DirectionalLight(p0.sun, p0.sunIntensity);
  sun.position.set(...p0.sunPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 80;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -28;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  const fill = new THREE.DirectionalLight("#b9d4ff", 0.72);
  fill.position.set(12, 8, -10);
  const rim = new THREE.DirectionalLight("#d7ecff", 0.45);
  rim.position.set(6, 7, -16);
  group.add(rim);

  return { group, skyMat, fog, hemi, sun, fill, mats, dojo };
}

function seeded(i: number) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function pineSpots() {
  const out: { x: number; z: number; s: number; w: number; r: number }[] = [];
  // Organic forest ring around the plaza & riverbanks
  for (let i = 0; i < 46; i++) {
    const jitterA = (seeded(i * 3 + 1) - 0.5) * 0.14;
    const a = (i / 46) * Math.PI * 2 + jitterA;
    const rad = 14.5 + seeded(i * 3 + 2) * 9.5;
    const x = Math.sin(a) * rad;
    const z = Math.cos(a) * rad * 0.94 - 1.4;
    // Keep bridge corridor and river channel clear
    if (Math.abs(x) < 4.4 && z < -8.5 && z > -24.5) continue;
    if (z < -12.6 && z > -21.0) continue;
    if (Math.hypot(x, z) < 12.6) continue;
    const s = 0.72 + seeded(i * 3 + 3) * 0.72;
    const w = s * (0.85 + seeded(i * 3 + 4) * 0.28);
    out.push({ x, z, s, w, r: seeded(i * 3 + 5) * Math.PI * 2 });
  }
  // Natural clustered valley forest across the far riverbank & hillsides
  for (let i = 0; i < 34; i++) {
    const idx = i + 100;
    const x = -42 + (i / 33) * 84 + (seeded(idx * 2) - 0.5) * 3.8;
    const z = -23.5 - seeded(idx * 2 + 1) * 18.5;
    // Leave a slight scenic window right behind the bridge arch
    if (Math.abs(x) < 3.6 && z > -28) continue;
    const s = 0.85 + seeded(idx * 2 + 2) * 0.78;
    const w = s * (0.86 + seeded(idx * 2 + 3) * 0.26);
    out.push({ x, z, s, w, r: seeded(idx * 2 + 4) * Math.PI * 2 });
  }
  return out;
}

const _c1 = new THREE.Color();
const _c2 = new THREE.Color();

function lerpColor(out: THREE.Color, a: string, b: string, t: number) {
  _c1.set(a);
  _c2.set(b);
  return out.copy(_c1).lerp(_c2, t);
}

export function blendPalette(arena: Arena, from: Palette, to: Palette, t: number) {
  const mats = arena.mats;
  const pairs: [THREE.Material, string, string][] = [
    [mats.grass, from.grass, to.grass],
    [mats.stone, from.stone, to.stone],
    [mats.stone2, from.stone2, to.stone2],
    [mats.water, from.water, to.water],
    [mats.wood, from.wood, to.wood],
    [mats.torii, from.torii, to.torii],
    [mats.leaf, from.leaf, to.leaf],
    [mats.leaf2, from.leaf2, to.leaf2],
    [mats.trunk, from.trunk, to.trunk],
    [mats.ring, from.ring, to.ring],
    [mats.gold, from.gold, to.gold],
    [mats.dojo, from.wood, to.wood],
  ];
  for (const [mat, a, b] of pairs) {
    const colored = mat as THREE.MeshStandardMaterial;
    lerpColor(colored.color, a, b, t);
  }
  lerpColor(mats.water.emissive, from.water, to.water, t);
  const u = arena.skyMat.uniforms;
  lerpColor(u.top.value as THREE.Color, from.skyTop, to.skyTop, t);
  lerpColor(u.horizon.value as THREE.Color, from.skyHorizon, to.skyHorizon, t);
  lerpColor(u.sunColor.value as THREE.Color, from.sun, to.sun, t);
  const dir = u.sunDir.value as THREE.Vector3;
  dir
    .set(
      from.sunPos[0] + (to.sunPos[0] - from.sunPos[0]) * t,
      from.sunPos[1] + (to.sunPos[1] - from.sunPos[1]) * t,
      from.sunPos[2] + (to.sunPos[2] - from.sunPos[2]) * t,
    )
    .normalize();
  arena.fog.color.set(lerpColor(new THREE.Color(), from.fog, to.fog, t));
  arena.fog.density = from.fogDensity + (to.fogDensity - from.fogDensity) * t;
  arena.hemi.color.set(lerpColor(new THREE.Color(), from.hemiSky, to.hemiSky, t));
  arena.hemi.groundColor.set(lerpColor(new THREE.Color(), from.hemiGround, to.hemiGround, t));
  arena.sun.color.set(lerpColor(new THREE.Color(), from.sun, to.sun, t));
  arena.sun.intensity = from.sunIntensity + (to.sunIntensity - from.sunIntensity) * t;
  arena.sun.position.set(
    from.sunPos[0] + (to.sunPos[0] - from.sunPos[0]) * t,
    from.sunPos[1] + (to.sunPos[1] - from.sunPos[1]) * t,
    from.sunPos[2] + (to.sunPos[2] - from.sunPos[2]) * t,
  );
}

export const ARENA_R = 9.15;
