#!/usr/bin/env node
// One-command local verification for PARRY // ZERO. Pure Node, no extra dependencies.
// Usage: npm run verify
import { readFileSync, existsSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname, resolve, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const t0 = performance.now();
const results = [];
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const has = (p) => existsSync(join(ROOT, p));

function check(name, fn) {
  try {
    const detail = fn();
    results.push({ name, ok: true, detail: detail || '' });
  } catch (e) {
    results.push({ name, ok: false, detail: e && e.message ? e.message : String(e) });
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (['node_modules', '.git', 'dist', '.opengame', 'screenshots'].includes(n)) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

// 1. Required project files
check('Project files', () => {
  const req = ['index.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts', 'opengame.json',
    'src/main.ts', 'src/env.ts', 'src/fighter.ts', 'src/audio.ts', 'src/style.css'];
  const missing = req.filter((f) => !has(f));
  assert(!missing.length, 'missing: ' + missing.join(', '));
  const pkg = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  assert(lock.packages && lock.packages[''], 'package-lock.json has no root entry');
  for (const k of ['dependencies', 'devDependencies']) {
    assert(JSON.stringify(pkg[k] || {}) === JSON.stringify(lock.packages[''][k] || {}), 'package.json ' + k + ' out of sync with package-lock.json');
  }
  const og = JSON.parse(read('opengame.json'));
  assert(og.build && og.build.output === 'dist', 'opengame.json build.output is not "dist"');
  return req.length + ' files present, lockfile in sync, opengame.json builds to dist';
});

// 2. Entrypoint and local references
check('Entrypoint & local references', () => {
  const html = read('index.html');
  const refs = [...html.matchAll(/(?:src|href)\s*=\s*"([^"]+)"/g)].map((m) => m[1])
    .filter((u) => !/^(https?:|data:|#|mailto:)/.test(u));
  const broken = refs.filter((u) => !has(u.replace(/^\.\//, '').split(/[?#]/)[0]));
  assert(!broken.length, 'broken local refs in index.html: ' + broken.join(', '));
  assert(refs.some((u) => u.includes('src/main.ts')), 'index.html does not load src/main.ts');

  // relative TS imports
  const tsFiles = walk(join(ROOT, 'src')).filter((f) => f.endsWith('.ts'));
  let imports = 0;
  for (const f of tsFiles) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
      imports++;
      const base = resolve(dirname(f), m[1]);
      const cands = [base, base + '.ts', base + '.js', join(base, 'index.ts')];
      assert(cands.some((c) => existsSync(c)), relative(ROOT, f) + ' imports missing module ' + m[1]);
    }
  }
  // CSS url()
  const css = read('src/style.css');
  for (const m of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
    if (/^(data:|https?:)/.test(m[1])) continue;
    assert(existsSync(resolve(ROOT, 'src', m[1])), 'style.css references missing ' + m[1]);
  }
  // DOM ids and classes looked up by main.ts
  const main = read('src/main.ts');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const used = new Set([...main.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]));
  const missingIds = [...used].filter((id) => !ids.has(id));
  assert(!missingIds.length, 'main.ts looks up element ids missing from index.html: ' + missingIds.join(', '));
  const classes = [...main.matchAll(/querySelector(?:All)?\('\.([\w-]+)'\)/g)].map((m) => m[1]);
  const missingCls = classes.filter((c) => !new RegExp('class="[^"]*\\b' + c + '\\b').test(html) && !new RegExp('class="[^"]*\\b' + c + '\\b').test(main));
  assert(!missingCls.length, 'main.ts looks up classes missing from index.html: ' + missingCls.join(', '));
  return refs.length + ' local HTML refs, ' + imports + ' relative imports, ' + used.size + ' DOM ids and ' + classes.length + ' class lookups resolved';
});

// 3. TypeScript type check
check('TypeScript check (tsc --noEmit)', () => {
  const tsc = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  assert(existsSync(tsc), 'typescript not installed; run npm ci (or npm install) first');
  const r = spawnSync(process.execPath, [tsc, '--noEmit', '-p', 'tsconfig.json'], { cwd: ROOT, encoding: 'utf8' });
  assert(r.status === 0, 'tsc failed:\n' + (r.stdout || '') + (r.stderr || ''));
  return 'strict TypeScript, no errors';
});

// 4. Production build into a temp dir (repo stays clean)
let outDir = null;
check('Production build (Vite, temp dir)', () => {
  const vite = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  assert(existsSync(vite), 'vite not installed; run npm ci (or npm install) first');
  outDir = mkdtempSync(join(tmpdir(), 'parry-zero-verify-'));
  const r = spawnSync(process.execPath, [vite, 'build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, encoding: 'utf8' });
  assert(r.status === 0, 'vite build failed:\n' + (r.stdout || '') + (r.stderr || ''));
  const idx = join(outDir, 'index.html');
  assert(existsSync(idx), 'build produced no index.html');
  const html = readFileSync(idx, 'utf8');
  const refs = [...html.matchAll(/(?:src|href)\s*=\s*"([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|data:|#)/.test(u));
  const broken = refs.filter((u) => !existsSync(join(outDir, u.replace(/^\.\//, ''))));
  assert(!broken.length, 'built index.html has broken refs: ' + broken.join(', '));
  const js = readdirSync(join(outDir, 'assets')).filter((f) => f.endsWith('.js'));
  assert(js.length, 'build produced no JS bundle');
  const bytes = js.reduce((s, f) => s + statSync(join(outDir, 'assets', f)).size, 0);
  return 'built ' + js.length + ' JS bundle (' + Math.round(bytes / 1024) + ' KB), ' + refs.length + ' output refs resolved';
});

// 5. Security and bundle hygiene
check('Security & bundle hygiene', () => {
  const files = walk(ROOT).filter((f) => ['.ts', '.js', '.mjs', '.html', '.css', '.json'].includes(extname(f)) && !f.endsWith('package-lock.json'));
  const patterns = [
    [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'private key'],
    [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key'],
    [/\bgh[pousr]_[A-Za-z0-9]{30,}\b/, 'GitHub token'],
    [/\bgithub_pat_[A-Za-z0-9_]{30,}\b/, 'GitHub token'],
    [/\bsk-[A-Za-z0-9_-]{20,}\b/, 'API secret key'],
    [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, 'Slack token'],
    [/\bAIza[0-9A-Za-z_-]{35}\b/, 'Google API key'],
    [/(?:api[_-]?key|secret|token|password)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}['"]/i, 'hardcoded credential'],
  ];
  const hits = [];
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    for (const [re, label] of patterns) if (re.test(s)) hits.push(relative(ROOT, f) + ': ' + label);
  }
  assert(!hits.length, 'possible secrets found: ' + hits.join('; '));

  const html = read('index.html');
  const ext = [...html.matchAll(/(?:src|href)\s*=\s*"(https?:)?\/\/[^"]+"/g)].map((m) => m[0]);
  assert(!ext.length, 'index.html loads external resources: ' + ext.join(', '));
  const src = ['src/main.ts', 'src/env.ts', 'src/fighter.ts', 'src/audio.ts'].map(read).join('\n');
  const bad = ['fetch(', 'XMLHttpRequest', 'eval(', 'new Function', 'document.write'].filter((k) => src.includes(k));
  assert(!bad.length, 'unexpected runtime calls: ' + bad.join(', '));
  if (outDir && existsSync(join(outDir, 'assets'))) {
    for (const f of readdirSync(join(outDir, 'assets'))) {
      const s = readFileSync(join(outDir, 'assets', f), 'utf8');
      const m = s.match(/(?:src|href)\s*=\s*["']https?:\/\/[^"']+\.(?:js|css)/);
      if (m) throw new Error('built bundle loads external script/style: ' + m[0]);
    }
  }
  return files.length + ' files scanned, no secrets, no external scripts/CDNs, no network calls';
});

// 6. Core game content present in source
check('Core game content', () => {
  const main = read('src/main.ts');
  const env = read('src/env.ts');
  const fighter = read('src/fighter.ts');
  const audio = read('src/audio.ts');
  const html = read('index.html');
  const found = [];
  const need = (cond, label) => { assert(cond, 'not found in source: ' + label); found.push(label); };

  const bossBlock = (main.match(/const BOSSES: Boss\[\] = \[([\s\S]*?)\n\];/) || [])[1] || '';
  const bosses = [...bossBlock.matchAll(/name: '([A-Z]+)'/g)].map((m) => m[1]);
  need(JSON.stringify(bosses) === JSON.stringify(['KAZE', 'KAGE', 'AKAI', 'SHIRO', 'ZERO']), 'five-boss roster KAZE, KAGE, AKAI, SHIRO, ZERO (found: ' + bosses.join(', ') + ')');
  need(/lives: 2/.test(bossBlock), 'ZERO two-life final fight');

  const themes = (env.match(/export const THEMES: ThemeDef\[\] = \[([\s\S]*?)\n\];/) || [])[1] || '';
  need((themes.match(/^\s*\{ top:/gm) || []).length === 5, 'five arena themes in THEMES');
  for (const [i, label] of ['KAZE: bamboo', 'KAGE: torii', 'AKAI: obsidian forge', 'SHIRO: moonlit mirror temple', 'ZERO: eclipse citadel'].entries()) {
    need(env.includes('---- ' + i + ' ' + label), 'arena ' + i + ' (' + label + ')');
  }
  need(/setTheme\(id: number/.test(env) && /setTheme\(b\.id/.test(main), 'per-boss arena switching (setTheme)');
  need(/export function rimify/.test(fighter) && /RIM\.value\.setHex\(arena\.rimColor\(\)\)/.test(main), 'rim lighting tied to arena');

  need(/function resolveImpact/.test(main) && /const match = P\.stance === s\.dir/.test(main), 'stance-matched parry resolution');
  need(/gt - P\.pressT <= 0\.17/.test(main), 'timed perfect-parry window');
  need(/s\.sweep/.test(main) && /UNBLOCKABLE/.test(main), 'crimson unblockable sweeps');
  need(/function breakEnemy/.test(main) && /callout\('ZERO-SLASH'/.test(main), 'posture break and Zero-Slash finisher');
  need(/function pattern\(\)/.test(main) && /feint/.test(main), 'boss attack patterns with feints');

  need(/P\.maxCombo = Math\.max\(P\.maxCombo, P\.combo\)/.test(main) && /1 \+ 0\.12 \* Math\.min\(P\.combo - 1, 6\)/.test(main) && html.includes('PARRY STREAK'), 'Parry Streak combo scaling posture damage');
  const arts = ['PHANTOM RIPOSTE', 'IRON POSTURE', 'LIGHTNING DASH', 'BLOODLUST EDGE'];
  need(arts.every((a) => main.includes("name: '" + a + "'")) && /function showArts/.test(main) && html.includes('id="arts"'), 'Blade Arts (' + arts.join(', ') + ')');
  need(/function rankFor/.test(main) && /'S' : sc >= 62 \? 'A'/.test(main), 'S/A/B/C duel ranking');
  need(html.includes('ENDLESS MASTERY') && /endless/.test(main), 'Endless Mastery mode');

  need(/new C\(\)/.test(audio) && /AudioContext/.test(audio) && /createOscillator/.test(audio), 'procedural Web Audio synthesis');
  need(/Hirajoshi/.test(audio) && /setBoss\(id: number\)/.test(audio), 'Hirajoshi duel score with per-boss key');
  const assets = walk(ROOT).filter((f) => /\.(mp3|ogg|wav|m4a|flac)$/i.test(f));
  need(!assets.length, 'no audio asset files (audio is synthesized)');

  need(/OpenGame\?\.og/.test(main) && /OG\?\.init/.test(main) && /OG\?\.ready/.test(main), 'OpenGame SDK lifecycle hooks (init, ready)');
  return found.length + ' features confirmed in source';
});

// report
for (const r of results) {
  console.log((r.ok ? 'PASS' : 'FAIL') + '  ' + r.name + (r.detail ? '  - ' + r.detail.replace(/\n/g, '\n      ') : ''));
}
if (outDir) rmSync(outDir, { recursive: true, force: true });
const passed = results.filter((r) => r.ok).length;
const secs = ((performance.now() - t0) / 1000).toFixed(1);
console.log('');
console.log(passed + '/' + results.length + ' checks passed in ' + secs + 's');
console.log('Local checks cover files, references, types, build, hygiene and feature presence in source.');
console.log('They do not test gameplay feel, parry timing, frame pacing, visuals or audio; play the game in a browser to judge those.');
process.exit(passed === results.length ? 0 : 1);
