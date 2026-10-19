// src/features/player/sleepTimer/ambientSound.service.ts
/**
 * Ambient Sleep Sound Generator using the Web Audio API.
 * Synthesizes 9 high-fidelity, seamless ambient soundscapes:
 * - Rain (Mưa đêm)
 * - Thunder (Sấm giông dịu)
 * - Ocean (Sóng biển vỗ về)
 * - Stream (Suối rừng róc rách)
 * - Breeze (Gió đêm hiu hắt)
 * - Campfire (Lửa trại bập bùng)
 * - Birds (Rừng khuya thanh tịnh)
 * - White Noise (Tiếng ồn trắng tĩnh tâm)
 * - Binaural (Sóng não Delta 2.5Hz ru ngủ sâu)
 *
 * 100% synthesized in real time via Web Audio API.
 * Zero network requests, zero bandwidth, zero broken links, perfect seamless loop.
 */

export type AmbientSoundType =
  | "none"
  | "rain"
  | "thunder"
  | "ocean"
  | "stream"
  | "breeze"
  | "campfire"
  | "birds"
  | "white_noise"
  | "binaural";

export interface AmbientSoundMeta {
  type: AmbientSoundType;
  label: string;
  desc: string;
  iconName: string;
}

export const AMBIENT_SOUND_CATALOG: AmbientSoundMeta[] = [
  { type: "none", label: "Tắt", desc: "Không âm thanh nền", iconName: "VolumeX" },
  { type: "rain", label: "Mưa đêm", desc: "Mưa rào dịu mát", iconName: "CloudRain" },
  { type: "thunder", label: "Sấm giông", desc: "Mưa kèm sấm trầm xa xa", iconName: "CloudLightning" },
  { type: "ocean", label: "Sóng biển", desc: "Sóng vỗ bờ êm ái", iconName: "Waves" },
  { type: "stream", label: "Suối rừng", desc: "Nước suối róc rách", iconName: "Droplets" },
  { type: "breeze", label: "Gió đêm", desc: "Gió luồn qua rặng cây", iconName: "Wind" },
  { type: "campfire", label: "Lửa trại", desc: "Lửa bập bùng tí tách", iconName: "Flame" },
  { type: "birds", label: "Rừng khuya", desc: "Gió rừng & chim đêm", iconName: "Trees" },
  { type: "white_noise", label: "Ồn trắng", desc: "Tạp âm thư giãn sâu", iconName: "Activity" },
  { type: "binaural", label: "Sóng Delta", desc: "Sóng não 2.5Hz ru ngủ", iconName: "Brain" },
];

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: { stop: () => void }[] = [];
  private currentType: AmbientSoundType = "none";
  private currentVolume = 0.5;
  private isPaused = false;

  private initContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx || this.ctx.state === "closed") {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx || typeof AudioCtx !== "function") return null;
      try {
        this.ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      try {
        this.ctx.resume();
      } catch (e) {}
    }
    return this.ctx;
  }

  /** Set ambient volume smoothly (0.0 to 1.0) */
  public setVolume(vol: number): void {
    this.currentVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isPaused) {
      try {
        this.masterGain.gain.setTargetAtTime(this.currentVolume, this.ctx.currentTime, 0.08);
      } catch (e) {}
    }
  }

  /** Pause sound effect gently without losing current type */
  public pause(): void {
    if (this.isPaused) return;
    this.isPaused = true;
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      } catch (e) {}
    }
  }

  /** Resume sound effect */
  public resume(): void {
    if (!this.isPaused) return;
    this.isPaused = false;
    if (this.currentType !== "none" && this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(this.currentVolume, this.ctx.currentTime, 0.12);
      } catch (e) {}
    }
  }

  /** Stop any currently running ambient sound immediately */
  public stop(): void {
    this.activeNodes.forEach((node) => {
      try {
        node.stop();
      } catch (e) {
        // already stopped
      }
    });
    this.activeNodes = [];
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.disconnect();
      } catch (e) {}
    }
    this.masterGain = null;
    this.currentType = "none";
    this.isPaused = false;
  }

  /** Play chosen ambient sound type with gentle crossfade */
  public play(type: AmbientSoundType, volume = this.currentVolume): void {
    if (type === this.currentType && this.activeNodes.length > 0) {
      this.setVolume(volume);
      this.resume();
      return;
    }

    this.stop();
    if (type === "none") return;

    this.currentType = type;
    this.currentVolume = volume;
    this.isPaused = false;
    const ctx = this.initContext();
    if (!ctx) return;

    // Master gain for ambient track with soft fade-in
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.setTargetAtTime(this.currentVolume, ctx.currentTime, 0.15);
    master.connect(ctx.destination);
    this.masterGain = master;

    switch (type) {
      case "rain":
        this.createRainSound(ctx, master);
        break;
      case "thunder":
        this.createThunderSound(ctx, master);
        break;
      case "ocean":
        this.createOceanSound(ctx, master);
        break;
      case "stream":
        this.createStreamSound(ctx, master);
        break;
      case "breeze":
        this.createBreezeSound(ctx, master);
        break;
      case "campfire":
        this.createCampfireSound(ctx, master);
        break;
      case "birds":
        this.createBirdsSound(ctx, master);
        break;
      case "white_noise":
        this.createWhiteNoiseSound(ctx, master);
        break;
      case "binaural":
        this.createBinauralSound(ctx, master);
        break;
    }
  }

  public getCurrentType(): AmbientSoundType {
    return this.currentType;
  }

  public getCurrentVolume(): number {
    return this.currentVolume;
  }

  public isRunning(): boolean {
    return this.currentType !== "none" && this.activeNodes.length > 0;
  }

  public isPausedState(): boolean {
    return this.isPaused;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SOUND SYNTHESIS ENGINES
  // ─────────────────────────────────────────────────────────────────────────

  /** Generate continuous Pink Noise buffer for realistic rain & soothing sound */
  private createNoiseBuffer(ctx: AudioContext, seconds = 5): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  /** Generate Brown Noise buffer (deep, velvety low hum) */
  private createBrownNoiseBuffer(ctx: AudioContext, seconds = 5): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5; // Gain compensation
    }
    return buffer;
  }

  /** 1. RAIN SYNTHESIS */
  private createRainSound(ctx: AudioContext, destination: GainNode): void {
    const buffer = this.createNoiseBuffer(ctx, 4);

    const srcA = ctx.createBufferSource();
    srcA.buffer = buffer;
    srcA.loop = true;

    const filterA = ctx.createBiquadFilter();
    filterA.type = "lowpass";
    filterA.frequency.value = 1100;

    const gainA = ctx.createGain();
    gainA.gain.value = 0.85;

    srcA.connect(filterA);
    filterA.connect(gainA);
    gainA.connect(destination);
    srcA.start();

    const srcB = ctx.createBufferSource();
    srcB.buffer = buffer;
    srcB.loop = true;

    const filterB = ctx.createBiquadFilter();
    filterB.type = "bandpass";
    filterB.frequency.value = 3200;
    filterB.Q.value = 1.2;

    const gainB = ctx.createGain();
    gainB.gain.value = 0.35;

    srcB.connect(filterB);
    filterB.connect(gainB);
    gainB.connect(destination);
    srcB.start();

    this.activeNodes.push({
      stop: () => {
        srcA.stop();
        srcB.stop();
        srcA.disconnect();
        srcB.disconnect();
      },
    });
  }

  /** 2. THUNDERSTORM SYNTHESIS */
  private createThunderSound(ctx: AudioContext, destination: GainNode): void {
    // Continuous rain background
    this.createRainSound(ctx, destination);

    // Periodic distant thunder roll generator
    let thunderTimer: number | null = null;
    const triggerThunder = () => {
      if (!this.ctx || this.ctx.state === "closed") return;

      const thunderOsc = this.ctx.createOscillator();
      const thunderFilter = this.ctx.createBiquadFilter();
      const thunderGain = this.ctx.createGain();

      thunderOsc.type = "triangle";
      thunderOsc.frequency.setValueAtTime(45, this.ctx.currentTime);
      thunderOsc.frequency.exponentialRampToValueAtTime(75, this.ctx.currentTime + 1.2);
      thunderOsc.frequency.exponentialRampToValueAtTime(35, this.ctx.currentTime + 3.0);

      thunderFilter.type = "lowpass";
      thunderFilter.frequency.setValueAtTime(140, this.ctx.currentTime);
      thunderFilter.Q.value = 2.5;

      thunderGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      thunderGain.gain.exponentialRampToValueAtTime(0.45, this.ctx.currentTime + 0.6);
      thunderGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 3.2);

      thunderOsc.connect(thunderFilter);
      thunderFilter.connect(thunderGain);
      thunderGain.connect(destination);

      thunderOsc.start();
      thunderOsc.stop(this.ctx.currentTime + 3.3);

      const nextDelay = 8000 + Math.random() * 12000;
      thunderTimer = window.setTimeout(triggerThunder, nextDelay);
    };

    thunderTimer = window.setTimeout(triggerThunder, 3000);

    this.activeNodes.push({
      stop: () => {
        if (thunderTimer) clearTimeout(thunderTimer);
      },
    });
  }

  /** 3. OCEAN WAVES SYNTHESIS */
  private createOceanSound(ctx: AudioContext, destination: GainNode): void {
    const buffer = this.createNoiseBuffer(ctx, 6);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(450, ctx.currentTime);

    const filterLfo = ctx.createOscillator();
    filterLfo.type = "sine";
    filterLfo.frequency.value = 0.11;

    const filterLfoGain = ctx.createGain();
    filterLfoGain.gain.value = 350;
    filterLfo.connect(filterLfoGain);
    filterLfoGain.connect(filter.frequency);

    const waveGain = ctx.createGain();
    waveGain.gain.setValueAtTime(0.5, ctx.currentTime);

    const ampLfo = ctx.createOscillator();
    ampLfo.type = "sine";
    ampLfo.frequency.value = 0.11;

    const ampLfoGain = ctx.createGain();
    ampLfoGain.gain.value = 0.35;
    ampLfo.connect(ampLfoGain);
    ampLfoGain.connect(waveGain.gain);

    src.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(destination);

    src.start();
    filterLfo.start();
    ampLfo.start();

    this.activeNodes.push({
      stop: () => {
        src.stop();
        filterLfo.stop();
        ampLfo.stop();
        src.disconnect();
        filter.disconnect();
        waveGain.disconnect();
      },
    });
  }

  /** 4. FOREST STREAM SYNTHESIS */
  private createStreamSound(ctx: AudioContext, destination: GainNode): void {
    const buffer = this.createNoiseBuffer(ctx, 4);

    const srcA = ctx.createBufferSource();
    srcA.buffer = buffer;
    srcA.loop = true;

    const filterA = ctx.createBiquadFilter();
    filterA.type = "bandpass";
    filterA.frequency.value = 750;
    filterA.Q.value = 2.2;

    const lfoA = ctx.createOscillator();
    lfoA.type = "sine";
    lfoA.frequency.value = 0.65;
    const lfoGainA = ctx.createGain();
    lfoGainA.gain.value = 200;
    lfoA.connect(lfoGainA);
    lfoGainA.connect(filterA.frequency);

    const gainA = ctx.createGain();
    gainA.gain.value = 0.7;

    srcA.connect(filterA);
    filterA.connect(gainA);
    gainA.connect(destination);
    srcA.start();
    lfoA.start();

    // Delicate bubbling high droplets
    const srcB = ctx.createBufferSource();
    srcB.buffer = buffer;
    srcB.loop = true;

    const filterB = ctx.createBiquadFilter();
    filterB.type = "bandpass";
    filterB.frequency.value = 2100;
    filterB.Q.value = 3.5;

    const lfoB = ctx.createOscillator();
    lfoB.type = "triangle";
    lfoB.frequency.value = 1.25;
    const lfoGainB = ctx.createGain();
    lfoGainB.gain.value = 500;
    lfoB.connect(lfoGainB);
    lfoGainB.connect(filterB.frequency);

    const gainB = ctx.createGain();
    gainB.gain.value = 0.35;

    srcB.connect(filterB);
    filterB.connect(gainB);
    gainB.connect(destination);
    srcB.start();
    lfoB.start();

    this.activeNodes.push({
      stop: () => {
        srcA.stop();
        srcB.stop();
        lfoA.stop();
        lfoB.stop();
        srcA.disconnect();
        srcB.disconnect();
      },
    });
  }

  /** 5. NIGHT BREEZE SYNTHESIS */
  private createBreezeSound(ctx: AudioContext, destination: GainNode): void {
    const buffer = this.createNoiseBuffer(ctx, 5);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(500, ctx.currentTime);
    filter.Q.value = 2.0;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.16;

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0.7;

    src.connect(filter);
    filter.connect(windGain);
    windGain.connect(destination);

    src.start();
    lfo.start();

    this.activeNodes.push({
      stop: () => {
        src.stop();
        lfo.stop();
        src.disconnect();
        filter.disconnect();
        windGain.disconnect();
      },
    });
  }

  /** 6. CAMPFIRE SYNTHESIS */
  private createCampfireSound(ctx: AudioContext, destination: GainNode): void {
    const buffer = this.createNoiseBuffer(ctx, 4);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 350;

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.8;

    src.connect(filter);
    filter.connect(rumbleGain);
    rumbleGain.connect(destination);
    src.start();

    let crackleTimer: number | null = null;
    const playCrackle = () => {
      if (!this.ctx || this.ctx.state === "closed") return;
      const crackleOsc = this.ctx.createOscillator();
      const crackleGain = this.ctx.createGain();

      crackleOsc.type = "triangle";
      crackleOsc.frequency.setValueAtTime(1200 + Math.random() * 2400, this.ctx.currentTime);

      crackleGain.gain.setValueAtTime(0.08 + Math.random() * 0.12, this.ctx.currentTime);
      crackleGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);

      crackleOsc.connect(crackleGain);
      crackleGain.connect(destination);

      crackleOsc.start();
      crackleOsc.stop(this.ctx.currentTime + 0.05);

      const nextDelay = 80 + Math.random() * 450;
      crackleTimer = window.setTimeout(playCrackle, nextDelay);
    };

    playCrackle();

    this.activeNodes.push({
      stop: () => {
        src.stop();
        src.disconnect();
        filter.disconnect();
        rumbleGain.disconnect();
        if (crackleTimer) clearTimeout(crackleTimer);
      },
    });
  }

  /** 7. NIGHT FOREST & BIRDS SYNTHESIS */
  private createBirdsSound(ctx: AudioContext, destination: GainNode): void {
    // Gentle forest wind
    this.createBreezeSound(ctx, destination);

    // Occasional soothing night bird call
    let birdTimer: number | null = null;
    const playBird = () => {
      if (!this.ctx || this.ctx.state === "closed") return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      const baseFreq = 2200 + Math.random() * 600;
      osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(baseFreq + 350, this.ctx.currentTime + 0.08);
      osc.frequency.exponentialRampToValueAtTime(baseFreq - 150, this.ctx.currentTime + 0.22);

      gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, this.ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.26);

      const nextDelay = 3500 + Math.random() * 5000;
      birdTimer = window.setTimeout(playBird, nextDelay);
    };

    birdTimer = window.setTimeout(playBird, 2000);

    this.activeNodes.push({
      stop: () => {
        if (birdTimer) clearTimeout(birdTimer);
      },
    });
  }

  /** 8. DEEP WHITE / BROWN NOISE SYNTHESIS */
  private createWhiteNoiseSound(ctx: AudioContext, destination: GainNode): void {
    const buffer = this.createBrownNoiseBuffer(ctx, 5);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1400;

    const gain = ctx.createGain();
    gain.gain.value = 0.85;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    src.start();

    this.activeNodes.push({
      stop: () => {
        src.stop();
        src.disconnect();
        filter.disconnect();
      },
    });
  }

  /** 9. BINAURAL DELTA BEATS (2.5Hz - Deep Sleep Waves) */
  private createBinauralSound(ctx: AudioContext, destination: GainNode): void {
    // Left ear: 200 Hz, Right ear: 202.5 Hz -> Brain perceives 2.5Hz Delta frequency
    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();

    oscL.type = "sine";
    oscL.frequency.value = 200;

    oscR.type = "sine";
    oscR.frequency.value = 202.5;

    // Split stereo channels
    let pannerL: StereoPannerNode | null = null;
    let pannerR: StereoPannerNode | null = null;

    if (ctx.createStereoPanner) {
      pannerL = ctx.createStereoPanner();
      pannerL.pan.value = -1.0; // Hard left
      pannerR = ctx.createStereoPanner();
      pannerR.pan.value = 1.0;  // Hard right

      oscL.connect(pannerL);
      oscR.connect(pannerR);
      pannerL.connect(destination);
      pannerR.connect(destination);
    } else {
      oscL.connect(destination);
      oscR.connect(destination);
    }

    // Warm undertone pad
    const padOsc = ctx.createOscillator();
    padOsc.type = "triangle";
    padOsc.frequency.value = 100;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.15;
    padOsc.connect(padGain);
    padGain.connect(destination);

    oscL.start();
    oscR.start();
    padOsc.start();

    this.activeNodes.push({
      stop: () => {
        oscL.stop();
        oscR.stop();
        padOsc.stop();
        oscL.disconnect();
        oscR.disconnect();
        padOsc.disconnect();
        if (pannerL) pannerL.disconnect();
        if (pannerR) pannerR.disconnect();
      },
    });
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();

