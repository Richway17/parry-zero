import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Arena, Sparks } from './env';
import { Fighter, Dir, Style, Pose, mkPose, copyPose, RIM } from './fighter';
import { Audio } from './audio';

const $ = (id: string) => document.getElementById(id)!;
const OG = (window as any).OpenGame?.og; try { OG?.init?.(); } catch { /* local */ }

// ---------- renderer ----------
const canvas = $('gl') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
let pr = Math.min(window.devicePixelRatio, 2); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b0d18, 0.0085);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.22;
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 900);
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.5, 0.4, 0.93); composer.addPass(bloom); composer.addPass(new OutputPass());
const arena = new Arena(scene, innerWidth * pr, innerHeight * pr);
const sparks = new Sparks(scene);
const audio = new Audio();
const onResize = () => { const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w / 2, h / 2); };
addEventListener('resize', onResize); new ResizeObserver(onResize).observe(document.body);

// ---------- fx helpers ----------
const flashTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, color: 0x9fe4ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); scene.add(flare);
const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, color: 0xffc23a, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 })); glint.renderOrder = 20; scene.add(glint);
const shock2 = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 64), new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); shock2.renderOrder = 25; scene.add(shock2);
const arcFlash = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40, 1, 0, 2.4), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); arcFlash.renderOrder = 26; scene.add(arcFlash);
const clashLight = new THREE.PointLight(0x7fd8ff, 0, 7, 1.5); scene.add(clashLight);
const shock = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 64), new THREE.MeshBasicMaterial({ color: 0x9fe4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); shock.rotation.x = -Math.PI / 2; shock.position.y = 0.03; scene.add(shock);
// diegetic stance reticle
const ret = new THREE.Group(); scene.add(ret);
const arcMat = (c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
const ANG: Record<Dir, number> = { H: Math.PI / 2, L: Math.PI, R: 0 };
const arcs: Record<string, THREE.Mesh> = {}, tele: Record<string, THREE.Mesh> = {};
(['H', 'L', 'R'] as Dir[]).forEach(d => {
  const a = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.71, 32, 1, ANG[d] - 0.55, 1.1), arcMat(0x38bdf8)); a.renderOrder = 30; ret.add(a); arcs[d] = a;
  const t = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.86, 32, 1, ANG[d] - 0.4, 0.8), arcMat(0xffc23a)); t.renderOrder = 30; ret.add(t); tele[d] = t;
});

// ---------- bosses ----------
interface Boss { name: string; title: string; desc: string; style: Style; sky: number; tel: number; pp: number; dmg: number; lives: number; id: number }
const BOSSES: Boss[] = [
  { id: 0, name: 'KAZE', title: 'THE WIND', desc: 'Balanced tempo. Clean three-way strikes. Teaches you the flow.', sky: 0x1a2a4a, tel: 0.78, pp: 24, dmg: 12, lives: 1, style: { armor: 0x1e2433, suit: 0x161a24, trim: 0x64748b, accent: 0xe0f2fe, head: 'kasa', bulk: 1.0, scarf: 0x3b5a7a, weapon: 'long', w: 0.96, h: 1.02, extra: 'ribbons', trail: 0xffc46b } },
  { id: 1, name: 'KAGE', title: 'THE SHADOW', desc: 'Feints one side, snaps to another. Fast double strikes.', sky: 0x1e1438, tel: 0.6, pp: 22, dmg: 11, lives: 1, style: { armor: 0x1a1626, suit: 0x12101a, trim: 0x4c3f6e, accent: 0xa78bfa, head: 'hood', bulk: 0.94, scarf: 0x2a1f40, weapon: 'dual', h: 0.96, extra: 'cloak', trail: 0xb388ff } },
  { id: 2, name: 'AKAI', title: 'THE FURNACE', desc: 'Delayed overhead slams. Crimson sweeps you must dash through.', sky: 0x3a120c, tel: 0.95, pp: 20, dmg: 18, lives: 1, style: { armor: 0x2a1512, suit: 0x161a24, trim: 0x8a3a1a, accent: 0xff6a2a, head: 'horns', bulk: 1.08, scarf: 0x7a1e10, weapon: 'odachi', h: 1.22, w: 1.2, extra: 'vents', trail: 0xff5a1f } },
  { id: 3, name: 'SHIRO', title: 'THE MIRROR', desc: 'Punishes reckless slashing. Patience opens long windows.', sky: 0x23303c, tel: 0.62, pp: 22, dmg: 13, lives: 1, style: { armor: 0x1e2433, suit: 0x161a24, trim: 0xc9a24a, accent: 0xfff4d6, head: 'mirror', bulk: 0.95, scarf: 0xdfe5ee, weapon: 'rapier', h: 1.08, w: 0.94, hover: 0.18, trail: 0xffe9a8 } },
  { id: 4, name: 'ZERO', title: 'THE SOVEREIGN', desc: 'Two forms. Switches stance mid-combo. Calls the storm.', sky: 0x2a0f2e, tel: 0.56, pp: 18, dmg: 15, lives: 2, style: { armor: 0x14151b, suit: 0x0f1015, trim: 0xc9a24a, accent: 0xff3b5c, head: 'crown', bulk: 1.06, scarf: 0x8a0f24, weapon: 'twin', extra: 'halo', trail: 0x7fe8ff } },
];
const PLAYER_STYLE: Style = { armor: 0x1e2433, suit: 0x161a24, trim: 0x475569, accent: 0x38bdf8, head: 'helmet', bulk: 1.0, scarf: 0x1b6f96 };
const ghostMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
const player = new Fighter(scene, PLAYER_STYLE, 1); player.root.position.set(0, 0, 1.45); player.root.rotation.y = Math.PI;
const ghosts = [0, 1, 2].map(() => { const g = new Fighter(scene, PLAYER_STYLE, 1, ghostMat.clone()); g.root.visible = false; return { f: g, life: 0 }; });
let enemy = new Fighter(scene, BOSSES[0].style, -1); enemy.root.position.set(0, 0, -1.45);
let boss = BOSSES[0];
function setBoss(b: Boss) { if (enemy.style !== b.style) { enemy.dispose(scene); enemy = new Fighter(scene, b.style, -1); enemy.root.position.set(0, 0, -1.45); } boss = b; arena.setTheme(b.id, b.style.accent); RIM.value.setHex(arena.rimColor()); audio.setBoss(b.id); }

