import type { AttackSpec, Fighter, Fx, ModeId, WeaponId } from "./types";
import { ARENA_R } from "./arena";

interface LightMove {
  startup: number;
  active: number;
  recovery: number;
  dmg: number;
  po: number;
  range: number;
  arc: number;
  lunge: number;
  knock: number;
}

interface WeaponDef {
  lights: LightMove[];
  heavy: LightMove;
  parry: number;
  dashCd: number;
  move: number;
}

const WEAPON_DEF: Record<WeaponId, WeaponDef> = {
  katana: {
    lights: [
      { startup: 0.1, active: 0.1, recovery: 0.18, dmg: 12, po: 9, range: 2.3, arc: 0.12, lunge: 2.4, knock: 1.4 },
      { startup: 0.08, active: 0.1, recovery: 0.18, dmg: 13, po: 10, range: 2.35, arc: 0.08, lunge: 2.6, knock: 1.6 },
      { startup: 0.12, active: 0.12, recovery: 0.32, dmg: 18, po: 16, range: 2.5, arc: 0.02, lunge: 3.4, knock: 2.4 },
    ],
    heavy: { startup: 0.34, active: 0.14, recovery: 0.4, dmg: 28, po: 26, range: 2.6, arc: -0.05, lunge: 1.8, knock: 3.6 },
    parry: 0.22,
    dashCd: 0.7,
    move: 6.6,
  },
  odachi: {
    lights: [
      { startup: 0.18, active: 0.14, recovery: 0.3, dmg: 20, po: 18, range: 2.65, arc: 0.0, lunge: 1.7, knock: 2.2 },
      { startup: 0.2, active: 0.16, recovery: 0.4, dmg: 28, po: 28, range: 2.8, arc: -0.1, lunge: 2.4, knock: 3.2 },
    ],
    heavy: { startup: 0.42, active: 0.16, recovery: 0.46, dmg: 38, po: 40, range: 2.95, arc: -0.15, lunge: 2.6, knock: 4.4 },
    parry: 0.14,
    dashCd: 0.85,
    move: 5.6,
  },
  twin: {
    lights: [
      { startup: 0.06, active: 0.07, recovery: 0.1, dmg: 7, po: 5, range: 2.05, arc: 0.2, lunge: 3.0, knock: 0.8 },
      { startup: 0.05, active: 0.07, recovery: 0.1, dmg: 7, po: 5, range: 2.05, arc: 0.18, lunge: 3.0, knock: 0.8 },
      { startup: 0.05, active: 0.07, recovery: 0.1, dmg: 8, po: 6, range: 2.1, arc: 0.16, lunge: 3.2, knock: 1 },
      { startup: 0.08, active: 0.09, recovery: 0.22, dmg: 12, po: 10, range: 2.2, arc: 0.08, lunge: 4.2, knock: 1.8 },
    ],
    heavy: { startup: 0.26, active: 0.12, recovery: 0.3, dmg: 18, po: 16, range: 2.25, arc: 0.05, lunge: 3.6, knock: 2.2 },
    parry: 0.16,
    dashCd: 0.48,
    move: 7.3,
  },
};

export function weaponMove(id: WeaponId) {
  return WEAPON_DEF[id].move;
}
export function weaponDashCd(id: WeaponId) {
  return WEAPON_DEF[id].dashCd;
}
export function weaponParry(id: WeaponId) {
  return WEAPON_DEF[id].parry;
}

function specFrom(kind: AttackSpec["kind"], move: LightMove, popup: AttackSpec["popup"], extra?: Partial<AttackSpec>): AttackSpec {
  return {
    kind,
    startup: move.startup,
    active: move.active,
    recovery: move.recovery,
    dmg: move.dmg,
    po: move.po,
    range: move.range,
    arc: move.arc,
    lunge: move.lunge,
    knock: move.knock,
    popup,
    ...extra,
  };
}

let nextId = 1;

