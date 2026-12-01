class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private jitter(base: number, pct = 0.08): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(): void {
    this.tone(this.jitter(210), this.jitter(440), 0.14, 'triangle', 0.11);
  }

  public playBounce(): void {
    this.tone(this.jitter(190), this.jitter(680), 0.24, 'sine', 0.14);
  }

  public playLand(): void {
    this.tone(this.jitter(120), 65, 0.08, 'triangle', 0.08);
  }

  public playStep(): void {
    this.tone(this.jitter(140), 90, 0.04, 'sine', 0.025);
  }

  public playDig(isHard: boolean): void {
    if (isHard) {
      this.tone(this.jitter(620), this.jitter(320), 0.07, 'square', 0.06);
    } else {
      this.tone(this.jitter(180), this.jitter(105), 0.08, 'triangle', 0.08);
    }
  }

  public playPlace(): void {
    this.tone(this.jitter(260), this.jitter(310), 0.06, 'triangle', 0.07);
  }

  public playSword(): void {
    this.tone(this.jitter(480), this.jitter(140), 0.12, 'sawtooth', 0.07);
  }

  public playHitEnemy(): void {
    this.tone(this.jitter(220), 85, 0.14, 'square', 0.12);
  }

  public playPlayerHurt(): void {
    this.tone(190, 70, 0.22, 'sawtooth', 0.14);
  }

  public playPickup(): void {
    this.tone(this.jitter(580), this.jitter(880), 0.09, 'sine', 0.07);
  }

  public playCraft(): void {
    this.tone(440, 587, 0.09, 'triangle', 0.09, 0);
    this.tone(587, 880, 0.12, 'triangle', 0.09, 0.08);
  }

  public playBellChime(step = 0): void {
    const pitch = 587.33 * (1 + step * 0.06);
    this.tone(pitch, pitch * 0.99, 0.55, 'sine', 0.14, 0);
    this.tone(pitch * 1.5, pitch * 1.49, 0.42, 'triangle', 0.06, 0.02);
  }

  public playVillagerGreet(): void {
    this.tone(this.jitter(330), this.jitter(420), 0.09, 'triangle', 0.07, 0);
    this.tone(this.jitter(440), this.jitter(520), 0.1, 'triangle', 0.06, 0.07);
  }

  public playExplosion(): void {
    this.tone(130, 38, 0.42, 'sawtooth', 0.19);
    this.tone(95, 42, 0.35, 'square', 0.12, 0.02);
  }

  public playSqueak(): void {
    this.tone(980, 1420, 0.09, 'sine', 0.11, 0);
    this.tone(1280, 820, 0.11, 'sine', 0.1, 0.08);
  }

  public playPurr(): void {
    for (let i = 0; i < 4; i++) {
      this.tone(110 + (i % 2) * 18, 95, 0.09, 'triangle', 0.05, i * 0.09);
    }
  }

  public playSecretFound(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.02, 0.18, 'triangle', 0.1, i * 0.09);
    });
  }

  public playKonamiFanfare(): void {
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.15, 'square', 0.08, i * 0.075);
    });
  }

  public playDefeat(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.tone(n, n * 0.96, 0.22, 'triangle', 0.1, i * 0.14);
    });
  }

  public playNote(freq: number, wave: OscillatorType = 'triangle', duration = 0.28): void {
    this.tone(freq, freq * 0.995, duration, wave, 0.11, 0);
  }

  public playChord(freqs: number[], wave: OscillatorType = 'triangle', stagger = 0.055): void {
    freqs.forEach((f, i) => {
      this.tone(f, f * 0.996, 0.34, wave, 0.085, i * stagger);
    });
  }
}

export const soundEngine = new SoundEngine();