// ---------- poses ----------
const NEUTRAL = mkPose(0.0, 1.1, 0.38, 0.0, 0.8, 0.6);
const tmpPose = mkPose(0, 0, 0, 0, 1, 0);
function stanceBias(id: number, out: Pose) {
  if (id === 0) { out.crouch += 0.12; out.hand.y -= 0.12; out.lean += 0.06; }
  else if (id === 1) { out.crouch += 0.3; out.lean += 0.22; out.hand.y -= 0.1; }
  else if (id === 2) { out.crouch += 0.02; out.lean -= 0.04; }
  else if (id === 3) { out.hand.z += 0.14; out.crouch -= 0.04; out.lean -= 0.06; }
  return out;
}
function guardPose(f: Fighter, d: Dir, out: Pose, push = 0) { gp(f, d, out, push); if (f === enemy) stanceBias(boss.id, out); return out; }
function gp(f: Fighter, d: Dir, out: Pose, push = 0) {
  if (d === 'H') { out.hand.set(-0.22 * f.mirror, 1.62, 0.3 + push); out.dir.set(1 * f.mirror, 0.14, 0.18).normalize(); out.crouch = 0.06; out.lean = 0.05; out.twist = 0; }
  else { const s = f.side(d); out.hand.set(0.26 * s, 1.15, 0.36 + push); out.dir.set(0.22 * s, 1, 0.22).normalize(); out.crouch = 0.1; out.lean = 0.08; out.twist = -s * 0.25; }
  return out;
}
function windPose(f: Fighter, d: Dir, sweep: boolean, out: Pose) {
  if (sweep) { const s = f.side(d); out.hand.set(0.6 * s, 0.7, -0.3); out.dir.set(0.8 * s, -0.3, -0.7).normalize(); out.crouch = 0.36; out.lean = 0.25; out.twist = s * 1.0; }
  else if (d === 'H') { out.hand.set(-0.04, 2.0, -0.2); out.dir.set(0, 0.15, -1).normalize(); out.crouch = 0.1; out.lean = -0.32; out.twist = 0; }
  else { const s = f.side(d); out.hand.set(0.56 * s, 1.55, -0.28); out.dir.set(0.8 * s, 0.45, -0.75).normalize(); out.crouch = 0.18; out.lean = -0.12; out.twist = s * 1.05; }
  return out;
}
function followPose(f: Fighter, d: Dir, sweep: boolean, out: Pose) {
  if (sweep) { const s = f.side(d); out.hand.set(-0.5 * s, 0.55, 0.45); out.dir.set(-0.85 * s, -0.25, 0.4).normalize(); out.crouch = 0.32; out.lean = 0.3; out.twist = -s * 0.6; }
  else if (d === 'H') { out.hand.set(0.0, 0.9, 0.65); out.dir.set(0, -0.45, 1).normalize(); out.crouch = 0.26; out.lean = 0.45; out.twist = 0; }
  else { const s = f.side(d); out.hand.set(-0.42 * s, 1.0, 0.5); out.dir.set(-0.9 * s, -0.08, 0.45).normalize(); out.crouch = 0.22; out.lean = 0.32; out.twist = -s * 0.85; }
  return out;
}

// ---------- state ----------
type Mode = 'title' | 'roster' | 'duel' | 'result';
const timers: { t: number; fn: () => void }[] = []; const later = (s: number, fn: () => void) => { timers.push({ t: gt + s, fn }); };
let lz = 0, pz = 1.45, px = 0, tilt = 0, paused = false; let lineup: Fighter[] = [];
let mode: Mode = 'title'; let gt = 0; let rt = 0; let hitstop = 0; let slow = 0; let shake = 0; let zoom = 0; let storm = 0; let selected = 0; let endless = false; let wins = 0; let hintsShown = false;
const save = JSON.parse(localStorage.getItem('pz_save') || '{"ranks":{},"best":0}');
const P = { hp: 100, posture: 0, stance: 'R' as Dir, guard: false, pressT: -9, pressMul: 1, state: 'idle', st: 0, slashDir: 'R' as Dir, slashHit: false, dashT: 9, dashCd: 0, dashSide: 1, lastPost: -9, riposteUntil: -9, combo: 0, perfects: 0, blocks: 0, hits: 0, dmg: 0, slashLog: [] as number[], startT: 0, maxCombo: 0 };
interface Strike { dir: Dir; sweep: boolean; tel: number; feint?: Dir; feintAt?: number }
const E = { vit: 100, posture: 0, state: 'guard', t: 1.5, guardDir: 'R' as Dir, guardT: 1, queue: [] as Strike[], cur: null as Strike | null, el: 0, lastPost: -9, lives: 1, sp: 1, phase2: false, hitsInRow: 0, feinted: false, recoil: 0 };

function resetDuel() {
  Object.assign(P, { hp: endless && wins > 0 ? P.hp : 100, posture: 0, guard: false, pressT: -9, state: 'idle', st: 0, dashT: 9, dashCd: 0, riposteUntil: -9, combo: 0, perfects: 0, blocks: 0, hits: 0, dmg: 0, slashLog: [], startT: gt, maxCombo: 0 });
  Object.assign(E, { vit: 100, posture: 0, state: 'guard', t: 1.4, guardDir: 'R', guardT: 1, queue: [], cur: null, el: 0, lastPost: -9, lives: boss.lives, sp: endless ? 1 / (1 + wins * 0.07) : 1, phase2: false, hitsInRow: 0, recoil: 0 });
  storm = 0;
}

// ---------- UI ----------
let calloutAnim: Animation | null = null;
function callout(text: string, color = '#fff', big = 1) { const c = $('callout'); c.textContent = text; c.style.color = color; c.style.fontSize = 56 * big + 'px'; c.style.textShadow = `0 0 30px ${color}88, 0 4px 18px #000`;
  calloutAnim?.cancel(); calloutAnim = c.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.5)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.12 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'translate(-50%,-60%) scale(1)' }], { duration: 1100, easing: 'ease-out', fill: 'forwards' }); }
