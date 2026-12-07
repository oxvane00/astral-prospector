// Synthesised sound effects — WebAudio only, no audio files, no network.

export const AudioSys = {
  ctx: null,
  muted: false,
  thrustNodes: null,

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.thrustNodes) this.thrustNodes.gain.gain.value = 0;
    return this.muted;
  },

  // Short blip: freq sweep, used for pickups, UI clicks, log entries.
  blip(freq = 660, dur = 0.09, type = 'sine', vol = 0.12) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur + 0.02);
  },

  // Two-note scan ping.
  ping() {
    this.blip(880, 0.12, 'sine', 0.1);
    setTimeout(() => this.blip(1318, 0.16, 'sine', 0.08), 90);
  },

  // Discovery chime: three rising notes.
  chime() {
    this.blip(523, 0.14, 'triangle', 0.12);
    setTimeout(() => this.blip(659, 0.14, 'triangle', 0.12), 110);
    setTimeout(() => this.blip(784, 0.22, 'triangle', 0.12), 220);
  },

  // Low warning thud.
  alarm() {
    this.blip(180, 0.25, 'square', 0.08);
    setTimeout(() => this.blip(140, 0.3, 'square', 0.08), 160);
  },

  // Continuous engine hum while thrusting; call with on/off each frame.
  thrust(on) {
    if (this.muted) on = false;
    const ctx = this.ensure();
    if (!ctx) return;
    if (on && !this.thrustNodes) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 52;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 220;
      const g = ctx.createGain();
      g.gain.value = 0.0;
      g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.15);
      o.connect(f).connect(g).connect(ctx.destination);
      o.start();
      this.thrustNodes = { o, g };
    } else if (!on && this.thrustNodes) {
      const { o, g } = this.thrustNodes;
      g.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.12);
      setTimeout(() => { try { o.stop(); } catch (e) {} }, 200);
      this.thrustNodes = null;
    }
  },
};
