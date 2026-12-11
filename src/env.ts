import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

type ThemeDef = { top: number; hor: number; sun: number; dir: [number, number, number]; r: number; ecl: number; fog: number; fogD: number; mnt: [number, number, number];
  floor: number; refl: number; hs: number; hg: number; hi: number; back: number; bi: number; ki: number; rim: number; ring: number; ringO: number; mist: number;
  glow: [number, number, number, number]; dark: [number, number, number, number] | null; rain: boolean; flash: number; rough: number; emi: number };
// glow/dark: [color, size, dir(+1 rise/-1 fall), speed]
export const THEMES: ThemeDef[] = [
  { top: 0x3a1828, hor: 0xff9a3c, sun: 0xffd27a, dir: [0.15, 0.085, -1], r: 0.12, ecl: 0, fog: 0xc8643a, fogD: 0.014, mnt: [0xc0623e, 0x6e2a2a, 0x2a1018], floor: 0, refl: 0x4a3426, hs: 0xffb070, hg: 0x2a1410, hi: 0.75, back: 0xffb060, bi: 3.4, ki: 0.32, rim: 0xffb45a, ring: 0xffd27a, ringO: 0.22, mist: 0xff8a40, glow: [0xffcf7a, 18, 1, 0.025], dark: [0x1a0f08, 30, -1, 0.06], rain: false, flash: 0xffe0b0, rough: 0.7, emi: 0 },
  { top: 0x1b1033, hor: 0x9d4edd, sun: 0xf8d2ff, dir: [-0.26, 0.13, -1], r: 0.08, ecl: 0, fog: 0x5a2d80, fogD: 0.013, mnt: [0x7a44aa, 0x3e2062, 0x1a0e2c], floor: 1, refl: 0x5a4a70, hs: 0xb08aff, hg: 0x1a1030, hi: 0.8, back: 0xe8b8ff, bi: 2.8, ki: 0.34, rim: 0xdca8ff, ring: 0xc084fc, ringO: 0.35, mist: 0xb06ae0, glow: [0xff9ed8, 30, -1, 0.035], dark: null, rain: false, flash: 0xe0c0ff, rough: 0.5, emi: 0 },
  { top: 0x1e090c, hor: 0xff3b1f, sun: 0xff8a40, dir: [0.1, 0.07, -1], r: 0.14, ecl: 0, fog: 0x6a1408, fogD: 0.016, mnt: [0x8e2616, 0x481008, 0x1a0505], floor: 2, refl: 0x40201a, hs: 0xff6a3a, hg: 0x2a0806, hi: 0.7, back: 0xff6a2a, bi: 3.2, ki: 0.3, rim: 0xff7a34, ring: 0xff6a2a, ringO: 0.3, mist: 0xff4020, glow: [0xffa040, 20, 1, 0.12], dark: [0x140606, 16, 1, 0.05], rain: false, flash: 0xffc090, rough: 0.6, emi: 2.2 },
  { top: 0x0e1424, hor: 0x8090ae, sun: 0xfff1cc, dir: [-0.2, 0.12, -1], r: 0.1, ecl: 0, fog: 0x4a5670, fogD: 0.012, mnt: [0x5e6a86, 0x343e58, 0x141a2a], floor: 3, refl: 0x6a7488, hs: 0xb8c4e0, hg: 0x14161c, hi: 0.7, back: 0xfff1d0, bi: 3.0, ki: 0.36, rim: 0xe8c47a, ring: 0xf5d78a, ringO: 0.4, mist: 0xe8eef8, glow: [0xfff1c2, 16, 1, 0.02], dark: null, rain: false, flash: 0xffffff, rough: 0.62, emi: 0.4 },
  { top: 0x04060c, hor: 0x1e3a5a, sun: 0x8af0ff, dir: [-0.05, 0.12, -1], r: 0.12, ecl: 1, fog: 0x0e1a2a, fogD: 0.013, mnt: [0x2e4664, 0x18263a, 0x090f1c], floor: 4, refl: 0x141c28, hs: 0x6aa8d8, hg: 0x05080c, hi: 0.7, back: 0x9feaff, bi: 2.8, ki: 0.3, rim: 0x7fe8ff, ring: 0x38bdf8, ringO: 0.4, mist: 0x3a7ab0, glow: [0x7fe8ff, 20, 1, 0.06], dark: null, rain: true, flash: 0xa8f4ff, rough: 0.7, emi: 2.0 },
];

