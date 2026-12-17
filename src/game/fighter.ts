import * as THREE from "three";
import type { Arch, Fighter, WeaponId } from "./types";
import { basic, pbr } from "./materials";

export interface Look {
  armor: string;
  cloth: string;
  vest: string;
  trim: string;
  scarf: string;
  blade: string;
  metal: string;
  skin: string;
  hair: string;
}

export const LOOKS: Record<Arch, Look> = {
  player: {
    armor: "#27313f",
    cloth: "#394658",
    vest: "#196d70",
    trim: "#3ce7ff",
    scarf: "#124f57",
    blade: "#f2fdff",
    metal: "#d6e0ea",
    skin: "#d38b5d",
    hair: "#241711",
  },
  striker: {
    armor: "#881d27",
    cloth: "#2b1418",
    vest: "#ce4440",
    trim: "#ffb4a8",
    scarf: "#681420",
    blade: "#fff0ea",
    metal: "#f3e4dc",
    skin: "#c47a4e",
    hair: "#281410",
  },
  vanguard: {
    armor: "#181b22",
    cloth: "#111419",
    vest: "#2b303b",
    trim: "#a2b8cc",
    scarf: "#1e232e",
    blade: "#e8eef4",
    metal: "#c5ced6",
    skin: "#b98462",
    hair: "#101218",
  },
  assassin: {
    armor: "#153874",
    cloth: "#101828",
    vest: "#1f56b0",
    trim: "#9fd0ff",
    scarf: "#14325e",
    blade: "#f4f8ff",
    metal: "#d5e2f0",
    skin: "#c88858",
    hair: "#141820",
  },
  boss: {
    armor: "#c08d2a",
    cloth: "#3a2a12",
    vest: "#e8c25a",
    trim: "#fff1c2",
    scarf: "#8a6420",
    blade: "#fff8e8",
    metal: "#fff4d4",
    skin: "#d09868",
    hair: "#3a2c14",
  },
};

interface Mats {
  armor: THREE.MeshStandardMaterial;
  cloth: THREE.MeshStandardMaterial;
  vest: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  scarf: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  blades: THREE.MeshStandardMaterial[];
}

export interface FighterView {
  root: THREE.Group;
  bob: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  scarf: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  foreL: THREE.Group;
  foreR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shinL: THREE.Group;
  shinR: THREE.Group;
  katana: THREE.Group;
  odachi: THREE.Group;
  twinR: THREE.Group;
  twinL: THREE.Group;
  dome: THREE.Mesh;
  mats: Mats;
  arch: Arch;
}

function lathe(pts: [number, number][], seg = 16) {
  return new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    seg,
  );
}

function swordGeo(len: number, width: number, curve: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0.02);
  s.quadraticCurveTo(width * 0.56, len * 0.16, width * 0.24 + curve * 0.32, len * 0.54);
  s.quadraticCurveTo(curve * 0.88, len * 0.86, curve * 0.18, len);
  s.quadraticCurveTo(-width * 0.12 + curve * 0.22, len * 0.84, -width * 0.68, len * 0.42);
  s.quadraticCurveTo(-width * 0.32, len * 0.12, -width * 0.05, 0.02);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.translate(0, 0, -0.011);
  return g;
}

