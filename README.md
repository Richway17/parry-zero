# PARRY // ZERO

**Judges:** start with [JUDGES.md](JUDGES.md), and run `npm ci && npm run verify` for a local check.

A 3D rooftop samurai parry duel in the rain, built with Three.js, TypeScript, and Vite for **OpenGame Game Jam #1 (Fighting Track)**.

**Play live in browser:** https://opengame.io/g/hrmhgi2mbw

## What's new in v2

- **Five backlit boss arenas**: KAZE's bamboo bridge at golden sunset, KAGE's cherry-blossom twilight shrine, AKAI's molten obsidian forge, SHIRO's moonlit mirror temple and ZERO's eclipse citadel.
- **Rim-lit fighters**: dark armor edged in the arena's light, plus glowing blade ribbons in each boss's color.
- **Blade Arts**: after each win you choose 1 of 2 upgrades (Phantom Riposte, Iron Posture, Lightning Dash or Bloodlust Edge).
- **Parry Streak**: chaining perfect parries raises your posture damage and your rank.
- **Duel score**: taiko and koto in the D Hirajoshi scale, with a shakuhachi pad. The key changes for each boss, and the tempo rises in ZERO's second phase.
- **Impact**: heavier clashes, finisher shockwaves and a bass drop on the Zero-Slash.

## Gameplay
- Match your blade stance (**High**, **Left**, or **Right**) to incoming telegraphed strikes and parry at the exact moment of impact.
- **Perfect parries** stagger bosses for lethal ripostes; **crimson sweeps** must be dashed through; breaking a boss's posture unlocks the **Zero-Slash** finisher.
- Five distinct duelists (**KAZE**, **KAGE**, **AKAI**, **SHIRO**, **ZERO**) with S/A/B/C duel ranking plus **Endless Mastery** mode.
- 100% procedural Web Audio duel soundtrack and metallic clash sound effects.

## Controls
- **Mouse** (or `W` / `A` / `D`): Set stance
- **Right-Click** (or `Shift` / `E`): Parry
- **Left-Click** (or `J`): Slash / Riposte / Zero-Slash
- **Space**: Dash
- **Esc**: Pause
- **M**: Mute audio

## Run Locally
```bash
npm install
npm run dev
```

Built by [Richway](https://github.com/Richway17).
