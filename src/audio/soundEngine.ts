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

  playMunch() {
    const ctx = this.ensureContextSync();
    if (!ctx) return;
    const trigger = () => {
      const now = ctx.currentTime;
      // Short low-mid chomp thud
      this.scheduleTone(ctx, 210, 0.08, 'triangle', 0.22, 0);
      this.scheduleTone(ctx, 145, 0.07, 'sine', 0.18, 0.045);

      // Filtered noise crunch
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.11);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, 1.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.Q.setValueAtTime(1.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.12);
    };

    if (ctx.state === 'running') {
      trigger();
    } else if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger, () => undefined);
    }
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

  /**
   * Short wooden/latch rattle when tapping a closed treasure chest.
   */
  playChestRattle(): void {
    const ctx = this.ensureContextSync();
    if (!ctx) return;

    const play = () => {
      this.scheduleTone(ctx, 180, 0.05, 'triangle', 0.16, 0);
      this.scheduleTone(ctx, 240, 0.05, 'triangle', 0.14, 0.07);
      this.scheduleTone(ctx, 195, 0.06, 'triangle', 0.13, 0.14);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(play).catch(() => undefined);
    } else {
      play();
    }
  }

  /**
   * Wooden hinge creak when the daily treasure chest opens.
   */
  playChestCreak(): void {
    const ctx = this.ensureContextSync();
    if (!ctx) return;

    const play = () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(215, now + 0.24);
      osc.frequency.linearRampToValueAtTime(165, now + 0.44);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(22, now);
      lfoGain.gain.setValueAtTime(18, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, now);
      filter.Q.setValueAtTime(4.2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.48);
      osc.stop(now + 0.48);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(play).catch(() => undefined);
    } else {
      play();
    }
  }

  /**
   * Starts a soft, layered twinkling chime that slowly fades in over ~3 seconds.
   * Returns a cleanup function to stop the loop immediately.
   */
  startHatchSparkle(): () => void {
    const ctx = this.ensureContextSync();
    if (!ctx) return () => {};

    let stopped = false;
    const masterGain = ctx.createGain();
    const now = ctx.currentTime;
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.075, now + 3.0);
    masterGain.connect(ctx.destination);

    // Soft high Lydian/pentatonic twinkle frequencies
    const baseTwinkles = [1174.66, 1479.98, 1760.0, 2217.46, 2637.02, 1975.53];
    let step = 0;

    const scheduleSingleTwinkle = (freq: number, delaySec: number, peak: number, dur: number) => {
      if (stopped) return;
      const t = ctx.currentTime + delaySec;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2.004, t);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.22, t);

      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(peak, t + 0.055);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc1.connect(noteGain);
      osc2.connect(g2);
      g2.connect(noteGain);
      noteGain.connect(masterGain);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + dur + 0.02);
      osc2.stop(t + dur + 0.02);
    };

    const triggerLayer = () => {
      if (stopped) return;
      const playBurst = () => {
        if (stopped) return;
        const f1 = baseTwinkles[(step * 3) % baseTwinkles.length];
        const f2 = baseTwinkles[(step * 3 + 2) % baseTwinkles.length];
        const f3 = baseTwinkles[(step * 3 + 4) % baseTwinkles.length];
        step += 1;

        scheduleSingleTwinkle(f1, 0, 0.45, 0.75);
        scheduleSingleTwinkle(f2, 0.16, 0.35, 0.65);
        scheduleSingleTwinkle(f3, 0.34, 0.28, 0.6);
      };

      if (ctx.state === 'suspended') {
        void ctx.resume().then(playBurst).catch(() => undefined);
      } else {
        playBurst();
      }
    };

    triggerLayer();
    const interval = window.setInterval(triggerLayer, 780);

    return () => {
      stopped = true;
      window.clearInterval(interval);
      try {
        const t = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), t);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      } catch {
        // Ignore audio context teardown errors
      }
    };
  }
}

export const soundEngine = new SoundEngine();