function flashScreen(color: string, op: number, ms: number) { const f = $('flash'); f.style.background = color; f.animate([{ opacity: op }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); }
function show(m: Mode) { mode = m; ['title', 'roster', 'hud', 'result'].forEach(id => $(id).classList.toggle('show', id === (m === 'duel' ? 'hud' : m))); }
function buildCards() {
  const wrap = $('cards'); wrap.innerHTML = '';
  BOSSES.forEach((b, i) => { const c = document.createElement('div'); c.className = 'card' + (i === selected && !endless ? ' sel' : ''); c.style.setProperty('--c', '#' + b.style.accent.toString(16).padStart(6, '0'));
    c.innerHTML = `<div class="no">DUELIST ${i + 1}</div><div class="nm">${b.name}</div><div class="tt">${b.title}</div><div class="ds">${b.desc}</div>${save.ranks[b.name] ? `<div class="rank">${save.ranks[b.name]}</div>` : ''}`;
    c.onclick = () => { endless = false; selected = i; setBoss(BOSSES[i]); buildCards(); }; c.ondblclick = () => startDuel(i); wrap.appendChild(c); });
  const c = document.createElement('div'); c.className = 'card' + (endless ? ' sel' : ''); c.style.setProperty('--c', '#38BDF8');
  c.innerHTML = `<div class="no">MODE</div><div class="nm">ENDLESS</div><div class="tt">MASTERY</div><div class="ds">Random duelists, rising speed. One life. Chase your best streak.</div>`;
  c.onclick = () => { endless = true; buildCards(); }; wrap.appendChild(c);
  $('bestEndless').textContent = save.best ? `ENDLESS BEST · ${save.best} DUELISTS` : 'ENDLESS BEST · —';
}
// ---------- Blade Arts ----------
type ArtId = 'PHANTOM' | 'IRON' | 'LIGHTNING' | 'BLOOD';
const ARTS: Record<ArtId, { name: string; desc: string; ic: string }> = {
  PHANTOM: { name: 'PHANTOM RIPOSTE', desc: '+40% riposte damage. Longer riposte window.', ic: '◈' },
  IRON: { name: 'IRON POSTURE', desc: '+25% perfect-parry window. Heal +20 HP now.', ic: '⬢' },
  LIGHTNING: { name: 'LIGHTNING DASH', desc: 'Dash cooldown halved. Evades release a staggering shockwave.', ic: 'ϟ' },
  BLOOD: { name: 'BLOODLUST EDGE', desc: 'Perfect parries heal 8 HP and deal +25% posture damage.', ic: '✦' } };
let arts: ArtId[] = []; let artsKeep = false; let artsOpen: ArtId[] | null = null; let artsNext: (() => void) | null = null;
const has = (a: ArtId) => arts.includes(a);
function showArts(next: () => void) {
  const pool = (Object.keys(ARTS) as ArtId[]).filter(a => !has(a)); if (!pool.length) { next(); return; }
  pool.sort(() => Math.random() - 0.5); artsOpen = pool.slice(0, 2); artsNext = next;
  $('artCards').innerHTML = artsOpen.map((a, i) => `<div class="art" data-i="${i}"><div class="ak">${i + 1}</div><div class="ai">${ARTS[a].ic}</div><div class="an">${ARTS[a].name}</div><div class="ad">${ARTS[a].desc}</div></div>`).join('');
  $('artCards').querySelectorAll('.art').forEach(el => (el as HTMLElement).onclick = () => pickArt(+(el as HTMLElement).dataset.i!));
  $('arts').classList.add('show');
}
function pickArt(i: number) { if (!artsOpen || !artsOpen[i]) return; const a = artsOpen[i]; arts.push(a); artsOpen = null; $('arts').classList.remove('show'); audio.chime(false); artsKeep = true; const n = artsNext; artsNext = null; n?.(); if (a === 'IRON') P.hp = Math.min(100, P.hp + 20); }
function renderBadges() { $('artBadges').innerHTML = arts.map(a => `<span class="badge">${ARTS[a].ic} ${ARTS[a].name}</span>`).join(''); }
function banner(text: string, color: string) { const b = $('banner'); b.querySelector('.bt')!.innerHTML = text; (b as HTMLElement).style.setProperty('--c', color); b.classList.remove('go'); void (b as HTMLElement).offsetWidth; b.classList.add('go'); }
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
function startDuel(i: number, isEndless = false) { timers.length = 0; if (!artsKeep) arts = []; artsKeep = false;
  audio.start(); endless = isEndless; if (!isEndless) wins = 0; selected = i; setBoss(BOSSES[i]); resetDuel(); show('duel');
  $('bName').textContent = boss.name; $('bTitle').textContent = boss.title; $('modeTag').textContent = endless ? `ENDLESS · ${wins + 1}` : '';
  const h = $('hint'); h.style.opacity = '1'; if (hintsShown) setTimeout(() => (h.style.opacity = '0'), 2500); hintsShown = true;
  renderBadges(); const col = '#' + new THREE.Color(boss.style.trail ?? boss.style.accent).getHexString();
  banner(endless ? `DUELIST ${wins + 1} <em>//</em> ${boss.name} <i>— ${boss.title}</i>` : `ACT ${ROMAN[i]} <em>//</em> ${boss.name} <i>— ${boss.title}</i>`, col);
}
function rankFor() { const tot = P.perfects + P.blocks + P.hits; const pp = tot ? P.perfects / tot : 0; const time = gt - P.startT;
  const sc = pp * 55 + Math.min(10, P.maxCombo * 2) + Math.max(0, 25 - P.dmg / 4) + Math.max(0, 15 * (1 - Math.max(0, time - 45) / 120)); return { g: sc >= 80 ? 'S' : sc >= 62 ? 'A' : sc >= 45 ? 'B' : 'C', pp, time }; }
function showResult(won: boolean) {
  const r = rankFor(); show('result'); $('rKicker').textContent = won ? (endless ? `DUELIST ${wins} DOWN` : 'DUEL WON') : 'DEFEATED'; $('rKicker').style.color = won ? '#38BDF8' : '#FF3B5C';
  $('rGrade').textContent = won ? r.g : (endless ? String(wins) : '—'); $('rName').textContent = endless && !won ? `ENDLESS · BEST ${save.best}` : `${boss.name} · ${boss.title}`;
  const mm = Math.floor(r.time / 60), ss = Math.floor(r.time % 60).toString().padStart(2, '0');
  $('rStats').innerHTML = `<div>PERFECT PARRY<b>${Math.round(r.pp * 100)}%</b></div><div>TIME<b>${mm}:${ss}</b></div><div>DAMAGE TAKEN<b>${Math.round(P.dmg)}</b></div><div>BEST CHAIN<b>${P.maxCombo}</b></div>`;
  ($('btnNext') as HTMLElement).style.display = won && (selected < 4 || endless) ? '' : 'none';
  $('btnNext').innerHTML = (endless ? 'NEXT DUELIST' : 'NEXT DUELIST') + ' <kbd>ENTER</kbd>';
  if (won && !endless) { const order = 'CBAS'; const prev = save.ranks[boss.name]; if (!prev || order.indexOf(r.g) > order.indexOf(prev)) save.ranks[boss.name] = r.g; }
  localStorage.setItem('pz_save', JSON.stringify(save));
}

// ---------- combat ----------
const C_CY = new THREE.Color(0x38bdf8), C_GOLD = new THREE.Color(0xffd27a), C_ORG = new THREE.Color(0xff9a3a), C_RED = new THREE.Color(0xff3b5c), C_WHITE = new THREE.Color(0xffffff);
const clashPt = new THREE.Vector3();
function clashAt(p: THREE.Vector3, col: number, power: number) { flare.position.copy(p); flare.material.color.setHex(col); (flare as any).power = power; flare.material.opacity = 1; clashLight.position.copy(p); clashLight.color.setHex(col); clashLight.intensity = 30 * power; }
function swordMid() { player.updateTip(); return clashPt.addVectors(player.tip, player.base).multiplyScalar(0.5); }
function addPosture(v: number) { E.posture = Math.min(100, E.posture + v); E.lastPost = gt;
  if (boss.id === 4 && !E.phase2 && E.posture >= 50) { E.phase2 = true; storm = 1; E.sp *= 0.8; callout('THE STORM ANSWERS', '#FF3B5C', 0.8); audio.thunder(); arena.lightning = 1; }
  if (E.posture >= 100) breakEnemy(); }
function breakEnemy() { if (E.state === 'broken' || E.state === 'dead') return; E.posture = 100; E.state = 'broken'; E.t = 3.2; E.queue = []; E.cur = null; slow = 0.9; audio.breakDrop(); callout('BREAK!', '#FFB020', 1.3); shake = 0.5;
  sparks.burst(enemy.root.position.clone().setY(1.3), 50, C_WHITE, C_GOLD, 6, 1); flashScreen('#ffffff', 0.25, 300); }
function hitPlayer(dmg: number) { P.hp = Math.max(0, P.hp - dmg); P.hits++; P.dmg += dmg; P.combo = 0; P.state = 'stagger'; P.st = 0.42; P.posture = Math.min(100, P.posture + 8); P.lastPost = gt; shake = 0.45; audio.hit();
  flashScreen('#FF3B5C', 0.28, 350); sparks.burst(player.root.position.clone().setY(1.3), 18, C_RED, C_ORG, 5, 1);
  if (P.hp <= 0) { P.state = 'dead'; slow = 1.2; callout('DEFEATED', '#FF3B5C', 1.2); if (endless) { save.best = Math.max(save.best, wins); } later(1.8, () => mode === 'duel' && showResult(false)); } }
function resolveImpact(s: Strike) {
  if (P.state === 'dead') return;
  const dashing = P.dashT < 0.28;
  if (dashing) { callout(s.sweep ? 'EVADED' : 'DODGE', '#B6BFCC', 0.7); if (s.sweep) addPosture(10); if (has('LIGHTNING')) { addPosture(12); E.recoil = 0.3; const sm = shock.material as THREE.MeshBasicMaterial; shock.position.set(player.root.position.x, 0.03, player.root.position.z); shock.scale.setScalar(0.3); sm.opacity = 1; sm.color.setHex(0x9fe4ff); sparks.burst(player.root.position.clone().setY(0.6), 40, C_CY, C_WHITE, 8, 2); } return; }
  if (s.sweep) { hitPlayer(boss.dmg * 1.5); return; }
  const match = P.stance === s.dir; const okState = P.state !== 'stagger' && !(P.state === 'slash' && P.st < 0.13);
  if (match && okState && gt - P.pressT <= 0.17 * P.pressMul * (has('IRON') ? 1.25 : 1)) {
    tilt = (Math.random() < 0.5 ? -1 : 1) * 0.075; arcFlash.position.copy(swordMid()); arcFlash.quaternion.copy(camera.quaternion); arcFlash.rotateZ(s.dir === 'H' ? 0.2 : s.dir === 'L' ? 1.9 : -1.2); arcFlash.scale.setScalar(0.4); (arcFlash.material as THREE.MeshBasicMaterial).opacity = 1;
    P.perfects++; P.combo++; P.maxCombo = Math.max(P.maxCombo, P.combo); P.riposteUntil = gt + 0.65 + (has('PHANTOM') ? 0.3 : 0); hitstop = 0.095; zoom = 1; shake = 0.3; if (has('BLOOD')) P.hp = Math.min(100, P.hp + 8); audio.clang(true);
    const p = swordMid(); clashAt(p, 0x9fe4ff, 1.2); sparks.burst(p, 120, C_CY, C_GOLD, 13, 1.5); sparks.burst(p, 40, C_WHITE, C_CY, 7, 2.5); shock2.position.copy(p); shock2.quaternion.copy(camera.quaternion); shock2.scale.setScalar(0.08); (shock2.material as THREE.MeshBasicMaterial).opacity = 1; shock.position.set(p.x, 0.03, p.z); shock.scale.setScalar(0.2); (shock.material as THREE.MeshBasicMaterial).opacity = 0.9;
    arena.ringMat.opacity = 1.2; P.posture = Math.max(0, P.posture - 6); E.recoil = 0.38; P.state = 'parry'; P.st = 0.2;
    callout(P.combo > 1 ? `PERFECT ×${P.combo}` : 'PERFECT', '#38BDF8'); addPosture(boss.pp * (1 + 0.12 * Math.min(P.combo - 1, 6)) * (has('BLOOD') ? 1.25 : 1)); if (P.combo >= 3) flashScreen('radial-gradient(circle, transparent 45%, rgba(56,189,248,.35))', 1, 260); if (P.perfects >= 3) $('hint').style.opacity = '0'; return;
  }
  if (match && P.guard && okState) { P.blocks++; P.combo = 0; P.posture += 13 * (boss.dmg / 12); P.lastPost = gt; audio.clang(false); const p = swordMid(); clashAt(p, 0xffa040, 0.5); sparks.burst(p, 14, C_ORG, C_GOLD, 5, 1.5); addPosture(4); shake = 0.12;
    if (P.posture >= 100) { P.posture = 45; P.state = 'stagger'; P.st = 1.0; callout('GUARD BROKEN', '#FF3B5C', 0.8); audio.hit(); } return; }
  hitPlayer(boss.dmg);
}
function enemyBlocked(heavy: boolean) { audio.clang(false); enemy.updateTip(); const p = clashPt.addVectors(enemy.tip, enemy.base).multiplyScalar(0.5); clashAt(p, 0xffa040, 0.5); sparks.burst(p, heavy ? 22 : 12, C_ORG, C_GOLD, 5, 1.5); }
function enemyHurt(v: number, post: number, col = C_RED) { E.vit = Math.max(0, E.vit - v); audio.flesh(); const p = enemy.root.position.clone().setY(1.25); p.z += 0.15; sparks.burst(p, 16, col, C_WHITE, 5, 1); clashAt(p, col.getHex(), 0.4); addPosture(post); if (E.vit <= 0) breakEnemy(); }
function resolveSlash() {
  if (E.state === 'broken' || E.state === 'dead') return;
  if (gt <= P.riposteUntil) { P.riposteUntil = -9; callout('RIPOSTE', '#FFD27A', 1.0); audio.riposte(); flashScreen('radial-gradient(circle, rgba(255,210,122,.55), rgba(56,189,248,.25) 60%, transparent)', 0.9, 380); enemyHurt(has('PHANTOM') ? 14 : 10, has('PHANTOM') ? 25 : 18, C_GOLD); { const p = enemy.root.position.clone().setY(1.3); sparks.burst(p, 90, C_GOLD, C_CY, 13, 1); clashAt(p, 0xffd27a, 1.3); } E.recoil = 0.35; hitstop = 0.06; zoom = 0.7; return; }
  if (E.state === 'guard') {
    P.slashLog = P.slashLog.filter(t => gt - t < 1.15);
    if (boss.id === 3 && P.slashLog.length >= 2) { audio.clang(true); const p = swordMid(); clashAt(p, 0xffffff, 1); sparks.burst(p, 30, C_WHITE, C_GOLD, 7, 2); P.posture = Math.min(100, P.posture + 22); P.lastPost = gt; P.state = 'stagger'; P.st = 0.4; callout('MIRRORED', '#F8FAFC', 0.8); P.slashLog = [];
      E.queue = [{ dir: rndDir(), sweep: false, tel: 0.42 }]; nextStrike(); return; }
    if (E.guardDir === P.slashDir) { addPosture(5); P.posture = Math.min(100, P.posture + 6); P.lastPost = gt; enemyBlocked(false); E.hitsInRow = 0; if (Math.random() < 0.3) { E.queue = [{ dir: rndDir(), sweep: false, tel: boss.tel * 0.75 * E.sp }]; E.state = 'gap'; E.t = 0.15; } return; }
    enemyHurt(6, 6); E.hitsInRow++; E.guardDir = P.slashDir; E.guardT = 0.8;
    if (E.hitsInRow >= 2) { E.hitsInRow = 0; E.queue = [{ dir: rndDir(), sweep: false, tel: boss.tel * 0.7 * E.sp }]; E.state = 'gap'; E.t = 0.1; }
    return;
  }
  if (E.state === 'recover') { enemyHurt(9, 10); return; }
  enemyHurt(7, 4);
}
const rndDir = (): Dir => (['H', 'L', 'R'] as Dir[])[Math.floor(Math.random() * 3)];
const other = (d: Dir): Dir => { const o = (['H', 'L', 'R'] as Dir[]).filter(x => x !== d); return o[Math.floor(Math.random() * 2)]; };
function pattern(): Strike[] {
  const t = boss.tel * E.sp; const r = Math.random(); const S = (dir: Dir, tel = t, sweep = false, feint?: Dir, feintAt?: number): Strike => ({ dir, tel, sweep, feint, feintAt });
  switch (boss.id) {
    case 0: return Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => S(rndDir()));
    case 1: if (r < 0.45) { const a = rndDir(); return [S(other(a), t * 1.1, false, a, t * 0.5)]; } if (r < 0.8) { const a = rndDir(); return [S(a, t * 0.85), S(Math.random() < 0.5 ? a : other(a), t * 0.42)]; } return [S(rndDir()), S(rndDir())];
    case 2: if (r < 0.35) return [S('H', t * 1.35)]; if (r < 0.65) return [S('L', t * 1.05, true)]; return [S('L', t * 0.8), S('R', t * 0.8), S('R', t, true)];
    case 3: return Array.from({ length: 1 + Math.floor(Math.random() * 2) }, () => S(rndDir()));
    default: { const n = E.lives < boss.lives ? 4 : 3; const out: Strike[] = []; for (let i = 0; i < n; i++) { const q = Math.random(); const d = rndDir();
      if (q < 0.25) out.push(S(other(d), t * 1.05, false, d, t * 0.45)); else if (q < 0.38 && (E.phase2 || E.lives < 2)) out.push(S('R', t * 1.1, true)); else out.push(S(d, i === 0 ? t : t * 0.8)); } return out; }
  }
}
function nextStrike() { const s = E.queue.shift(); if (!s) { E.state = 'recover'; E.t = boss.id === 3 ? 1.15 : boss.id === 2 ? 0.9 : 0.65; return; }
  E.cur = s; E.state = 'windup'; E.el = 0; E.feinted = false; audio.chime(s.sweep); if (s.sweep) callout('UNBLOCKABLE · DASH', '#FF3B5C', 0.6);
}
function finisher() { P.state = 'finisher'; P.st = 0.9; P.slashDir = 'H'; audio.finisher(); hitstop = 0.16; shake = 0.8; zoom = 1.3; { const sm = shock.material as THREE.MeshBasicMaterial; shock.position.set(enemy.root.position.x, 0.03, enemy.root.position.z); shock.scale.setScalar(0.3); sm.opacity = 1; sm.color.set(boss.style.trail ?? boss.style.accent); } flashScreen('#e8f8ff', 0.75, 500);
  $('slashfx').animate([{ opacity: 1, transform: 'rotate(-14deg) scaleX(0)' }, { opacity: 1, transform: 'rotate(-14deg) scaleX(1)', offset: 0.25 }, { opacity: 0, transform: 'rotate(-14deg) scaleX(1) scaleY(0.2)' }], { duration: 700, easing: 'ease-out' });
  const p = enemy.root.position.clone().setY(1.2); sparks.burst(p, 140, C_CY, C_WHITE, 13, 1); sparks.burst(p, 60, C_GOLD, C_WHITE, 8, 2); clashAt(p, 0x9fe4ff, 2.0);
  E.lives--; callout('ZERO-SLASH', '#38BDF8', 1.1);
  if (E.lives > 0) { E.vit = 100; E.posture = 0; E.state = 'recover'; E.t = 2.2; E.sp *= 0.85; storm = 1; later(1.2, () => callout('FINAL FORM', '#FF3B5C', 0.9)); }
  else { E.state = 'dead'; E.t = 0; slow = 1.4; if (endless) wins++; save.best = Math.max(save.best, endless ? wins : save.best);
    later(2.0, () => { if (mode !== 'duel') return; if (endless) { P.hp = Math.min(100, P.hp + 35); showResult(true); } else showResult(true); }); }
}