const GEO = {
  // Broad V-tapered athletic chest extending slightly below y=0 to join seamlessly with waist/pelvis
  torso: lathe([
    [0.145, -0.05],
    [0.15, 0.03],
    [0.168, 0.14],
    [0.198, 0.28],
    [0.212, 0.4],
    [0.182, 0.48],
    [0.115, 0.53],
  ], 18),
  chestPlate: new THREE.BoxGeometry(0.24, 0.14, 0.045),
  backPack: new THREE.BoxGeometry(0.24, 0.24, 0.08),
  waistCore: new THREE.CylinderGeometry(0.152, 0.162, 0.16, 16),
  pelvis: new THREE.SphereGeometry(0.168, 16, 12),
  belt: new THREE.TorusGeometry(0.168, 0.032, 8, 20),
  buckle: new THREE.BoxGeometry(0.08, 0.06, 0.04),
  pouch: new THREE.BoxGeometry(0.075, 0.11, 0.058),
  // Sculpted hero head (~0.8x previous oversized sphere)
  skull: new THREE.SphereGeometry(0.155, 18, 14),
  jaw: new THREE.SphereGeometry(0.115, 14, 10),
  hairBase: new THREE.SphereGeometry(0.164, 16, 12),
  hairCrown: new THREE.CapsuleGeometry(0.088, 0.12, 5, 10),
  hairSweep: new THREE.CapsuleGeometry(0.055, 0.13, 4, 8),
  headband: new THREE.TorusGeometry(0.156, 0.022, 6, 18),
  visor: new THREE.CylinderGeometry(0.162, 0.158, 0.066, 16, 1, true, Math.PI * 0.66, Math.PI * 0.68),
  earComm: new THREE.CylinderGeometry(0.026, 0.026, 0.03, 8),
  neck: new THREE.CylinderGeometry(0.068, 0.088, 0.13, 12),
  collar: new THREE.TorusGeometry(0.118, 0.028, 8, 16),
  // Muscular arms & layered pauldrons
  pauldron: new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68),
  pauldronTrim: new THREE.TorusGeometry(0.104, 0.014, 6, 14),
  upper: new THREE.CapsuleGeometry(0.074, 0.2, 6, 12),
  armBand: new THREE.TorusGeometry(0.075, 0.012, 6, 14),
  fore: new THREE.CapsuleGeometry(0.064, 0.19, 5, 10),
  hand: new THREE.SphereGeometry(0.056, 12, 10),
  // Athletic thighs, knee pads, calves, boots
  thigh: new THREE.CapsuleGeometry(0.106, 0.27, 6, 12),
  knee: new THREE.BoxGeometry(0.125, 0.115, 0.115),
  shin: new THREE.CapsuleGeometry(0.078, 0.24, 5, 10),
  bootCuff: new THREE.CylinderGeometry(0.09, 0.082, 0.12, 10),
  boot: new THREE.CapsuleGeometry(0.078, 0.13, 4, 10),
  toe: new THREE.SphereGeometry(0.078, 10, 8),
  // Accessories
  strap: new THREE.CapsuleGeometry(0.022, 0.48, 3, 6),
  strapThin: new THREE.CapsuleGeometry(0.01, 0.48, 2, 5),
  scarf: new THREE.CapsuleGeometry(0.036, 0.5, 4, 8),
  // Weapons
  katana: swordGeo(1.04, 0.068, 0.11),
  odachi: swordGeo(1.32, 0.086, 0.15),
  twin: swordGeo(0.68, 0.05, 0.07),
  guard: new THREE.TorusGeometry(0.064, 0.012, 6, 16),
  guardCore: new THREE.CylinderGeometry(0.058, 0.058, 0.014, 12),
  grip: new THREE.CylinderGeometry(0.018, 0.02, 0.2, 8),
  pommel: new THREE.SphereGeometry(0.028, 8, 6),
};

