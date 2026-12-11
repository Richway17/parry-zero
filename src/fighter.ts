import * as THREE from 'three';

export type Dir = 'H' | 'L' | 'R';
export interface Style { armor: number; suit: number; trim: number; accent: number; head: 'helmet' | 'kasa' | 'hood' | 'horns' | 'mirror' | 'crown'; bulk: number; scarf: number; metal?: number; weapon?: 'katana' | 'long' | 'dual' | 'odachi' | 'rapier' | 'twin'; h?: number; w?: number; hover?: number; extra?: 'ribbons' | 'cloak' | 'vents' | 'halo'; trail?: number }
export const RIM = { value: new THREE.Color(0xffb45a) };
export const RIMI = { value: 1.0 };
export function rimify(m: THREE.MeshStandardMaterial) { m.onBeforeCompile = sh => { sh.uniforms.uRim = RIM; sh.uniforms.uRimI = RIMI;
  sh.fragmentShader = 'uniform vec3 uRim; uniform float uRimI;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimF = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.2); totalEmissiveRadiance += uRim * rimF * 1.05 * uRimI;'); }; m.customProgramCacheKey = () => 'rim'; return m; }
export interface Pose { hand: THREE.Vector3; dir: THREE.Vector3; crouch: number; lean: number; twist: number; }
export const mkPose = (hx: number, hy: number, hz: number, dx: number, dy: number, dz: number, crouch = 0, lean = 0, twist = 0): Pose =>
  ({ hand: new THREE.Vector3(hx, hy, hz), dir: new THREE.Vector3(dx, dy, dz).normalize(), crouch, lean, twist });
export function copyPose(a: Pose, b: Pose) { a.hand.copy(b.hand); a.dir.copy(b.dir); a.crouch = b.crouch; a.lean = b.lean; a.twist = b.twist; }

const Y = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4();
const GEO: Record<string, THREE.BufferGeometry> = {};
const geo = (k: string, f: () => THREE.BufferGeometry) => GEO[k] || (GEO[k] = f());

function bladeGeo() { const g = new THREE.BoxGeometry(0.014, 0.98, 0.036, 1, 16, 1); g.translate(0, 0.49, 0); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const t = y / 0.98; p.setZ(i, p.getZ(i) * (1 - Math.pow(t, 6) * 0.9) + t * t * 0.07); if (t > 0.97) p.setZ(i, p.getZ(i) + 0.012); }
  g.computeVertexNormals(); return g; }
function edgeGeo() { const g = new THREE.BoxGeometry(0.006, 0.96, 0.007, 1, 16, 1); g.translate(0, 0.48, 0.019); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 0.98; p.setZ(i, p.getZ(i) * (1 - Math.pow(t, 6) * 0.95) + t * t * 0.07); } return g; }
function torsoGeo(b: number) { const pts = [[0.0, -0.02], [0.13, 0.0], [0.12, 0.12], [0.15, 0.26], [0.19, 0.38], [0.2, 0.46], [0.15, 0.52], [0.06, 0.56], [0, 0.56]].map(([x, y]) => new THREE.Vector2(x * b, y));
  const g = new THREE.LatheGeometry(pts, 20); g.scale(1, 1, 0.72); return g; }
function plateGeo(r: number, h: number, arc: number) { const g = new THREE.CylinderGeometry(r, r * 1.06, h, 7, 1, true, -arc / 2, arc); return g; }

