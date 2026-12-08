import { create } from 'zustand';
import {
  ABDUL_RAHMAN_MOSSAD_COLLECTION,
  MOSSAD_AVAILABLE_SURAHS,
  MossadSurahAudio,
  MossadTrack,
  getMossadAudioForSurah,
} from './data/abdulRahmanMossadAudio';
import { audioFocusCoordinator } from './utils/audioFocus';
import { updateMediaSession as syncMediaSession, clearMediaSession } from './utils/mediaSessionManager';
import { subscribeToMediaActions } from './utils/nativeMediaBridge';
import { useSettingsStore } from './store';

interface MossadAudioState {
  currentSurahNumber: number | null;
  currentPartIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  playbackSpeed: number;
  isLooping: boolean;
  volume: number;
  isMuted: boolean;

  playTrack: (surahNumber: number, partIndex?: number) => Promise<void>;
  togglePlay: (surahNumber?: number, partIndex?: number) => Promise<void>;
  pause: () => void;
  resume: () => Promise<void>;
  seek: (time: number) => void;
  skip: (seconds: number) => void;
  nextTrack: () => Promise<void>;
  prevTrack: () => Promise<void>;
  setSpeed: (speed: number) => void;
  cycleSpeed: () => void;
  toggleLoop: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  stop: () => void;
}

let globalMossadAudio: HTMLAudioElement | null = null;

function teardownMossadAudio(audio: HTMLAudioElement | null) {
  if (!audio) return;
  try {
    audio.onplay = null;
    audio.onpause = null;
    audio.onerror = null;
    audio.onended = null;
    audio.onwaiting = null;
    audio.onplaying = null;
    audio.oncanplay = null;
    audio.ontimeupdate = null;
    audio.onloadedmetadata = null;
    audio.onabort = null;
    audio.onemptied = null;
    audio.onstalled = null;
    audio.onsuspend = null;
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {}
    audio.removeAttribute('src');
    audio.src = '';
    audio.load();
  } catch (err) {
    console.warn('[MossadAudio] Teardown warning:', err);
  }
}

function updateMossadMediaSession(
  surahInfo: MossadSurahAudio,
  track: MossadTrack,
  getStore: () => MossadAudioState
) {
  const store = getStore();
  const trackLabel = track.title === 'Full Surah' ? 'Full Surah Recitation' : track.title;
  syncMediaSession({
    title: `${surahInfo.nameEn} • ${trackLabel}`,
    artist: 'Sheikh Abdul Rahman Mossad',
    album: "Holy Qur'an • Audio Collection",
    playbackState: store.isPlaying ? 'playing' : 'paused',
    duration: store.duration,
    position: store.currentTime,
    playbackRate: store.playbackSpeed,
    onPlay: () => store.resume(),
    onPause: () => store.pause(),
    onStop: () => store.stop(),
    onPrevious: () => store.prevTrack(),
    onNext: () => store.nextTrack(),
    onSkip: (secs) => store.skip(secs),
    onSeek: (pos) => store.seek(pos),
  });
}