function cast(mesh: THREE.Mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function weapon(
  geo: THREE.BufferGeometry,
  len: number,
  blade: THREE.Material,
  metal: THREE.Material,
  gripMat: THREE.Material,
  trimMat: THREE.Material,
) {
  const g = new THREE.Group();
  const bladeMesh = cast(new THREE.Mesh(geo, blade));
  bladeMesh.scale.z = 1.15;
  const guardRing = new THREE.Mesh(GEO.guard, trimMat);
  guardRing.rotation.x = Math.PI / 2;
  guardRing.position.y = 0.018;
  const guardDisk = new THREE.Mesh(GEO.guardCore, metal);
  guardDisk.position.y = 0.018;
  const grip = new THREE.Mesh(GEO.grip, gripMat);
  grip.position.y = -0.095;
  const pom = new THREE.Mesh(GEO.pommel, metal);
  pom.position.y = -0.2;
  const tip = new THREE.Object3D();
  tip.name = "tip";
  tip.position.set(0, len, 0);
  g.add(bladeMesh, guardRing, guardDisk, grip, pom, tip);
  return g;
}

function arm(side: -1 | 1, parent: THREE.Group, mats: Mats) {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.235, 0.41, 0);
  parent.add(pivot);

  // Layered shoulder pauldron nestled into the V-tapered chest
  const pauldron = cast(new THREE.Mesh(GEO.pauldron, mats.armor));
  pauldron.scale.set(1.18, 0.92, 1.08);
  pauldron.position.set(side * 0.015, 0.02, 0);
  pauldron.rotation.z = side * -0.28;
  pivot.add(pauldron);

  const pTrim = new THREE.Mesh(GEO.pauldronTrim, mats.trim);
  pTrim.rotation.x = Math.PI / 2;
  pTrim.rotation.y = side * -0.28;
  pTrim.position.set(side * 0.02, -0.015, 0);
  pivot.add(pTrim);

  const upper = cast(new THREE.Mesh(GEO.upper, mats.skin));
  upper.position.y = -0.17;
  pivot.add(upper);

  // Tactical bicep band
  const band = new THREE.Mesh(GEO.armBand, mats.trim);
  band.rotation.x = Math.PI / 2;
  band.position.y = -0.14;
  pivot.add(band);

  const elbow = new THREE.Group();
  elbow.position.y = -0.32;
  pivot.add(elbow);

  const fore = cast(new THREE.Mesh(GEO.fore, mats.armor));
  fore.position.y = -0.145;
  elbow.add(fore);

  const cuff = new THREE.Mesh(GEO.armBand, mats.trim);
  cuff.scale.set(0.92, 0.92, 0.92);
  cuff.position.y = -0.05;
  cuff.rotation.x = Math.PI / 2;
  elbow.add(cuff);

  const fist = cast(new THREE.Mesh(GEO.hand, mats.armor));
  fist.scale.set(1.05, 0.9, 1.15);
  fist.position.y = -0.3;
  elbow.add(fist);

  return { pivot, elbow };
}

function leg(side: -1 | 1, parent: THREE.Group, mats: Mats) {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.115, -0.03, 0);
  parent.add(pivot);

  const thigh = cast(new THREE.Mesh(GEO.thigh, mats.cloth));
  thigh.scale.set(1.04, 1.0, 1.08);
  thigh.position.y = -0.21;
  pivot.add(thigh);

  const knee = new THREE.Group();
  knee.position.y = -0.43;
  pivot.add(knee);

  // Angled armored knee pad bridging thigh and shin cleanly
  const pad = cast(new THREE.Mesh(GEO.knee, mats.armor));
  pad.position.set(0, 0.02, -0.045);
  pad.rotation.x = 0.16;
  knee.add(pad);

  const shin = cast(new THREE.Mesh(GEO.shin, mats.cloth));
  shin.position.y = -0.19;
  knee.add(shin);

  const bootCuff = cast(new THREE.Mesh(GEO.bootCuff, mats.armor));
  bootCuff.position.y = -0.26;
  knee.add(bootCuff);

  const boot = cast(new THREE.Mesh(GEO.boot, mats.armor));
  boot.position.y = -0.37;
  knee.add(boot);

  const toe = cast(new THREE.Mesh(GEO.toe, mats.armor));
  toe.scale.set(1.08, 0.62, 1.48);
  toe.position.set(0, -0.415, -0.055);
  knee.add(toe);

  return { pivot, knee };
}

