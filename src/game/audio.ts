/**
 * Comprehensive 100% Procedural Web Audio API Engine for Shushan Palace.
 * Includes:
 * - Surface-aware marble & crimson-carpet footsteps with organic pitch variation
 * - Joyful looping Purim Klezmer/Festive background melody with independent toggle & ducking
 * - Distinct sounds for scroll opening/collecting, correct answers, golden gate opening,
 *   hidden ornament discovery, achievement unlock, gentle wrong answer, and royal victory fanfare
 * Zero external audio files.
 */

// Cheerful Purim festive dance phrase (D Freygish / Festive Klezmer-inspired upbeat loop)
// Frequencies in Hz; 0 = rest
const PURIM_MELODY_STEPS: ReadonlyArray<{ lead: number; bass: number; dur: number }> = [
  // Bar 1 (D minor / Purim joyful bounce)
  { lead: 587.33, bass: 146.83, dur: 0.24 }, // D5
  { lead: 659.25, bass: 220.0, dur: 0.24 },  // E5
  { lead: 698.46, bass: 146.83, dur: 0.24 }, // F5
  { lead: 880.0, bass: 220.0, dur: 0.24 },   // A5
  { lead: 783.99, bass: 146.83, dur: 0.24 }, // G5
  { lead: 698.46, bass: 220.0, dur: 0.24 },  // F5
  { lead: 659.25, bass: 146.83, dur: 0.24 }, // E5
  { lead: 587.33, bass: 220.0, dur: 0.24 },  // D5
  // Bar 2 (Playful lift to G minor / C7)
  { lead: 698.46, bass: 196.0, dur: 0.24 },  // F5
  { lead: 783.99, bass: 293.66, dur: 0.24 }, // G5
  { lead: 880.0, bass: 196.0, dur: 0.36 },   // A5
  { lead: 783.99, bass: 261.63, dur: 0.12 }, // G5
  { lead: 698.46, bass: 196.0, dur: 0.24 },  // F5
  { lead: 659.25, bass: 261.63, dur: 0.24 }, // E5
  { lead: 587.33, bass: 220.0, dur: 0.48 },  // D5 (breathe)
  // Bar 3 (Bright joyous F major turn!)
  { lead: 698.46, bass: 174.61, dur: 0.24 }, // F5
  { lead: 880.0, bass: 261.63, dur: 0.24 },  // A5
  { lead: 1046.5, bass: 174.61, dur: 0.24 }, // C6
  { lead: 932.33, bass: 261.63, dur: 0.24 }, // Bb5
  { lead: 880.0, bass: 174.61, dur: 0.24 },  // A5
  { lead: 783.99, bass: 261.63, dur: 0.24 }, // G5
  { lead: 698.46, bass: 174.61, dur: 0.24 }, // F5
  { lead: 783.99, bass: 261.63, dur: 0.24 }, // G5
  // Bar 4 (Festive cadence back to D)
  { lead: 880.0, bass: 220.0, dur: 0.24 },   // A5
  { lead: 783.99, bass: 164.81, dur: 0.24 }, // G5
  { lead: 698.46, bass: 220.0, dur: 0.24 },  // F5
  { lead: 659.25, bass: 164.81, dur: 0.24 }, // E5
  { lead: 587.33, bass: 146.83, dur: 0.24 }, // D5
  { lead: 659.25, bass: 220.0, dur: 0.24 },  // E5
  { lead: 587.33, bass: 146.83, dur: 0.48 }, // D5
];

class PalaceAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxMuted = false;
  private musicEnabled = true;
  private musicPlaying = false;
  private musicDucked = false;
  private musicTimerId: number | null = null;
  private musicStepIdx = 0;
  private lastFootstepAt = 0;
  private footstepAlt = false;

  public isMuted(): boolean {
    return this.sfxMuted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMuted(muted: boolean): void {
    this.sfxMuted = muted;
  }

  public toggleMute(): boolean {
    this.sfxMuted = !this.sfxMuted;
    return this.sfxMuted;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled) {
      this.stopMusicLoop();
    } else if (this.musicPlaying) {
      this.startMusicLoop();
    }
    return this.musicEnabled;
  }

  /**
   * Starts or stops the cheerful Purim background melody based on game phase.
   */
  public setBackgroundMusicActive(active: boolean, ducked = false): void {
    this.musicPlaying = active;
    this.musicDucked = ducked;
    if (active && this.musicEnabled) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  private ensureContext(ignoreSfxMute = false): AudioContext | null {
    if (!ignoreSfxMute && this.sfxMuted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startMusicLoop(): void {
    if (this.musicTimerId !== null) return;
    if (!this.musicEnabled || !this.musicPlaying) return;

    const scheduleStep = () => {
      if (!this.musicEnabled || !this.musicPlaying) {
        this.musicTimerId = null;
        return;
      }

      const step = PURIM_MELODY_STEPS[this.musicStepIdx % PURIM_MELODY_STEPS.length];
      this.musicStepIdx = (this.musicStepIdx + 1) % PURIM_MELODY_STEPS.length;

      const ctx = this.ensureContext(true);
      if (ctx && ctx.state === 'running') {
        const now = ctx.currentTime;
        const volScale = this.musicDucked ? 0.38 : 1.0;

        // Festive clarinet/flute melody voice
        if (step.lead > 0) {
          const leadOsc = ctx.createOscillator();
          const leadFilter = ctx.createBiquadFilter();
          const leadGain = ctx.createGain();

          leadOsc.type = 'triangle';
          leadOsc.frequency.setValueAtTime(step.lead, now);

          leadFilter.type = 'lowpass';
          leadFilter.frequency.setValueAtTime(1900, now);

          leadGain.gain.setValueAtTime(0.001, now);
          leadGain.gain.linearRampToValueAtTime(0.048 * volScale, now + 0.018);
          leadGain.gain.exponentialRampToValueAtTime(0.001, now + step.dur * 0.9);

          leadOsc.connect(leadFilter);
          leadFilter.connect(leadGain);
          leadGain.connect(ctx.destination);
          leadOsc.start(now);
          leadOsc.stop(now + step.dur);
        }

        // Bouncy Purim oom-pah harp/lute accompaniment
        if (step.bass > 0) {
          const bassOsc = ctx.createOscillator();
          const bassGain = ctx.createGain();

          bassOsc.type = 'sine';
          bassOsc.frequency.setValueAtTime(step.bass, now);

          bassGain.gain.setValueAtTime(0.001, now);
          bassGain.gain.linearRampToValueAtTime(0.036 * volScale, now + 0.012);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + step.dur * 0.75);

          bassOsc.connect(bassGain);
          bassGain.connect(ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + step.dur * 0.8);
        }
      }

      this.musicTimerId = window.setTimeout(scheduleStep, Math.round(step.dur * 1000));
    };

    this.musicTimerId = window.setTimeout(scheduleStep, 120);
  }

  private stopMusicLoop(): void {
    if (this.musicTimerId !== null) {
      window.clearTimeout(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  /**
   * Realistic palace footsteps: crisp subtle tap on marble, softer muffled step on crimson carpet.
   */
  public playFootstep(onCarpet = false): void {
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 320) return;
    this.lastFootstepAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.footstepAlt = !this.footstepAlt;
    const now = ctx.currentTime;
    const pitchJitter = (this.footstepAlt ? 0.94 : 1.06) * (0.96 + Math.random() * 0.08);

    // Low body thud
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime((onCarpet ? 88 : 138) * pitchJitter, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(onCarpet ? 40 : 56, now + 0.065);

    bodyGain.gain.setValueAtTime(onCarpet ? 0.045 : 0.072, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.075);

    // Subtle crisp marble heel click when not on velvet carpet
    if (!onCarpet) {
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'sine';
      clickOsc.frequency.setValueAtTime(420 * pitchJitter, now);
      clickOsc.frequency.exponentialRampToValueAtTime(190, now + 0.025);
      clickGain.gain.setValueAtTime(0.022, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);
      clickOsc.start(now);
      clickOsc.stop(now + 0.03);
    }
  }

  /**
   * Shimmering golden harp arpeggio when discovering / opening a Megillah scroll.
   */
  public playScrollOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  /**
   * Sparkling crystalline treasure chime when collecting a hidden Purim ornament in the maze.
   */
  public playOrnamentCollect(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.34);
    });
  }

  /**
   * Royal medal flourish when unlocking an achievement.
   */
  public playAchievementUnlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  /**
   * Warm welcoming harp-like chime when speaking to a Purim character NPC.
   */
  public playNpcGreet(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.1, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  public playHint(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(698.46, now);
    osc.frequency.setValueAtTime(880, now + 0.08);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playWrong(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    [293.66, 246.94].forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  /**
   * Joyful Purim fanfare chime when answering a Megillah riddle correctly.
   */
  public playCorrect(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.44);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.47);
    });
  }

  /**
   * Deep stone-and-gold double door slide resonance + bright royal chord on gate unlock.
   */
  public playGateOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const rumble = ctx.createOscillator();
    const rumbleGain = ctx.createGain();
    rumble.type = 'sawtooth';
    rumble.frequency.setValueAtTime(72, now);
    rumble.frequency.linearRampToValueAtTime(118, now + 0.7);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(230, now);

    rumbleGain.gain.setValueAtTime(0.085, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);

    rumble.connect(filter);
    filter.connect(rumbleGain);
    rumbleGain.connect(ctx.destination);
    rumble.start(now);
    rumble.stop(now + 0.8);

    [587.33, 880, 1174.66].forEach((freq, i) => {
      const start = now + 0.16 + i * 0.07;
      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq, start);
      bellGain.gain.setValueAtTime(0.1, start);
      bellGain.gain.exponentialRampToValueAtTime(0.001, start + 0.56);
      bell.connect(bellGain);
      bellGain.connect(ctx.destination);
      bell.start(start);
      bell.stop(start + 0.6);
    });
  }

  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const melody: Array<[number, number, number]> = [
      [523.25, 0.0, 0.14],
      [659.25, 0.13, 0.14],
      [783.99, 0.26, 0.14],
      [1046.5, 0.4, 0.28],
      [783.99, 0.66, 0.14],
      [1046.5, 0.8, 0.6],
    ];

    for (const [freq, delay, dur] of melody) {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.04, start);
      overGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(ctx.destination);
      overGain.connect(ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + dur + 0.03);
      overtone.stop(start + dur + 0.03);
    }
  }

  /**
   * Crisp wooden-ratchet Purim Ra'ashan (Grogger) clack with rising festive pitch.
   */
  public playGroggerClick(progressRatio = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, progressRatio));
    const baseFreq = (680 + clamped * 340) * (0.94 + Math.random() * 0.12);

    // Double rapid wooden tooth clack (characteristic Ra'ashan ratchet)
    [0, 0.032].forEach((offset, idx) => {
      const start = now + offset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(baseFreq * (idx === 0 ? 1 : 1.18), start);
      osc.frequency.exponentialRampToValueAtTime(220, start + 0.035);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150 + clamped * 450, start);
      filter.Q.setValueAtTime(2.4, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.1, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.042);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.048);
    });
  }

  /**
   * Celebratory Haman-seal shatter + golden Purim fanfare upon completing the Ra'ashan mini-game.
   */
  public playGroggerComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  /**
   * Light springy upward whoosh when jumping in 3D palace halls.
   */
  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.12);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Tactile landing thud when touching down on marble floor, plinth, or wooden crate.
   */
  public playLand(onWood = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = onWood ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(onWood ? 165 : 118, now);
    osc.frequency.exponentialRampToValueAtTime(onWood ? 62 : 46, now + 0.09);

    gain.gain.setValueAtTime(onWood ? 0.11 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * Crisp parchment flip chime for the Purim Symbol Memory mini-game.
   */
  public playCardFlip(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Cheerful pop chime when packing a treat into the Mishloach Manot basket.
   */
  public playBasketPack(count = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const base = 480 + Math.min(5, count) * 68;
    [base, base * 1.25].forEach((freq, i) => {
      const start = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  /**
   * Mysterious stone wall grind + shimmering golden harp chord when opening the Secret Room.
   */
  public playSecretDoorOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const rumble = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const rumbleGain = ctx.createGain();
    rumble.type = 'sawtooth';
    rumble.frequency.setValueAtTime(64, now);
    rumble.frequency.linearRampToValueAtTime(92, now + 0.85);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, now);
    rumbleGain.gain.setValueAtTime(0.08, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    rumble.connect(filter);
    filter.connect(rumbleGain);
    rumbleGain.connect(ctx.destination);
    rumble.start(now);
    rumble.stop(now + 0.92);

    const sparkle = [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98];
    sparkle.forEach((freq, i) => {
      const start = now + 0.14 + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  /**
   * Crisp royal signet wax-seal stamp thud + chime for the Royal Decree mini-game.
   */
  public playDecreeStamp(slotNumber = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Wax stamp thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(175, now);
    thud.frequency.exponentialRampToValueAtTime(62, now + 0.09);
    thudGain.gain.setValueAtTime(0.13, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.12);

    // Rising royal bell note
    const notes = [587.33, 739.99, 880.0];
    const freq = notes[Math.min(notes.length - 1, Math.max(0, slotNumber - 1))];
    const bell = ctx.createOscillator();
    const bellGain = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(freq, now + 0.03);
    bellGain.gain.setValueAtTime(0.001, now + 0.03);
    bellGain.gain.linearRampToValueAtTime(0.11, now + 0.045);
    bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    bell.connect(bellGain);
    bellGain.connect(ctx.destination);
    bell.start(now + 0.03);
    bell.stop(now + 0.36);
  }
}

export const palaceAudio = new PalaceAudioEngine();