export function makeFighter(partial: Partial<Fighter> & Pick<Fighter, "team" | "arch" | "name" | "weapon">): Fighter {
  return {
    id: nextId++,
    x: 0,
    z: 0,
    yaw: 0,
    vx: 0,
    vz: 0,
    kx: 0,
    kz: 0,
    speed: 0,
    hp: 100,
    hpMax: 100,
    posture: 0,
    state: "idle",
    stateT: 0,
    spec: null,
    combo: 0,
    swing: 0,
    hurtSwing: -1,
    iframe: 0,
    riposte: 0,
    poDelay: 0,
    cdDash: 0,
    cdAttack: 0,
    dashT: 0,
    dashDx: 0,
    dashDz: 0,
    staggerDur: 0.5,
    alive: true,
    deadT: 0,
    counted: false,
    aiT: 0.2,
    aiSide: 1,
    pendingParry: -1,
    didHit: false,
    whoosh: false,
    buffer: null,
    runPhase: 0,
    scale: partial.arch === "boss" ? 1.22 : partial.arch === "vanguard" ? 1.12 : 1,
    dmgMul: 1,
    poMul: 1,
    telegraph: 0.35,
    moveMul: 1,
    heavyChance: 0.2,
    blockChance: 0.2,
    revive: false,
    chain: 1,
    ...partial,
  };
}

export interface Sim {
  mode: ModeId;
  phase: "lobby" | "fight" | "results";
  result: "win" | "lose" | null;
  wave: number;
  waveMax: number;
  timer: number;
  kills: number;
  fighters: Fighter[];
  player: Fighter;
  fx: Fx[];
  lockId: number | null;
  time: number;
  waveDelay: number;
  reported: boolean;
  autoLock: boolean;
}

export function createSim(): Sim {
  const player = makeFighter({
    team: "player",
    arch: "player",
    name: "YOU",
    weapon: "katana",
    z: 0,
    yaw: 0.4,
  });
  return {
    mode: "duel",
    phase: "lobby",
    result: null,
    wave: 1,
    waveMax: 1,
    timer: 0,
    kills: 0,
    fighters: [player],
    player,
    fx: [],
    lockId: null,
    time: 0,
    waveDelay: 0,
    reported: false,
    autoLock: false,
  };
}

function pushFx(sim: Sim, fx: Partial<Fx> & Pick<Fx, "type">) {
  if (sim.fx.length > 40) sim.fx.shift();
  sim.fx.push({
    x: 0,
    z: 0,
    y: 1.4,
    amount: 0,
    popup: "white",
    fromX: 0,
    fromZ: 0,
    text: "",
    tone: "cyan",
    targetPlayer: false,
    ...fx,
  });
}

const NAMES = {
  striker: "CRIMSON STRIKER",
  vanguard: "OBSIDIAN RONIN",
  assassin: "COBALT DUELIST",
  boss: "GOLD GRANDMASTER",
} as const;

function tune(f: Fighter, mode: ModeId, wave: number) {
  const scale = mode === "endless" ? 1 + (wave - 1) * 0.14 : mode === "gauntlet" ? 1 + (wave - 1) * 0.06 : 1;
  if (f.arch === "striker") {
    f.hpMax = Math.round(100 * scale);
    f.telegraph = mode === "training" ? 0.58 : 0.36;
    f.moveMul = mode === "training" ? 0.72 : 0.92;
    f.dmgMul = (mode === "training" ? 0.45 : 1) * Math.min(scale, 1.8);
    f.poMul = mode === "training" ? 0.6 : 1;
    f.heavyChance = mode === "training" ? 0.05 : 0.22;
    f.blockChance = mode === "training" ? 0.08 : 0.26;
    f.chain = 2;
    f.weapon = "katana";
  } else if (f.arch === "vanguard") {
    f.hpMax = Math.round(150 * scale);
    f.telegraph = 0.42;
    f.moveMul = 0.72;
    f.dmgMul = 1.05 * Math.min(scale, 1.7);
    f.poMul = 1.25;
    f.heavyChance = 0.48;
    f.blockChance = 0.34;
    f.chain = 1;
    f.weapon = "odachi";
  } else if (f.arch === "assassin") {
    f.hpMax = Math.round(86 * scale);
    f.telegraph = 0.3;
    f.moveMul = 1.12;
    f.dmgMul = 0.9 * Math.min(scale, 1.8);
    f.poMul = 0.85;
    f.heavyChance = 0.12;
    f.blockChance = 0.18;
    f.chain = 2;
    f.weapon = "twin";
  } else if (f.arch === "boss") {
    f.hpMax = 280 + (mode === "endless" ? (wave - 1) * 18 : 0);
    f.telegraph = 0.44;
    f.moveMul = 0.8;
    f.dmgMul = 1.22;
    f.poMul = 1.35;
    f.heavyChance = 0.5;
    f.blockChance = 0.4;
    f.chain = 2;
    f.weapon = "odachi";
  }
  f.hp = f.hpMax;
}

