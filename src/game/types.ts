export type ModeId = "duel" | "gauntlet" | "endless" | "training";
export type WeaponId = "katana" | "odachi" | "twin";
export type ScreenId = "lobby" | "career" | "controls" | "settings";
export type Arch = "player" | "striker" | "vanguard" | "assassin" | "boss";
export type FState =
  | "idle"
  | "run"
  | "dash"
  | "light"
  | "heavy"
  | "parry"
  | "stagger"
  | "riposte"
  | "hit"
  | "dead";

export type Popup = "white" | "yellow" | "cyan";

export interface AttackSpec {
  kind: "light" | "heavy" | "riposte";
  startup: number;
  active: number;
  recovery: number;
  dmg: number;
  po: number;
  range: number;
  arc: number;
  lunge: number;
  knock: number;
  popup: Popup;
  unparryable?: boolean;
}

export interface Fighter {
  id: number;
  name: string;
  team: "player" | "enemy";
  arch: Arch;
  weapon: WeaponId;
  x: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  kx: number;
  kz: number;
  speed: number;
  hp: number;
  hpMax: number;
  posture: number;
  state: FState;
  stateT: number;
  spec: AttackSpec | null;
  combo: number;
  swing: number;
  hurtSwing: number;
  iframe: number;
  riposte: number;
  poDelay: number;
  cdDash: number;
  cdAttack: number;
  dashT: number;
  dashDx: number;
  dashDz: number;
  staggerDur: number;
  alive: boolean;
  deadT: number;
  counted: boolean;
  aiT: number;
  aiSide: number;
  pendingParry: number;
  didHit: boolean;
  whoosh: boolean;
  buffer: "light" | "heavy" | null;
  runPhase: number;
  scale: number;
  dmgMul: number;
  poMul: number;
  telegraph: number;
  moveMul: number;
  heavyChance: number;
  blockChance: number;
  revive: boolean;
  chain: number;
}

export interface Fx {
  type:
    | "hit"
    | "parry"
    | "break"
    | "elim"
    | "whoosh"
    | "clang"
    | "thud"
    | "shatter"
    | "chime"
    | "dash"
    | "callout";
  x: number;
  z: number;
  y: number;
  amount: number;
  popup: Popup;
  fromX: number;
  fromZ: number;
  text: string;
  tone: "cyan" | "gold" | "red";
  targetPlayer: boolean;
}

export interface Settings {
  performance: boolean;
  sensitivity: number;
  volume: number;
  muted: boolean;
  showFps: boolean;
  touch: "auto" | "on" | "off";
}

export interface Career {
  wins: number;
  eliminations: number;
  perfectParries: number;
  bestStreak: number;
  streak: number;
}

export interface TouchState {
  x: number;
  y: number;
  strike: boolean;
  heavy: boolean;
  parry: boolean;
  dash: boolean;
  lock: boolean;
}

export interface GameEvent {
  type: "elim" | "parry" | "win" | "lose";
  name?: string;
}

export const MODES: { id: ModeId; title: string; place: string; meta: string; blurb: string; badge: string }[] = [
  {
    id: "duel",
    title: "1V1 DUEL",
    place: "PINE CROSSING",
    meta: "SOLO / 1 BOT",
    blurb: "Outlast one rival in a forested river valley. Read the flash and take the parry.",
    badge: "1V1 DUEL",
  },
  {
    id: "gauntlet",
    title: "BOSS GAUNTLET",
    place: "SHRINE ROAD",
    meta: "SOLO / 4 WAVES",
    blurb: "Four waves on the shrine road. The gold grandmaster is last.",
    badge: "GAUNTLET",
  },
  {
    id: "endless",
    title: "ENDLESS ARENA",
    place: "SUNSET RING",
    meta: "SOLO / WAVES",
    blurb: "Waves that do not stop. Hold the streak until the valley goes quiet.",
    badge: "ENDLESS",
  },
  {
    id: "training",
    title: "TRAINING DOJO",
    place: "QUIET DOJO",
    meta: "SOLO / SPARRING",
    blurb: "Long telegraphs, soft hits, and a striker who stands back up.",
    badge: "TRAINING",
  },
];

export const WEAPONS: { id: WeaponId; name: string; key: string; hint: string }[] = [
  { id: "katana", name: "KATANA", key: "1", hint: "Balanced combo. Wide parry window." },
  { id: "odachi", name: "ODACHI", key: "2", hint: "Slow cleave. Massive posture damage." },
  { id: "twin", name: "TWIN BLADES", key: "3", hint: "Rapid flurry. Short dash cooldown." },
];

export const SAVE_KEY = "parry-zero-save-v1";

export const DEFAULT_SETTINGS: Settings = {
  performance: false,
  sensitivity: 1,
  volume: 0.8,
  muted: false,
  showFps: false,
  touch: "auto",
};

export const DEFAULT_CAREER: Career = {
  wins: 0,
  eliminations: 0,
  perfectParries: 0,
  bestStreak: 0,
  streak: 0,
};

export function rankFor(wins: number) {
  if (wins >= 30) return "ZERO";
  if (wins >= 15) return "PARAGON";
  if (wins >= 8) return "BLADE";
  if (wins >= 3) return "ADEPT";
  return "INITIATE";
}

export function modeById(id: ModeId) {
  return MODES.find((m) => m.id === id) ?? MODES[0];
}