function motesMat(glow: boolean) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uCol: { value: new THREE.Color() }, uSize: { value: 20 }, uDir: { value: 1 }, uSpeed: { value: 0.05 }, uGlow: { value: glow ? 1 : 0 } },
    vertexShader: `uniform float uTime, uSize, uDir, uSpeed; varying float vA; varying float vR;
      void main(){ float f = fract(position.z + uTime*uSpeed); if (uDir < 0.0) f = 1.0 - f;
        vec3 p = vec3((position.x-0.5)*20.0 + sin(uTime*0.8+position.z*40.0)*0.9 + (uDir<0.0 ? (1.0-f)*3.0 : 0.0), f*9.0, (position.y-0.5)*16.0-3.0 + cos(uTime*0.6+position.x*30.0)*0.7);
        vA = sin(f*3.1416); vR = uTime*(1.0+position.x*3.0) + position.y*20.0; vec4 mv = viewMatrix*vec4(p,1.0); gl_PointSize = uSize/-mv.z * 1.6; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uGlow; varying float vA; varying float vR;
      void main(){ vec2 c = gl_PointCoord-0.5; float s = sin(vR), co = cos(vR); c = vec2(c.x*co - c.y*s, c.x*s + c.y*co);
        if (uGlow > 0.5) { float d = length(c*vec2(1.0,1.6)); gl_FragColor = vec4(uCol*1.8, vA*smoothstep(0.5,0.05,d)); }
        else { float d = length(c*vec2(1.0,2.4)); gl_FragColor = vec4(uCol, vA*0.95*smoothstep(0.5,0.38,d)); } }` });
}

