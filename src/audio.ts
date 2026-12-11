// Procedural Web Audio engine: steel, whooshes, rain and a reactive duel score.
export class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode; sfx!: GainNode; music!: GainNode; verb!: ConvolverNode;
  muted = false; intensity = 0; private nextBeat = 0; private step = 0; private noiseBuf!: AudioBuffer;
  private rainGain!: GainNode; storm = 0;
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = (window.AudioContext || (window as any).webkitAudioContext);
    if (!C) return;
    const ctx = this.ctx = new C();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.sfx = ctx.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
    this.music = ctx.createGain(); this.music.gain.value = 0.42; this.music.connect(this.master);
    // reverb impulse
    const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 0.35; this.verb.connect(vg); vg.connect(this.master);
    // pink-ish noise buffer
    const nl = ctx.sampleRate * 2; this.noiseBuf = ctx.createBuffer(1, nl, ctx.sampleRate);
    const nd = this.noiseBuf.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < nl; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; nd[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22; }
    // rain bed (stereo)
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0.16; this.rainGain.connect(this.master);
    for (const pan of [-0.7, 0.7]) {
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true; src.playbackRate.value = pan < 0 ? 1 : 0.93;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.5;
      const p = ctx.createStereoPanner(); p.pan.value = pan; src.connect(bp); bp.connect(p); p.connect(this.rainGain); src.start();
    }
    this.nextBeat = ctx.currentTime + 0.1;
  }
  setMuted(m: boolean) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05); }
  private env(g: GainNode, t: number, a: number, peak: number, d: number) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  private noise(t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, vol: number, out?: AudioNode) {
    const ctx = this.ctx!; const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = 1.5;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); this.env(g, t, 0.01, vol, dur); s.connect(f); f.connect(g); g.connect(out || this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  private tone(t: number, freq: number, dur: number, vol: number, type: OscillatorType = 'sine', toFreq = 0, verb = false) {
    const ctx = this.ctx!; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    const g = ctx.createGain(); this.env(g, t, 0.004, vol, dur); o.connect(g); g.connect(this.sfx); if (verb) g.connect(this.verb); o.start(t); o.stop(t + dur + 0.05);
  }
  clang(perfect: boolean) {
    if (!this.ctx) return; const t = this.ctx.currentTime; const base = perfect ? 1180 : 760 + Math.random() * 80;
    const ratios = [1, 2.76, 5.4, 8.93, 13.3];
    ratios.forEach((r, i) => this.tone(t, base * r * (0.995 + Math.random() * 0.01), (perfect ? 1.6 : 0.5) / (1 + i * 0.5), (perfect ? 0.22 : 0.16) / (1 + i), 'sine', 0, true));
    if (perfect) { this.tone(t, base * 0.5, 1.2, 0.18, 'triangle', 0, true); this.tone(t + 0.02, base * 1.5, 1.4, 0.06, 'sine', 0, true); }
    this.noise(t, 0.12, 'highpass', 5000, 2500, 0.7, perfect ? 0.5 : 0.35);
    this.noise(t, 0.025, 'bandpass', 2400, 1800, 1.2, perfect ? 0.9 : 0.6); this.tone(t, perfect ? 180 : 140, 0.22, perfect ? 0.45 : 0.3, 'sine', 55);
    if (perfect) this.tone(t, 2400, 0.9, 0.05, 'triangle', 2350, true);
  }
  whoosh(heavy = false) { if (!this.ctx) return; const t = this.ctx.currentTime; this.noise(t, heavy ? 0.4 : 0.22, 'bandpass', heavy ? 400 : 900, heavy ? 1800 : 4200, 2.2, heavy ? 0.6 : 0.45); }
  dash() { if (!this.ctx) return; const t = this.ctx.currentTime; this.noise(t, 0.25, 'bandpass', 3000, 600, 1.4, 0.5); }
  hit() { if (!this.ctx) return; const t = this.ctx.currentTime; this.tone(t, 150, 0.25, 0.5, 'sine', 50); this.noise(t, 0.18, 'lowpass', 2400, 300, 1, 0.6); }
  flesh() { if (!this.ctx) return; const t = this.ctx.currentTime; this.noise(t, 0.16, 'bandpass', 1800, 500, 1.2, 0.55); this.tone(t, 220, 0.14, 0.2, 'sine', 90); }
  chime(crimson: boolean) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    if (crimson) { this.tone(t, 622, 0.5, 0.18, 'square', 0, true); this.tone(t, 659, 0.5, 0.12, 'square', 0, true); this.tone(t + 0.14, 622, 0.45, 0.14, 'square', 0, true); }
    else { this.tone(t, 2093, 0.25, 0.09, 'sine', 0, true); this.tone(t, 3136, 0.2, 0.04, 'sine', 0, true); }
  }
  breakDrop() { if (!this.ctx) return; const t = this.ctx.currentTime; this.tone(t, 110, 1.4, 0.7, 'sine', 30); this.tone(t, 55, 1.6, 0.5, 'triangle', 25); this.noise(t, 0.6, 'lowpass', 6000, 200, 0.8, 0.6); this.clang(true); }
  finisher() { if (!this.ctx) return; const t = this.ctx.currentTime; this.tone(t + 0.1, 90, 2.0, 0.9, 'sine', 28); this.tone(t + 0.1, 45, 2.2, 0.6, 'triangle', 22); this.noise(t + 0.08, 1.2, 'lowpass', 400, 40, 0.8, 0.7); this.noise(t, 0.5, 'bandpass', 300, 7000, 1.6, 0.7); this.tone(t + 0.12, 1568, 2.2, 0.16, 'sine', 0, true); this.tone(t + 0.12, 784, 2.4, 0.2, 'sine', 0, true); this.tone(t, 70, 1.5, 0.6, 'sine', 28); }
  riposte() { if (!this.ctx) return; const t = this.ctx.currentTime; this.tone(t, 120, 0.35, 0.8, 'sine', 38); this.noise(t, 0.2, 'bandpass', 2500, 600, 1.3, 0.8); this.tone(t + 0.02, 1318, 1.0, 0.14, 'sine', 0, true); this.tone(t + 0.02, 1976, 0.8, 0.08, 'sine', 0, true); this.tone(t, 659, 0.6, 0.12, 'triangle', 0, true); }
  thunder() { if (!this.ctx) return; const t = this.ctx.currentTime; this.noise(t, 2.5, 'lowpass', 900, 60, 0.7, 0.9, this.master); }
  // reactive score — D Hirajoshi duel groove: taiko + rim, koto/shamisen, shakuhachi pad; key + tempo per boss
  boss = 0; fast = false;
  setBoss(id: number) { this.boss = id; }
  update() {
    if (!this.ctx || this.ctx.state !== 'running') return; const ctx = this.ctx;
    const bpm = [92, 100, 88, 96, 104][this.boss] * (this.fast ? 1.2 : 1); const spb = 60 / bpm / 2;
    this.rainGain.gain.setTargetAtTime(this.boss === 4 ? 0.16 + this.storm * 0.14 : 0.0, ctx.currentTime, 0.5);
    while (this.nextBeat < ctx.currentTime + 0.12) { this.playStep(this.nextBeat, this.step++); this.nextBeat += spb; }
  }
  private pluck(t: number, f: number, vol: number, dark = false) {
    const ctx = this.ctx!; const o = ctx.createOscillator(); o.type = dark ? 'square' : 'sawtooth'; o.frequency.setValueAtTime(f * 1.025, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.025);
    const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.setValueAtTime(f * 9, t); bp.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.22); bp.Q.value = 7;
    const g = ctx.createGain(); this.env(g, t, 0.002, vol, dark ? 0.3 : 0.55); o.connect(bp); bp.connect(g); g.connect(this.music); g.connect(this.verb); o.start(t); o.stop(t + 0.65);
  }
  private taiko(t: number, vol: number) {
    const ctx = this.ctx!; const o = ctx.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.35);
    const g = ctx.createGain(); this.env(g, t, 0.003, vol, 0.5); o.connect(g); g.connect(this.music); g.connect(this.verb); o.start(t); o.stop(t + 0.6);
    this.noise(t, 0.09, 'lowpass', 900, 200, 0.8, vol * 0.5, this.music);
  }
  private shaku(t: number, f: number, dur: number) {
    const ctx = this.ctx!; const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.35);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2; const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.6); lfo.connect(lg); lg.connect(o.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.45); g.gain.linearRampToValueAtTime(0.05, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(this.music); g.connect(this.verb); o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
    this.noise(t, dur * 0.8, 'bandpass', f * 2, f * 2.2, 3, 0.05, this.music);
  }
  private playStep(t: number, s: number) {
    const ctx = this.ctx!; const I = this.intensity + (this.fast ? 0.8 : 0); const bar = s % 16; const phrase = Math.floor(s / 16) % 4;
    const key = Math.pow(2, [0, 3, -2, 5, 1][this.boss] / 12);
    const scale = [146.8, 164.8, 174.6, 220, 233.1, 293.7, 329.6, 349.2, 440, 466.2].map(f => f * key); // D E F A Bb
    if (bar === 0 || bar === 8) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 36.7 * key * (phrase === 3 && bar === 8 ? 1.19 : 1);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 110 + I * 50; const g = ctx.createGain(); this.env(g, t, 0.3, 0.26, 2.2); o.connect(lp); lp.connect(g); g.connect(this.music); o.start(t); o.stop(t + 2.6); }
    // taiko + rim clicks
    if (bar === 0 || bar === 6 || bar === 10 || (I > 1.2 && (bar === 3 || bar === 13)) || (I > 2.2 && bar % 2 === 0)) this.taiko(t, bar === 0 ? 0.6 : 0.42);
    if (bar === 4 || bar === 12 || (I > 0.6 && bar === 14) || (I > 1.6 && bar % 2 === 1)) this.noise(t, 0.035, 'bandpass', 3200, 2800, 4, bar % 4 === 0 ? 0.22 : 0.13, this.music);
    // koto / shamisen melody
    const pats = [[0, -1, 3, -1, 4, 3, -1, 5, -1, -1, 4, -1, 3, -1, 1, 2], [5, -1, 4, -1, 3, -1, 4, 5, 7, -1, 6, 5, -1, 4, -1, 3], [0, 3, -1, 4, -1, 5, 4, -1, 3, -1, 2, 1, -1, 0, -1, -1], [7, -1, 8, 7, 5, -1, 4, -1, 5, 7, -1, 9, 8, -1, 7, -1]];
    const n = pats[phrase][bar]; if (n >= 0 && (I > 0.25 || bar % 4 === 0)) this.pluck(t, scale[n] * (I > 2 && phrase % 2 ? 2 : 1), 0.1 + Math.min(I, 3) * 0.025, this.boss === 2);
    if (I > 1.4 && bar % 4 === 2) this.pluck(t, scale[(n >= 0 ? n : 3) % 5] * 0.5, 0.08, true);
    // shakuhachi pad
    if (bar === 0 && phrase % 2 === 0) this.shaku(t + 0.05, scale[[5, 8, 6, 7][phrase / 2 + (this.boss % 2) * 2 | 0] ?? 5] * (this.boss === 4 ? 1 : 1), 60 / 96 * 3.5);
  }
}