export class Fighter {
  root = new THREE.Group(); chest = new THREE.Group(); head = new THREE.Group(); sword = new THREE.Group();
  upperR: THREE.Mesh; foreR: THREE.Mesh; upperL: THREE.Mesh; foreL: THREE.Mesh; thighR: THREE.Mesh; shinR: THREE.Mesh; thighL: THREE.Mesh; shinL: THREE.Mesh;
  footR: THREE.Mesh; footL: THREE.Mesh; handR: THREE.Mesh; handL: THREE.Mesh; hakR: THREE.Mesh; hakL: THREE.Mesh; crownRing: THREE.Mesh | null = null;
  P: Pose = mkPose(0, 1.1, 0.36, 0, 0.8, 0.6); T: Pose = mkPose(0, 1.1, 0.36, 0, 0.8, 0.6); rate = 14;
  mats: THREE.Material[] = []; accentMat: THREE.MeshStandardMaterial | null = null; edgeMat: THREE.MeshBasicMaterial; visorMat: THREE.MeshBasicMaterial;
  mirror: number; bulk: number; ghost: boolean; breath = Math.random() * 6;
  tip = new THREE.Vector3(); base = new THREE.Vector3(); tipL = new THREE.Vector3(0, 1.06, 0.07); baseL = new THREE.Vector3(0, 0.12, 0); weapon: string; sword2: THREE.Group | null = null; halo: THREE.Group | null = null; haloMat: THREE.MeshBasicMaterial | null = null; haloBoost = 0; hover = 0; hoverRing: THREE.Mesh | null = null; scarf: Scarf[] = []; trail: Trail | null = null; style: Style;
  constructor(scene: THREE.Scene, style: Style, mirror: number, ghostMat?: THREE.Material) {
    this.style = style; this.weapon = style.weapon || 'katana'; this.hover = style.hover || 0; this.mirror = mirror; this.bulk = style.bulk; this.ghost = !!ghostMat; const b = style.bulk;
    const std = (c: number, r: number, m: number, e = 0, ei = 0) => { const mm = ghostMat || new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e, emissiveIntensity: ei }); if (!ghostMat) { this.mats.push(mm); rimify(mm as THREE.MeshStandardMaterial); } return mm; };
    const armor = std(style.armor, 0.36, style.metal ?? 0.45), suit = std(style.suit, 0.55, 0.3), trim = std(style.trim, 0.28, 0.85);
    const gold = std(0xc9a24a, 0.3, 0.9), porcelain = std(0xf1f3f6, 0.22, 0.1), hat = std(0x2b3342, 0.6, 0.25), goldDark = std(0x8a6d2a, 0.3, 0.9);
    const molten = std(0x3a0e04, 0.5, 0.3, 0xff5a1a, 1.6);
    if (!ghostMat) for (const m of [armor, porcelain, hat, suit]) (m as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    this.edgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(style.accent).multiplyScalar(2.2) }); this.visorMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(style.accent).multiplyScalar(2.6) });
    const edgeM = ghostMat || this.edgeMat, visorM = ghostMat || this.visorMat;
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = this.root) => { const x = new THREE.Mesh(g, m); x.castShadow = !ghostMat; parent.add(x); return x; };
    const cap = (r: number, l: number) => geo('cap' + r + l, () => new THREE.CapsuleGeometry(r, l, 4, 8));
    const ringG = (k: string, r: number, t: number, seg = 14) => geo(k, () => { const g = new THREE.TorusGeometry(r, t, 5, seg); g.rotateX(Math.PI / 2); return g; });
    const arcG = (k: string, r: number, t: number, arc: number, off = 0) => geo(k, () => { const g = new THREE.TorusGeometry(r, t, 4, 14, arc); g.rotateZ(Math.PI / 2 - arc / 2 + off); g.rotateX(Math.PI / 2); return g; });
    scene.add(this.root); this.root.scale.set(style.w ?? 1, style.h ?? 1, style.w ?? 1); this.root.add(this.chest); this.chest.rotation.order = 'YXZ';
    const hd = style.head;
    // ---- torso: do (chest plates), obi, sode ----
    mesh(geo('torso' + b, () => torsoGeo(b)), suit, this.chest);
    const pel = mesh(geo('pel' + b, () => new THREE.SphereGeometry(0.15 * b, 10, 8)), suit, this.chest); pel.scale.set(1, 0.7, 0.8);
    for (let k = 0; k < 3; k++) { const pl = mesh(geo('pl' + k + b, () => plateGeo((0.178 - k * 0.012) * b, 0.078, 2.7)), k === 1 ? trim : armor, this.chest); pl.position.y = 0.43 - k * 0.078; pl.scale.z = 0.78; }
    const bk = mesh(geo('bkpl' + b, () => plateGeo(0.17 * b, 0.3, 2.0)), armor, this.chest); bk.position.y = 0.34; bk.rotation.y = Math.PI; bk.scale.z = 0.78;
    const belt = mesh(ringG('belt' + b, 0.135 * b, 0.034, 16), trim, this.chest); belt.position.y = 0.08; belt.scale.z = 0.75;
    const core = mesh(geo('core', () => new THREE.BoxGeometry(0.05, 0.05, 0.02)), visorM, this.chest); core.position.set(0, 0.08, 0.108 * b); core.rotation.z = Math.PI / 4;
    const spine = mesh(geo('spine', () => new THREE.BoxGeometry(0.014, 0.3, 0.008)), edgeM, this.chest); spine.position.set(0, 0.3, -0.112 * b); spine.rotation.x = -0.1;
    for (const sx of [-1, 1]) { const S = new THREE.Group(); S.position.set(sx * 0.245 * b, 0.52, 0); S.rotation.z = -sx * 0.5; S.scale.setScalar(hd === 'horns' ? 1.35 : 1); this.chest.add(S);
      const cap0 = mesh(geo('sodecap', () => new THREE.CylinderGeometry(0.06, 0.12, 0.05, 6)), trim, S); cap0.position.y = 0.0;
      for (let k = 0; k < 4; k++) { const pl = mesh(geo('lam' + k, () => new THREE.BoxGeometry(0.2 + k * 0.026, 0.042, 0.19 + k * 0.018)), k % 2 ? trim : armor, S); pl.position.set(sx * 0.018 * k, -0.04 - k * 0.046, 0); pl.rotation.set(0.05 * k, 0, -sx * 0.1 * k); }
      if (hd === 'horns') for (let k = 0; k < 3; k++) { const sp = mesh(geo('spike', () => new THREE.ConeGeometry(0.026, 0.16, 4)), trim, S); sp.position.set(sx * (0.02 + k * 0.03), 0.06, -0.07 + k * 0.07); sp.rotation.z = -sx * 0.7; }
      if (hd === 'hood') { const w = mesh(ringG('wrap', 0.085, 0.022, 10), std(0x4c3f6e, 0.7, 0.2), this.chest); w.position.set(sx * 0.245 * b, 0.45, 0); w.scale.set(1.2, 1.6, 1.2); } }
    if (hd === 'mirror') { const mt = mesh(geo('mantle', () => new THREE.CylinderGeometry(0.22, 0.14, 0.16, 8, 1, true)), porcelain, this.chest); mt.position.y = 0.6; mesh(ringG('mrim', 0.22, 0.012, 16), gold, this.chest).position.y = 0.68; }
    // kusazuri tassets
    for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; const pv = new THREE.Group(); pv.position.set(Math.sin(an) * 0.155 * b, 0.0, Math.cos(an) * 0.125 * b); pv.rotation.y = an; this.chest.add(pv);
      const tl = new THREE.Group(); tl.rotation.x = -0.28; pv.add(tl); const t = mesh(geo('tasset' + b, () => new THREE.BoxGeometry(0.095 * b, 0.22, 0.014)), i % 2 ? suit : armor, tl); t.position.y = -0.11;
      if (i % 2 === 0) { const e = mesh(geo('tedge', () => new THREE.BoxGeometry(0.095 * b, 0.014, 0.018)), trim, tl); e.position.y = -0.22; } }
    // neck & head
    mesh(geo('neck', () => new THREE.CylinderGeometry(0.045, 0.055, 0.1, 8)), suit, this.chest).position.y = 0.6;
    this.chest.add(this.head); this.head.position.y = 0.72;
    const skull = mesh(geo('skull', () => new THREE.SphereGeometry(0.105, 14, 10)), suit, this.head); skull.scale.set(0.95, 1.08, 1.02);
    const menpoM = hd === 'horns' ? molten : hd === 'kasa' || hd === 'hood' ? suit : armor;
    const menpo = mesh(geo('menpo', () => new THREE.SphereGeometry(0.113, 7, 4, Math.PI / 2 - 1.15, 2.3, 1.5, 0.95)), menpoM, this.head); menpo.scale.set(0.97, 1.05, 1.03);
    const slit = (k: string, r: number, arc: number, off: number, y: number, m: THREE.Material = visorM) => { const v = mesh(arcG(k, r, 0.0065, arc, off), m, this.head); v.position.y = y; return v; };
    const shik = (r0: number, r1: number, m: THREE.Material) => { const s = mesh(geo('shik' + r0, () => new THREE.CylinderGeometry(r0, r1, 0.1, 8, 1, true)), m, this.head); s.position.set(0, -0.04, -0.025); };
    if (hd === 'helmet') { const h = mesh(geo('helmp', () => new THREE.SphereGeometry(0.119, 8, 6, 0, Math.PI * 2, 0, 1.62)), armor, this.head); h.position.y = 0.012; shik(0.125, 0.185, armor);
      const fin = mesh(geo('finp', () => new THREE.BoxGeometry(0.016, 0.075, 0.2)), trim, this.head); fin.position.set(0, 0.125, -0.01); fin.rotation.x = -0.15;
      const br = mesh(geo('brow', () => new THREE.BoxGeometry(0.2, 0.02, 0.05)), trim, this.head); br.position.set(0, 0.06, 0.1); br.rotation.x = 0.35; slit('vp', 0.124, 1.5, 0, 0.022); }
    if (hd === 'kasa') { const k = mesh(geo('kasa', () => new THREE.ConeGeometry(0.4, 0.15, 18, 1, true)), hat, this.head); k.position.y = 0.145;
      const k2 = mesh(geo('kasa2', () => new THREE.ConeGeometry(0.3, 0.12, 14, 1, true)), trim, this.head); k2.position.y = 0.16; k2.scale.setScalar(0.96);
      mesh(ringG('kr', 0.397, 0.01, 24), trim, this.head).position.y = 0.072;
      for (const sx of [-1, 1]) { const c = mesh(geo('cord', () => new THREE.BoxGeometry(0.006, 0.2, 0.006)), trim, this.head); c.position.set(sx * 0.1, -0.02, 0.06); c.rotation.set(0.1, 0, sx * 0.25); }
      slit('vk', 0.113, 1.45, 0, 0.022); }
    if (hd === 'hood') { const c = mesh(geo('cowl', () => new THREE.SphereGeometry(0.128, 6, 5, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, 2.0)), suit, this.head); c.scale.set(1, 1.05, 1.05);
      const tl = mesh(geo('cowlt', () => new THREE.ConeGeometry(0.075, 0.34, 5)), suit, this.head); tl.position.set(0, 0.04, -0.2); tl.rotation.x = -1.25;
      slit('vh1', 0.113, 0.55, 0.38, 0.024); slit('vh2', 0.113, 0.55, -0.38, 0.024); }
    if (hd === 'horns') { const h = mesh(geo('kabuto', () => new THREE.SphereGeometry(0.124, 8, 6, 0, Math.PI * 2, 0, 1.7)), armor, this.head); h.position.y = 0.012; shik(0.13, 0.21, armor);
      for (const sx of [-1, 1]) { const hn = mesh(geo('horn', () => { const g = new THREE.ConeGeometry(0.034, 0.34, 6); g.translate(0, 0.17, 0); return g; }), trim, this.head); hn.position.set(sx * 0.1, 0.08, 0.02); hn.rotation.set(-0.35, 0, -sx * 0.75); }
      const cr = mesh(geo('crestA', () => new THREE.BoxGeometry(0.014, 0.17, 0.07)), edgeM, this.head); cr.position.set(0, 0.17, 0.07); cr.rotation.x = 0.2; slit('va', 0.124, 1.5, 0, 0.03); }
    if (hd === 'mirror') { const cap2 = mesh(geo('mcap', () => new THREE.SphereGeometry(0.12, 8, 5, 0, Math.PI * 2, 0, 1.25)), armor, this.head); cap2.position.y = 0.012;
      const mk = mesh(geo('kitsune', () => new THREE.SphereGeometry(0.118, 8, 6, Math.PI / 2 - 0.95, 1.9, 0.3, 1.95)), porcelain, this.head); mk.scale.set(1, 1.04, 1.04);
      for (const sx of [-1, 1]) { const ear = mesh(geo('ear', () => new THREE.ConeGeometry(0.042, 0.16, 4)), porcelain, this.head); ear.position.set(sx * 0.075, 0.15, 0.0); ear.rotation.z = -sx * 0.28; }
      mesh(ringG('gband', 0.116, 0.009, 14), gold, this.head).position.y = 0.075; slit('vs1', 0.121, 0.42, 0.42, 0.022, gold); slit('vs2', 0.121, 0.42, -0.42, 0.022, gold); }
    if (hd === 'crown') { const h = mesh(geo('kabuto2', () => new THREE.SphereGeometry(0.124, 8, 6, 0, Math.PI * 2, 0, 1.7)), goldDark, this.head); h.position.y = 0.012; shik(0.13, 0.2, goldDark);
      const mae = mesh(geo('maedate', () => { const g = new THREE.TorusGeometry(0.17, 0.016, 5, 20, Math.PI * 1.1); g.rotateZ(-Math.PI / 2 - Math.PI * 0.55); return g; }), gold, this.head); mae.position.set(0, 0.22, 0.09); mae.rotation.x = -0.25;
      const orb = mesh(geo('orb', () => new THREE.SphereGeometry(0.03, 8, 6)), edgeM, this.head); orb.position.set(0, 0.19, 0.1);
      slit('vz', 0.124, 1.5, 0, 0.026);
      if (!ghostMat) { const rm = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }); this.mats.push(rm);
        this.crownRing = mesh(geo('crown', () => { const g = new THREE.TorusGeometry(0.2, 0.008, 4, 40); g.rotateX(Math.PI / 2); return g; }), rm, this.head); this.crownRing.position.y = 0.4; } }
    // ---- limbs ----
    const sleeve = (parent: THREE.Mesh, big: number) => { const s = mesh(geo('sleeve' + big, () => new THREE.CylinderGeometry(0.115 * big, 0.062, 0.3, 8)), suit, parent); s.position.y = 0.04; };
    this.upperR = mesh(cap(0.05 * b, 0.22), suit); this.upperL = mesh(cap(0.05 * b, 0.22), suit); sleeve(this.upperR, b); sleeve(this.upperL, b);
    this.foreR = mesh(cap(0.048 * b, 0.2), armor); this.foreL = mesh(cap(0.048 * b, 0.2), armor);
    for (const fo of [this.foreR, this.foreL]) { const r = mesh(ringG('cuff', 0.06, 0.012, 10), trim, fo); r.position.y = 0.07; }
    this.handR = mesh(geo('hand', () => new THREE.SphereGeometry(0.045, 8, 6)), suit); this.handL = mesh(geo('hand', () => new THREE.SphereGeometry(0.045, 8, 6)), suit);
    this.thighR = mesh(cap(0.065 * b, 0.32), suit); this.thighL = mesh(cap(0.065 * b, 0.32), suit);
    this.shinR = mesh(cap(0.056 * b, 0.34), armor); this.shinL = mesh(cap(0.056 * b, 0.34), armor);
    for (const sh of [this.shinR, this.shinL]) { const r = mesh(ringG('shr', 0.07, 0.012, 10), trim, sh); r.position.y = -0.12; const r2 = mesh(ringG('shr', 0.07, 0.012, 10), trim, sh); r2.position.y = 0.1; }
    this.footR = mesh(geo('foot', () => { const g = new THREE.BoxGeometry(0.1, 0.06, 0.24); g.translate(0, 0, 0.04); return g; }), suit); this.footL = mesh(geo('foot', () => new THREE.BoxGeometry(0.1, 0.06, 0.24)), suit);
    const hk = () => { const h = mesh(geo('hak' + b, () => new THREE.CylinderGeometry(0.17 * b, 0.1 * b, 1, 8, 1)), suit); const hem = mesh(geo('hakhem' + b, () => { const g = new THREE.TorusGeometry(0.17 * b, 0.014, 4, 8); g.rotateX(Math.PI / 2); return g; }), trim, h); hem.position.y = 0.5; return h; };
    this.hakR = hk(); this.hakL = hk();
    // sword
    this.root.add(this.sword);
    const wp = this.weapon; const steel = ghostMat || std(0xc9d2dc, 0.12, 1.0);
    const ebG = () => geo('eblade', () => { const g = new THREE.BoxGeometry(0.018, 0.62, 0.05); g.translate(0, -0.36, 0); return g; });
    const hiltG = geo('hilt', () => { const g = new THREE.CylinderGeometry(0.017, 0.019, 0.27, 8); g.translate(0, -0.075, 0); return g; });
    if (wp === 'dual') {
      mesh(ebG(), visorM, this.sword); mesh(geo('hilts', () => new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8)), trim, this.sword);
      this.sword2 = new THREE.Group(); this.root.add(this.sword2); mesh(ebG(), visorM, this.sword2); mesh(geo('hilts', () => new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8)), trim, this.sword2);
      this.tipL.set(0, -0.66, 0); this.baseL.set(0, -0.08, 0);
    } else {
      const sc = wp === 'odachi' ? [2.1, 1.45, 1.7] : wp === 'rapier' ? [0.5, 1.12, 0.42] : wp === 'long' ? [1, 1.16, 1] : [1, 1, 1];
      const BG = new THREE.Group(); BG.scale.set(sc[0], sc[1], sc[2]); this.sword.add(BG);
      mesh(geo('blade', bladeGeo), steel, BG).position.y = 0.08 / sc[1];
      mesh(geo('edge', edgeGeo), edgeM, BG).position.y = 0.09 / sc[1];
      if (wp === 'twin') { const e2 = mesh(geo('edge', edgeGeo), edgeM, BG); e2.position.y = 0.09; e2.scale.z = -0.6; }
      const tsuba = mesh(geo('tsuba', () => new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10)), wp === 'rapier' ? gold : trim, this.sword); tsuba.position.y = 0.065; if (wp === 'odachi') tsuba.scale.setScalar(1.6);
      const hl = mesh(hiltG, suit, this.sword); if (wp === 'odachi') hl.scale.set(1.4, 1.6, 1.4);
      this.tipL.set(0, 0.08 + 1.0 * sc[1], 0.07 * sc[1]); this.baseL.set(0, 0.08 + 0.3 * sc[1], 0);
    }
    if (style.extra === 'vents' && !ghostMat) { const vm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a1a).multiplyScalar(2.2) }); this.mats.push(vm);
      for (let k = 0; k < 3; k++) { const v = mesh(geo('vent', () => new THREE.BoxGeometry(0.15, 0.016, 0.012)), vm, this.chest); v.position.set(0, 0.45 - k * 0.05, 0.152 * b); v.rotation.x = -0.15; } }
    if (style.extra === 'halo' && !ghostMat) { this.haloMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x38bdf8).multiplyScalar(1.8), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }); this.mats.push(this.haloMat);
      this.halo = new THREE.Group(); this.halo.position.set(0, 0.62, -0.3); this.chest.add(this.halo);
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; const hb = mesh(geo('haloblade', () => { const g = new THREE.BoxGeometry(0.03, 0.46, 0.008); g.translate(0, 0.23, 0); return g; }), this.haloMat, this.halo); hb.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0); hb.rotation.z = a - Math.PI / 2; hb.castShadow = false; } }
    if (!ghostMat) { this.scarf.push(new Scarf(scene, style.scarf, -0.05, 0.6, -0.12, 0.042, 0.12), new Scarf(scene, style.scarf, 0.05, 0.6, -0.12, 0.042, 0.12));
      if (style.extra === 'ribbons') this.scarf.push(new Scarf(scene, 0xcdeeff, -0.22, 0.46, -0.08, 0.02, 0.5, 12), new Scarf(scene, 0xcdeeff, 0.22, 0.46, -0.08, 0.02, 0.5, 12));
      if (style.extra === 'cloak') for (let k = 0; k < 5; k++) this.scarf.push(new Scarf(scene, 0x221a33, -0.16 + k * 0.08, 0.56, -0.13, 0.05, 0.08, 10 - (k % 2) * 2));
      this.trail = new Trail(scene, style.trail ?? style.accent); }
    if (this.hover && !ghostMat) { const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe6a8).multiplyScalar(2), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); this.mats.push(rm);
      this.hoverRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 48), rm); this.hoverRing.rotation.x = -Math.PI / 2; this.root.add(this.hoverRing);
      const r2 = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.6, 48), rm); r2.rotation.x = -Math.PI / 2; this.hoverRing.add(r2); r2.rotation.x = 0; }
  }
  dispose(scene: THREE.Scene) { scene.remove(this.root); this.mats.forEach(m => m.dispose()); this.edgeMat.dispose(); this.visorMat.dispose(); this.scarf.forEach(s => s.dispose(scene)); this.trail?.dispose(scene); }
  side(d: Dir) { return d === 'L' ? this.mirror : -this.mirror; }
  update(dt: number) {
    const k = 1 - Math.exp(-this.rate * dt); const P = this.P, T = this.T;
    P.hand.lerp(T.hand, k); P.dir.lerp(T.dir, k).normalize(); P.crouch += (T.crouch - P.crouch) * k; P.lean += (T.lean - P.lean) * k; P.twist += (T.twist - P.twist) * k;
    this.breath += dt; if (this.crownRing) this.crownRing.rotation.y += dt * 1.6; if (this.halo) { this.halo.rotation.z += dt * (0.5 + 3.5 * this.haloBoost); this.haloMat!.opacity = 0.45 + 0.55 * this.haloBoost; } if (this.hover) { this.root.position.y = this.hover + Math.sin(this.breath * 1.7) * 0.035; if (this.hoverRing) { this.hoverRing.position.y = (0.03 - this.root.position.y) / this.root.scale.y; this.hoverRing.rotation.z += dt * 1.2; } } this.apply();
    this.root.updateMatrixWorld(true); this.updateTip();
    if (!this.ghost) { for (const s of this.scarf) s.update(dt, this); this.trail!.update(this.tip, this.base, dt); }
  }
  apply() {
    const P = this.P, b = this.bulk; const br = Math.sin(this.breath * 2.1) * 0.008;
    const hipY = 0.98 - P.crouch * 0.55 + br;
    this.chest.position.set(0, hipY, -P.crouch * 0.08); this.chest.rotation.set(P.lean + 0.06, P.twist, 0); this.chest.updateMatrix();
    this.head.rotation.set(-P.lean * 0.6, -P.twist * 0.5, 0);
    // arms (2-bone IK) — right hand grips at tsuba, left at pommel
    const H = P.hand, D = P.dir;
    if (this.weapon === 'dual') _d.set(-H.x * 0.85, H.y - 0.06, H.z - 0.04); else if (this.weapon === 'rapier') _d.set(this.mirror * 0.2, 0.98, -0.16); else _d.copy(H).addScaledVector(D, -0.15);
    this.arm(this.mirror * -0.235 * b, H, this.upperR, this.foreR, this.handR, -1);
    this.arm(this.mirror * 0.235 * b, _d, this.upperL, this.foreL, this.handL, 1);
    // sword basis
    _a.set(0, 0, 1); if (Math.abs(D.z) > 0.9) _a.set(0, 1, 0); _b.crossVectors(D, _a).normalize(); _c.crossVectors(_b, D).normalize();
    _m.makeBasis(_b, D, _c); this.sword.quaternion.setFromRotationMatrix(_m); this.sword.position.copy(H);
    if (this.sword2) { this.sword2.position.copy(_d); this.sword2.quaternion.copy(this.sword.quaternion); this.sword2.rotateZ(0.5 * this.mirror); }
    // legs
    const st = 0.24 + P.crouch * 0.12;
    this.leg(0.11 * b * this.mirror, this.mirror * 0.15, 0.32 * 1, hipY, this.thighL, this.shinL, this.footL, st, this.hakL);
    this.leg(-0.11 * b * this.mirror, -this.mirror * 0.17, -0.3, hipY, this.thighR, this.shinR, this.footR, st, this.hakR);
  }
  private arm(sx: number, H: THREE.Vector3, up: THREE.Mesh, fo: THREE.Mesh, hand: THREE.Mesh, poleSide: number) {
    const S = _a.set(sx, 0.5, 0).applyMatrix4(this.chest.matrix);
    const E = this.ik(S, H, 0.3, 0.29, _c.set(sx * 2.2, -1, -0.6));
    this.limb(up, S, E); this.limb(fo, E, H); hand.position.copy(H);
  }
  private leg(hx: number, fx: number, fz: number, hipY: number, th: THREE.Mesh, sh: THREE.Mesh, ft: THREE.Mesh, st: number, hkm: THREE.Mesh) {
    const Hp = _a.set(hx, hipY - 0.05, -this.P.crouch * 0.08); const F = _b.set(fx * (1 + st), 0.07, fz * (1 + st * 0.6));
    const K = this.ik(Hp, F, 0.47, 0.47, _c.set(hx * 0.5, 0, 1)); this.limb(th, Hp, K); this.limb(sh, K, F); const M = this._m2.subVectors(F, K).multiplyScalar(0.42).add(K); this.limb(hkm, Hp, M); hkm.scale.y = Hp.distanceTo(M); ft.position.copy(F); ft.position.y = 0.03; ft.rotation.y = fx * 0.6;
  }
  private _e = new THREE.Vector3(); private _t = new THREE.Vector3(); private _p = new THREE.Vector3();
  private ik(S: THREE.Vector3, H: THREE.Vector3, a: number, b: number, pole: THREE.Vector3) {
    const dir = this._t.subVectors(H, S); let d = dir.length(); dir.divideScalar(d || 1); d = Math.min(Math.max(d, 0.05), (a + b) * 0.999);
    const x = (a * a - b * b + d * d) / (2 * d); const h = Math.sqrt(Math.max(0, a * a - x * x));
    const pd = this._p.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    return this._e.copy(S).addScaledVector(dir, x).addScaledVector(pd, h);
  }
  private _l = new THREE.Vector3(); private _m2 = new THREE.Vector3();
  private limb(m: THREE.Mesh, A: THREE.Vector3, B: THREE.Vector3) { m.position.addVectors(A, B).multiplyScalar(0.5); this._l.subVectors(B, A).normalize(); m.quaternion.setFromUnitVectors(Y, this._l); }
  updateTip() { this.base.copy(this.baseL).applyMatrix4(this.sword.matrixWorld); this.tip.copy(this.tipL).applyMatrix4(this.sword.matrixWorld); }
}

