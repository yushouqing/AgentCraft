export type AmbientSoundId =
  | 'rain'
  | 'thunder_rain'
  | 'ocean'
  | 'fireplace'
  | 'forest_wind'
  | 'coffee_shop'
  | 'binaural_focus'
  | 'night_crickets';

export interface AmbientSoundSpec {
  id: AmbientSoundId;
  name: string;
  englishName: string;
  emoji: string;
  category: '自然天气' | '室内陪伴' | '专注脑波';
  plainDesc: string;
  defaultVolume: number;
}

export interface AmbientPreset {
  id: string;
  label: string;
  desc: string;
  mix: Partial<Record<AmbientSoundId, number>>;
}

export const AMBIENT_SOUNDS: AmbientSoundSpec[] = [
  {
    id: 'rain',
    name: '窗外细雨',
    englishName: 'Soft Rain',
    emoji: '🌧️',
    category: '自然天气',
    plainDesc: '柔和粉红噪声滤波合成的连绵细雨，屏蔽周围人声最百搭。',
    defaultVolume: 0.55,
  },
  {
    id: 'thunder_rain',
    name: '深夜雷雨',
    englishName: 'Distant Thunder',
    emoji: '⛈️',
    category: '自然天气',
    plainDesc: '沉稳中雨叠加远处低频滚雷起伏，沉浸感拉满。',
    defaultVolume: 0.5,
  },
  {
    id: 'ocean',
    name: '海岸浪声',
    englishName: 'Ocean Waves',
    emoji: '🌊',
    category: '自然天气',
    plainDesc: '约 9 秒一次呼吸节律的潮汐涨落，舒缓长篇精读压力。',
    defaultVolume: 0.55,
  },
  {
    id: 'forest_wind',
    name: '林间微风',
    englishName: 'Pine Breeze',
    emoji: '🌲',
    category: '自然天气',
    plainDesc: '双频共振滤波模拟微风穿过松林，清爽提神不犯困。',
    defaultVolume: 0.5,
  },
  {
    id: 'fireplace',
    name: '壁炉篝火',
    englishName: 'Cozy Fireplace',
    emoji: '🔥',
    category: '室内陪伴',
    plainDesc: '温暖低频炉火底噪伴随细腻木柴噼啪声，冬夜写代码绝配。',
    defaultVolume: 0.5,
  },
  {
    id: 'coffee_shop',
    name: '咖啡馆低语',
    englishName: 'Cafe Ambience',
    emoji: '☕',
    category: '室内陪伴',
    plainDesc: '柔和中频室内白噪，模拟图书馆/咖啡馆轻微陪伴感。',
    defaultVolume: 0.45,
  },
  {
    id: 'binaural_focus',
    name: '深度专注脑波',
    englishName: 'Alpha Focus Drone',
    emoji: '🧠',
    category: '专注脑波',
    plainDesc: '左右声道 10Hz Alpha 温和双耳节拍 + 温暖五度和声，助你迅速进入心流。',
    defaultVolume: 0.35,
  },
  {
    id: 'night_crickets',
    name: '夏夜虫鸣',
    englishName: 'Midnight Crickets',
    emoji: '🌙',
    category: '自然天气',
    plainDesc: '静谧夜风衬托柔和律动虫鸣，适合深夜刷实验室挑战。',
    defaultVolume: 0.4,
  },
];

export const AMBIENT_PRESETS: AmbientPreset[] = [
  {
    id: 'rainy-coding',
    label: '雨夜写代码',
    desc: '细雨 + 温暖壁炉',
    mix: { rain: 0.55, fireplace: 0.4 },
  },
  {
    id: 'deep-reading',
    label: '海边深度精读',
    desc: '海浪 + 林间微风',
    mix: { ocean: 0.55, forest_wind: 0.35 },
  },
  {
    id: 'geek-flow',
    label: '极客心流禅定',
    desc: '咖啡馆 + 专注脑波',
    mix: { coffee_shop: 0.45, binaural_focus: 0.3 },
  },
];

