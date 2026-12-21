'use client';

import { Headphones, RotateCcw, Sparkles, Square, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  AMBIENT_PRESETS,
  AMBIENT_SOUNDS,
  type AmbientPreset,
  type AmbientSoundId,
  getSharedAmbientEngine,
} from '@/lib/audio/ambient-engine';

const STORAGE_KEY = 'agentcraft:ambient-mix:v1';

interface SavedAmbientState {
  volumes: Partial<Record<AmbientSoundId, number>>;
  masterVolume: number;
}

const VALID_IDS = new Set<AmbientSoundId>(AMBIENT_SOUNDS.map((s) => s.id));

function parseSavedState(raw: string | null): SavedAmbientState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavedAmbientState>;
    const volumes: Partial<Record<AmbientSoundId, number>> = {};
    if (parsed.volumes && typeof parsed.volumes === 'object') {
      for (const [k, v] of Object.entries(parsed.volumes)) {
        if (VALID_IDS.has(k as AmbientSoundId) && typeof v === 'number' && v > 0.01) {
          volumes[k as AmbientSoundId] = Math.max(0, Math.min(1, v));
        }
      }
    }
    const masterVolume =
      typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)
        ? Math.max(0.1, Math.min(1, parsed.masterVolume))
        : 0.75;
    if (Object.keys(volumes).length === 0) return null;
    return { volumes, masterVolume };
  } catch {
    return null;
  }
}