// ---------- input ----------
const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; const c = $('cursor'); c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px';
  const dx = e.clientX - innerWidth / 2, dy = e.clientY - innerHeight * 0.52; if (Math.hypot(dx, dy) < 26) return; const a = Math.atan2(-dy, dx) * 180 / Math.PI; P.stance = a > 40 && a < 140 ? 'H' : dx < 0 ? 'L' : 'R'; });
addEventListener('contextmenu', e => e.preventDefault());
function doSlash() { if (mode !== 'duel' || paused) return; if (E.state === 'broken' && P.state !== 'dead') { finisher(); return; } if (P.state === 'idle' || P.state === 'parry' || (P.state === 'slash' && P.st > 0.24)) { P.state = 'slash'; P.st = 0; P.slashHit = false; P.slashDir = P.stance; P.slashLog.push(gt); audio.whoosh(); } }
function doParry() { if (mode !== 'duel' || paused || P.state === 'dead' || P.state === 'stagger' || P.state === 'finisher') return; P.pressMul = gt - P.pressT < 0.45 ? Math.max(0.35, P.pressMul * 0.6) : 1; P.pressT = gt; P.guard = true; if (P.state === 'slash' && P.st > 0.15) P.state = 'idle'; if (P.state === 'idle') { P.state = 'parry'; P.st = 0.22; } }
function doDash() { if (mode !== 'duel' || paused || P.dashCd > 0 || P.state === 'dead' || P.state === 'finisher') return; P.dashT = 0; P.dashCd = has('LIGHTNING') ? 0.3 : 0.6; P.dashSide = P.stance === 'L' ? -1 : 1; if (P.state !== 'stagger') P.state = 'idle'; audio.dash(); ghostTimer = 0; }
let ghostTimer = 9;
canvas.parentElement!.addEventListener('mousedown', e => { audio.start(); if (mode !== 'duel') return; if (e.button === 0) doSlash(); if (e.button === 2) doParry(); });
addEventListener('mouseup', e => { if (e.button === 2) P.guard = false; });
addEventListener('keydown', e => {
  audio.start(); const k = e.key.toLowerCase();
  if (k === 'm') toggleMute();
  if (mode === 'title') { if (k === 'enter' || k === ' ') { e.preventDefault(); startDuel(0); } return; }
  if (mode === 'roster') { if (k === 'escape') toTitle(); if (k === 'enter') endless ? startDuel(Math.floor(Math.random() * 5), true) : startDuel(selected); return; }
  if (artsOpen) { if (k === '1') pickArt(0); if (k === '2') pickArt(1); return; }
  if (mode === 'result') { if (k === 'enter' && ($('btnNext') as HTMLElement).style.display !== 'none') $('btnNext').click(); if (k === 'r') $('btnRetry').click(); if (k === 'escape') toTitle(); return; }
  if (paused) { if (k === 'escape') setPause(false); return; }
  if (e.repeat) return;
  if (k === 'w' || k === 'arrowup') P.stance = 'H'; if (k === 'a' || k === 'arrowleft') P.stance = 'L'; if (k === 'd' || k === 'arrowright') P.stance = 'R';
  if (k === 'j') doSlash(); if (k === 'shift' || k === 'e' || k === 'k') doParry(); if (k === ' ') { e.preventDefault(); doDash(); } if (k === 'escape') setPause(true);
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'shift' || k === 'e' || k === 'k') P.guard = false; });
function setPause(v: boolean) { paused = v; $('pause').classList.toggle('show', v); }
$('btnResume').onclick = () => setPause(false); $('btnPRestart').onclick = () => { setPause(false); startDuel(selected, endless); }; $('btnPMenu').onclick = () => { setPause(false); toTitle(); };
function toTitle() { setPause(false); hideLineup(); show('title'); setBoss(BOSSES[selected]); }
function toggleMute() { audio.setMuted(!audio.muted); $('mute').textContent = audio.muted ? 'SOUND OFF' : 'SOUND ON'; }
$('mute').onclick = e => { (e.target as HTMLElement).blur(); toggleMute(); };
$('btnStart').onclick = () => startDuel(0);
$('btnRoster').onclick = () => { audio.start(); endless = false; buildCards(); show('roster'); };
$('btnEndless').onclick = () => { wins = 0; startDuel(Math.floor(Math.random() * 5), true); };
$('btnBack').onclick = toTitle; $('btnFight').onclick = () => endless ? (wins = 0, startDuel(Math.floor(Math.random() * 5), true)) : startDuel(selected);
$('btnMenu').onclick = toTitle; $('btnRetry').onclick = () => { if (endless) wins = 0; startDuel(endless ? Math.floor(Math.random() * 5) : selected, endless); };
$('btnNext').onclick = () => { if (artsOpen) return; const keepHp = P.hp; showArts(() => { if (endless) startDuel(Math.floor(Math.random() * 5), true); else startDuel(Math.min(4, selected + 1)); if (endless) P.hp = Math.min(100, keepHp + (arts[arts.length - 1] === 'IRON' ? 20 : 0)); }); };