function spawnEnemy(arch: Fighter["arch"], x: number, z: number, mode: ModeId, wave: number, revive = false) {
  const f = makeFighter({
    team: "enemy",
    arch,
    name: arch === "player" ? "YOU" : NAMES[arch],
    weapon: "katana",
    x,
    z,
    yaw: Math.PI,
  });
  tune(f, mode, wave);
  f.revive = revive;
  return f;
}

export function resetPlayer(sim: Sim, weapon: WeaponId) {
  const p = sim.player;
  p.weapon = weapon;
  p.x = 0;
  p.z = 3.1;
  p.yaw = 0;
  p.vx = 0;
  p.vz = 0;
  p.kx = 0;
  p.kz = 0;
  p.hp = 100;
  p.hpMax = 100;
  p.posture = 0;
  p.state = "idle";
  p.stateT = 0;
  p.spec = null;
  p.combo = 0;
  p.alive = true;
  p.deadT = 0;
  p.iframe = 0.35;
  p.riposte = 0;
  p.cdDash = 0;
  p.buffer = null;
  p.counted = false;
}

function clearEnemies(sim: Sim) {
  sim.fighters = sim.fighters.filter((f) => f.team === "player");
  sim.lockId = null;
}

export function startMatch(sim: Sim, mode: ModeId, weapon: WeaponId) {
  sim.mode = mode;
  sim.phase = "fight";
  sim.result = null;
  sim.wave = 1;
  sim.waveMax = mode === "gauntlet" ? 4 : mode === "endless" ? 999 : 1;
  sim.timer = 0;
  sim.kills = 0;
  sim.fx.length = 0;
  sim.reported = false;
  sim.waveDelay = 0;
  sim.autoLock = mode === "duel";
  resetPlayer(sim, weapon);
  clearEnemies(sim);
  spawnWave(sim);
  const title =
    mode === "duel" ? "DUEL" : mode === "gauntlet" ? "WAVE 1" : mode === "endless" ? "WAVE 1" : "DOJO";
  pushFx(sim, { type: "callout", text: title, tone: "cyan" });
  if (sim.autoLock) {
    const e = sim.fighters.find((f) => f.team === "enemy");
    sim.lockId = e ? e.id : null;
  }
}

function spawnWave(sim: Sim) {
  const mode = sim.mode;
  const wave = sim.wave;
  if (mode === "duel") {
    sim.fighters.push(spawnEnemy("striker", 0, -3.2, mode, wave));
  } else if (mode === "training") {
    sim.fighters.push(spawnEnemy("striker", 0, -3.2, mode, wave, true));
  } else if (mode === "gauntlet") {
    const archs: Fighter["arch"][] = ["striker", "vanguard", "assassin", "boss"];
    const arch = archs[Math.min(wave - 1, archs.length - 1)];
    sim.fighters.push(spawnEnemy(arch, 0, -3.3, mode, wave));
  } else {
    const count = Math.min(3, 1 + Math.floor((wave - 1) / 2));
    const order: Fighter["arch"][] = ["striker", "assassin", "vanguard", "striker"];
    for (let i = 0; i < count; i++) {
      const arch = wave % 5 === 0 && i === 0 ? "boss" : order[(wave + i) % order.length];
      const a = -0.6 + (i / Math.max(1, count - 1)) * 1.2;
      const spread = count === 1 ? 0 : a;
      sim.fighters.push(spawnEnemy(arch, Math.sin(spread) * 3.2, -3.4 - Math.abs(spread), mode, wave));
    }
  }
}

export interface Intent {
  mx: number;
  mz: number;
  light: boolean;
  heavy: boolean;
  parry: boolean;
  dash: boolean;
  lock: boolean;
  weapon: WeaponId | null;
}