export function createFighterView(arch: Arch): FighterView {
  const look = LOOKS[arch];
  const mats: Mats = {
    armor: pbr(look.armor, 0.68, 0.12),
    cloth: pbr(look.cloth, 0.84, 0.04),
    vest: pbr(look.vest, 0.6, 0.08),
    trim: pbr(look.trim, 0.3, 0.25, look.trim, arch === "player" ? 0.95 : 0.35),
    scarf: pbr(look.scarf, 0.78, 0.02),
    skin: pbr(look.skin, 0.8, 0.0),
    hair: pbr(look.hair, 0.72, 0.06),
    metal: pbr(look.metal, 0.28, 0.78),
    blades: [0, 1, 2, 3].map(() => pbr(look.blade, 0.18, 0.82, look.trim, 0.42)),
  };

  const root = new THREE.Group();
  const bob = new THREE.Group();
  root.add(bob);

  // Seamless hips + waist + tactical utility belt
  const hips = new THREE.Group();
  hips.position.y = 0.93;
  bob.add(hips);

  const pelvis = cast(new THREE.Mesh(GEO.pelvis, mats.cloth));
  pelvis.scale.set(1.18, 0.78, 0.9);
  pelvis.position.y = -0.01;
  hips.add(pelvis);

  const waistCore = cast(new THREE.Mesh(GEO.waistCore, mats.armor));
  waistCore.scale.set(1.08, 1, 0.86);
  waistCore.position.y = 0.07;
  hips.add(waistCore);

  const belt = cast(new THREE.Mesh(GEO.belt, mats.armor));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.12, 0.9, 1);
  belt.position.y = 0.06;
  hips.add(belt);

  const buckle = new THREE.Mesh(GEO.buckle, mats.metal);
  buckle.position.set(0, 0.06, -0.155);
  hips.add(buckle);

  for (const side of [-1, 1]) {
    const pouch = cast(new THREE.Mesh(GEO.pouch, mats.armor));
    pouch.position.set(side * 0.185, 0.01, 0.03);
    pouch.rotation.z = side * -0.12;
    hips.add(pouch);
  }

  // Broad V-tapered armored torso joined directly to waist
  const torso = new THREE.Group();
  torso.position.y = 0.09;
  hips.add(torso);

  const chest = cast(new THREE.Mesh(GEO.torso, mats.vest));
  chest.scale.set(1.12, 1, 0.78);
  chest.position.y = 0.01;
  torso.add(chest);

  const chestPlate = cast(new THREE.Mesh(GEO.chestPlate, mats.armor));
  chestPlate.position.set(0, 0.34, -0.142);
  chestPlate.rotation.x = -0.14;
  torso.add(chestPlate);

  const backPack = cast(new THREE.Mesh(GEO.backPack, mats.armor));
  backPack.position.set(0, 0.3, 0.145);
  torso.add(backPack);

  const strap = new THREE.Mesh(GEO.strap, mats.armor);
  strap.position.set(0, 0.28, -0.165);
  strap.rotation.set(0.08, 0, -0.65);
  const strapLine = new THREE.Mesh(GEO.strapThin, mats.trim);
  strapLine.position.set(0, 0.28, -0.18);
  strapLine.rotation.copy(strap.rotation);
  torso.add(strap, strapLine);

  const backStrap = new THREE.Mesh(GEO.strap, mats.armor);
  backStrap.position.set(0, 0.28, 0.175);
  backStrap.rotation.set(-0.08, 0, 0.65);
  const backStrapLine = new THREE.Mesh(GEO.strapThin, mats.trim);
  backStrapLine.position.set(0, 0.28, 0.19);
  backStrapLine.rotation.copy(backStrap.rotation);
  torso.add(backStrap, backStrapLine);

  const collar = cast(new THREE.Mesh(GEO.collar, mats.armor));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.5;
  torso.add(collar);

  const neck = cast(new THREE.Mesh(GEO.neck, mats.skin));
  neck.position.y = 0.55;
  torso.add(neck);

  // Sculpted stylized hero head with swept hair, headband, and glowing tactical visor
  const head = new THREE.Group();
  head.position.y = 0.66;
  torso.add(head);

  const skull = cast(new THREE.Mesh(GEO.skull, mats.skin));
  skull.scale.set(0.96, 1.06, 0.98);
  const jaw = cast(new THREE.Mesh(GEO.jaw, mats.skin));
  jaw.scale.set(0.94, 0.72, 0.86);
  jaw.position.set(0, -0.075, -0.025);

  const hairBase = cast(new THREE.Mesh(GEO.hairBase, mats.hair));
  hairBase.scale.set(1.02, 0.76, 1.06);
  hairBase.position.set(0, 0.06, 0.015);

  const hairCrown = cast(new THREE.Mesh(GEO.hairCrown, mats.hair));
  hairCrown.position.set(0, 0.145, 0.015);
  hairCrown.rotation.x = 0.68;

  const hairSweepL = cast(new THREE.Mesh(GEO.hairSweep, mats.hair));
  hairSweepL.position.set(-0.075, 0.125, -0.005);
  hairSweepL.rotation.set(0.55, 0, 0.28);

  const hairSweepR = cast(new THREE.Mesh(GEO.hairSweep, mats.hair));
  hairSweepR.position.set(0.075, 0.125, -0.005);
  hairSweepR.rotation.set(0.55, 0, -0.28);

  const headband = new THREE.Mesh(GEO.headband, mats.armor);
  headband.rotation.x = Math.PI / 2 - 0.12;
  headband.position.set(0, 0.055, 0.0);

  // Curved glowing tactical visor across eyes
  const visor = new THREE.Mesh(GEO.visor, mats.trim);
  visor.position.set(0, 0.012, -0.006);

  const earL = new THREE.Mesh(GEO.earComm, mats.armor);
  earL.rotation.z = Math.PI / 2;
  earL.position.set(-0.155, -0.005, 0.005);
  const earR = new THREE.Mesh(GEO.earComm, mats.armor);
  earR.rotation.z = Math.PI / 2;
  earR.position.set(0.155, -0.005, 0.005);

  head.add(skull, jaw, hairBase, hairCrown, hairSweepL, hairSweepR, headband, visor, earL, earR);

  const scarf = new THREE.Group();
  scarf.position.set(0.08, 0.46, 0.15);
  torso.add(scarf);
  const sash = cast(new THREE.Mesh(GEO.scarf, mats.scarf));
  sash.position.y = -0.25;
  scarf.add(sash);

  const aL = arm(-1, torso, mats);
  const aR = arm(1, torso, mats);
  const lL = leg(-1, hips, mats);
  const lR = leg(1, hips, mats);

  const katana = weapon(GEO.katana, 1.04, mats.blades[0], mats.metal, mats.armor, mats.trim);
  const odachi = weapon(GEO.odachi, 1.32, mats.blades[1], mats.metal, mats.armor, mats.trim);
  const twinR = weapon(GEO.twin, 0.68, mats.blades[2], mats.metal, mats.armor, mats.trim);
  const twinL = weapon(GEO.twin, 0.68, mats.blades[3], mats.metal, mats.armor, mats.trim);

  const handR = new THREE.Group();
  handR.position.set(0, -0.32, 0);
  aR.elbow.add(handR);
  handR.add(katana, odachi, twinR);

  const handL = new THREE.Group();
  handL.position.set(0, -0.32, 0);
  aL.elbow.add(handL);
  handL.add(twinL);

  for (const w of [katana, odachi, twinR]) w.rotation.set(-1.18, 0.08, 0.34);
  twinL.rotation.set(-1.18, -0.08, -0.34);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
    new THREE.MeshBasicMaterial({
      color: "#8af6ff",
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  dome.position.y = 1.2;
  dome.visible = false;
  bob.add(dome);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), basic("#0c141c", 0.36));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  shadow.renderOrder = 1;
  root.add(shadow);

  const view: FighterView = {
    root,
    bob,
    torso,
    head,
    scarf,
    armL: aL.pivot,
    armR: aR.pivot,
    foreL: aL.elbow,
    foreR: aR.elbow,
    legL: lL.pivot,
    legR: lR.pivot,
    shinL: lL.knee,
    shinR: lR.knee,
    katana,
    odachi,
    twinR,
    twinL,
    dome,
    mats,
    arch,
  };
  applyLook(view, arch);
  setWeapon(view, "katana");
  return view;
}