export class Arena {
  group = new THREE.Group();
  ringMat: THREE.MeshBasicMaterial; rimLight: THREE.SpotLight; moon: THREE.DirectionalLight; key: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight; lanternLights: THREE.PointLight[] = []; skyMat: THREE.ShaderMaterial;
  rain: THREE.Mesh; rainMat: THREE.ShaderMaterial; splashMat: THREE.ShaderMaterial; splash: THREE.Mesh;
  crimsonRing: THREE.Mesh; lightning = 0; ringBase = 0.3; theme = 0; scene: THREE.Scene;
  sets: THREE.Group[] = []; mntMats: THREE.MeshBasicMaterial[] = []; mistMats: THREE.MeshBasicMaterial[] = [];
  floorMat: THREE.MeshStandardMaterial; floorTex: THREE.Texture[] = []; floorEmi: THREE.Texture[] = []; refl: any;
  glowMat: THREE.ShaderMaterial; darkMat: THREE.ShaderMaterial; darkPts: THREE.Points; anim: ((t: number) => void)[] = [];
  constructor(scene: THREE.Scene, w: number, h: number) {
    const G = this.group; scene.add(G); this.scene = scene;
    // gradient sky + giant backlit sun / moon / eclipse
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uFlash: { value: 0 }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3(0, 0.1, -1) }, uR: { value: 0.1 }, uEcl: { value: 0 }, uFC: { value: new THREE.Color() } },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 vP; uniform float uFlash, uR, uEcl; uniform vec3 uTop, uHor, uSun, uDir, uFC;
      void main(){ float y = vP.y; vec3 c = mix(uHor, uTop, smoothstep(-0.03, 0.62, y));
        c += uHor*0.55*exp(-abs(y-0.01)*14.0); c = mix(c, uHor*0.35, smoothstep(0.0,-0.25,y));
        vec3 sd = normalize(uDir); float ang = acos(clamp(dot(vP, sd), -1.0, 1.0));
        float disc = 1.0 - smoothstep(uR-0.003, uR, ang);
        vec3 sun = uSun*disc*1.9;
        if (uEcl > 0.5) { float core = 1.0 - smoothstep(uR*0.9-0.003, uR*0.9, ang); float ring = exp(-max(ang-uR*0.9,0.0)*55.0);
          sun = uSun*ring*2.6 + vec3(1.0,0.82,0.45)*exp(-max(ang-uR*0.9,0.0)*16.0)*0.6; c = mix(c + sun, vec3(0.0), core); }
        else c += sun;
        c += uSun*(exp(-ang*7.0)*0.5 + exp(-ang*2.2)*0.16);
        c += uFC*uFlash*(0.35+0.65*smoothstep(-0.1,0.6,y));
        gl_FragColor = vec4(c,1.0); }` });
    G.add(new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), this.skyMat));
    // layered mountain / pagoda silhouettes (3 rings, atmospheric)
    const mkRing = (R: number, base: number, amp: number, seed: number, pag: boolean) => {
      const segs = 360; const pos: number[] = []; const idx: number[] = [];
      for (let i = 0; i <= segs; i++) { const a = i / segs * Math.PI * 2; const x = Math.cos(a) * R, z = Math.sin(a) * R;
        let hh = base + amp * (0.55 * Math.sin(a * 3 + seed) + 0.3 * Math.sin(a * 7.3 + seed * 2) + 0.15 * Math.sin(a * 17 + seed * 3) + 0.08 * Math.sin(a * 41 + seed));
        if (pag) { const k = (i * 7 + seed * 13) % 53; if (k < 3) hh += amp * 0.9 * (1 - k / 3); }
        pos.push(x, -40, z, x, hh, z); if (i < segs) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const mat = new THREE.MeshBasicMaterial({ color: 0x222222, side: THREE.DoubleSide, fog: false }); this.mntMats.push(mat); G.add(new THREE.Mesh(g, mat));
    };
    mkRing(170, 10, 12, 1.3, false); mkRing(110, 5, 7, 4.1, true); mkRing(62, 1.2, 3.2, 2.2, true);
    // mist bands
    const mistTex = canvasTex(256, 64, g => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); });
    [[-6, 0.3, 56], [-2, 0.22, 95], [4, 0.16, 150]].forEach(([y, o, R]) => {
      const mat = new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: o, side: THREE.BackSide, depthWrite: false, fog: false }); this.mistMats.push(mat);
      const mm = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 18, 48, 1, true), mat); mm.position.y = y; G.add(mm); });

    // platform
    const stone = new THREE.MeshStandardMaterial({ color: 0x0c0d11, roughness: 0.55, metalness: 0.3 });
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 1.2, 64), stone); plat.position.y = -0.61; plat.receiveShadow = true; G.add(plat);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.09, 8, 96), new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.35, metalness: 0.6 })); lip.rotation.x = Math.PI / 2; lip.position.y = 0.02; G.add(lip);
    this.refl = new Reflector(new THREE.CircleGeometry(7.2, 64), { textureWidth: Math.floor(w * 0.5), textureHeight: Math.floor(h * 0.5), color: 0x6c7280, clipBias: 0.003 });
    this.refl.rotation.x = -Math.PI / 2; G.add(this.refl);
    this.buildFloors();
    this.floorMat = new THREE.MeshStandardMaterial({ map: this.floorTex[0], emissiveMap: this.floorEmi[0], emissive: 0xffffff, transparent: true, roughness: 0.5, metalness: 0.15, depthWrite: false });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.2, 64), this.floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.004; floor.receiveShadow = true; G.add(floor);
    // glowing geometric ring markings
    const ringTex = canvasTex(1024, 1024, g => { g.translate(512, 512); g.strokeStyle = '#fff'; g.lineCap = 'round';
      const arc = (r: number, w: number, a0 = 0, a1 = Math.PI * 2) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a0, a1); g.stroke(); };
      arc(470, 4); arc(452, 1.5); arc(300, 3);
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 3; arc(220, 7, a - 0.5, a + 0.5); }
      for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; g.lineWidth = k % 6 === 0 ? 4 : 2; g.beginPath(); g.moveTo(Math.cos(a) * 455, Math.sin(a) * 455); g.lineTo(Math.cos(a) * (k % 6 === 0 ? 410 : 435), Math.sin(a) * (k % 6 === 0 ? 410 : 435)); g.stroke(); }
      g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(Math.cos(a) * 300, Math.sin(a) * 300); } g.stroke();
    }, true);
    this.ringMat = new THREE.MeshBasicMaterial({ map: ringTex, color: 0x38bdf8, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
    const rings = new THREE.Mesh(new THREE.CircleGeometry(7.0, 64), this.ringMat); rings.rotation.x = -Math.PI / 2; rings.position.y = 0.008; G.add(rings);
    // crimson telegraph ring
    this.crimsonRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.35, 64), new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.crimsonRing.rotation.x = -Math.PI / 2; this.crimsonRing.position.y = 0.02; G.add(this.crimsonRing);
    // lights: strong backlight from the sun, low front fill => bold silhouettes
    this.hemi = new THREE.HemisphereLight(0x46557a, 0x07080c, 0.8); scene.add(this.hemi);
    this.moon = new THREE.DirectionalLight(0xb4c4ff, 3); this.moon.castShadow = true;
    const sc = this.moon.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 40; this.moon.shadow.mapSize.set(1024, 1024); this.moon.shadow.bias = -0.0005; this.moon.shadow.normalBias = 0.02;
    scene.add(this.moon);
    this.key = new THREE.DirectionalLight(0xffffff, 0.35); this.key.position.set(6, 5, 8); scene.add(this.key);
    this.rimLight = new THREE.SpotLight(0x38bdf8, 22, 16, 0.6, 0.7, 1.4); this.rimLight.position.set(0, 6, -7); this.rimLight.target.position.set(0, 1, -1); scene.add(this.rimLight, this.rimLight.target);
    this.buildSets();
    // rain (GPU animated streaks)
    const RN = 7000; const rg = new THREE.InstancedBufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); rg.setIndex([0, 1, 2, 0, 2, 3]);
    const seeds = new Float32Array(RN * 3); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random(); rg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3)); rg.instanceCount = 4200;
    this.rainMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
      vertexShader: `attribute vec3 aSeed; uniform float uTime; varying float vA;
        void main(){ float sp = 15.0; vec3 bmin = vec3(-11.0,-0.5,-12.0), bs = vec3(22.0,13.0,19.0);
          float f = fract(aSeed.z - uTime*sp/bs.y); vec3 p = bmin + vec3(aSeed.x*bs.x, f*bs.y, aSeed.y*bs.z); p.x += f*1.2;
          vec3 dir = normalize(vec3(-0.09,-1.0,0.0)); vec3 tc = normalize(cameraPosition-p); vec3 side = normalize(cross(dir,tc));
          vec3 wp = p + side*position.x*0.013 - dir*position.y*0.42; vA = position.y*(0.35+0.65*aSeed.x)*smoothstep(0.0,0.06,f);
          gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.0);} `,
      fragmentShader: `varying float vA; uniform float uFlash; void main(){ gl_FragColor = vec4(vec3(0.55,0.65,0.85)*(0.32+uFlash), vA*0.55); }` });
    this.rain = new THREE.Mesh(rg, this.rainMat); this.rain.frustumCulled = false; this.rain.renderOrder = 5; G.add(this.rain);
    // splash ripples
    const SN = 260; const sg = new THREE.InstancedBufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); sg.setIndex([0, 2, 1, 0, 3, 2]);
    const ss = new Float32Array(SN * 3); for (let i = 0; i < ss.length; i++) ss[i] = Math.random(); sg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(ss, 3)); sg.instanceCount = SN;
    this.splashMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 } },
      vertexShader: `attribute vec3 aSeed; uniform float uTime; varying vec2 vUv; varying float vF;
        float h(float n){ return fract(sin(n)*43758.5453); }
        void main(){ float t = uTime/0.7 + aSeed.z; float c = floor(t); vF = fract(t);
          float r = sqrt(h(c*7.1+aSeed.x*91.0))*6.6; float a = h(c*3.3+aSeed.y*57.0)*6.2832; vec3 p = vec3(cos(a)*r, 0.015, sin(a)*r);
          float s = mix(0.02,0.16,vF); vUv = position.xz; gl_Position = projectionMatrix*viewMatrix*vec4(p+position*s,1.0);} `,
      fragmentShader: `varying vec2 vUv; varying float vF; void main(){ float d = length(vUv); float a = smoothstep(0.7,0.9,d)*(1.0-smoothstep(0.9,1.0,d))*pow(1.0-vF,2.0); gl_FragColor = vec4(vec3(0.6,0.75,1.0), a*0.6);} ` });
    const spl = new THREE.Mesh(sg, this.splashMat); spl.frustumCulled = false; G.add(spl);
    this.splash = spl;
    // particles
    const mkPts = (n: number, glow: boolean) => { const g = new THREE.BufferGeometry(); const a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const m = motesMat(glow); const p = new THREE.Points(g, m); p.frustumCulled = false; G.add(p); return [m, p] as const; };
    this.glowMat = mkPts(260, true)[0]; const d = mkPts(150, false); this.darkMat = d[0]; this.darkPts = d[1];
    this.setTheme(0, 0x38bdf8);
  }
  buildFloors() {
    const S = 1024; const blank = canvasTex(8, 8, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 8, 8); });
    const crack = (g: CanvasRenderingContext2D, col: string, n: number, wd: number) => { g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.lineCap = 'round';
      for (let i = 0; i < n; i++) { let x = rnd(0, S), y = rnd(0, S), a = rnd(0, 7); g.lineWidth = rnd(wd * 0.4, wd); g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 14; k++) { a += rnd(-0.7, 0.7); x += Math.cos(a) * rnd(14, 40); y += Math.sin(a) * rnd(14, 40); g.lineTo(x, y); } g.stroke(); } g.shadowBlur = 0; };
    // 0 wood bridge planks
    this.floorTex.push(canvasTex(S, S, g => { for (let y = 0; y < S; y += 64) { const l = rnd(0.75, 1.1); g.fillStyle = `rgba(${92 * l | 0},${58 * l | 0},${34 * l | 0},0.94)`; g.fillRect(0, y, S, 64);
        g.strokeStyle = 'rgba(30,16,8,0.35)'; g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { const yy = y + rnd(6, 58), ph = rnd(0, 6); g.beginPath(); for (let x = 0; x <= S; x += 16) g.lineTo(x, yy + Math.sin(x * 0.01 + ph) * 3); g.stroke(); }
        g.fillStyle = 'rgba(12,6,3,0.95)'; g.fillRect(0, y, S, 5); const off = rnd(0, 400); for (let x = off; x < S; x += 420) { g.fillRect(x, y, 4, 64); g.fillStyle = 'rgba(20,10,5,0.9)'; g.beginPath(); g.arc(x + 14, y + 32, 4, 0, 7); g.arc(x - 10, y + 32, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(12,6,3,0.95)'; } } }));
    this.floorEmi.push(blank);
    // 1 shrine stone tiles
    this.floorTex.push(canvasTex(S, S, g => { g.fillStyle = 'rgba(20,16,28,0.92)'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 128) for (let x = (y / 128) % 2 * 64; x < S + 64; x += 128) { const l = rnd(0.8, 1.2);
        g.fillStyle = `rgba(${62 * l | 0},${54 * l | 0},${76 * l | 0},0.9)`; g.fillRect(x - 64 + 4, y + 4, 120, 120); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 40; k++) g.fillRect(x - 60 + rnd(0, 112), y + rnd(6, 120), rnd(2, 6), rnd(2, 6)); } }));
    this.floorEmi.push(blank);
    // 2 volcanic obsidian with furnace cracks
    this.floorTex.push(canvasTex(S, S, g => { g.fillStyle = 'rgba(16,8,7,0.97)'; g.fillRect(0, 0, S, S); for (let i = 0; i < 260; i++) { const l = rnd(0.6, 1.4); g.fillStyle = `rgba(${30 * l | 0},${16 * l | 0},${14 * l | 0},0.8)`; g.beginPath(); const x = rnd(0, S), y = rnd(0, S); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; g.lineTo(x + Math.cos(a) * rnd(20, 60), y + Math.sin(a) * rnd(20, 60)); } g.fill(); } }));
    this.floorEmi.push(canvasTex(S, S, g => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(255,90,20,0.55)'; g.fillRect(380 + k * 70, 440, 34, 150); } crack(g, '#ff7a2a', 34, 6); crack(g, '#ffd080', 14, 2.5); }));
    // 3 mirror marble
    this.floorTex.push(canvasTex(S, S, g => { g.fillStyle = 'rgba(120,126,142,0.6)'; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(120,126,140,0.35)'; g.lineWidth = 2;
        for (let i = 0; i < 26; i++) { let x = rnd(0, S), y = rnd(0, S); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 10; k++) { x += rnd(-60, 60); y += rnd(10, 50); g.lineTo(x, y); } g.stroke(); }
        g.strokeStyle = 'rgba(214,176,90,0.9)'; g.lineWidth = 4; for (let p = 0; p <= S; p += 256) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); } }));
    this.floorEmi.push(canvasTex(S, S, g => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(255,214,130,0.8)'; g.lineWidth = 3; for (let p = 0; p <= S; p += 256) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); } }));
    // 4 shattered eclipse stone with cyan fractures
    this.floorTex.push(canvasTex(S, S, g => { g.fillStyle = 'rgba(14,18,26,0.94)'; g.fillRect(0, 0, S, S); for (let i = 0; i < 180; i++) { const l = rnd(0.6, 1.5); g.fillStyle = `rgba(${22 * l | 0},${28 * l | 0},${40 * l | 0},0.85)`; g.beginPath(); const x = rnd(0, S), y = rnd(0, S); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + rnd(0, 0.5); g.lineTo(x + Math.cos(a) * rnd(30, 80), y + Math.sin(a) * rnd(30, 80)); } g.fill(); } }));
    this.floorEmi.push(canvasTex(S, S, g => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); crack(g, '#38d8ff', 26, 4); crack(g, '#e8fbff', 10, 1.6); }));
  }
  buildSets() {
    const G = this.group; const S = () => { const s = new THREE.Group(); G.add(s); this.sets.push(s); return s; };
    const std = (c: number, o: any = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.1, ...o });
    const ang = () => { let a = 0; do { a = rnd(0, Math.PI * 2); } while (Math.sin(a) > 0.55); return a; }; // keep camera side open
    // ---- 0 KAZE: bamboo grove bridge, red paper lanterns
    { const s = S(); const N = 130; const bam = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7), std(0x13180c, { roughness: 0.6 }), N); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
      for (let i = 0; i < N; i++) { const a = ang(), r = rnd(10.5, 26), hh = rnd(10, 18); p.set(Math.cos(a) * r, hh / 2 - 0.5, Math.sin(a) * r); q.setFromEuler(new THREE.Euler(rnd(-0.06, 0.06), 0, rnd(-0.08, 0.08))); sc.set(rnd(0.07, 0.15), hh, rnd(0.07, 0.15)); m.compose(p, q, sc); bam.setMatrixAt(i, m); }
      s.add(bam);
      const leaf = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.22), std(0x0e1408, { side: THREE.DoubleSide }), 260);
      for (let i = 0; i < 260; i++) { const a = ang(), r = rnd(10.5, 22); p.set(Math.cos(a) * r, rnd(4, 12), Math.sin(a) * r); q.setFromEuler(new THREE.Euler(rnd(-1, 1), rnd(0, 6), rnd(-0.6, 0.6))); sc.set(rnd(0.6, 1.2), 1, 1); m.compose(p, q, sc); leaf.setMatrixAt(i, m); }
      s.add(leaf);
      const wood = std(0x1c120a), paper = new THREE.MeshStandardMaterial({ color: 0xff3a20, emissive: 0xff2a10, emissiveIntensity: 1.6, roughness: 0.6 });
      for (const [x, z] of [[-5.4, -3.6], [5.4, -3.6], [-6.4, 2.4], [6.4, 2.4]]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 0.14), wood); post.position.set(x, 1.6, z); post.castShadow = true; s.add(post);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), wood); arm.position.set(x - Math.sign(x) * 0.3, 3.1, z); s.add(arm);
        const pv = new THREE.Group(); pv.position.set(x - Math.sign(x) * 0.55, 3.06, z); s.add(pv); const lan = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), paper); lan.scale.set(1, 1.35, 1); lan.position.y = -0.42; pv.add(lan);
        const ph = rnd(0, 6); this.anim.push(t => { if (s.visible) pv.rotation.z = Math.sin(t * 1.3 + ph) * 0.12; }); }
      const pl = new THREE.PointLight(0xff6a30, 8, 9, 1.6); pl.position.set(0, 2.6, -3.6); s.add(pl); }
    // ---- 1 KAGE: torii shrine, violet stone lanterns, sakura
    { const s = S();
      const lstone = std(0x2a2634, { roughness: 0.85 }); const glow = new THREE.MeshBasicMaterial({ color: 0xe0a8ff });
      const mkLantern = (x: number, z: number, light: boolean) => { const L = new THREE.Group(); L.position.set(x, 0, z);
        const add = (geo: THREE.BufferGeometry, y: number, mat: THREE.Material = lstone) => { const mm = new THREE.Mesh(geo, mat); mm.position.y = y; mm.castShadow = true; L.add(mm); return mm; };
        add(new THREE.CylinderGeometry(0.42, 0.5, 0.18, 6), 0.09); add(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 8), 0.63); add(new THREE.CylinderGeometry(0.38, 0.3, 0.14, 6), 1.13); add(new THREE.BoxGeometry(0.42, 0.36, 0.42), 1.38, glow);
        add(new THREE.ConeGeometry(0.62, 0.34, 6), 1.73); add(new THREE.SphereGeometry(0.09, 10, 8), 1.94);
        if (light) { const pl = new THREE.PointLight(0xc080ff, 9, 9, 1.6); pl.position.y = 1.4; L.add(pl); this.lanternLights.push(pl); } s.add(L); };
      mkLantern(-4.6, -4.4, true); mkLantern(4.6, -4.4, true); mkLantern(-5.6, 3.2, false); mkLantern(5.6, 3.2, false);
      s.add(this.torii(std(0x7a0f1c, { roughness: 0.35, emissive: 0x220308 }), std(0x0a0b0e, { roughness: 0.4, metalness: 0.5 }), -6.8, 1));
      const bark = std(0x120a12), bloom = new THREE.MeshStandardMaterial({ color: 0xff9ad0, emissive: 0xc04a9a, emissiveIntensity: 0.55, roughness: 0.8 });
      for (const [x, z, k] of [[-9, -7, 1], [9.5, -8, 1.2], [-13, -2, 0.9], [13, -1, 1]]) { const tr = new THREE.Group(); tr.position.set(x, 0, z); tr.scale.setScalar(k); s.add(tr);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 4, 7), bark); trunk.position.y = 2; trunk.rotation.z = -Math.sign(x) * 0.2; tr.add(trunk);
        for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(0.9, 1.5), 1), bloom); b.position.set(rnd(-1.8, 1.8) - Math.sign(x) * 0.6, rnd(3.6, 5.4), rnd(-1.2, 1.2)); tr.add(b); } } }
    // ---- 2 AKAI: obsidian forge, iron pillars, chains, braziers
    { const s = S(); const iron = std(0x18120f, { metalness: 0.8, roughness: 0.45 }); const hot = new THREE.MeshBasicMaterial({ color: 0xff6a20 });
      const pts: THREE.Vector3[] = [];
      for (const [x, z] of [[-6, -5], [6, -5], [-8.5, 1], [8.5, 1], [-3, -9], [3, -9]]) { const pil = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10, 0.7), iron); pil.position.set(x, 5, z); pil.castShadow = true; s.add(pil);
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 9, 0.72), hot); seam.position.set(x, 4.5, z); s.add(seam); pts.push(new THREE.Vector3(x, 8.6, z)); }
      const link = new THREE.TorusGeometry(0.13, 0.035, 6, 10);
      for (const [a, b] of [[0, 1], [0, 4], [1, 5], [4, 5], [2, 0], [3, 1]]) { const A = pts[a], B = pts[b]; const n = Math.floor(A.distanceTo(B) / 0.22);
        const ch = new THREE.InstancedMesh(link, iron, n); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3();
        for (let i = 0; i < n; i++) { const f = i / (n - 1); p.lerpVectors(A, B, f); p.y -= Math.sin(f * Math.PI) * 1.6; q.setFromEuler(new THREE.Euler(i % 2 ? Math.PI / 2 : 0, Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2, 0)); m.compose(p, q, new THREE.Vector3(1, 1, 1)); ch.setMatrixAt(i, m); }
        s.add(ch); }
      for (const [x, z] of [[-4.8, -4.2], [4.8, -4.2]]) { const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.3, 0.5, 10, 1, true), iron); bowl.position.set(x, 1.3, z); s.add(bowl);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.1, 6), iron); leg.position.set(x, 0.55, z); s.add(leg);
        const coal = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), new THREE.MeshBasicMaterial({ color: 0xffa040 })); coal.rotation.x = -Math.PI / 2; coal.position.set(x, 1.45, z); s.add(coal);
        const pl = new THREE.PointLight(0xff5a1a, 10, 9, 1.5); pl.position.set(x, 2, z); s.add(pl); this.lanternLights.push(pl); } }
    // ---- 3 SHIRO: moonlit mirror temple, golden torii, floating talismans
    { const s = S(); const gold = std(0xd4a84a, { metalness: 0.9, roughness: 0.25, emissive: 0x3a2808 });
      s.add(this.torii(gold, std(0xe8e4dc, { roughness: 0.3, metalness: 0.4 }), -7.4, 1.15));
      const t2 = this.torii(gold, std(0xe8e4dc, { roughness: 0.3 }), -14, 1.5); s.add(t2);
      const tal = canvasTex(64, 160, g => { g.fillStyle = '#f6eed8'; g.fillRect(0, 0, 64, 160); g.fillStyle = '#b3121f'; g.fillRect(8, 10, 48, 6); g.fillRect(8, 144, 48, 6); g.fillRect(28, 26, 8, 108); g.fillRect(16, 60, 32, 6); g.fillRect(16, 96, 32, 6); });
      const tm = new THREE.MeshBasicMaterial({ map: tal, side: THREE.DoubleSide, color: 0xfff6e0 });
      for (let i = 0; i < 16; i++) { const a = ang(), r = rnd(3.4, 8); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.5), tm); const y0 = rnd(1.6, 4.6); pl.position.set(Math.cos(a) * r, y0, Math.sin(a) * r); pl.rotation.y = rnd(0, 6); s.add(pl);
        const ph = rnd(0, 6); this.anim.push(t => { if (!s.visible) return; pl.position.y = y0 + Math.sin(t * 0.9 + ph) * 0.18; pl.rotation.y += 0.004; pl.rotation.z = Math.sin(t * 1.4 + ph) * 0.15; }); }
      const pil = std(0xcfd4dc, { roughness: 0.25, metalness: 0.2 });
      for (const [x, z] of [[-6.2, -4], [6.2, -4], [-7.5, 1.5], [7.5, 1.5]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7, 14), pil); c.position.set(x, 3.5, z); c.castShadow = true; s.add(c); } }
    // ---- 4 ZERO: eclipse citadel, floating monoliths
    { const s = S(); const rock = std(0x0c1018, { roughness: 0.8, flatShading: true }); const edge = new THREE.MeshBasicMaterial({ color: 0x5fe0ff });
      for (let i = 0; i < 12; i++) { const a = ang(), r = rnd(10, 24); const hh = rnd(3, 9); const g = new THREE.Group(); const y0 = rnd(1, 9); g.position.set(Math.cos(a) * r, y0, Math.sin(a) * r); g.rotation.set(rnd(-0.2, 0.2), rnd(0, 6), rnd(-0.2, 0.2)); s.add(g);
        const mo = new THREE.Mesh(new THREE.BoxGeometry(rnd(1, 2.2), hh, rnd(1, 2)), rock); g.add(mo); const ln = new THREE.Mesh(new THREE.BoxGeometry(0.05, hh * 0.8, 0.05), edge); ln.position.set(0, 0, rnd(0.5, 1)); g.add(ln);
        const ph = rnd(0, 6); this.anim.push(t => { if (!s.visible) return; g.position.y = y0 + Math.sin(t * 0.5 + ph) * 0.4; g.rotation.y += 0.0015; }); }
      for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), r = rnd(7.6, 9.5); const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.15, 0.45)), rock); const y0 = rnd(-0.6, 1.2); sh.position.set(Math.cos(a) * r, y0, Math.sin(a) * r); s.add(sh);
        const ph = rnd(0, 6); this.anim.push(t => { if (!s.visible) return; sh.position.y = y0 + Math.sin(t * 0.8 + ph) * 0.25; sh.rotation.x += 0.004; }); } }
  }
  torii(lac: THREE.Material, blk: THREE.Material, z: number, k: number) {
    const T = new THREE.Group(); T.position.set(0, 0, z); T.scale.setScalar(k);
    for (const sx of [-2.6, 2.6]) { const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 5.4, 16), lac); pil.position.set(sx, 2.7, 0); pil.castShadow = true; T.add(pil);
      const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 16), blk); ft.position.set(sx, 0.2, 0); T.add(ft); }
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.26, 0.24), lac); nuki.position.y = 4.3; T.add(nuki);
    const kg = new THREE.BoxGeometry(7.6, 0.3, 0.5, 24, 1, 1); const pa = kg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i); pa.setY(i, pa.getY(i) + Math.pow(Math.abs(x) / 3.8, 2.4) * 0.45); }
    kg.computeVertexNormals(); const kas = new THREE.Mesh(kg, blk); kas.position.y = 5.35; T.add(kas);
    const kas2 = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.22, 0.4), lac); kas2.position.y = 5.08; T.add(kas2);
    return T;
  }
  setTheme(id: number, accent: number) {
    const T = THEMES[id]; this.theme = id; const u = this.skyMat.uniforms;
    u.uTop.value.setHex(T.top); u.uHor.value.setHex(T.hor); u.uSun.value.setHex(T.sun); u.uDir.value.set(...T.dir).normalize(); u.uR.value = T.r; u.uEcl.value = T.ecl; u.uFC.value.setHex(T.flash);
    this.scene.fog = new THREE.FogExp2(T.fog, T.fogD);
    this.mntMats.forEach((m, i) => m.color.setHex(T.mnt[i])); this.mistMats.forEach(m => m.color.setHex(T.mist));
    this.sets.forEach((s, i) => s.visible = i === id);
    this.floorMat.map = this.floorTex[T.floor]; this.floorMat.emissiveMap = this.floorEmi[T.floor]; this.floorMat.emissiveIntensity = T.emi; this.floorMat.emissive.setHex(T.emi ? 0xffffff : 0x000000);
    this.floorMat.roughness = T.rough; this.floorMat.needsUpdate = true;
    this.refl.material.uniforms.color.value.setHex(T.refl);
    this.hemi.color.setHex(T.hs); this.hemi.groundColor.setHex(T.hg); this.hemi.intensity = T.hi;
    this.moon.color.setHex(T.back); this.moon.intensity = T.bi; this.moon.position.set(T.dir[0] * 14, Math.max(4, T.dir[1] * 40), T.dir[2] * 14);
    this.key.intensity = T.ki; this.ringMat.color.setHex(T.ring); this.ringBase = T.ringO; this.ringMat.opacity = T.ringO;
    this.rimLight.color.setHex(T.rim);
    const gm = this.glowMat.uniforms; gm.uCol.value.setHex(T.glow[0]); gm.uSize.value = T.glow[1]; gm.uDir.value = T.glow[2]; gm.uSpeed.value = T.glow[3];
    this.darkPts.visible = !!T.dark; if (T.dark) { const dm = this.darkMat.uniforms; dm.uCol.value.setHex(T.dark[0]); dm.uSize.value = T.dark[1]; dm.uDir.value = T.dark[2]; dm.uSpeed.value = T.dark[3]; }
    this.rain.visible = this.splash.visible = T.rain; void accent;
  }
  rimColor() { return THEMES[this.theme].rim; }
  update(t: number, dt: number, storm: number) {
    this.rainMat.uniforms.uTime.value = t; this.splashMat.uniforms.uTime.value = t; this.glowMat.uniforms.uTime.value = t; this.darkMat.uniforms.uTime.value = t;
    const z = this.theme === 4; (this.rain.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.floor(3600 + storm * 3400);
    const st = z ? Math.max(storm, 0.55) : 0;
    if (st > 0.5 && Math.random() < dt * (0.18 + storm * 0.3)) this.lightning = 1;
    this.lightning = Math.max(0, this.lightning - dt * 2.8); const fl = this.lightning > 0.6 ? 1 : this.lightning > 0.3 ? 0.2 : this.lightning > 0.15 ? 0.7 : 0;
    this.skyMat.uniforms.uFlash.value = fl; this.rainMat.uniforms.uFlash.value = fl * 0.6; this.hemi.intensity = THEMES[this.theme].hi + fl * 3.0;
    for (const l of this.lanternLights) l.intensity = 9 * (0.9 + Math.sin(t * 13 + l.position.x) * 0.05 + Math.sin(t * 7.3) * 0.05);
    for (const f of this.anim) f(t);
  }
}

// ---------- pooled streak sparks ----------
export class Sparks {
  mesh: THREE.Mesh; N = 220; pos: Float32Array; vel: Float32Array; life: Float32Array; col: Float32Array; i = 0;
  aPos: THREE.InstancedBufferAttribute; aVel: THREE.InstancedBufferAttribute; aLife: THREE.InstancedBufferAttribute; aCol: THREE.InstancedBufferAttribute;
  constructor(scene: THREE.Scene) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.pos = new Float32Array(this.N * 3); this.vel = new Float32Array(this.N * 3); this.life = new Float32Array(this.N * 2); this.col = new Float32Array(this.N * 3);
    this.aPos = new THREE.InstancedBufferAttribute(this.pos, 3); this.aVel = new THREE.InstancedBufferAttribute(this.vel, 3); this.aLife = new THREE.InstancedBufferAttribute(this.life, 2); this.aCol = new THREE.InstancedBufferAttribute(this.col, 3);
    [this.aPos, this.aVel, this.aLife, this.aCol].forEach(a => a.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aPos', this.aPos); g.setAttribute('aVel', this.aVel); g.setAttribute('aLife', this.aLife); g.setAttribute('aCol', this.aCol); g.instanceCount = this.N;
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aPos; attribute vec3 aVel; attribute vec2 aLife; attribute vec3 aCol; varying vec3 vC; varying float vA;
        void main(){ float lf = aLife.y > 0.0 ? clamp(aLife.x/aLife.y,0.0,1.0) : 0.0; float sp = length(aVel)+1e-4; vec3 dir = aVel/sp;
          vec3 tc = normalize(cameraPosition-aPos); vec3 side = normalize(cross(dir,tc)); float L = clamp(sp*0.075,0.12,1.1)*sqrt(lf);
          vec3 wp = aPos + side*position.x*0.011*lf - dir*position.y*L*2.0; vC = aCol; vA = lf*(1.0-position.y*0.8);
          gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.0); }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(mix(vC,vec3(1.0),0.35)*3.0, vA); }` });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; scene.add(this.mesh);
  }
  burst(p: THREE.Vector3, n: number, c1: THREE.Color, c2: THREE.Color, speed = 7, up = 2) {
    for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.N; const c = Math.random() < 0.5 ? c1 : c2;
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      const th = Math.random() * 6.283, ph = Math.acos(Math.random() * 2 - 1), s = speed * (0.35 + Math.random());
      this.vel[i * 3] = Math.sin(ph) * Math.cos(th) * s; this.vel[i * 3 + 1] = Math.cos(ph) * s * 0.7 + up; this.vel[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * s;
      const l = 0.35 + Math.random() * 0.5; this.life[i * 2] = l; this.life[i * 2 + 1] = l; this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b; }
  }
  update(dt: number) {
    for (let i = 0; i < this.N; i++) { if (this.life[i * 2] <= 0) continue; this.life[i * 2] -= dt;
      this.vel[i * 3 + 1] -= 14 * dt; for (let a = 0; a < 3; a++) { this.vel[i * 3 + a] *= (1 - 2.2 * dt); this.pos[i * 3 + a] += this.vel[i * 3 + a] * dt; }
      if (this.pos[i * 3 + 1] < 0.02) { this.pos[i * 3 + 1] = 0.02; this.vel[i * 3 + 1] *= -0.3; } }
    this.aPos.needsUpdate = this.aVel.needsUpdate = this.aLife.needsUpdate = this.aCol.needsUpdate = true;
  }
}
