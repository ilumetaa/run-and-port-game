import type { Cue, Game } from './game';

// Metal taps, ratchet clicks and the continuous shaft rumble are synthesized
// locally. Nothing plays or gets allocated until the first user gesture.
export class FoundrySound {
  private ctx?: AudioContext;
  private hum?: { osc: OscillatorNode; gain: GainNode; filter: BiquadFilterNode };
  private enabled = false;
  private nextClick = 0;
  private nextTap = 0;

  unlock() {
    if (!window.AudioContext || (navigator.userActivation && !navigator.userActivation.isActive)) return;
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private note(frequency: number, time: number, volume: number, type: OscillatorType = 'sine',
    delay = 0, end = frequency) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + time);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(volume, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + time);
    osc.connect(env).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + time + 0.01);
  }

  cue(cue: Cue, audible: boolean) {
    if (!audible || this.ctx?.state !== 'running') return;
    if (cue === 'place' || cue === 'tool' || cue === 'remove') {
      if (this.ctx.currentTime < this.nextTap) return;
      this.nextTap = this.ctx.currentTime + 0.035;
    }
    switch (cue) {
      case 'click':
        this.note(520, 0.075, 0.044, 'square', 0, 280);
        break;
      case 'place': {
        const f = 680 + 100 * Math.random();
        this.note(160, 0.15, 0.12, 'triangle', 0, 50);
        this.note(f, 0.19, 0.065);
        this.note(f * 2.48, 0.1, 0.04);
        this.note(360, 0.07, 0.035, 'triangle', 0.05, 185);
        break;
      }
      case 'tool': {
        // Heavier hydraulic bolt-down + subtle metallic ring
        this.note(130, 0.22, 0.15, 'triangle', 0, 42);
        this.note(420, 0.14, 0.06, 'square', 0.02, 260);
        this.note(980, 0.22, 0.05, 'sine', 0.06, 1180);
        break;
      }
      case 'surge':
        this.note(110, 0.55, 0.16, 'sawtooth', 0, 320);
        [587, 880, 1175, 1760].forEach((f, i) => {
          this.note(f, 0.36, 0.055, 'triangle', 0.05 * i, f * 1.04);
        });
        break;
      case 'remove':
        this.note(500, 0.12, 0.055, 'square', 0, 115);
        this.note(1244, 0.18, 0.04, 'triangle', 0.065);
        break;
      case 'warning':
        this.note(185, 0.13, 0.04, 'square', 0, 120);
        this.note(138, 0.15, 0.035, 'square', 0.09, 100);
        break;
      case 'link':
      case 'upgrade':
      case 'milestone':
        (cue === 'link' ? [523, 659, 784] : [659, 784, 988, 1318]).forEach((f, i) => {
          this.note(f, 0.32, 0.067, 'triangle', 0.08 * i);
          this.note(f * 2, 0.19, 0.021, 'sine', 0.08 * i);
        });
        break;
      case 'start':
        this.note(118, 0.65, 0.19, 'sine', 0, 33);
        this.note(80, 0.48, 0.065, 'triangle', 0.13, 300);
        this.note(670, 0.28, 0.04, 'sine', 0.11);
        break;
      case 'finish':
        this.note(97, 0.5, 0.12, 'triangle', 0, 30);
        this.note(988, 0.25, 0.042, 'triangle', 0.09);
        this.note(1318, 0.32, 0.042, 'triangle', 0.16);
        break;
    }
  }

  update(game: Game, visible: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    const enabled = game.running && visible && game.prefs.sound && !game.panel;
    if (!enabled && !this.enabled) return;
    const now = ctx.currentTime;
    if (!this.hum) {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      gain.gain.value = 0;
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start();
      this.hum = { osc, gain, filter };
    }
    if (enabled !== this.enabled) {
      this.enabled = enabled;
      this.hum.gain.gain.setTargetAtTime(enabled ? 0.06 : 0, now, 0.08);
    }
    if (!enabled) return;
    const speed = Math.sqrt(Math.min(game.rpm, 400));
    const surgeLift = game.surging ? 18 : 0;
    this.hum.osc.frequency.setTargetAtTime(36 + 4 * speed + surgeLift, now, 0.13);
    this.hum.filter.frequency.setTargetAtTime(130 + speed * 24 + (game.surging ? 140 : 0), now, 0.12);
    if (now >= this.nextClick) {
      this.note(180 + 40 * Math.random() + surgeLift * 2, 0.08, 0.027, 'triangle', 0, 42);
      this.note(game.surging ? 1120 : 770, 0.08, 0.009, 'sine', 0.035);
      this.nextClick = now + Math.max(0.06, 0.33 / (1 + 0.24 * speed));
    }
  }

  dispose() {
    if (this.ctx) void this.ctx.close();
  }
}