class SwisAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(540, 680, 0.06, 'triangle', 0.09);
  }

  public playJump(): void {
    this.playTone(240, 520, 0.14, 'sine', 0.12);
  }

  public playBounce(): void {
    this.playTone(220, 780, 0.22, 'triangle', 0.16);
    this.playTone(440, 920, 0.18, 'sine', 0.1, 0.05);
  }

  public playCoin(): void {
    this.playTone(987, 1318, 0.09, 'sine', 0.12);
    this.playTone(1318, 1568, 0.14, 'sine', 0.1, 0.06);
  }

  public playGem(): void {
    this.playTone(784, 1175, 0.1, 'triangle', 0.12);
    this.playTone(1175, 1568, 0.14, 'sine', 0.12, 0.07);
    this.playTone(1568, 2093, 0.18, 'sine', 0.1, 0.14);
  }

  public playEmote(): void {
    this.playTone(440, 554, 0.09, 'triangle', 0.1);
    this.playTone(554, 659, 0.12, 'triangle', 0.1, 0.08);
  }

  public playPetChirp(): void {
    this.playTone(700, 1050, 0.08, 'sine', 0.11);
    this.playTone(900, 1320, 0.1, 'sine', 0.1, 0.09);
  }

  public playPizzaPickup(): void {
    this.playTone(523, 659, 0.1, 'triangle', 0.13);
    this.playTone(659, 784, 0.12, 'triangle', 0.12, 0.08);
  }

  public playWinFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.18, 'triangle', 0.14, i * 0.08);
    });
  }

  public playHit(): void {
    this.playTone(180, 75, 0.18, 'sawtooth', 0.12);
  }

  public playPlaceItem(): void {
    this.playTone(330, 495, 0.1, 'sine', 0.12);
  }
}

export const swisAudio = new SwisAudioEngine();