export function applyLook(view: FighterView, arch: Arch) {
  const look = LOOKS[arch];
  view.arch = arch;
  view.mats.armor.color.set(look.armor);
  view.mats.cloth.color.set(look.cloth);
  view.mats.vest.color.set(look.vest);
  view.mats.trim.color.set(look.trim);
  view.mats.trim.emissive.set(look.trim);
  view.mats.trim.emissiveIntensity = arch === "player" ? 0.95 : 0.35;
  view.mats.scarf.color.set(look.scarf);
  view.mats.skin.color.set(look.skin);
  view.mats.hair.color.set(look.hair);
  view.mats.metal.color.set(look.metal);
  for (const b of view.mats.blades) {
    b.color.set(look.blade);
    b.emissive.set(look.trim);
    b.emissiveIntensity = arch === "player" ? 0.5 : 0.22;
  }
  const domeMat = view.dome.material as THREE.MeshBasicMaterial;
  domeMat.color.set(arch === "player" ? "#8af6ff" : look.trim);
  view.bob.scale.setScalar(arch === "boss" ? 1.18 : arch === "vanguard" ? 1.08 : 1);
}

export function setWeapon(view: FighterView, weaponId: WeaponId) {
  view.katana.visible = weaponId === "katana";
  view.odachi.visible = weaponId === "odachi";
  view.twinR.visible = weaponId === "twin";
  view.twinL.visible = weaponId === "twin";
}