function begin(f: Fighter, state: Fighter["state"]) {
  f.state = state;
  f.stateT = 0;
  f.didHit = false;
  f.whoosh = false;
}

function startSwing(f: Fighter, spec: AttackSpec, state: "light" | "heavy" | "riposte") {
  f.spec = spec;
  f.swing++;
  begin(f, state);
  if (state !== "riposte") f.riposte = 0;
}

function canAct(f: Fighter) {
  if (!f.alive || f.state === "dead" || f.state === "stagger" || f.state === "dash") return false;
  if (f.state === "idle" || f.state === "run" || f.state === "hit") return true;
  if ((f.state === "light" || f.state === "heavy" || f.state === "riposte") && f.spec) {
    return f.stateT > f.spec.startup + f.spec.active;
  }
  if (f.state === "parry") return f.stateT > 0.04 + weaponParry(f.weapon);
  return false;
}

function tryLight(f: Fighter) {
  const recovering =
    (f.state === "light" || f.state === "heavy" || f.state === "parry" || f.state === "hit") &&
    (f.state === "parry" || f.state === "hit" || (f.spec && f.stateT > f.spec.startup + f.spec.active));
  if (f.riposte > 0 && (f.state === "idle" || f.state === "run" || recovering)) {
    const move = WEAPON_DEF[f.weapon].lights[0];
    startSwing(
      f,
      specFrom("riposte", { ...move, startup: 0.08, active: 0.12, recovery: 0.34, dmg: 36, po: 20, range: 2.7, lunge: 9, knock: 2.4 }, "cyan", {
        unparryable: true,
      }),
      "riposte",
    );
    f.combo = 0;
    return;
  }
  const lights = WEAPON_DEF[f.weapon].lights;
  if ((f.state === "light") && f.spec && f.stateT > f.spec.startup + f.spec.active + f.spec.recovery * 0.35) {
    if (f.combo + 1 < lights.length) f.buffer = "light";
    return;
  }
  if (!canAct(f)) return;
  f.combo = 0;
  const move = lights[0];
  startSwing(f, specFrom("light", move, "white"), "light");
}

function tryHeavy(f: Fighter) {
  if (!canAct(f)) {
    if (f.state === "light" || f.state === "idle" || f.state === "run") f.buffer = "heavy";
    return;
  }
  f.combo = 0;
  const move = WEAPON_DEF[f.weapon].heavy;
  startSwing(f, specFrom("heavy", move, "yellow"), "heavy");
}

function tryParry(f: Fighter) {
  if (!canAct(f) && f.state !== "idle" && f.state !== "run") {
    if (f.state === "light" || f.state === "heavy") {
      if (f.spec && f.stateT > f.spec.startup + f.spec.active) begin(f, "parry");
    }
    return;
  }
  begin(f, "parry");
  f.spec = null;
  f.combo = 0;
}

function tryDash(f: Fighter, mx: number, mz: number) {
  if (f.cdDash > 0) return;
  if (!canAct(f)) return;
  let dx = mx;
  let dz = mz;
  const mag = Math.hypot(dx, dz);
  if (mag < 0.2) {
    dx = -Math.sin(f.yaw);
    dz = -Math.cos(f.yaw);
  } else {
    dx /= mag;
    dz /= mag;
  }
  begin(f, "dash");
  f.dashT = 0.2;
  f.dashDx = dx;
  f.dashDz = dz;
  f.iframe = 0.14;
  f.cdDash = weaponDashCd(f.weapon);
  f.spec = null;
  f.combo = 0;
}

function breakPosture(sim: Sim, f: Fighter) {
  f.posture = 0;
  f.staggerDur = f.arch === "boss" ? 1.25 : 1.05;
  begin(f, "stagger");
  f.spec = null;
  pushFx(sim, { type: "break", x: f.x, z: f.z, y: 1.2 });
  pushFx(sim, { type: "shatter" });
  pushFx(sim, { type: "callout", text: "POSTURE BREAK", tone: "gold" });
}

