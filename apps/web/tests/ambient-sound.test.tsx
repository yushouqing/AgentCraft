import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AmbientSoundMixer } from '@/components/nav/AmbientSoundMixer';
import {
  AMBIENT_PRESETS,
  AMBIENT_SOUNDS,
  ZeroTrafficAmbientEngine,
  getSharedAmbientEngine,
} from '@/lib/audio/ambient-engine';

class MockAudioParam {
  value = 0;
  setTargetAtTime = vi.fn((target: number) => {
    this.value = target;
  });
}

class MockNode {
  connect = vi.fn();
  disconnect = vi.fn();
}

class MockGainNode extends MockNode {
  gain = new MockAudioParam();
}

class MockBiquadFilterNode extends MockNode {
  type = 'lowpass';
  frequency = new MockAudioParam();
  Q = new MockAudioParam();
}

class MockStereoPannerNode extends MockNode {
  pan = new MockAudioParam();
}

class MockSourceNode extends MockNode {
  buffer: AudioBuffer | null = null;
  loop = false;
  type = 'sine';
  frequency = new MockAudioParam();
  start = vi.fn();
  stop = vi.fn();
}

class MockAudioContext {
  sampleRate = 8000;
  currentTime = 0;
  state: AudioContextState = 'running';
  destination = new MockNode();
  resume = vi.fn(async () => undefined);
  close = vi.fn(async () => undefined);

  createGain = vi.fn(() => new MockGainNode());
  createBiquadFilter = vi.fn(() => new MockBiquadFilterNode());
  createStereoPanner = vi.fn(() => new MockStereoPannerNode());
  createOscillator = vi.fn(() => new MockSourceNode());
  createBufferSource = vi.fn(() => new MockSourceNode());
  createBuffer = vi.fn((channels: number, length: number) => {
    const channelData = Array.from({ length: channels }, () => new Float32Array(length));
    return {
      numberOfChannels: channels,
      length,
      getChannelData: (idx: number) => channelData[idx],
    };
  });
}

describe('Zero-Traffic 8-Sound Ambient Engine & Mixer', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  let storageMap: Map<string, string>;

  beforeEach(() => {
    storageMap = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => storageMap.get(key) ?? null,
        setItem: (key: string, val: string) => {
          storageMap.set(key, String(val));
        },
        removeItem: (key: string) => {
          storageMap.delete(key);
        },
        clear: () => {
          storageMap.clear();
        },
      },
    });
    getSharedAmbientEngine().dispose();
    (window as unknown as { AudioContext: unknown }).AudioContext = MockAudioContext;
    fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    getSharedAmbientEngine().dispose();
    cleanup();
    vi.unstubAllGlobals();
  });

  it('defines exactly 8 distinct zero-traffic ambient soundscapes and 3 valid presets', () => {
    expect(AMBIENT_SOUNDS).toHaveLength(8);
    const ids = new Set(AMBIENT_SOUNDS.map((s) => s.id));
    expect(ids.size).toBe(8);
    for (const s of AMBIENT_SOUNDS) {
      expect(s.name.length).toBeGreaterThan(1);
      expect(s.plainDesc.length).toBeGreaterThan(8);
      expect(s.defaultVolume).toBeGreaterThan(0);
      expect(s.defaultVolume).toBeLessThanOrEqual(1);
    }

    expect(AMBIENT_PRESETS).toHaveLength(3);
    for (const preset of AMBIENT_PRESETS) {
      for (const id of Object.keys(preset.mix)) {
        expect(ids.has(id as (typeof AMBIENT_SOUNDS)[number]['id'])).toBe(true);
      }
    }
  });

  it('synthesizes all 8 ambient soundscapes purely locally with zero network calls', () => {
    const engine = new ZeroTrafficAmbientEngine();

    for (const sound of AMBIENT_SOUNDS) {
      expect(engine.setTrackVolume(sound.id, sound.defaultVolume)).toBe(true);
    }
    expect(engine.getActiveIds()).toHaveLength(8);

    // Smoothly update volume on an active track
    expect(engine.setTrackVolume('rain', 0.8)).toBe(true);
    expect(engine.getActiveIds()).toHaveLength(8);

    // Master volume and mute
    engine.setMasterVolume(0.6);
    engine.setMuted(true);
    engine.setMuted(false);

    // Stop single track
    engine.setTrackVolume('night_crickets', 0);
    expect(engine.getActiveIds()).toHaveLength(7);
    expect(engine.getActiveIds()).not.toContain('night_crickets');

    // Apply preset mix replaces active tracks cleanly
    expect(engine.applyMix({ ocean: 0.55, forest_wind: 0.35 })).toBe(true);
    expect(engine.getActiveIds().sort()).toEqual(['forest_wind', 'ocean']);

    engine.stopAll();
    expect(engine.getActiveIds()).toHaveLength(0);
    engine.dispose();

    // Guaranteed zero network traffic
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders header mixer UI, activates presets/tracks, persists mix, and closes on Escape', () => {
    render(<AmbientSoundMixer />);

    const trigger = screen.getByRole('button', { name: '零流量专注氛围音调音台' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('0 KB 流量 · 本地合成')).toBeInTheDocument();

    // All 8 ambient soundscapes should be visible in the mixer
    for (const sound of AMBIENT_SOUNDS) {
      expect(screen.getByText(sound.name)).toBeInTheDocument();
    }

    // Apply preset "雨夜写代码" (rain + fireplace)
    fireEvent.click(screen.getByRole('button', { name: /雨夜写代码/ }));
    expect(screen.getByLabelText('正在播放 2 种氛围音')).toHaveTextContent('2');
    expect(getSharedAmbientEngine().getActiveIds().sort()).toEqual(['fireplace', 'rain']);

    // Add a 3rd track via slider
    const oceanSlider = screen.getByLabelText('海岸浪声 音量');
    fireEvent.change(oceanSlider, { target: { value: '60' } });
    expect(screen.getByLabelText('正在播放 3 种氛围音')).toHaveTextContent('3');

    // Mute and unmute
    fireEvent.click(screen.getByRole('button', { name: '一键静音' }));
    expect(screen.getByRole('button', { name: '取消静音' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '取消静音' }));

    // Stop all
    fireEvent.click(screen.getByRole('button', { name: /全部停止/ }));
    expect(getSharedAmbientEngine().getActiveIds()).toHaveLength(0);
    // Saved mix allows 1-click resume
    expect(screen.getByRole('button', { name: /恢复上次混音/ })).toBeInTheDocument();

    // Escape closes panel and restores focus to trigger
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(trigger);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('never auto-plays saved localStorage mix on mount, and resumes cleanly when clicked', () => {
    window.localStorage.setItem(
      'agentcraft:ambient-mix:v1',
      JSON.stringify({
        volumes: { coffee_shop: 0.45, binaural_focus: 0.3 },
        masterVolume: 0.7,
      })
    );

    render(<AmbientSoundMixer />);
    // Must not auto-play on mount
    expect(getSharedAmbientEngine().getActiveIds()).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: '零流量专注氛围音调音台' }));
    const resumeBtn = screen.getByRole('button', { name: /恢复上次混音/ });
    fireEvent.click(resumeBtn);

    expect(getSharedAmbientEngine().getActiveIds().sort()).toEqual([
      'binaural_focus',
      'coffee_shop',
    ]);
    expect(screen.getByLabelText('正在播放 2 种氛围音')).toHaveTextContent('2');
  });
});
