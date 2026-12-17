# JUDGES.md: PARRY // ZERO

PARRY // ZERO is a 3D samurai parry duel built with Three.js, TypeScript and Vite for OpenGame Game Jam #1. This page shows how to check the entry locally in about a minute, where to play it, and where each feature lives in the code.

## 60-second verification

\`\`\`bash
git clone https://github.com/Richway17/parry-zero.git
cd parry-zero
npm ci
npm run verify
\`\`\`

\`npm run verify\` runs \`scripts/verify.mjs\`, a plain Node script with no extra dependencies. It takes a few seconds. The production build goes to a temporary directory, so the repo is not modified.

| Check | What it verifies |
| --- | --- |
| Project files | Required source and config files exist, \`package.json\` matches \`package-lock.json\`, and \`opengame.json\` builds to \`dist\`. |
| Entrypoint & local references | Local files referenced by \`index.html\` exist, relative imports between \`src/*.ts\` files resolve, and every element id and class that \`src/main.ts\` looks up exists in \`index.html\` or is created by the code. |
| TypeScript check | \`tsc --noEmit\` passes under the repo's strict \`tsconfig.json\`. |
| Production build | \`vite build\` succeeds into a temp dir, and the built \`index.html\` points only to files that were produced. |
| Security & bundle hygiene | Source, HTML, CSS and config files contain no private keys or common token formats, \`index.html\` loads no external scripts or CDNs, and the game code makes no network calls (\`fetch\`, \`XMLHttpRequest\`) and uses no \`eval\`. |
| Core game content | The source contains the five-boss roster, five arena themes, stance-matched parry logic with a timed perfect-parry window, crimson sweeps, posture break and Zero-Slash, Parry Streak, the four Blade Arts, S/A/B/C ranking, Endless Mastery, procedural Web Audio with no audio files, and the OpenGame SDK \`init\` / \`ready\` hooks. |

A passing run ends with \`6/6 checks passed\`.

## Play live

**https://opengame.io/g/hrmhgi2mbw**

60-second playtest:

1. Press **Enter** (or **Start Duel**) to fight KAZE, the first of five duelists. You can also open **Duelists** to pick a boss, or start **Endless Mastery**.
2. Move the mouse up, left or right (or press \`W\` / \`A\` / \`D\`) to set your stance to **High**, **Left** or **Right**. The gold arc on the stance reticle shows which direction the boss's strike is coming from.
3. When the strike lands, press **Right-Click** (or \`Shift\` / \`E\`) with the matching stance. A well-timed parry shows **PERFECT**, staggers the boss and opens a riposte. Press **Left-Click** (or \`J\`) right after a perfect parry to riposte.
4. Chain perfect parries to build the **Parry Streak** counter, which raises the posture damage each perfect parry deals.
5. When a strike is marked **UNBLOCKABLE · DASH**, press **Space** to dash through it. Parrying will not stop it.
6. Fill the boss's posture bar to trigger **BREAK!**, then slash to land the **Zero-Slash** finisher.
7. After a win, choose 1 of 2 **Blade Arts** (Phantom Riposte, Iron Posture, Lightning Dash or Bloodlust Edge) with a click or \`1\` / \`2\`, then continue to the next duelist. Each duelist fights in its own arena, and ZERO has a second form.
8. \`Esc\` pauses and \`M\` mutes.

What to look for in each boss: KAGE feints and strikes twice, AKAI uses delayed overhead slams and crimson sweeps, SHIRO counters repeated slashing, and ZERO changes stance mid-combo and calls a storm.

## Claim-by-claim code map

| Feature | Where it is implemented |
| --- | --- |
| Boss roster (KAZE, KAGE, AKAI, SHIRO, ZERO) | \`src/main.ts\`: \`BOSSES\` array; ZERO has \`lives: 2\` |
| Boss attack patterns, feints, sweeps | \`src/main.ts\`: \`pattern()\`, \`nextStrike()\` |
| Stance input (mouse direction, \`W\`/\`A\`/\`D\`) | \`src/main.ts\`: \`mousemove\` listener and \`keydown\` handler |
| Parry, perfect-parry window, block, hit | \`src/main.ts\`: \`doParry()\`, \`resolveImpact()\` |
| Parry Streak | \`src/main.ts\`: \`P.combo\` and the posture scaling in \`resolveImpact()\`; HUD label \`PARRY STREAK\` in \`index.html\` |
| Dash and crimson sweep evasion | \`src/main.ts\`: \`doDash()\`, dash branch in \`resolveImpact()\`, crimson ring in \`updateEnemy()\` |
| Slash, riposte, SHIRO mirror counter | \`src/main.ts\`: \`doSlash()\`, \`resolveSlash()\` |
| Posture break and Zero-Slash | \`src/main.ts\`: \`addPosture()\`, \`breakEnemy()\`, \`finisher()\` |
| Blade Arts | \`src/main.ts\`: \`ARTS\`, \`showArts()\`, \`pickArt()\`; markup \`#arts\` in \`index.html\` |
| S/A/B/C ranking and Endless Mastery | \`src/main.ts\`: \`rankFor()\`, \`showResult()\`, \`buildCards()\` |
| Five boss arenas and lighting themes | \`src/env.ts\`: \`THEMES\`, \`Arena\` class, \`setTheme()\` |
| Rim-lit fighters and blade trails | \`src/fighter.ts\`: \`rimify()\`, \`RIM\`; \`src/main.ts\`: \`setBoss()\` |
| Sparks and clash effects | \`src/env.ts\`: \`Sparks\`; \`src/main.ts\`: clash sprites, shockwaves, bloom composer |
| Procedural audio (clashes, taiko, koto, shakuhachi, rain) | \`src/audio.ts\`: \`Audio\` class, built on the Web Audio API |
| UI, HUD and screens | \`index.html\`, \`src/style.css\`, UI functions in \`src/main.ts\` (\`show()\`, \`updateHUD()\`, \`callout()\`) |
| OpenGame SDK lifecycle | \`src/main.ts\`: \`OpenGame?.og\` \`init()\` at startup and \`ready()\` after the first frames |
| OpenGame build config | \`opengame.json\`: \`npm run build\` to \`dist\` |

## Honest limits

- The local checks confirm that files, references, types, the build and hygiene are sound, and that the listed features are present in the source. They do not play the game.
- Parry timing feel, input latency, frame pacing, visual quality and audio mix can only be judged by playing in a browser, either on OpenGame or with \`npm run dev\` locally.
- The feature check looks for specific code markers. It would catch a feature being deleted or renamed, but it cannot prove the feature behaves correctly at runtime.
- The OpenGame SDK hooks only do something when the game runs inside OpenGame, which injects the SDK. Locally they are skipped safely.
- Ranks and Endless best are saved in the browser's \`localStorage\`, not on a server.