function killFighter(sim: Sim, f: Fighter) {
  if (!f.alive) return;
  f.alive = false;
  f.hp = 0;
  f.state = "dead";
  f.stateT = 0;
  f.deadT = 0;
  f.spec = null;
  if (f.team === "enemy" && !f.counted) {
    f.counted = true;
    sim.kills++;
    pushFx(sim, { type: "elim", text: f.name, x: f.x, z: f.z, tone: "red" });
    pushFx(sim, { type: "chime" });
    pushFx(sim, { type: "callout", text: `ELIMINATED ${f.name}`, tone: "red" });
  }
}

function applyHit(sim: Sim, attacker: Fighter, target: Fighter, spec: AttackSpec) {
  if (!target.alive || target.iframe > 0 || target.state === "dead") return;
  if (target.hurtSwing === attacker.swing) return;
  const dx = target.x - attacker.x;
  const dz = target.z - attacker.z;
  const dist = Math.hypot(dx, dz) || 0.0001;
  const fx = -Math.sin(attacker.yaw);
  const fz = -Math.cos(attacker.yaw);
  const dot = (fx * dx + fz * dz) / dist;
  const reach = spec.range + Math.max(0, attacker.scale - 1) * 0.45;
  if (dist > reach || dot < spec.arc) return;
  target.hurtSwing = attacker.swing;
  attacker.didHit = true;

  const parryWin = weaponParry(target.weapon);
  const perfect =
    !spec.unparryable &&
    target.state === "parry" &&
    target.stateT > 0.035 &&
    target.stateT < 0.04 + parryWin;

  if (perfect) {
    attacker.staggerDur = 0.62;
    begin(attacker, "stagger");
    attacker.spec = null;
    attacker.posture = Math.min(100, attacker.posture + 16);
    attacker.poDelay = 1;
    target.riposte = 0.9;
    target.posture = Math.max(0, target.posture - 8);
    pushFx(sim, { type: "parry", x: (attacker.x + target.x) * 0.5, z: (attacker.z + target.z) * 0.5, y: 1.25 });
    pushFx(sim, { type: "clang" });
    pushFx(sim, { type: "callout", text: "PERFECT PARRY", tone: "cyan" });
    if (target.team === "player") pushFx(sim, { type: "parry", x: target.x, z: target.z, text: "player" });
    return;
  }

  const dmg = spec.dmg * (attacker.team === "enemy" ? attacker.dmgMul : 1) * (target.state === "stagger" ? 1.35 : 1);
  const po = spec.po * (attacker.team === "enemy" ? attacker.poMul : 1);
  target.hp -= dmg;
  target.posture = Math.min(140, target.posture + po);
  target.poDelay = 1.2;
  target.kx += (dx / dist) * spec.knock;
  target.kz += (dz / dist) * spec.knock;
  pushFx(sim, {
    type: "hit",
    x: target.x,
    z: target.z,
    y: 1.55,
    amount: dmg,
    popup: spec.popup,
    fromX: attacker.x,
    fromZ: attacker.z,
    targetPlayer: target.team === "player",
  });
  if (target.posture >= 100) {
    breakPosture(sim, target);
    attacker.riposte = 0.85;
  } else if (target.state !== "stagger" && target.alive) {
    begin(target, "hit");
    target.spec = null;
  }
  if (target.hp <= 0) killFighter(sim, target);
}