interface RunningTrack {
  gainNode: GainNode;
  stop: () => void;
}

function createNoiseBuffer(
  ctx: AudioContext,
  kind: 'white' | 'pink' | 'brown' | 'crackle',
  durationSec = 4
): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let lastOut = 0;

    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      if (kind === 'white') {
        data[i] = white * 0.45;
      } else if (kind === 'pink') {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const val = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
        data[i] = Math.max(-1, Math.min(1, val));
      } else if (kind === 'brown') {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = Math.max(-1, Math.min(1, lastOut * 2.6));
      } else {
        // Sparse warm fireplace crackle impulses
        const r = Math.random();
        data[i] = r > 0.9982 ? (Math.random() * 2 - 1) * 0.75 : 0;
      }
    }

    // Short 40ms edge crossfade so the 4s loop has zero audible click
    const fadeSamples = Math.min(Math.floor(sampleRate * 0.04), Math.floor(length / 4));
    for (let i = 0; i < fadeSamples; i += 1) {
      const t = i / fadeSamples;
      data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
    }
  }
  return buffer;
}

/**
 * 100% Zero-Traffic Web Audio procedural synthesizer.
 * Zero audio files, zero network requests, works completely offline.
 */
export class ZeroTrafficAmbientEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private tracks = new Map<AmbientSoundId, RunningTrack>();
  private buffers = new Map<string, AudioBuffer>();
  private masterVolume = 0.75;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        this.masterGain = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext, kind: 'white' | 'pink' | 'brown' | 'crackle'): AudioBuffer {
    const existing = this.buffers.get(kind);
    if (existing) return existing;
    const created = createNoiseBuffer(ctx, kind, 4);
    this.buffers.set(kind, created);
    return created;
  }

  private spawnTrack(ctx: AudioContext, id: AmbientSoundId, initialVolume: number): RunningTrack {
    const master = this.masterGain!;
    const trackGain = ctx.createGain();
    trackGain.gain.value = Math.max(0, Math.min(1, initialVolume));
    trackGain.connect(master);

    const stoppables: Array<{ stop: () => void; disconnect?: () => void }> = [];
    const nodesToDisconnect: AudioNode[] = [trackGain];

    const addLoopNoise = (kind: 'white' | 'pink' | 'brown' | 'crackle') => {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx, kind);
      src.loop = true;
      stoppables.push(src);
      nodesToDisconnect.push(src);
      return src;
    };

    if (id === 'rain') {
      const src = addLoopNoise('pink');
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 320;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3400;
      src.connect(hp);
      hp.connect(lp);
      lp.connect(trackGain);
      nodesToDisconnect.push(hp, lp);
      src.start();
    } else if (id === 'thunder_rain') {
      // Layer 1: steady deeper rain
      const rainSrc = addLoopNoise('pink');
      const rainLp = ctx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 2100;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.72;
      rainSrc.connect(rainLp);
      rainLp.connect(rainGain);
      rainGain.connect(trackGain);
      rainSrc.start();

      // Layer 2: slow rolling distant thunder rumble
      const rumbleSrc = addLoopNoise('brown');
      const rumbleLp = ctx.createBiquadFilter();
      rumbleLp.type = 'lowpass';
      rumbleLp.frequency.value = 95;
      const rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.42;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.32;
      lfo.connect(lfoDepth);
      lfoDepth.connect(rumbleGain.gain);
      rumbleSrc.connect(rumbleLp);
      rumbleLp.connect(rumbleGain);
      rumbleGain.connect(trackGain);
      rumbleSrc.start();
      lfo.start();
      stoppables.push(lfo);
      nodesToDisconnect.push(rainLp, rainGain, rumbleLp, rumbleGain, lfo, lfoDepth);
    } else if (id === 'ocean') {
      const src = addLoopNoise('brown');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 460;
      const swellGain = ctx.createGain();
      swellGain.gain.value = 0.62;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11; // ~9s wave cycle
      const freqDepth = ctx.createGain();
      freqDepth.gain.value = 320;
      const ampDepth = ctx.createGain();
      ampDepth.gain.value = 0.28;

      lfo.connect(freqDepth);
      freqDepth.connect(lp.frequency);
      lfo.connect(ampDepth);
      ampDepth.connect(swellGain.gain);

      src.connect(lp);
      lp.connect(swellGain);
      swellGain.connect(trackGain);
      src.start();
      lfo.start();
      stoppables.push(lfo);
      nodesToDisconnect.push(lp, swellGain, lfo, freqDepth, ampDepth);
    } else if (id === 'forest_wind') {
      const src = addLoopNoise('pink');
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 420;
      bp1.Q.value = 2.4;

      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 780;
      bp2.Q.value = 3.0;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(bp1.frequency);

      const mixGain = ctx.createGain();
      mixGain.gain.value = 1.25;
      src.connect(bp1);
      src.connect(bp2);
      bp1.connect(mixGain);
      bp2.connect(mixGain);
      mixGain.connect(trackGain);
      src.start();
      lfo.start();
      stoppables.push(lfo);
      nodesToDisconnect.push(bp1, bp2, lfo, lfoGain, mixGain);
    } else if (id === 'fireplace') {
      // Warm low hearth glow
      const hearth = addLoopNoise('brown');
      const hearthLp = ctx.createBiquadFilter();
      hearthLp.type = 'lowpass';
      hearthLp.frequency.value = 175;
      const hearthGain = ctx.createGain();
      hearthGain.gain.value = 0.85;
      hearth.connect(hearthLp);
      hearthLp.connect(hearthGain);
      hearthGain.connect(trackGain);
      hearth.start();

      // Crisp gentle wood crackles
      const crackle = addLoopNoise('crackle');
      const crackleBp = ctx.createBiquadFilter();
      crackleBp.type = 'bandpass';
      crackleBp.frequency.value = 2600;
      crackleBp.Q.value = 1.2;
      const crackleGain = ctx.createGain();
      crackleGain.gain.value = 0.45;
      crackle.connect(crackleBp);
      crackleBp.connect(crackleGain);
      crackleGain.connect(trackGain);
      crackle.start();
      nodesToDisconnect.push(hearthLp, hearthGain, crackleBp, crackleGain);
    } else if (id === 'coffee_shop') {
      const src = addLoopNoise('pink');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 540;
      bp.Q.value = 0.7;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1350;
      const murmurGain = ctx.createGain();
      murmurGain.gain.value = 0.9;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.23;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.14;
      lfo.connect(lfoDepth);
      lfoDepth.connect(murmurGain.gain);

      src.connect(bp);
      bp.connect(lp);
      lp.connect(murmurGain);
      murmurGain.connect(trackGain);
      src.start();
      lfo.start();
      stoppables.push(lfo);
      nodesToDisconnect.push(bp, lp, murmurGain, lfo, lfoDepth);
    } else if (id === 'binaural_focus') {
      // Gentle 200Hz L / 210Hz R (10Hz Alpha beat) + warm 300Hz fifth harmonic
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      const oscWarm = ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscWarm.type = 'sine';
      oscL.frequency.value = 200;
      oscR.frequency.value = 210;
      oscWarm.frequency.value = 300;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.18;
      const warmGain = ctx.createGain();
      warmGain.gain.value = 0.06;

      if (typeof ctx.createStereoPanner === 'function') {
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.value = -0.85;
        panR.pan.value = 0.85;
        oscL.connect(panL);
        panL.connect(droneGain);
        oscR.connect(panR);
        panR.connect(droneGain);
        nodesToDisconnect.push(panL, panR);
      } else {
        oscL.connect(droneGain);
        oscR.connect(droneGain);
      }
      oscWarm.connect(warmGain);
      warmGain.connect(trackGain);
      droneGain.connect(trackGain);

      oscL.start();
      oscR.start();
      oscWarm.start();
      stoppables.push(oscL, oscR, oscWarm);
      nodesToDisconnect.push(oscL, oscR, oscWarm, droneGain, warmGain);
    } else if (id === 'night_crickets') {
      // Quiet night air bed
      const air = addLoopNoise('brown');
      const airLp = ctx.createBiquadFilter();
      airLp.type = 'lowpass';
      airLp.frequency.value = 240;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.45;
      air.connect(airLp);
      airLp.connect(airGain);
      airGain.connect(trackGain);
      air.start();

      // Gentle rhythmic evening cricket chorus
      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.value = 3950;
      const chirpGain = ctx.createGain();
      chirpGain.gain.value = 0.035;

      const pulseLfo = ctx.createOscillator();
      pulseLfo.type = 'sine';
      pulseLfo.frequency.value = 3.2;
      const pulseDepth = ctx.createGain();
      pulseDepth.gain.value = 0.03;
      pulseLfo.connect(pulseDepth);
      pulseDepth.connect(chirpGain.gain);

      carrier.connect(chirpGain);
      chirpGain.connect(trackGain);
      carrier.start();
      pulseLfo.start();
      stoppables.push(carrier, pulseLfo);
      nodesToDisconnect.push(airLp, airGain, carrier, chirpGain, pulseLfo, pulseDepth);
    }

    return {
      gainNode: trackGain,
      stop: () => {
        for (const s of stoppables) {
          try {
            s.stop();
          } catch {
            // already stopped
          }
        }
        for (const n of nodesToDisconnect) {
          try {
            n.disconnect();
          } catch {
            // ignore disconnect errors
          }
        }
      },
    };
  }

  setTrackVolume(id: AmbientSoundId, volume: number): boolean {
    const clamped = Math.max(0, Math.min(1, volume));
    if (clamped <= 0.001) {
      this.stopTrack(id);
      return true;
    }

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const existing = this.tracks.get(id);
    if (existing) {
      if (typeof existing.gainNode.gain.setTargetAtTime === 'function') {
        existing.gainNode.gain.setTargetAtTime(clamped, ctx.currentTime, 0.05);
      } else {
        existing.gainNode.gain.value = clamped;
      }
      return true;
    }

    try {
      const created = this.spawnTrack(ctx, id, clamped);
      this.tracks.set(id, created);
      return true;
    } catch {
      return false;
    }
  }

  stopTrack(id: AmbientSoundId): void {
    const existing = this.tracks.get(id);
    if (!existing) return;
    existing.stop();
    this.tracks.delete(id);
  }

  applyMix(mix: Partial<Record<AmbientSoundId, number>>): boolean {
    for (const id of Array.from(this.tracks.keys())) {
      if (!mix[id] || (mix[id] ?? 0) <= 0.001) {
        this.stopTrack(id);
      }
    }
    let ok = true;
    for (const [id, vol] of Object.entries(mix) as Array<[AmbientSoundId, number]>) {
      if (vol > 0.001) {
        ok = this.setTrackVolume(id, vol) && ok;
      }
    }
    return ok;
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && !this.muted) {
      this.masterGain.gain.value = this.masterVolume;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain) {
      this.masterGain.gain.value = muted ? 0 : this.masterVolume;
    }
  }

  stopAll(): void {
    for (const track of this.tracks.values()) {
      track.stop();
    }
    this.tracks.clear();
  }

  getActiveIds(): AmbientSoundId[] {
    return Array.from(this.tracks.keys());
  }

  dispose(): void {
    this.stopAll();
    this.buffers.clear();
    if (this.ctx) {
      if (typeof this.ctx.close === 'function') {
        void this.ctx.close().catch(() => undefined);
      }
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

let sharedEngine: ZeroTrafficAmbientEngine | null = null;

export function getSharedAmbientEngine(): ZeroTrafficAmbientEngine {
  if (!sharedEngine) {
    sharedEngine = new ZeroTrafficAmbientEngine();
  }
  return sharedEngine;
}
