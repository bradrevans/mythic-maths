// Procedural Web Audio API sound engine with zero external MP3 assets.
class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private listenersAttached = false;

  constructor() {
    this.attachUnlockListeners();
  }

  private attachUnlockListeners() {
    if (this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = true;
    const unlock = () => {
      if (!this.enabled) return;
      const ctx = this.ensureContextSync();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private ensureContextSync(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  private scheduleTone(
    ctx: AudioContext,
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec: number
  ) {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.2,
    delaySec = 0
  ) {
    const ctx = this.ensureContextSync();
    if (!ctx) return;
    if (ctx.state === 'running') {
      this.scheduleTone(ctx, freq, durationSec, type, gainPeak, delaySec);
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().then(
        () => {
          this.scheduleTone(ctx, freq, durationSec, type, gainPeak, delaySec + 0.01);
        },
        () => undefined
      );
    }
  }

  playTap() {
    this.playTone(520, 0.06, 'triangle', 0.14);
  }

  playTick(progress = 0) {
    const clamped = Math.max(0, Math.min(1, progress));
    const freq = 440 + clamped * 440;
    this.playTone(freq, 0.05, 'sine', 0.09 + clamped * 0.05);
  }

  playTimeUpSoft() {
    this.playTone(659.25, 0.14, 'sine', 0.18, 0);
    this.playTone(493.88, 0.22, 'sine', 0.16, 0.1);
  }

  playCorrect(streak = 1) {
    const base = streak >= 5 ? 659.25 : 523.25; // E5 or C5
    this.playTone(base, 0.15, 'sine', 0.22, 0);
    this.playTone(base * 1.25, 0.2, 'sine', 0.22, 0.07);
  }

  playWrongGentle() {
    // Soft low woodblock thud — never a harsh buzzer
    this.playTone(220, 0.13, 'triangle', 0.18, 0);
    this.playTone(185, 0.15, 'triangle', 0.14, 0.07);
  }

  playCelebration() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'sine', 0.2, idx * 0.08);
    });
  }

  playPurchase() {
    this.playTone(587.33, 0.14, 'sine', 0.2, 0);
    this.playTone(880, 0.22, 'sine', 0.22, 0.08);
  }

  playToyChime() {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880];
    pentatonic.slice(0, 3).forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.18, idx * 0.07);
    });
  }

  playEggCrack() {
    const ctx = this.ensureContextSync();
    if (!ctx) return;
    const play = () => {
      const now = ctx.currentTime;
      const sampleCount = Math.floor(ctx.sampleRate * 0.09);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        const decay = Math.pow(1 - i / sampleCount, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1750, now);
      filter.Q.setValueAtTime(1.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);

      // Subtle low shell snap underneath
      this.scheduleTone(ctx, 190, 0.06, 'triangle', 0.2, 0);
    };
    if (ctx.state === 'suspended') {
      void ctx.resume().then(play).catch(() => undefined);
    } else {
      play();
    }
  }
}

export const soundEngine = new SoundEngine();