function updateAction(sim: Sim, f: Fighter, dt: number) {
  f.stateT += dt;
  if (!f.whoosh && (f.state === "light" || f.state === "heavy" || f.state === "riposte") && f.stateT > 0.02) {
    f.whoosh = true;
    pushFx(sim, { type: "whoosh" });
  }
  if (f.state === "dash") {
    f.dashT -= dt;
    f.vx = f.dashDx * 16.5;
    f.vz = f.dashDz * 16.5;
    if (f.stateT < 0.04) pushFx(sim, { type: "dash", x: f.x, z: f.z });
    if (f.dashT <= 0) begin(f, "idle");
    return;
  }
  if (f.state === "light" || f.state === "heavy" || f.state === "riposte") {
    const spec = f.spec;
    if (!spec) {
      begin(f, "idle");
      return;
    }
    const t = f.stateT;
    if (t > spec.startup && t < spec.startup + spec.active) {
      const fwdX = -Math.sin(f.yaw);
      const fwdZ = -Math.cos(f.yaw);
      f.vx = fwdX * spec.lunge;
      f.vz = fwdZ * spec.lunge;
      for (const other of sim.fighters) {
        if (other === f || other.team === f.team || !other.alive) continue;
        applyHit(sim, f, other, spec);
      }
    } else {
      f.vx *= Math.exp(-12 * dt);
      f.vz *= Math.exp(-12 * dt);
    }
    if (t >= spec.startup + spec.active + spec.recovery) {
      const lights = WEAPON_DEF[f.weapon].lights;
      if (f.buffer === "light" && f.state === "light" && f.combo + 1 < lights.length && (f.team === "player" || f.didHit)) {
        f.combo += 1;
        f.buffer = null;
        startSwing(f, specFrom("light", lights[f.combo], "white"), "light");
      } else if (f.buffer === "heavy" && f.team === "player") {
        f.buffer = null;
        f.combo = 0;
        startSwing(f, specFrom("heavy", WEAPON_DEF[f.weapon].heavy, "yellow"), "heavy");
      } else {
        f.buffer = null;
        f.combo = 0;
        begin(f, "idle");
        f.spec = null;
      }
    }
    return;
  }
  if (f.state === "parry") {
    f.vx = 0;
    f.vz = 0;
    if (f.stateT > 0.04 + weaponParry(f.weapon) + 0.18) begin(f, "idle");
    return;
  }
  if (f.state === "stagger") {
    f.vx *= Math.exp(-6 * dt);
    f.vz *= Math.exp(-6 * dt);
    if (f.stateT > f.staggerDur) begin(f, "idle");
    return;
  }
  if (f.state === "hit") {
    f.vx *= Math.exp(-8 * dt);
    f.vz *= Math.exp(-8 * dt);
    if (f.stateT > 0.16) begin(f, "idle");
    return;
  }
  if (f.state === "dead") {
    f.vx = 0;
    f.vz = 0;
    f.deadT += dt;
    if (f.revive && f.deadT > 1.25) {
      f.alive = true;
      f.hp = f.hpMax;
      f.posture = 0;
      f.state = "idle";
      f.stateT = 0;
      f.deadT = 0;
      f.counted = false;
      f.x = 0;
      f.z = -3.2;
      f.yaw = Math.PI;
      f.iframe = 0.4;
    }
  }
}

function separate(a: Fighter, b: Fighter) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz);
  const min = 0.86 * ((a.scale + b.scale) * 0.5);
  if (d > 0.0001 && d < min) {
    const p = (min - d) * 0.5;
    const nx = dx / d;
    const nz = dz / d;
    if (a.state !== "dash") {
      a.x -= nx * p;
      a.z -= nz * p;
    }
    if (b.state !== "dash") {
      b.x += nx * p;
      b.z += nz * p;
    }
  }
}

function clampArena(f: Fighter) {
  const d = Math.hypot(f.x, f.z);
  if (d > ARENA_R) {
    f.x = (f.x / d) * ARENA_R;
    f.z = (f.z / d) * ARENA_R;
  }
}

