export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private voices = 0;
  volume = 0.8;
  muted = false;

  unlock() {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC({ latencyHint: "interactive" });
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buf;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.apply();
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }

  apply() {
    if (!this.master || !this.ctx) return;
    const v = this.muted ? 0 : Math.max(0, Math.min(1, this.volume));
    this.master.gain.setTargetAtTime(v * v, this.ctx.currentTime, 0.03);
  }

  private out(node: AudioNode) {
    if (!this.master) return;
    node.connect(this.master);
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    freq2?: number,
  ) {
    if (!this.ctx || !this.master || this.muted || this.voices > 14) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), t);
    if (freq2) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq2), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    this.out(g);
    this.voices++;
    o.start(t);
    o.stop(t + dur + 0.02);
    o.onended = () => {
      this.voices = Math.max(0, this.voices - 1);
      o.disconnect();
      g.disconnect();
    };
  }

  private burst(dur: number, gain: number, freq: number, q: number, type: BiquadFilterType) {
    if (!this.ctx || !this.master || !this.noise || this.muted || this.voices > 14) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    this.out(g);
    this.voices++;
    src.start(t);
    src.stop(t + dur + 0.02);
    src.onended = () => {
      this.voices = Math.max(0, this.voices - 1);
      src.disconnect();
      filter.disconnect();
      g.disconnect();
    };
  }

  click() {
    this.tone(740, 0.045, "sine", 0.05, 1180);
  }

  whoosh() {
    this.burst(0.12, 0.18, 1400 + Math.random() * 500, 0.7, "bandpass");
    this.tone(320, 0.08, "sine", 0.03, 140);
  }

  hit() {
    this.burst(0.09, 0.22, 420, 0.6, "lowpass");
    this.tone(180 + Math.random() * 40, 0.08, "triangle", 0.06, 70);
  }

  heavy() {
    this.burst(0.16, 0.28, 240, 0.5, "lowpass");
    this.tone(90, 0.18, "sine", 0.1, 48);
  }

  clang() {
    this.tone(1680, 0.16, "square", 0.04, 920);
    this.tone(980, 0.2, "sine", 0.07, 640);
    this.burst(0.08, 0.12, 2400, 2.4, "bandpass");
  }

  shatter() {
    this.burst(0.28, 0.26, 1800, 0.4, "highpass");
    this.tone(210, 0.28, "sawtooth", 0.05, 60);
    this.tone(90, 0.32, "sine", 0.1, 40);
  }

  dash() {
    this.burst(0.1, 0.16, 900, 0.8, "highpass");
    this.tone(220, 0.09, "sine", 0.04, 520);
  }

  chime() {
    this.tone(523, 0.18, "sine", 0.06);
    this.tone(659, 0.22, "sine", 0.05);
    this.tone(784, 0.32, "triangle", 0.05);
  }

  breakTone() {
    this.tone(140, 0.22, "triangle", 0.08, 70);
  }
}

let singleton: Sfx | null = null;

export function sfx() {
  singleton ??= new Sfx();
  return singleton;
}