// ---- verlet scarf ribbon ----
class Scarf {
  n = 9; pts: THREE.Vector3[] = []; prev: THREE.Vector3[] = []; mesh: THREE.Mesh; pos: Float32Array; side = 0; inited = false; ax: number; ay: number; az: number; wd: number; wind: number;
  constructor(scene: THREE.Scene, color: number, ax: number, ay: number, az: number, wd: number, emi: number, n = 9) {
    this.ax = ax; this.ay = ay; this.az = az; this.wd = wd; this.n = n; this.wind = emi >= 0.9 ? 0.12 : 1; for (let i = 0; i < this.n; i++) { this.pts.push(new THREE.Vector3()); this.prev.push(new THREE.Vector3()); }
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.n * 2 * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const idx: number[] = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide, emissive: color, emissiveIntensity: emi })); rimify(this.mesh.material as THREE.MeshStandardMaterial); this.mesh.frustumCulled = false; this.mesh.castShadow = true; scene.add(this.mesh);
  }
  dispose(scene: THREE.Scene) { scene.remove(this.mesh); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
  private _v = new THREE.Vector3(); private _r = new THREE.Vector3();
  update(dt: number, f: Fighter) {
    const anchor = this._v.set(this.ax * f.mirror, this.ay, this.az).applyMatrix4(f.chest.matrixWorld);
    if (!this.inited) { this.pts.forEach((p, i) => { p.copy(anchor); p.y -= i * 0.07; }); this.prev.forEach((p, i) => p.copy(this.pts[i])); this.inited = true; }
    const h = Math.min(dt, 1 / 30); const t = performance.now() * 0.001;
    this.pts[0].copy(anchor); this.prev[0].copy(anchor);
    const back = this._r.set(0, 0, -1).applyQuaternion(f.root.quaternion);
    for (let i = 1; i < this.n; i++) { const p = this.pts[i], q = this.prev[i]; const vx = (p.x - q.x) * 0.96, vy = (p.y - q.y) * 0.96, vz = (p.z - q.z) * 0.96; q.copy(p);
      p.x += vx + (back.x * 11 + Math.sin(t * 2.6 + i * 0.7) * 2 * this.wind - 0.6 * this.wind) * h * h; p.y += vy - 7 * h * h; p.z += vz + (back.z * 11 + Math.cos(t * 2.1 + i * 0.6) * 3 * (0.4 + 0.6 * this.wind)) * h * h; }
    const L = 0.085; for (let it = 0; it < 3; it++) for (let i = 1; i < this.n; i++) { const a = this.pts[i - 1], b = this.pts[i]; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; const k = (d - L) / d;
      if (i === 1) { b.x -= dx * k; b.y -= dy * k; b.z -= dz * k; } else { a.x += dx * k * 0.5; a.y += dy * k * 0.5; a.z += dz * k * 0.5; b.x -= dx * k * 0.5; b.y -= dy * k * 0.5; b.z -= dz * k * 0.5; } if (b.y < 0.03) b.y = 0.03; }
    const right = this._r.set(1, 0, 0).applyQuaternion(f.root.quaternion);
    for (let i = 0; i < this.n; i++) { const w = this.wd * (1 - i / this.n * 0.6); const p = this.pts[i]; const o = i * 6;
      this.pos[o] = p.x - right.x * w; this.pos[o + 1] = p.y; this.pos[o + 2] = p.z - right.z * w; this.pos[o + 3] = p.x + right.x * w; this.pos[o + 4] = p.y; this.pos[o + 5] = p.z + right.z * w; }
    const g = this.mesh.geometry; (g.attributes.position as THREE.BufferAttribute).needsUpdate = true; g.computeVertexNormals();
  }
}