export function setTelegraph(view: FighterView, level: 0 | 1 | 2) {
  const look = LOOKS[view.arch];
  const col = level === 2 ? "#ff3b32" : level === 1 ? "#ffc14a" : look.trim;
  const inten = level === 0 ? (view.arch === "player" ? 0.5 : 0.22) : level === 2 ? 1.45 : 1.0;
  for (const b of view.mats.blades) {
    b.emissive.set(col);
    b.emissiveIntensity = inten;
  }
}

interface Pose {
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  headX: number;
  armLX: number;
  armLY: number;
  armLZ: number;
  foreLX: number;
  armRX: number;
  armRY: number;
  armRZ: number;
  foreRX: number;
  legLX: number;
  legRX: number;
  shinLX: number;
  shinRX: number;
  scarfZ: number;
  scarfX: number;
  bob: number;
  drop: number;
}

function poseIdle(f: Fighter, time: number): Pose {
  const b = Math.sin(time * 2.1 + f.id);
  const w = f.weapon;
  // Heroic forward-ready blade stance (elbows bent forward via +foreX, katana angled diagonally across chest)
  const base: Pose = {
    torsoX: 0.04 + b * 0.012,
    torsoY: -0.12 + b * 0.02,
    torsoZ: 0.01,
    headX: -0.03,
    armLX: 0.34,
    armLY: 0.38,
    armLZ: -0.28,
    foreLX: 1.05,
    armRX: 0.42,
    armRY: -0.35,
    armRZ: 0.22,
    foreRX: 1.08,
    legLX: -0.14,
    legRX: 0.18,
    shinLX: 0.22,
    shinRX: 0.18,
    scarfZ: Math.sin(time * 2.8 + f.id) * 0.16,
    scarfX: 0.22 + Math.sin(time * 3.2) * 0.08,
    bob: b * 0.015,
    drop: 0,
  };
  if (w === "odachi") {
    base.armRX = 0.58;
    base.armRY = -0.22;
    base.armRZ = 0.14;
    base.foreRX = 1.24;
    base.armLX = 0.52;
    base.armLY = 0.42;
    base.armLZ = -0.16;
    base.foreLX = 1.15;
    base.torsoX = 0.07;
  } else if (w === "twin") {
    base.armRX = 0.38;
    base.armRY = -0.15;
    base.armRZ = 0.44;
    base.foreRX = 0.96;
    base.armLX = 0.38;
    base.armLY = 0.15;
    base.armLZ = -0.44;
    base.foreLX = 0.96;
  }
  return base;
}