// ---------- update ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), curLook = new THREE.Vector3(0, 1.3, 0);
function updatePlayer(dt: number) {
  const f = player; P.dashCd -= dt; P.dashT += dt; P.st -= dt;
  if (gt - P.lastPost > 1.2) P.posture = Math.max(0, P.posture - 16 * dt);
  const T = f.T; f.rate = 16;
  if (P.state === 'slash') { P.st += 2 * dt; const s = P.st; // st counts up while slashing
    if (s < 0.07) { windPose(f, P.slashDir, false, T); f.rate = 34; } else if (s < 0.32) { followPose(f, P.slashDir, false, T); f.rate = 26; } else P.state = 'idle';
    if (!P.slashHit && s >= 0.13) { P.slashHit = true; resolveSlash(); } }
  else if (P.state === 'finisher') { if (P.st > 0.6) { windPose(f, 'H', false, T); f.rate = 40; } else { followPose(f, 'H', false, T); T.crouch = 0.4; T.lean = 0.5; f.rate = 30; } if (P.st <= 0) P.state = 'idle'; }
  else if (P.state === 'stagger') { copyPose(T, NEUTRAL); T.lean = -0.3; T.crouch = 0.2; T.hand.y = 0.95; T.hand.x = 0.2; if (P.st <= 0) P.state = 'idle'; }
  else if (P.state === 'dead') { copyPose(T, NEUTRAL); T.crouch = 0.55; T.lean = 0.7; T.hand.set(0.3, 0.4, 0.4); T.dir.set(0.2, -0.8, 0.5).normalize(); f.rate = 5; }
  else { guardPose(f, P.stance, T, P.state === 'parry' ? 0.12 : 0); if (P.state === 'parry') { f.rate = 32; if (P.st <= 0) P.state = 'idle'; } else f.rate = 20; if (P.guard) T.crouch += 0.06; }
  const dashK = P.dashT < 0.34 ? Math.sin(P.dashT / 0.34 * Math.PI) : 0;
  let tz = 1.45 + dashK * 0.25 - (P.state === 'slash' && P.st > 0.07 ? 0.32 : 0), tx = -P.dashSide * dashK * 0.95, kk = 16;
  if (P.state === 'finisher' && P.st < 0.68) { tz = -2.7; tx = 0.55; kk = 26; if (ghostTimer > 0.04) ghostTimer = 1; }
  pz += (tz - pz) * (1 - Math.exp(-kk * dt)); px += (tx - px) * (1 - Math.exp(-kk * dt)); f.root.position.x = px; f.root.position.z = pz; if (dashK > 0) { T.crouch += 0.2 * dashK; T.lean += 0.25 * dashK; }
  ghostTimer += dt; if ((P.dashT < 0.3 || (P.state === 'finisher' && P.st < 0.68 && P.st > 0.3)) && ghostTimer > 0.06) { ghostTimer = 0; const g = ghosts.find(g => g.life <= 0) || ghosts[0]; g.life = 0.35; g.f.root.visible = true; g.f.root.position.copy(f.root.position); g.f.root.rotation.copy(f.root.rotation); copyPose(g.f.P, f.P); g.f.apply(); }
  for (const g of ghosts) { if (g.life > 0) { g.life -= dt; (g.f.upperR.material as THREE.MeshBasicMaterial).opacity = Math.max(0, g.life / 0.35) * 0.45; if (g.life <= 0) g.f.root.visible = false; } }
}
function updateEnemy(dt: number) {
  const f = enemy; const T = f.T; E.t -= dt;
  if (gt - E.lastPost > 1.3 && E.state !== 'broken' && E.state !== 'dead') E.posture = Math.max(0, E.posture - (3 + 9 * E.vit / 100) * dt);
  const sweepOn = E.state === 'windup' && E.cur?.sweep; const cr = arena.crimsonRing.material as THREE.MeshBasicMaterial;
  cr.opacity = sweepOn ? 0.55 + Math.sin(rt * 26) * 0.35 : Math.max(0, cr.opacity - dt * 3); arena.crimsonRing.position.set(f.root.position.x, 0.02, f.root.position.z + 0.6); arena.crimsonRing.scale.setScalar(1.2 + (sweepOn ? E.el / E.cur!.tel : 0) * 0.4);
  switch (E.state) {
    case 'guard': E.guardT -= dt; if (E.guardT <= 0) { E.guardDir = rndDir(); E.guardT = boss.id === 3 ? 0.7 + Math.random() * 0.6 : 1 + Math.random() * 1.4; }
      guardPose(f, E.guardDir, T); f.rate = 10; if (E.t <= 0 && P.state !== 'dead') { E.queue = pattern(); nextStrike(); } break;
    case 'gap': guardPose(f, E.guardDir, T); if (E.t <= 0) nextStrike(); break;
    case 'windup': { const s = E.cur!; E.el += dt; let d = s.dir;
      if (s.feint && !E.feinted) { d = s.feint; if (E.el >= s.feintAt!) { E.feinted = true; audio.chime(false); } } windPose(f, d, s.sweep, T); f.rate = s.feint && E.feinted ? 30 : 9;
      if (boss.id === 2 && s.dir === 'H' && !s.sweep) { T.hand.x += Math.sin(rt * 60) * 0.01; }
      glint.material.color.setHex(s.sweep ? 0xff2d55 : 0xffc23a); f.updateTip(); glint.position.copy(f.tip); glint.material.opacity = E.el < 0.25 ? Math.sin(E.el / 0.25 * Math.PI) : 0; glint.scale.setScalar(0.9);
      if (E.el >= s.tel) { E.state = 'strike'; E.t = 0.24; followPose(f, s.dir, s.sweep, T); f.rate = 30; audio.whoosh(boss.id === 2); resolveImpact(s); if (boss.id === 2 && (s.dir === 'H' || s.sweep)) { shake = Math.max(shake, 0.3); shock.position.set(0, 0.03, -0.6); shock.scale.setScalar(0.3); (shock.material as THREE.MeshBasicMaterial).opacity = 0.7; (shock.material as THREE.MeshBasicMaterial).color.setHex(0xff5a2a); } }
      break; }
    case 'strike': if (E.recoil > 0) { E.recoil -= dt; T.lean = -0.5; T.crouch = 0.2; T.hand.z = -0.05; T.hand.y = 1.65; T.hand.x *= 1.6; T.dir.set(T.dir.x * 1.5, 0.9, -0.3).normalize(); f.rate = 22; }
      if (E.t <= 0) { const gap = boss.id === 1 ? 0.08 : 0.18; E.recoil = 0; if (E.queue.length) { E.state = 'gap'; E.t = gap * E.sp; } else nextStrike(); } break;
    case 'recover': copyPose(T, NEUTRAL); T.hand.y = 0.9; T.lean = 0.12; T.crouch = 0.15; f.rate = 6; if (E.t <= 0) { E.state = 'guard'; E.t = (boss.id === 0 ? 1.1 : 0.7) + Math.random() * 0.8; } break;
    case 'broken': T.crouch = 0.42; T.lean = 0.55; T.hand.set(-0.3, 0.45, 0.35); T.dir.set(-0.4, -0.7, 0.5).normalize(); T.twist = 0.2; f.rate = 8; if (E.t <= 0) { E.posture = 55; E.state = 'guard'; E.t = 0.6; } break;
    case 'dead': T.crouch = 0.6; T.lean = 0.9; T.hand.set(-0.4, 0.3, 0.3); T.dir.set(-0.6, -0.6, 0.3).normalize(); f.rate = 3; break;
  }
  if (E.state !== 'windup') glint.material.opacity = 0;
  const tl = E.state === 'windup' ? -0.14 : E.state === 'strike' ? (E.recoil > 0 ? -0.42 : 0.42) : E.state === 'broken' ? -0.1 : (E.recoil > 0 ? -0.3 : 0);
  if (E.state === 'guard' || E.state === 'recover') E.recoil = Math.max(0, E.recoil - dt);
  lz += (tl - lz) * (1 - Math.exp(-(E.state === 'strike' ? 22 : 8) * dt)); f.root.position.z = -1.45 + lz;
  f.root.position.x = Math.sin(gt * 0.5) * 0.12; f.haloBoost += ((boss.id === 4 ? storm : 0) - f.haloBoost) * Math.min(1, dt * 2);
}
function updateReticle() {
  const vis = mode === 'duel' && P.state !== 'dead'; ret.visible = vis; if (!vis) return;
  ret.position.copy(player.root.position).setY(1.28); ret.quaternion.copy(camera.quaternion);
  (['H', 'L', 'R'] as Dir[]).forEach(d => { const m = arcs[d].material as THREE.MeshBasicMaterial; const on = P.stance === d; m.opacity = on ? 1 : 0.16; m.color.setHex(on ? (P.guard ? 0xffffff : 0x38bdf8) : 0x9aa4b2);
    const t = tele[d].material as THREE.MeshBasicMaterial; const s = E.state === 'windup' && E.cur ? (E.cur.feint && !E.feinted ? E.cur.feint : E.cur.dir) : null; const show = s === d && !E.cur?.sweep;
    t.opacity = show ? 0.55 + 0.45 * Math.sin(rt * 20) : 0; t.color.setHex(0xffc23a); });
}
function updateHUD() {
  ($('bVit') as HTMLElement).style.width = E.vit + '%'; const pw = E.posture + '%'; ($('bPosL') as HTMLElement).style.width = pw; ($('bPosR') as HTMLElement).style.width = pw;
  document.querySelector('.posture')!.classList.toggle('hot', E.posture > 70); $('bLives').textContent = boss.lives > 1 ? '◆'.repeat(Math.max(E.lives, 0)) : '';
  ($('pHp') as HTMLElement).style.width = P.hp + '%'; ($('pPos') as HTMLElement).style.width = P.posture + '%';
  const cb = $('combo'); cb.style.opacity = P.combo >= 2 ? '1' : '0'; $('comboN').textContent = 'x' + P.combo;
  const t = Math.max(0, gt - P.startT); $('timer').textContent = `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;
}

let last = performance.now(), frames = 0, acc = 0; 
camera.position.set(3.7, 1.65, 5.0); curLook.set(-1.6, 1.35, -1.0);
function tick(now: number) {
  requestAnimationFrame(tick);
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; rt += rdt;
  // adaptive resolution
  frames++; acc += rdt; if (acc > 2) { const avg = acc / frames; if (avg > 0.03 && pr > 1) { pr = Math.max(1, pr - 0.15); renderer.setPixelRatio(pr); composer.setPixelRatio(pr); } frames = 0; acc = 0; }
  let ts = 1; if (paused && mode === 'duel') ts = 0; else if (hitstop > 0) { hitstop -= rdt; ts = 0; } else if (slow > 0) { slow -= rdt; ts = 0.3; }
  const dt = rdt * ts; gt += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (gt >= timers[i].t) { const t = timers.splice(i, 1)[0]; t.fn(); }
  if (mode === 'duel') { updatePlayer(dt); updateEnemy(dt); updateHUD(); audio.fast = E.phase2; audio.intensity = Math.min(3, 0.6 + P.combo * 0.4 + (E.state === 'windup' ? 0.3 : 0) + storm); }
  else { // idle showcase poses
    guardPose(player, 'R', player.T); player.T.crouch = 0.14; player.rate = 4; const t = rt * 0.35;
    if (mode === 'title') { const d: Dir = ['H', 'L', 'R'][Math.floor(rt / 2.2) % 3] as Dir; windPose(enemy, d, false, enemy.T); enemy.rate = 2.5; } else { guardPose(enemy, 'R', enemy.T); enemy.T.crouch = 0.16; enemy.rate = 5; }
    void t; audio.intensity = mode === 'result' ? 0.4 : 0.2; }
  for (const f of lineup) if (f.root.visible) f.update(rdt);
  player.update(dt || rdt * 0.0001); enemy.update(dt || rdt * 0.0001); player.updateTip(); enemy.updateTip();
  player.root.visible = mode !== 'roster' && (mode as string) !== 'lineup'; for (const s of player.scarf) s.mesh.visible = player.root.visible; if (player.trail) player.trail.mesh.visible = player.root.visible;
  sparks.update(ts === 0 ? rdt * 0.6 : dt); { const af = arcFlash.material as THREE.MeshBasicMaterial; if (af.opacity > 0) { af.opacity = Math.max(0, af.opacity - (ts === 0 ? 0 : rdt) * 3); arcFlash.scale.multiplyScalar(1 + (ts === 0 ? 0 : rdt) * 4); } } { const s2 = shock2.material as THREE.MeshBasicMaterial; if (s2.opacity > 0) { s2.opacity = Math.max(0, s2.opacity - rdt * 2.6); shock2.scale.multiplyScalar(1 + rdt * 7); } } arena.update(rt, rdt, storm); audio.storm = storm; audio.update();
  // fx decay
  const fp = (flare as any).power || 1; flare.material.opacity = Math.max(0, flare.material.opacity - dt * 5); flare.scale.setScalar((1.6 - flare.material.opacity) * 0.8 * fp);
  clashLight.intensity = Math.max(0, clashLight.intensity - dt * 120); arena.ringMat.opacity += (arena.ringBase - arena.ringMat.opacity) * Math.min(1, rdt * 3);
  const sm = shock.material as THREE.MeshBasicMaterial; if (sm.opacity > 0) { sm.opacity = Math.max(0, sm.opacity - dt * 2); shock.scale.multiplyScalar(1 + dt * 6); } else sm.color.setHex(0x9fe4ff);
  // camera
  if (mode === 'duel') { camPos.set(1.05, 2.0, 4.5); camLook.set(-0.2, 1.32, -1.4); if (P.state === 'finisher') { camPos.set(2.9, 0.62, 0.2); camLook.set(0, 1.25, -0.9); } else if (E.state === 'broken') { camPos.set(1.6, 0.72, 2.5); camLook.set(0, 1.25, -1.3); } if (P.state === 'dead') camPos.set(0.4, 2.6, 4.2); if (P.state !== 'finisher') { camPos.x += Math.sin(rt * 0.55) * 0.12; camPos.y += Math.sin(rt * 0.8) * 0.05; camPos.z -= Math.min(P.combo, 6) * 0.05; } }
  else if (mode === 'roster') { const h = (boss.style.h ?? 1) + (boss.style.hover ?? 0) * 0.6; camPos.set(0.3, 1.2 * h, 2.4 + (h - 1) * 3.2); camLook.set(0.0, 0.9 * h, -1.45); }
  else if ((mode as string) === 'lineup') { camPos.set(0, 1.35, 6.4); camLook.set(0, 1.12, -0.6); }
  else if (mode === 'result') { camPos.set(2.6, 1.7, 2.8); camLook.set(0, 1.1, -0.6); }
  else { const a = rt * 0.06 + 0.5; camPos.set(Math.sin(a) * 3.2 + 2.2, 1.65, Math.cos(a) * 1.6 + 3.6); camLook.set(-1.6, 1.35, -1.0); }
  const k = 1 - Math.exp(-(mode === 'duel' ? 5 : 2) * rdt); camera.position.lerp(camPos, k); curLook.lerp(camLook, k);
  zoom = Math.max(0, zoom - rdt * 4); shake = Math.max(0, shake - rdt * 1.8); camera.fov = 40 - zoom * 10; camera.updateProjectionMatrix();
  camera.lookAt(curLook); if (zoom > 0) camera.rotateZ(tilt * zoom); if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake * 0.12; camera.position.y += (Math.random() - 0.5) * shake * 0.12; }
  updateReticle(); composer.render();
}
function showLineup() {
  if (!lineup.length) BOSSES.forEach((b, i) => { const f = new Fighter(scene, b.style, -1); f.root.position.set((i - 2) * 1.55, 0, -0.6); lineup.push(f); });
  lineup.forEach((f, i) => { f.root.visible = true; f.scarf.forEach(s => s.mesh.visible = true); gp(f, i === 2 ? 'H' : 'R', f.T); stanceBias(i, f.T); f.haloBoost = 0.6; });
  enemy.root.visible = false; enemy.scarf.forEach(s => s.mesh.visible = false); if (enemy.trail) enemy.trail.mesh.visible = false; show('title'); $('title').classList.remove('show'); mode = 'lineup' as Mode; $('lineup').classList.add('show');
}
function hideLineup() { lineup.forEach(f => { f.root.visible = false; f.scarf.forEach(s => s.mesh.visible = false); if (f.trail) f.trail.mesh.visible = false; }); enemy.root.visible = true; enemy.scarf.forEach(s => s.mesh.visible = true); if (enemy.trail) enemy.trail.mesh.visible = true; $('lineup').classList.remove('show'); }
setBoss(BOSSES[0]); buildCards(); requestAnimationFrame(tick);
requestAnimationFrame(() => requestAnimationFrame(() => { try { OG?.ready?.(); } catch { /* local */ } }));
