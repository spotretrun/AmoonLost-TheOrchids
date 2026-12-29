export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  tone(freq, duration = 0.1, type = 'square', volume = 0.08, slideTo = null) {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  jump() { this.tone(260, 0.14, 'square', 0.07, 560); }
  dash() { this.tone(520, 0.12, 'sawtooth', 0.06, 170); }
  punch() { this.tone(190, 0.09, 'square', 0.08, 85); }
  hitEnemy() { this.tone(340, 0.12, 'triangle', 0.12, 120); }
  coin() {
    this.tone(784, 0.08, 'square', 0.06);
    setTimeout(() => this.tone(1046, 0.12, 'square', 0.06), 65);
  }
  hurt() { this.tone(160, 0.22, 'sawtooth', 0.1, 65); }
  win() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.16, 'square', 0.07), i * 110);
    });
  }
}
