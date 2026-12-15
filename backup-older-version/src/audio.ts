/** Tiny synthesised sound set. Nothing is created until the user turns sound on. */
export class Sound {
  enabled = false;
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private fireGain: GainNode | null = null;
  private lastSquish = 0;
  private fireLevel = 0;
  private crackleTimer = 0;

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.ensure();
    if (this.ctx) void (this.enabled ? this.ctx.resume() : this.ctx.suspend());
    return this.enabled;
  }

  private ensure() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; } // brownish noise
    // fire bed: looping low rumble
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    this.fireGain = this.ctx.createGain(); this.fireGain.gain.value = 0;
    src.connect(lp).connect(this.fireGain).connect(this.ctx.destination);
    src.start();
  }

  /** soft squelch while the dough is being worked; rate-limited */
  squish(strength = 1) {
    if (!this.enabled || !this.ctx || !this.noiseBuf) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSquish < 0.16) return;
    this.lastSquish = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.playbackRate.value = 0.6 + Math.random() * 0.5;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(260 + Math.random() * 120, now);
    bp.frequency.exponentialRampToValueAtTime(120, now + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.22 * Math.min(1, strength), now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(bp).connect(g).connect(this.ctx.destination);
    src.start(now, Math.random() * 1.5, 0.25);
  }

  setFire(level: number) { this.fireLevel = level; }

  ding() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [f, a] of [[1318.5, 0.2], [2637, 0.07], [3955, 0.03]]) {
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(a, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      o.connect(g).connect(this.ctx.destination);
      o.start(now); o.stop(now + 1.9);
    }
  }

  update(dt: number) {
    if (!this.enabled || !this.ctx || !this.fireGain || !this.noiseBuf) return;
    const now = this.ctx.currentTime;
    this.fireGain.gain.setTargetAtTime(0.02 + 0.1 * this.fireLevel, now, 0.3);
    this.crackleTimer -= dt;
    if (this.crackleTimer <= 0) {
      this.crackleTimer = (0.05 + Math.random() * 0.5) / (0.3 + this.fireLevel);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf; src.playbackRate.value = 3 + Math.random() * 4;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400 + Math.random() * 2500;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime((0.03 + Math.random() * 0.09) * (0.3 + this.fireLevel), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      src.connect(hp).connect(g).connect(this.ctx.destination);
      src.start(now, Math.random() * 1.9, 0.05);
    }
  }
}