export const useMossadAudioStore = create<MossadAudioState>((set, get) => {
  if (typeof window !== 'undefined') {
    window.addEventListener('pause-mossad-audio', () => {
      if (globalMossadAudio && !globalMossadAudio.paused) {
        try {
          globalMossadAudio.pause();
        } catch {}
      }
      if (get().isPlaying || get().isBuffering) {
        set({ isPlaying: false, isBuffering: false });
      }
    });

    window.addEventListener('stop-mossad-audio', () => {
      get().stop();
    });

    window.addEventListener('global-audio-speed-changed', (e: any) => {
      const spd = e.detail?.speed;
      if (spd && typeof spd === 'number') {
        get().setSpeed(spd);
      }
    });
  }

  const attachListeners = (
    audio: HTMLAudioElement,
    surahInfo: MossadSurahAudio,
    track: MossadTrack
  ) => {
    audio.onplay = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber !== surahInfo.surahNumber) return;
      set({ isPlaying: true, isBuffering: false });
      updateMossadMediaSession(surahInfo, track, get);
    };

    audio.onpause = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber === null) return;
      set({ isPlaying: false });
      updateMossadMediaSession(surahInfo, track, get);
    };

    audio.onwaiting = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber === null) return;
      set({ isBuffering: true });
    };

    audio.onplaying = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber === null) return;
      set({ isPlaying: true, isBuffering: false });
      updateMossadMediaSession(surahInfo, track, get);
    };

    audio.oncanplay = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber === null) return;
      set({ isBuffering: false });
    };

    audio.ontimeupdate = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber === null) return;
      set({ currentTime: audio.currentTime || 0 });
    };

    audio.onloadedmetadata = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber === null) return;
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        set({ duration: audio.duration });
      }
      updateMossadMediaSession(surahInfo, track, get);
    };

    audio.onended = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber === null) return;
      if (get().isLooping) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        audioFocusCoordinator.releaseAudioFocus('mossad');
        set({ isPlaying: false, isBuffering: false, currentTime: 0 });
      }
    };

    audio.onerror = () => {
      if (globalMossadAudio !== audio || get().currentSurahNumber === null) return;
      const currentSrc = audio.currentSrc || audio.src || '';
      if (!currentSrc || currentSrc === window.location.href) return;
      set({ isPlaying: false, isBuffering: false });
    };
  };

  return {
    currentSurahNumber: null,
    currentPartIndex: 1,
    isPlaying: false,
    isBuffering: false,
    currentTime: 0,
    duration: 0,
    playbackSpeed:
      typeof window !== 'undefined'
        ? useSettingsStore.getState().globalAudioSpeed || 1
        : 1,
    isLooping: false,
    volume: 1,
    isMuted: false,

    playTrack: async (surahNumber: number, requestedPartIndex?: number) => {
      const surahInfo = ABDUL_RAHMAN_MOSSAD_COLLECTION[surahNumber];
      if (!surahInfo || surahInfo.tracks.length === 0) return;

      const preferredPart =
        requestedPartIndex ??
        useSettingsStore.getState().mossadSelectedParts?.[surahNumber] ??
        surahInfo.tracks[0].partIndex;

      const track = getMossadAudioForSurah(surahNumber, preferredPart) || surahInfo.tracks[0];
      if (!track?.url) return;

      useSettingsStore.getState().setMossadPart(surahNumber, track.partIndex);

      await audioFocusCoordinator.requestAudioFocus('mossad');

      if (globalMossadAudio) {
        teardownMossadAudio(globalMossadAudio);
        globalMossadAudio = null;
      }

      const speed = useSettingsStore.getState().globalAudioSpeed || get().playbackSpeed || 1;
      const audio = new Audio();
      globalMossadAudio = audio;
      audio.preload = 'auto';
      audio.playbackRate = speed;
      audio.loop = get().isLooping;
      audio.volume = get().isMuted ? 0 : get().volume;
      audio.muted = get().isMuted;

      attachListeners(audio, surahInfo, track);
      audio.src = track.url;

      set({
        currentSurahNumber: surahNumber,
        currentPartIndex: track.partIndex,
        isPlaying: true,
        isBuffering: true,
        currentTime: 0,
        duration: track.duration > 0 ? track.duration : 0,
        playbackSpeed: speed,
      });

      updateMossadMediaSession(surahInfo, track, get);

      try {
        await audio.play();
        if (globalMossadAudio === audio && get().currentSurahNumber === surahNumber) {
          set({ isBuffering: false, isPlaying: true });
        }
      } catch (err: any) {
        if (globalMossadAudio !== audio) return;
        if (err?.name !== 'AbortError') {
          console.warn('[MossadAudio] Play error:', err);
          set({ isPlaying: false, isBuffering: false });
        }
      }
    },

    togglePlay: async (surahNumber?: number, requestedPartIndex?: number) => {
      const state = get();
      const targetSurah = surahNumber ?? state.currentSurahNumber ?? MOSSAD_AVAILABLE_SURAHS[0];
      const surahInfo = ABDUL_RAHMAN_MOSSAD_COLLECTION[targetSurah];
      if (!surahInfo) return;

      const targetPart =
        requestedPartIndex ??
        (state.currentSurahNumber === targetSurah
          ? state.currentPartIndex
          : useSettingsStore.getState().mossadSelectedParts?.[targetSurah] ?? surahInfo.tracks[0].partIndex);

      if (
        state.currentSurahNumber === targetSurah &&
        state.currentPartIndex === targetPart &&
        globalMossadAudio &&
        globalMossadAudio.src
      ) {
        if (state.isPlaying) {
          get().pause();
        } else {
          await get().resume();
        }
      } else {
        await get().playTrack(targetSurah, targetPart);
      }
    },

    pause: () => {
      audioFocusCoordinator.releaseAudioFocus('mossad');
      if (globalMossadAudio) {
        try {
          globalMossadAudio.pause();
        } catch {}
      }
      set({ isPlaying: false, isBuffering: false });
    },

    resume: async () => {
      const state = get();
      const surahNumber = state.currentSurahNumber;
      if (!surahNumber) return;

      await audioFocusCoordinator.requestAudioFocus('mossad');

      if (globalMossadAudio && globalMossadAudio.src) {
        set({ isPlaying: true, isBuffering: false });
        try {
          await globalMossadAudio.play();
        } catch {
          await get().playTrack(surahNumber, state.currentPartIndex);
        }
      } else {
        await get().playTrack(surahNumber, state.currentPartIndex);
      }
    },

    seek: (time: number) => {
      const safeTime = isNaN(time) ? 0 : Math.max(0, time);
      if (globalMossadAudio) {
        try {
          globalMossadAudio.currentTime = safeTime;
        } catch {}
      }
      set({ currentTime: safeTime });
    },

    skip: (seconds: number) => {
      const dur = (globalMossadAudio?.duration && isFinite(globalMossadAudio.duration))
        ? globalMossadAudio.duration
        : get().duration;
      const cur = globalMossadAudio ? globalMossadAudio.currentTime || 0 : get().currentTime;
      const maxTime = dur > 0 ? dur : cur + Math.max(0, seconds);
      get().seek(Math.max(0, Math.min(maxTime, cur + seconds)));
    },

    nextTrack: async () => {
      const { currentSurahNumber, currentPartIndex } = get();
      const activeSurah = currentSurahNumber ?? MOSSAD_AVAILABLE_SURAHS[0];
      const surahInfo = ABDUL_RAHMAN_MOSSAD_COLLECTION[activeSurah];

      if (surahInfo && surahInfo.tracks.length > 1) {
        const idx = surahInfo.tracks.findIndex((t) => t.partIndex === currentPartIndex);
        if (idx >= 0 && idx < surahInfo.tracks.length - 1) {
          await get().playTrack(activeSurah, surahInfo.tracks[idx + 1].partIndex);
          return;
        }
      }

      const sIdx = MOSSAD_AVAILABLE_SURAHS.indexOf(activeSurah);
      if (sIdx >= 0 && sIdx < MOSSAD_AVAILABLE_SURAHS.length - 1) {
        const nextSurah = MOSSAD_AVAILABLE_SURAHS[sIdx + 1];
        const firstPart = ABDUL_RAHMAN_MOSSAD_COLLECTION[nextSurah]?.tracks[0]?.partIndex || 1;
        await get().playTrack(nextSurah, firstPart);
      }
    },

    prevTrack: async () => {
      const { currentSurahNumber, currentPartIndex } = get();
      const activeSurah = currentSurahNumber ?? MOSSAD_AVAILABLE_SURAHS[0];
      const surahInfo = ABDUL_RAHMAN_MOSSAD_COLLECTION[activeSurah];

      if (surahInfo && surahInfo.tracks.length > 1) {
        const idx = surahInfo.tracks.findIndex((t) => t.partIndex === currentPartIndex);
        if (idx > 0) {
          await get().playTrack(activeSurah, surahInfo.tracks[idx - 1].partIndex);
          return;
        }
      }

      const sIdx = MOSSAD_AVAILABLE_SURAHS.indexOf(activeSurah);
      if (sIdx > 0) {
        const prevSurah = MOSSAD_AVAILABLE_SURAHS[sIdx - 1];
        const prevTracks = ABDUL_RAHMAN_MOSSAD_COLLECTION[prevSurah]?.tracks || [];
        const lastPart = prevTracks[prevTracks.length - 1]?.partIndex || 1;
        await get().playTrack(prevSurah, lastPart);
      }
    },

    setSpeed: (speed: number) => {
      if (globalMossadAudio) {
        try {
          globalMossadAudio.playbackRate = speed;
        } catch {}
      }
      set({ playbackSpeed: speed });
    },

    cycleSpeed: () => {
      const speeds = [0.75, 1, 1.25, 1.5];
      const cur = get().playbackSpeed;
      const idx = speeds.findIndex((s) => Math.abs(s - cur) < 0.05);
      const next = speeds[(idx + 1) % speeds.length];
      useSettingsStore.getState().setGlobalAudioSpeed(next);
      get().setSpeed(next);
    },

    toggleLoop: () => {
      const next = !get().isLooping;
      if (globalMossadAudio) {
        globalMossadAudio.loop = next;
      }
      set({ isLooping: next });
    },

    setVolume: (vol: number) => {
      const v = Math.max(0, Math.min(1, vol));
      if (globalMossadAudio) {
        globalMossadAudio.volume = v;
        globalMossadAudio.muted = v === 0;
      }
      set({ volume: v, isMuted: v === 0 });
    },

    toggleMute: () => {
      const nextMuted = !get().isMuted;
      if (globalMossadAudio) {
        globalMossadAudio.muted = nextMuted;
      }
      set({ isMuted: nextMuted });
    },

    stop: () => {
      audioFocusCoordinator.releaseAudioFocus('mossad');
      if (globalMossadAudio) {
        teardownMossadAudio(globalMossadAudio);
        globalMossadAudio = null;
      }
      clearMediaSession();
      set({
        currentSurahNumber: null,
        currentPartIndex: 1,
        isPlaying: false,
        isBuffering: false,
        currentTime: 0,
        duration: 0,
      });
    },
  };
});

if (typeof window !== 'undefined') {
  subscribeToMediaActions((action) => {
    const state = useMossadAudioStore.getState();
    if (state.currentSurahNumber !== null) {
      if (action === 'play') {
        state.resume();
      } else if (action === 'pause') {
        state.pause();
      } else if (action === 'next') {
        state.nextTrack();
      } else if (action === 'prev') {
        state.prevTrack();
      } else if (action === 'stop') {
        state.stop();
      }
    }
  });
}