// ---- blade ribbon trail ----
class Trail {
  n = 22; pos: Float32Array; alpha: Float32Array; mesh: THREE.Mesh; mat: THREE.ShaderMaterial; last = new THREE.Vector3(); energy = 0; inited = false;
  constructor(scene: THREE.Scene, color: number) {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.n * 6); this.alpha = new Float32Array(this.n * 2);
    for (let i = 0; i < this.n; i++) { this.alpha[i * 2] = this.alpha[i * 2 + 1] = 1 - i / (this.n - 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(this.alpha, 1));
    const idx: number[] = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(color) }, uE: { value: 0 } },
      vertexShader: `attribute float aA; varying float vA; varying float vS; void main(){ vA = aA; vS = mod(float(gl_VertexID),2.0); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `uniform vec3 uC; uniform float uE; varying float vA; varying float vS; void main(){ float a = pow(vA,2.2)*uE*(0.18+0.82*vS)*1.15; gl_FragColor = vec4(mix(uC*3.2, vec3(3.0), pow(vA,4.0)*vS*0.6), a); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; scene.add(this.mesh);
  }
  dispose(scene: THREE.Scene) { scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
  update(tip: THREE.Vector3, base: THREE.Vector3, dt: number) {
    if (!this.inited) { this.inited = true; this.reset(tip, base); }
    const sp = tip.distanceTo(this.last) / Math.max(dt, 1e-4); this.last.copy(tip);
    this.energy += ((sp > 4 ? 1 : 0) - this.energy) * (1 - Math.exp(-(sp > 4 ? 30 : 6) * dt)); this.mat.uniforms.uE.value = this.energy;
    this.pos.copyWithin(6, 0, (this.n - 1) * 6); const bx = base.x + (tip.x - base.x) * 0.56, by = base.y + (tip.y - base.y) * 0.56, bz = base.z + (tip.z - base.z) * 0.56; this.pos[0] = bx; this.pos[1] = by; this.pos[2] = bz; this.pos[3] = tip.x; this.pos[4] = tip.y; this.pos[5] = tip.z;
    (this.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
  reset(tip: THREE.Vector3, base: THREE.Vector3) { for (let i = 0; i < this.n; i++) { this.pos.set([base.x, base.y, base.z, tip.x, tip.y, tip.z], i * 6); } this.last.copy(tip); }
}
