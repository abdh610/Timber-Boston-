class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('tb_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isMuted() {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('tb_muted', this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  private tone(freq: number, endFreq: number, duration: number, type: OscillatorType, gainAmt: number, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t + duration);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainAmt, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  public playChop(hitWood: boolean) {
    if (hitWood) {
      this.tone(240, 85, 0.09, 'triangle', 0.18);
      this.tone(420, 190, 0.05, 'square', 0.05);
    } else {
      this.tone(360, 140, 0.06, 'sine', 0.05);
    }
  }

  public playLogBreak() {
    this.tone(320, 110, 0.11, 'triangle', 0.2);
    this.tone(520, 680, 0.08, 'sine', 0.1, 0.03);
  }

  public playBuild(tierUp = false) {
    this.tone(180, 115, 0.08, 'square', 0.09);
    this.tone(340, 440, 0.08, 'triangle', 0.12, 0.02);
    if (tierUp) {
      this.tone(523, 784, 0.16, 'sine', 0.14, 0.06);
      this.tone(784, 1046, 0.18, 'sine', 0.12, 0.14);
    }
  }

  public playCatapult() {
    this.tone(150, 380, 0.14, 'sawtooth', 0.09);
  }

  public playImpact() {
    this.tone(130, 38, 0.18, 'triangle', 0.24);
    this.tone(95, 35, 0.2, 'sawtooth', 0.12);
  }

  public playTurretShot() {
    this.tone(620, 260, 0.06, 'triangle', 0.06);
  }

  public playWallHit() {
    this.tone(160, 75, 0.07, 'square', 0.07);
  }

  public playCoin() {
    this.tone(880, 1320, 0.09, 'sine', 0.11);
    this.tone(1320, 1760, 0.12, 'sine', 0.1, 0.06);
  }

  public playBossAlert() {
    this.tone(165, 135, 0.35, 'sawtooth', 0.14);
    this.tone(220, 180, 0.4, 'sawtooth', 0.12, 0.18);
  }

  public playVictory() {
    this.tone(523, 523, 0.12, 'triangle', 0.14, 0);
    this.tone(659, 659, 0.12, 'triangle', 0.14, 0.11);
    this.tone(784, 784, 0.14, 'triangle', 0.14, 0.22);
    this.tone(1046, 1046, 0.28, 'triangle', 0.16, 0.34);
  }

  public playDefeat() {
    this.tone(330, 280, 0.16, 'sawtooth', 0.11, 0);
    this.tone(260, 190, 0.22, 'sawtooth', 0.11, 0.16);
    this.tone(175, 90, 0.35, 'triangle', 0.14, 0.34);
  }
}

export const soundEngine = new SoundEngine();
