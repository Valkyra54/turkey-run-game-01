// GOBBLE RUSH — sound. One job: every sound the game makes, all synthesized
// with ZzFX (WebAudio) — no audio files, no network. Sound never breaks the
// game: every play is wrapped, and mute is one flag.
import { zzfx as zzfxFn } from '../vendor/zzfx.min.js';

export const AudioSys = {
  muted: false,
  _ctx: null,
  _hissNodes: null,

  init() {
    // Browsers need a user gesture before audio; first pointer/keydown wakes it.
    const wake = () => {
      try {
        if (!this._ctx) this._ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this._ctx.state === 'suspended') void this._ctx.resume();
      } catch (err) { /* silent game is still a game */ }
    };
    window.addEventListener('pointerdown', wake, { once: true });
    window.addEventListener('keydown', wake, { once: true });
  },

  _play(...params) {
    if (this.muted) return;
    try { zzfxFn(...params); } catch (err) { /* never break the game for sound */ }
  },

  // ZzFX param sets: [volume, randomness, frequency, attack, sustain, release,
  //  shape, shapeCurve, slide, slideDelta, pitchJump, pitchJumpTime, repeat, repeatTime]
  gobble() { // two-note "gob-gobble" — the turkey's signature
    this._play(0.35, 0.05, 420, 0.02, 0.09, 0.12, 2, 0, 0, -180, 0, 0, 0, 0);
    setTimeout(() => this._play(0.3, 0.05, 520, 0.02, 0.07, 0.1, 2, 0, 0, -260, 0, 0, 0, 0), 110);
  },
  flap() { this._play(0.22, 0.2, 300, 0.01, 0.12, 0.08, 1, 0, 0, -120, 0, 0, 0, 0); },
  step() { this._play(0.08, 0.3, 140, 0.005, 0.04, 0.05, 1, 0, 0, 0, 0, 0, 0, 0); },
  corn() { this._play(0.28, 0.05, 880, 0.01, 0.06, 0.12, 4, 0, 0, 320, 0, 0, 0, 0); },
  thud() { this._play(0.4, 0.1, 120, 0.01, 0.12, 0.2, 1, 0, 0, -60, 0, 0, 0, 0); },
  shout() { // the farmer, spotting the turkey
    this._play(0.4, 0.08, 240, 0.02, 0.18, 0.22, 2, 0, 0, 160, 0, 0, 0, 0);
  },
  knifeWhoosh() { this._play(0.2, 0.25, 900, 0.02, 0.16, 0.1, 1, 0, 0, -700, 0, 0, 0, 0); },
  caughtSting() {
    this._play(0.4, 0.05, 220, 0.02, 0.3, 0.4, 3, 0, 0, -140, 0, 0, 0, 0);
    setTimeout(() => this._play(0.35, 0.05, 165, 0.02, 0.4, 0.5, 3, 0, 0, -90, 0, 0, 0, 0), 220);
  },
  escapeFanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(
      () => this._play(0.3, 0.02, f, 0.01, 0.14, 0.25, 4, 0, 0, 0, 0, 0, 0, 0), i * 130));
  },
  click() { this._play(0.2, 0.05, 660, 0.01, 0.04, 0.06, 4, 0, 0, 0, 0, 0, 0, 0); },

  // Oven hiss: a quiet looping filtered-noise bed while the turkey is in the
  // kitchen. Built from plain WebAudio so it needs no file.
  startHiss() {
    if (this._hissNodes || this.muted) return;
    try {
      if (!this._ctx) this._ctx = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = this._ctx;
      const len = ctx.sampleRate;
      const buf = ctx.createBuffer(1, len, len);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 2400; filter.Q.value = 0.6;
      const gain = ctx.createGain(); gain.gain.value = 0.035;
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start();
      this._hissNodes = { src, gain };
    } catch (err) { /* hiss is garnish */ }
  },
  stopHiss() {
    if (!this._hissNodes) return;
    try { this._hissNodes.src.stop(); } catch (err) { /* already stopped */ }
    this._hissNodes = null;
  },
};