function updateAI(sim: Sim, e: Fighter, dt: number) {
  const p = sim.player;
  if (!e.alive || !p.alive) return;
  const dx = p.x - e.x;
  const dz = p.z - e.z;
  const dist = Math.hypot(dx, dz) || 0.0001;
  e.pendingParry -= dt;
  const threatening =
    (p.state === "light" || p.state === "heavy" || p.state === "riposte") &&
    p.spec &&
    p.stateT < p.spec.startup &&
    dist < 3.1;
  if (threatening && e.pendingParry < -0.5 && Math.random() < e.blockChance && canAct(e)) {
    e.pendingParry = 0.12 + Math.random() * 0.12;
  }
  if (!threatening && e.pendingParry < 0.05) e.pendingParry = -1;
  if (e.pendingParry <= 0 && e.pendingParry > -0.5 && canAct(e)) {
    e.pendingParry = -1;
    tryParry(e);
    return;
  }

  e.aiT -= dt;
  e.cdAttack = Math.max(0, e.cdAttack - dt);
  if (e.aiT <= 0) {
    e.aiT = 0.26 + Math.random() * 0.22;
    if (Math.random() < 0.35) e.aiSide = Math.random() < 0.5 ? -1 : 1;
    if (e.posture > 72 && Math.random() < 0.55 && e.cdDash <= 0 && canAct(e)) {
      tryDash(e, -dx / dist, -dz / dist);
      return;
    }
    const reach = e.arch === "vanguard" || e.arch === "boss" ? 2.45 : 2.15;
    if (dist < reach && e.cdAttack <= 0 && canAct(e)) {
      const heavy = Math.random() < e.heavyChance;
      if (heavy) tryHeavy(e);
      else tryLight(e);
      if (e.spec) e.spec.startup = Math.max(e.spec.startup, e.telegraph);
      e.cdAttack = (e.spec ? e.spec.startup + e.spec.active + e.spec.recovery : 0.5) + 0.28 + Math.random() * 0.35;
      if (sim.mode === "training") e.cdAttack += 0.45;
      return;
    }
  }

  if (!canAct(e) && e.state !== "idle" && e.state !== "run") return;
  let mx = 0;
  let mz = 0;
  let desire = 0;
  if (dist > 2.55) desire = 1;
  else if (dist < 1.55) desire = -0.65;
  mx += (dx / dist) * desire;
  mz += (dz / dist) * desire;
  if (dist < 6) {
    mx += (-dz / dist) * e.aiSide * 0.85;
    mz += (dx / dist) * e.aiSide * 0.85;
  }
  const mag = Math.hypot(mx, mz);
  if (mag > 0.05) {
    mx /= mag;
    mz /= mag;
    const spd = weaponMove(e.weapon) * e.moveMul;
    e.vx = mx * spd;
    e.vz = mz * spd;
    e.state = "run";
    const face = Math.atan2(-dx, -dz);
    e.yaw = dampAngle(e.yaw, face, 8, dt);
    e.runPhase += dt * spd * 1.15;
  } else if (e.state === "run" || e.state === "idle") {
    e.vx = 0;
    e.vz = 0;
    e.state = "idle";
    const face = Math.atan2(-dx, -dz);
    e.yaw = dampAngle(e.yaw, face, 8, dt);
  }
}

export function dampAngle(a: number, b: number, k: number, dt: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * (1 - Math.exp(-k * dt));
}

