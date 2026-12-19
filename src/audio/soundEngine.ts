// Procedural Web Audio API sound engine with zero external MP3 assets.
class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private async getReadyContext(): Promise<AudioContext | null> {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.2,
    delaySec = 0
  ) {
    void this.getReadyContext().then((ctx) => {
      if (!ctx) return;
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
    });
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
}

export const soundEngine = new SoundEngine();