export function AmbientSoundMixer() {
  const [open, setOpen] = useState(false);
  const [volumes, setVolumes] = useState<Partial<Record<AmbientSoundId, number>>>({});
  const [masterVolume, setMasterVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [savedMix, setSavedMix] = useState<SavedAmbientState | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [audioUnavailable, setAudioUnavailable] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Hydrate saved preferences from localStorage without auto-playing
  useEffect(() => {
    try {
      const parsed = parseSavedState(window.localStorage.getItem(STORAGE_KEY));
      if (parsed) {
        setSavedMix(parsed);
        setMasterVolume(parsed.masterVolume);
        getSharedAmbientEngine().setMasterVolume(parsed.masterVolume);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Close popover on Escape (restoring trigger focus) or outside click
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [open]);

  const activeIds = (Object.entries(volumes) as Array<[AmbientSoundId, number]>).filter(
    ([, v]) => typeof v === 'number' && v > 0.01
  );
  const activeCount = activeIds.length;

  const persistMix = (nextVolumes: Partial<Record<AmbientSoundId, number>>, nextMaster: number) => {
    const cleaned: Partial<Record<AmbientSoundId, number>> = {};
    for (const [id, val] of Object.entries(nextVolumes) as Array<[AmbientSoundId, number]>) {
      if (val > 0.01) cleaned[id] = val;
    }
    if (Object.keys(cleaned).length === 0) return;
    const payload: SavedAmbientState = { volumes: cleaned, masterVolume: nextMaster };
    setSavedMix(payload);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  };

  const updateTrack = (id: AmbientSoundId, nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, Number(nextVol.toFixed(2))));
    const engine = getSharedAmbientEngine();
    engine.setMasterVolume(masterVolume);
    engine.setMuted(muted);

    const ok = engine.setTrackVolume(id, clamped);
    if (!ok && clamped > 0.01) {
      setAudioUnavailable(true);
      return;
    }
    setAudioUnavailable(false);

    const nextVolumes: Partial<Record<AmbientSoundId, number>> = { ...volumes };
    if (clamped <= 0.01) {
      delete nextVolumes[id];
    } else {
      nextVolumes[id] = clamped;
    }

    setVolumes(nextVolumes);
    setActivePresetId(null);
    persistMix(nextVolumes, masterVolume);
  };

  const toggleSound = (id: AmbientSoundId, defaultVolume: number) => {
    const current = volumes[id] ?? 0;
    updateTrack(id, current > 0.01 ? 0 : defaultVolume);
  };

  const applyPreset = (preset: AmbientPreset) => {
    const engine = getSharedAmbientEngine();
    engine.setMasterVolume(masterVolume);
    engine.setMuted(false);

    const ok = engine.applyMix(preset.mix);
    if (!ok) {
      setAudioUnavailable(true);
      return;
    }
    setAudioUnavailable(false);
    setMuted(false);
    const nextVolumes: Partial<Record<AmbientSoundId, number>> = { ...preset.mix };
    setVolumes(nextVolumes);
    setActivePresetId(preset.id);
    persistMix(nextVolumes, masterVolume);
  };

  const resumeSavedMix = () => {
    if (!savedMix) return;
    const engine = getSharedAmbientEngine();
    engine.setMasterVolume(savedMix.masterVolume);
    engine.setMuted(false);
    const ok = engine.applyMix(savedMix.volumes);
    if (!ok) {
      setAudioUnavailable(true);
      return;
    }
    setAudioUnavailable(false);
    setMuted(false);
    setMasterVolume(savedMix.masterVolume);
    setVolumes({ ...savedMix.volumes });
    setActivePresetId(null);
  };

  const handleMasterVolume = (nextMaster: number) => {
    const clamped = Math.max(0, Math.min(1, Number(nextMaster.toFixed(2))));
    const engine = getSharedAmbientEngine();
    engine.setMasterVolume(clamped);
    if (clamped > 0 && muted) {
      engine.setMuted(false);
      setMuted(false);
    }
    setMasterVolume(clamped);
    persistMix(volumes, clamped);
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    getSharedAmbientEngine().setMuted(nextMuted);
    setMuted(nextMuted);
  };

  const stopAll = () => {
    getSharedAmbientEngine().stopAll();
    setVolumes({});
    setActivePresetId(null);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="ambient-sound-panel"
        aria-label="零流量专注氛围音调音台"
        title="零流量专注氛围音（8 种浏览器本地实时合成，0 KB 流量）"
        className={`relative inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
          activeCount > 0 && !muted
            ? 'border-emerald-500/60 bg-emerald-950/35 text-emerald-300 hover:border-emerald-400'
            : 'border-slate-700 bg-slate-900/90 text-slate-300 hover:border-sky-500/50 hover:text-sky-300'
        }`}
      >
        {activeCount > 0 && !muted ? (
          <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
        ) : activeCount > 0 && muted ? (
          <VolumeX className="h-3.5 w-3.5 text-amber-300" />
        ) : (
          <Headphones className="h-3.5 w-3.5 text-sky-300" />
        )}
        <span className="hidden 2xl:inline">氛围音</span>
        {activeCount > 0 ? (
          <span
            aria-label={`正在播放 ${activeCount} 种氛围音`}
            className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500/20 px-1 font-mono text-[10px] font-semibold text-emerald-300"
          >
            {activeCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          id="ambient-sound-panel"
          role="region"
          aria-label="零流量专注氛围音调音台"
          className="fixed left-3 right-3 top-16 z-50 max-h-[80vh] overflow-y-auto rounded-2xl border border-slate-600/90 bg-slate-900 p-4 shadow-[0_24px_64px_rgba(0,0,0,0.72)] ring-1 ring-sky-500/20 sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:w-[410px]"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-100">零流量专注氛围音</h2>
                <span className="rounded-full border border-emerald-500/40 bg-emerald-950/35 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  0 KB 流量 · 本地合成
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                8 种环境白噪与脑波可自由叠加混音，切页学习不中断。
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="关闭氛围音调音台"
              className="rounded-lg border border-slate-700 bg-slate-950/70 p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {audioUnavailable ? (
            <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
              当前浏览器环境暂不支持 Web Audio API 实时音频合成，请尝试使用桌面版 Chrome / Edge / Safari。
            </div>
          ) : null}

          {/* Master Controls */}
          <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? '取消静音' : '一键静音'}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                    muted
                      ? 'border-amber-500/50 bg-amber-950/30 text-amber-300'
                      : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  {muted ? '已静音' : '总音量'}
                </button>
                <span className="font-mono text-xs text-sky-300">
                  {muted ? '0%' : `${Math.round(masterVolume * 100)}%`}
                </span>
              </div>

              <button
                type="button"
                onClick={stopAll}
                disabled={activeCount === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Square className="h-3 w-3" />
                全部停止
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={muted ? 0 : Math.round(masterVolume * 100)}
              onChange={(e) => handleMasterVolume(Number(e.target.value) / 100)}
              aria-label="总音量调节"
              className="mt-2 h-1.5 w-full cursor-pointer accent-sky-400"
            />
          </div>

          {/* Curated Presets + Resume Last Mix */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                <Sparkles className="h-3 w-3 text-sky-400" />
                一键场景混音
              </span>
              {activeCount === 0 && savedMix ? (
                <button
                  type="button"
                  onClick={resumeSavedMix}
                  className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-950/30 px-2 py-0.5 text-[11px] text-sky-300 transition hover:bg-sky-950/40"
                >
                  <RotateCcw className="h-3 w-3" />
                  恢复上次混音
                </button>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {AMBIENT_PRESETS.map((preset) => {
                const isSelected = activePresetId === preset.id && activeCount > 0;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`rounded-lg border px-2 py-2 text-left transition ${
                      isSelected
                        ? 'border-emerald-500/60 bg-emerald-950/30 text-emerald-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:border-sky-500/50 hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-semibold leading-tight">{preset.label}</div>
                    <div className="mt-0.5 text-[10px] leading-snug text-slate-400">{preset.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 8 Procedural Ambient Sound Tracks */}
          <div className="mt-3.5">
            <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-semibold text-slate-300">8 种零流量氛围音（支持多轨叠加）</span>
              <span className="font-mono">{activeCount} / {AMBIENT_SOUNDS.length} 开启</span>
            </div>
            <div className="space-y-2">
              {AMBIENT_SOUNDS.map((sound) => {
                const vol = volumes[sound.id] ?? 0;
                const isOn = vol > 0.01;
                return (
                  <div
                    key={sound.id}
                    className={`rounded-xl border p-2.5 transition ${
                      isOn
                        ? 'border-emerald-500/50 bg-emerald-950/20'
                        : 'border-slate-800 bg-slate-950/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSound(sound.id, sound.defaultVolume)}
                        aria-pressed={isOn}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="text-base leading-none" aria-hidden="true">
                          {sound.emoji}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-100">{sound.name}</span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                              {sound.category}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                            {sound.plainDesc}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSound(sound.id, sound.defaultVolume)}
                        aria-label={isOn ? `关闭 ${sound.name}` : `开启 ${sound.name}`}
                        className={`shrink-0 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold transition ${
                          isOn
                            ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                            : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-sky-500/50 hover:text-sky-300'
                        }`}
                      >
                        {isOn ? `${Math.round(vol * 100)}%` : '开启'}
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(vol * 100)}
                        onChange={(e) => updateTrack(sound.id, Number(e.target.value) / 100)}
                        aria-label={`${sound.name} 音量`}
                        className="h-1.5 w-full cursor-pointer accent-emerald-400"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer technical note */}
          <p className="mt-3 border-t border-slate-800 pt-2.5 text-[10px] leading-relaxed text-slate-400">
            技术原理：使用浏览器原生 Web Audio API 实时数学合成粉红/棕红噪声、双频共振滤波与 10Hz Alpha 脑波，0 音频文件下载、离线 PWA 照常可用。
          </p>
        </div>
      ) : null}
    </div>
  );
}
