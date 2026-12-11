import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class Arena {
  group = new THREE.Group();
  ringMat: THREE.MeshBasicMaterial; rimLight: THREE.SpotLight; moon: THREE.DirectionalLight; key: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight; lanternLights: THREE.PointLight[] = []; skyMat: THREE.ShaderMaterial;
  rain: THREE.Mesh; rainMat: THREE.ShaderMaterial; splashMat: THREE.ShaderMaterial; emberMat: THREE.ShaderMaterial;
  crimsonRing: THREE.Mesh; lightning = 0;
  constructor(scene: THREE.Scene, w: number, h: number) {
    const G = this.group; scene.add(G);
    // sky dome
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uFlash: { value: 0 }, uTint: { value: new THREE.Color(0x2a1640) } },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 vP; uniform float uFlash; uniform vec3 uTint;
      void main(){ float y = vP.y; vec3 top = vec3(0.012,0.016,0.035); vec3 hor = uTint*0.55 + vec3(0.012,0.016,0.035);
        vec3 c = mix(hor, top, smoothstep(-0.05,0.45,y)); c += vec3(0.10,0.06,0.16)*exp(-abs(y+0.01)*22.0)*0.7;
        vec3 md = normalize(vec3(-0.35,0.32,-1.0)); float m = max(dot(vP, md),0.0);
        c += vec3(0.75,0.82,1.0)*smoothstep(0.9993,0.9996,m) + vec3(0.18,0.22,0.35)*pow(m,90.0) + vec3(0.06,0.07,0.12)*pow(m,8.0);
        c += vec3(0.55,0.6,0.9)*uFlash*(0.4+0.6*smoothstep(-0.1,0.6,y));
        gl_FragColor = vec4(c,1.0); }` });
    G.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), this.skyMat));
    // skyline (instanced towers with window texture)
    const winTex = canvasTex(64, 256, g => { g.fillStyle = '#05060b'; g.fillRect(0, 0, 64, 256);
      for (let y = 4; y < 256; y += 8) for (let x = 3; x < 64; x += 7) if (Math.random() < 0.32) { const r = Math.random(); g.fillStyle = r < 0.6 ? '#ffd9a0' : r < 0.85 ? '#7fd6ff' : '#ff6aa8'; g.globalAlpha = rnd(0.35, 1); g.fillRect(x, y, 3, 4); }
    });
    winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
    const towerMat = new THREE.MeshBasicMaterial({ map: winTex, color: 0x8a94b4, fog: true });
    const N = 520; const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), towerMat, N); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < N; i++) { const a = rnd(-Math.PI * 0.95, Math.PI * 0.95) - Math.PI / 2; const r = rnd(70, 230); const top = (Math.random() < 0.12 ? rnd(4, 18) : rnd(-22, 4)) * (r / 150); const hh = top + 90;
      p.set(Math.cos(a) * r, -90 + hh / 2, Math.sin(a) * r); s.set(rnd(5, 14), hh, rnd(5, 14)); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 3)); m.compose(p, q, s); towers.setMatrixAt(i, m); }
    G.add(towers);
    // neon spires
    const neonCols = [0x38bdf8, 0xff3b8c, 0x8b5cff, 0x38bdf8];
    for (let i = 0; i < 14; i++) { const a = rnd(-2.6, -0.5); const r = rnd(90, 190); const hh = rnd(85, 120);
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.8, hh, 0.8), new THREE.MeshBasicMaterial({ color: neonCols[i % 4], fog: true }));
      sp.position.set(Math.cos(a) * r, -90 + hh / 2, Math.sin(a) * r); G.add(sp); }
    // mist layers
    const mistTex = canvasTex(256, 64, g => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); });
    [[-34, 0x3a2a6a, 0.4], [-22, 0x1d3a5a, 0.3], [-14, 0x2a2050, 0.18]].forEach(([y, c, o], i) => {
      const mm = new THREE.Mesh(new THREE.CylinderGeometry(60 + i * 40, 60 + i * 40, 30, 48, 1, true), new THREE.MeshBasicMaterial({ map: mistTex, color: c as number, transparent: true, opacity: o as number, side: THREE.BackSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      mm.position.y = y as number; G.add(mm); });

    // platform
    const stone = new THREE.MeshStandardMaterial({ color: 0x0c0d11, roughness: 0.55, metalness: 0.3 });
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 1.2, 64), stone); plat.position.y = -0.61; plat.receiveShadow = true; G.add(plat);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.09, 8, 96), new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.35, metalness: 0.6 })); lip.rotation.x = Math.PI / 2; lip.position.y = 0.02; G.add(lip);
    const refl = new Reflector(new THREE.CircleGeometry(7.2, 64), { textureWidth: Math.floor(w * 0.5), textureHeight: Math.floor(h * 0.5), color: 0x6c7280, clipBias: 0.003 });
    refl.rotation.x = -Math.PI / 2; refl.position.y = 0.0; G.add(refl); (this as any).reflector = refl;
    const floorTex = canvasTex(1024, 1024, g => {
      g.fillStyle = 'rgba(14,15,19,0.80)'; g.fillRect(0, 0, 1024, 1024);
      // radial slabs
      g.translate(512, 512);
      for (let ring = 0; ring < 6; ring++) { const r0 = ring * 85 + 40, r1 = r0 + 85; const segs = 8 + ring * 4;
        for (let k = 0; k < segs; k++) { const a0 = (k / segs) * Math.PI * 2, a1 = ((k + 1) / segs) * Math.PI * 2; const l = Math.random();
          g.beginPath(); g.arc(0, 0, r1, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.closePath(); g.fillStyle = `rgba(${10 + l * 14},${11 + l * 14},${15 + l * 16},${0.35 + Math.random() * 0.4})`; g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.9)'; g.lineWidth = 3; g.stroke(); } }
      g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fillStyle = 'rgba(12,13,17,0.85)'; g.fill();
      for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '60,64,72'},${Math.random() * 0.25})`; g.fillRect(rnd(-512, 512), rnd(-512, 512), rnd(1, 4), rnd(1, 4)); }
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.2, 64), new THREE.MeshStandardMaterial({ map: floorTex, transparent: true, roughness: 0.4, metalness: 0.2, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.004; floor.receiveShadow = true; G.add(floor);
    // glowing geometric ring markings
    const ringTex = canvasTex(1024, 1024, g => { g.translate(512, 512); g.strokeStyle = '#fff'; g.lineCap = 'round';
      const arc = (r: number, w: number, a0 = 0, a1 = Math.PI * 2) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a0, a1); g.stroke(); };
      arc(470, 4); arc(452, 1.5); arc(300, 3);
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 3; arc(220, 7, a - 0.5, a + 0.5); }
      for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; g.lineWidth = k % 6 === 0 ? 4 : 2; g.beginPath(); g.moveTo(Math.cos(a) * 455, Math.sin(a) * 455); g.lineTo(Math.cos(a) * (k % 6 === 0 ? 410 : 435), Math.sin(a) * (k % 6 === 0 ? 410 : 435)); g.stroke(); }
      g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(Math.cos(a) * 300, Math.sin(a) * 300); } g.stroke();
    }, true);
    this.ringMat = new THREE.MeshBasicMaterial({ map: ringTex, color: 0x38bdf8, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    const rings = new THREE.Mesh(new THREE.CircleGeometry(7.0, 64), this.ringMat); rings.rotation.x = -Math.PI / 2; rings.position.y = 0.008; G.add(rings);
    // crimson telegraph ring
    this.crimsonRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.35, 64), new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.crimsonRing.rotation.x = -Math.PI / 2; this.crimsonRing.position.y = 0.02; G.add(this.crimsonRing);

    // stone lanterns
    const lstone = new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: 0.85, metalness: 0.05 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffb46b });
    const mkLantern = (x: number, z: number, light: boolean) => {
      const L = new THREE.Group(); L.position.set(x, 0, z);
      const add = (geo: THREE.BufferGeometry, y: number, mat: THREE.Material = lstone) => { const mm = new THREE.Mesh(geo, mat); mm.position.y = y; mm.castShadow = true; L.add(mm); return mm; };
      add(new THREE.CylinderGeometry(0.42, 0.5, 0.18, 6), 0.09); add(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 8), 0.63);
      add(new THREE.CylinderGeometry(0.38, 0.3, 0.14, 6), 1.13); add(new THREE.BoxGeometry(0.42, 0.36, 0.42), 1.38, glow);
      for (const [dx, dz] of [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) { const post = add(new THREE.BoxGeometry(0.07, 0.38, 0.07), 1.38); post.position.x = dx; post.position.z = dz; }
      add(new THREE.ConeGeometry(0.62, 0.34, 6), 1.73); add(new THREE.SphereGeometry(0.09, 10, 8), 1.94);
      if (light) { const pl = new THREE.PointLight(0xffa660, 9, 9, 1.6); pl.position.y = 1.4; L.add(pl); this.lanternLights.push(pl); }
      G.add(L);
    };
    mkLantern(-4.6, -4.4, true); mkLantern(4.6, -4.4, true); mkLantern(-5.6, 3.2, false); mkLantern(5.6, 3.2, false);
    // torii gate
    const lac = new THREE.MeshStandardMaterial({ color: 0x5a0d14, roughness: 0.35, metalness: 0.2, emissive: 0x1a0205 });
    const blk = new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.4, metalness: 0.5 });
    const T = new THREE.Group(); T.position.set(0, 0, -6.6);
    for (const sx of [-2.6, 2.6]) { const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 5.4, 16), lac); pil.position.set(sx, 2.7, 0); pil.castShadow = true; T.add(pil);
      const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 16), blk); ft.position.set(sx, 0.2, 0); T.add(ft); }
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.26, 0.24), lac); nuki.position.y = 4.3; T.add(nuki);
    const kasagiGeo = new THREE.BoxGeometry(7.6, 0.3, 0.5, 24, 1, 1); const pa = kasagiGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i); pa.setY(i, pa.getY(i) + Math.pow(Math.abs(x) / 3.8, 2.4) * 0.45); }
    kasagiGeo.computeVertexNormals(); const kas = new THREE.Mesh(kasagiGeo, blk); kas.position.y = 5.35; T.add(kas);
    const kas2 = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.22, 0.4), lac); kas2.position.y = 5.08; T.add(kas2);
    const gaku = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.08), blk); gaku.position.y = 4.75; T.add(gaku);
    G.add(T);
    // perimeter posts
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; if (Math.abs(Math.sin(a)) > 0.9 && Math.cos(a) * 1 !== 9) { if (Math.sin(a) > 0) continue; }
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), lstone); post.position.set(Math.cos(a) * 6.85, 0.25, Math.sin(a) * 6.85); post.castShadow = true; G.add(post); }

    // lights
    this.hemi = new THREE.HemisphereLight(0x46557a, 0x07080c, 0.9); scene.add(this.hemi);
    this.moon = new THREE.DirectionalLight(0xb4c4ff, 2.2); this.moon.position.set(-5, 10, -9); this.moon.castShadow = true;
    const sc = this.moon.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 30; this.moon.shadow.mapSize.set(1024, 1024); this.moon.shadow.bias = -0.0005; this.moon.shadow.normalBias = 0.02;
    scene.add(this.moon);
    this.key = new THREE.DirectionalLight(0xffd6b0, 0.85); this.key.position.set(6, 5, 8); scene.add(this.key);
    this.rimLight = new THREE.SpotLight(0x38bdf8, 18, 16, 0.6, 0.7, 1.4); this.rimLight.position.set(0, 6, -7); this.rimLight.target.position.set(0, 1, -1); scene.add(this.rimLight, this.rimLight.target);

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
    // embers
    const EN = 160; const eg = new THREE.BufferGeometry(); const ep = new Float32Array(EN * 3); for (let i = 0; i < ep.length; i++) ep[i] = Math.random(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    this.emberMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uCol: { value: new THREE.Color(0xff8a3a) } },
      vertexShader: `uniform float uTime; varying float vA; void main(){ float f = fract(position.z + uTime*0.05);
        vec3 p = vec3((position.x-0.5)*14.0 + sin(uTime*0.7+position.z*40.0)*0.6, f*7.0, (position.y-0.5)*12.0-2.0 + cos(uTime*0.5+position.x*30.0)*0.6);
        vA = sin(f*3.1416)*(0.5+0.5*sin(uTime*3.0+position.x*100.0)); vec4 mv = viewMatrix*vec4(p,1.0); gl_PointSize = 34.0/-mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float d = length(gl_PointCoord-0.5); gl_FragColor = vec4(uCol*1.6, vA*smoothstep(0.5,0.0,d)); }` });
    const emb = new THREE.Points(eg, this.emberMat); emb.frustumCulled = false; G.add(emb);
  }
  setTint(accent: number, sky: number) { this.ringMat.color.setHex(accent); this.rimLight.color.setHex(accent); this.skyMat.uniforms.uTint.value.setHex(sky); }
  update(t: number, dt: number, storm: number) {
    this.rainMat.uniforms.uTime.value = t; this.splashMat.uniforms.uTime.value = t; this.emberMat.uniforms.uTime.value = t;
    (this.rain.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.floor(4200 + storm * 2800);
    if (storm > 0.5 && Math.random() < dt * 0.25) this.lightning = 1;
    this.lightning = Math.max(0, this.lightning - dt * 2.8); const fl = this.lightning > 0.6 ? 1 : this.lightning > 0.3 ? 0.2 : this.lightning > 0.15 ? 0.7 : 0;
    this.skyMat.uniforms.uFlash.value = fl; this.rainMat.uniforms.uFlash.value = fl * 0.6; this.hemi.intensity = 0.9 + fl * 3.5;
    for (const l of this.lanternLights) l.intensity = 9 * (0.9 + Math.sin(t * 13 + l.position.x) * 0.05 + Math.sin(t * 7.3) * 0.05);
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