export function stepSim(sim: Sim, intent: Intent, dt: number) {
  sim.time += dt;
  if (sim.phase === "lobby") {
    const p = sim.player;
    p.state = "idle";
    p.x = 0.72;
    p.z = 0.65;
    p.yaw = Math.PI - 0.5 + Math.sin(sim.time * 0.45) * 0.035;
    p.speed = 0;
    p.alive = true;
    p.hp = p.hpMax;
    return;
  }
  if (sim.phase !== "fight") {
    for (const f of sim.fighters) if (!f.alive) f.deadT += dt;
    return;
  }

  sim.timer += dt;
  const player = sim.player;

  if (intent.weapon && intent.weapon !== player.weapon && canAct(player)) {
    player.weapon = intent.weapon;
    player.combo = 0;
  }
  if (intent.lock) {
    if (sim.lockId != null) sim.lockId = null;
    else {
      let best: Fighter | null = null;
      let bestD = 1e9;
      for (const f of sim.fighters) {
        if (f.team !== "enemy" || !f.alive) continue;
        const d = (f.x - player.x) ** 2 + (f.z - player.z) ** 2;
        if (d < bestD) {
          bestD = d;
          best = f;
        }
      }
      sim.lockId = best ? best.id : null;
    }
  }
  if (sim.lockId != null && !sim.fighters.some((f) => f.id === sim.lockId && f.alive)) {
    sim.lockId = null;
  }

  if (player.alive) {
    player.cdDash = Math.max(0, player.cdDash - dt);
    player.iframe = Math.max(0, player.iframe - dt);
    player.riposte = Math.max(0, player.riposte - dt);
    player.poDelay = Math.max(0, player.poDelay - dt);
    if (player.poDelay === 0 && player.state !== "stagger") player.posture = Math.max(0, player.posture - 16 * dt);

    const locked = sim.fighters.find((f) => f.id === sim.lockId && f.alive);
    const moving = Math.hypot(intent.mx, intent.mz) > 0.12;
    if (player.state === "idle" || player.state === "run") {
      if (moving) {
        const spd = weaponMove(player.weapon);
        player.vx = intent.mx * spd;
        player.vz = intent.mz * spd;
        player.state = "run";
        player.runPhase += dt * spd * 1.2;
        if (!locked) {
          const face = Math.atan2(-intent.mx, -intent.mz);
          player.yaw = dampAngle(player.yaw, face, 12, dt);
        }
      } else {
        player.vx = 0;
        player.vz = 0;
        player.state = "idle";
      }
    }
    if (locked && (player.state === "idle" || player.state === "run" || player.state === "dash")) {
      const face = Math.atan2(-(locked.x - player.x), -(locked.z - player.z));
      player.yaw = dampAngle(player.yaw, face, 14, dt);
    }
    if (intent.dash) tryDash(player, intent.mx, intent.mz);
    if (intent.parry) tryParry(player);
    if (intent.heavy) tryHeavy(player);
    if (intent.light) tryLight(player);

    if (sim.mode === "training" && player.hp < player.hpMax && player.state !== "hit") {
      player.hp = Math.min(player.hpMax, player.hp + 6 * dt);
    }
  } else {
    player.vx = 0;
    player.vz = 0;
    if (sim.mode === "training" && player.deadT > 0.85) {
      player.alive = true;
      player.hp = player.hpMax;
      player.posture = 0;
      player.state = "idle";
      player.iframe = 0.6;
      player.deadT = 0;
      pushFx(sim, { type: "callout", text: "RESET", tone: "cyan" });
    }
  }

  for (const f of sim.fighters) {
    if (f.team === "enemy") {
      f.cdDash = Math.max(0, f.cdDash - dt);
      f.iframe = Math.max(0, f.iframe - dt);
      f.riposte = Math.max(0, f.riposte - dt);
      f.poDelay = Math.max(0, f.poDelay - dt);
      if (f.poDelay === 0 && f.alive && f.state !== "stagger") f.posture = Math.max(0, f.posture - 12 * dt);
      if (f.alive && f.state !== "dead") updateAI(sim, f, dt);
    }
  }

  for (const f of sim.fighters) updateAction(sim, f, dt);

  for (const f of sim.fighters) {
    if (f.state === "dead") continue;
    f.kx *= Math.exp(-7 * dt);
    f.kz *= Math.exp(-7 * dt);
    f.x += (f.vx + f.kx) * dt;
    f.z += (f.vz + f.kz) * dt;
    f.speed = Math.hypot(f.vx, f.vz);
    clampArena(f);
  }
  for (let i = 0; i < sim.fighters.length; i++) {
    for (let j = i + 1; j < sim.fighters.length; j++) {
      const a = sim.fighters[i];
      const b = sim.fighters[j];
      if (!a.alive || !b.alive) continue;
      separate(a, b);
    }
  }

  if (!player.alive && sim.mode !== "training" && !sim.reported) {
    sim.phase = "results";
    sim.result = "lose";
    sim.reported = true;
    return;
  }

  const enemies = sim.fighters.filter((f) => f.team === "enemy");
  const allDown = enemies.length > 0 && enemies.every((f) => !f.alive && !f.revive);
  if (allDown && sim.waveDelay <= 0 && sim.phase === "fight") {
    if (sim.mode === "endless" || sim.wave < sim.waveMax) {
      if (sim.mode !== "training") sim.waveDelay = sim.mode === "endless" ? 0.75 : 1.05;
    } else if (!sim.reported && sim.mode !== "training") {
      sim.phase = "results";
      sim.result = "win";
      sim.reported = true;
    }
  }
  if (sim.waveDelay > 0) {
    sim.waveDelay -= dt;
    if (sim.waveDelay <= 0 && sim.phase === "fight") {
      sim.wave += 1;
      sim.fighters = sim.fighters.filter((f) => f.team === "player");
      spawnWave(sim);
      pushFx(sim, { type: "callout", text: `WAVE ${sim.wave}`, tone: "cyan" });
      player.iframe = Math.max(player.iframe, 0.4);
    }
  }
  sim.fighters = sim.fighters.filter((f) => f.team === "player" || f.alive || f.deadT < 1.6);
}

export function lobbyWeapon(sim: Sim, weapon: WeaponId) {
  sim.player.weapon = weapon;
}