function poseRun(f: Fighter, time: number): Pose {
  const p = f.runPhase;
  const s = Math.sin(p);
  const c = Math.sin(p + Math.PI);
  const pose = poseIdle(f, time);
  pose.torsoX = 0.2;
  pose.torsoY = 0;
  pose.torsoZ = 0;
  pose.bob = Math.abs(Math.sin(p * 2)) * 0.055;
  pose.legLX = s * 0.68;
  pose.legRX = c * 0.68;
  pose.shinLX = Math.max(0.14, Math.sin(p + 0.4)) * 0.95;
  pose.shinRX = Math.max(0.14, Math.sin(p + Math.PI + 0.4)) * 0.95;
  pose.armRX = 0.45 + c * 0.38;
  pose.armLX = 0.35 + s * 0.34;
  pose.foreRX = 0.92;
  pose.foreLX = 0.82;
  pose.scarfX = 0.55;
  pose.scarfZ = Math.sin(p) * 0.2;
  return pose;
}

function attackPose(f: Fighter, time: number): Pose {
  const pose = poseIdle(f, time);
  const spec = f.spec;
  if (!spec) return pose;
  const swingEnd = spec.startup + spec.active;
  const total = swingEnd + spec.recovery;
  const u = Math.min(1, f.stateT / Math.max(0.0001, swingEnd));
  const recover = f.stateT > swingEnd ? (f.stateT - swingEnd) / Math.max(0.0001, spec.recovery) : 0;
  const swing = Math.sin(Math.min(1, u) * Math.PI);
  const dir = f.combo % 2 === 0 ? 1 : -1;
  pose.torsoY = dir * swing * (spec.kind === "heavy" ? 0.9 : 0.62) * (1 - recover);
  pose.torsoX = 0.1 + swing * (spec.kind === "heavy" ? 0.5 : 0.28);
  pose.torsoZ = dir * swing * 0.16;
  if (f.weapon === "twin") {
    const side = dir > 0;
    pose.armRX = 0.35 + (side ? swing * 1.55 : 0.25);
    pose.armRZ = 0.35 + (side ? swing * 0.45 : 0.45);
    pose.foreRX = 0.55 + swing * 0.35;
    pose.armLX = 0.35 + (!side ? swing * 1.55 : 0.25);
    pose.armLZ = -0.35 - (!side ? swing * 0.45 : 0.45);
    pose.foreLX = 0.55 + swing * 0.35;
  } else if (spec.kind === "heavy" || f.weapon === "odachi") {
    const wind = u < 0.45 ? u / 0.45 : 1;
    const cut = u < 0.45 ? 0 : (u - 0.45) / 0.55;
    pose.armRX = 0.15 + wind * -0.55 + cut * 2.15;
    pose.armRZ = 0.15;
    pose.foreRX = 0.45 + wind * 0.85 - cut * 0.35;
    pose.armLX = 0.25 + wind * 0.35;
    pose.torsoX = -0.28 * wind + 0.6 * cut;
  } else {
    pose.armRX = 0.35 + swing * 1.25;
    pose.armRZ = 0.15 + dir * swing * 1.2;
    pose.foreRX = 0.55 + swing * 0.35;
    pose.armLX = 0.22;
    pose.armLZ = -0.35;
  }
  pose.legLX = -0.05 + swing * 0.35;
  pose.legRX = 0.12 - swing * 0.2;
  if (total > 0 && recover > 0) pose.torsoX *= 1 - recover * 0.6;
  return pose;
}

export function computePose(f: Fighter, time: number): Pose {
  if (f.state === "dead") {
    const pose = poseIdle(f, time);
    const k = Math.min(1, f.deadT / 0.45);
    pose.drop = k;
    pose.torsoX = -0.15 - k * 0.45;
    pose.armRX = 0.2;
    pose.armLX = 0.2;
    pose.legLX = 0.25;
    pose.legRX = -0.15;
    return pose;
  }
  if (f.state === "run") return poseRun(f, time);
  if (f.state === "dash") {
    const pose = poseRun(f, time);
    pose.torsoX = 0.7;
    pose.armRX = 0.12;
    pose.armLX = 0.12;
    pose.legLX = 0.55;
    pose.legRX = -0.2;
    pose.shinLX = 0.35;
    pose.shinRX = 0.55;
    pose.scarfX = 0.95;
    return pose;
  }
  if (f.state === "light" || f.state === "heavy") return attackPose(f, time);
  if (f.state === "riposte") {
    const pose = poseIdle(f, time);
    const u = Math.min(1, f.stateT / 0.28);
    pose.torsoX = 0.12 + u * 0.6;
    pose.torsoY = u * 0.45;
    pose.armRX = 0.4 + u * 1.45;
    pose.armRZ = 0.1;
    pose.foreRX = 0.45;
    pose.legLX = 0.4 * u;
    pose.legRX = -0.35 * u;
    pose.scarfX = 0.2;
    return pose;
  }
  if (f.state === "parry") {
    const pose = poseIdle(f, time);
    pose.torsoX = -0.12;
    pose.torsoZ = 0;
    pose.armRX = 0.95;
    pose.armRZ = 0.45;
    pose.foreRX = 1.15;
    pose.armLX = 0.85;
    pose.armLZ = -0.45;
    pose.foreLX = 1.1;
    pose.headX = -0.1;
    return pose;
  }
  if (f.state === "stagger" || f.state === "hit") {
    const pose = poseIdle(f, time);
    const mag = f.state === "stagger" ? 1 : 0.55;
    pose.torsoX = -0.42 * mag;
    pose.headX = -0.22 * mag;
    pose.armRX = 0.15;
    pose.armLX = 0.15;
    pose.armRZ = 0.15;
    pose.armLZ = -0.15;
    pose.foreRX = 0.4;
    pose.foreLX = 0.4;
    return pose;
  }
  return poseIdle(f, time);
}

const cur = new Map<number, Pose>();

function damp(a: number, b: number, k: number, dt: number) {
  return a + (b - a) * (1 - Math.exp(-k * dt));
}

export function applyPose(view: FighterView, f: Fighter, time: number, dt: number) {
  const target = computePose(f, time);
  let p = cur.get(f.id);
  if (!p) {
    p = { ...target };
    cur.set(f.id, p);
  }
  const snap = f.state === "parry" || f.state === "light" || f.state === "heavy" || f.state === "riposte";
  const k = snap ? 22 : 10;
  const keys = Object.keys(target) as (keyof Pose)[];
  for (const key of keys) p[key] = damp(p[key], target[key], k, dt);

  view.torso.rotation.set(p.torsoX, p.torsoY, p.torsoZ);
  view.torso.scale.set(1, 1 + Math.sin(time * 2.15 + f.id) * 0.01, 1);
  view.head.rotation.set(p.headX, 0, 0);
  view.armL.rotation.set(p.armLX, p.armLY, p.armLZ);
  view.armR.rotation.set(p.armRX, p.armRY, p.armRZ);
  view.foreL.rotation.set(p.foreLX, 0, 0);
  view.foreR.rotation.set(p.foreRX, 0, 0);
  view.legL.rotation.set(p.legLX, 0, 0);
  view.legR.rotation.set(p.legRX, 0, 0);
  view.shinL.rotation.set(p.shinLX, 0, 0);
  view.shinR.rotation.set(p.shinRX, 0, 0);
  view.scarf.rotation.set(p.scarfX, 0, p.scarfZ);
  view.bob.position.y = p.bob;
  view.bob.rotation.x = p.drop * 1.15;
  view.root.position.set(f.x, 0, f.z);
  view.root.rotation.y = f.yaw;
  view.root.visible = f.hp > 0 || f.deadT < 1.8 || f.team === "player";
  view.dome.visible = f.state === "parry";
  if (f.state === "parry") {
    const mat = view.dome.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.16 + Math.abs(Math.sin(time * 26)) * 0.22;
    view.dome.scale.setScalar(1 + Math.sin(time * 18) * 0.04);
  }
}
