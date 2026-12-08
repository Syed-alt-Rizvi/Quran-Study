import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  X, 
  LocateFixed, 
  ChevronRight, 
  Repeat, 
  Volume2, 
  RotateCcw, 
  RotateCw, 
  Gauge 
} from 'lucide-react';
import { useAudioStore } from '../audioStore';
import { useMafatihAudioStore } from '../mafatihAudioStore';
import { useMossadAudioStore } from '../mossadAudioStore';
import { useSettingsStore } from '../store';
import { hapticSelection, hapticImpact, ImpactStyle } from '../utils/haptics';
import { getMafatihUrduTitle, getMafatihUrduCategory, toUrduNumerals } from '../utils/mafatihUrdu';
import { getMafatihArabicTitle, getMafatihEnglishTitle } from '../utils/mafatihArabic';
import { t } from '../i18n';
import { SacredAlbumArt } from './SacredAlbumArt';
import { SURAH_URDU_MAP } from '../data/surahUrduNames';
import { ABDUL_RAHMAN_MOSSAD_COLLECTION, getMossadAudioForSurah } from '../data/abdulRahmanMossadAudio';
import { 
  resolveAyahAudio, 
  recordAudioOutcome, 
  ayahPreloadManager, 
  QURAN_RECITERS 
} from '../utils/quranAudioEngine';
import { audioFocusCoordinator } from '../utils/audioFocus';
import { updateMediaSession as syncMediaSession, clearMediaSession } from '../utils/mediaSessionManager';
import { subscribeToMediaActions } from '../utils/nativeMediaBridge';

interface AudioPlayerProps {
  onSelectSurah?: (surahId: number, targetAyah?: number) => void;
  onSelectJuz?: (juzId: number, targetAyah?: number, targetSurah?: number) => void;
  onSelectMafatihItem?: (itemId: string) => void;
  selectedMafatihItem?: string | null;
  selectedSurah?: number | null;
  isOnHome?: boolean;
}

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5];

export default function AudioPlayer({ 
  onSelectSurah, 
  onSelectJuz, 
  onSelectMafatihItem, 
  selectedMafatihItem, 
  selectedSurah,
  isOnHome 
}: AudioPlayerProps) {
  const { 
    playlist, 
    currentIndex, 
    isPlaying, 
    surahId,
    play, 
    pause, 
    next, 
    prev, 
    stop,
    setIsBuffering: setStoreBuffering
  } = useAudioStore();
  
  const { 
    reciter, 
    autoScrollAudio, 
    toggleAutoScrollAudio, 
    appLanguage,
    globalAudioSpeed,
    setGlobalAudioSpeed
  } = useSettingsStore();

  const isUrdu = appLanguage === 'ur';
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoopingAyah, setIsLoopingAyah] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [fallbackAttempted, setFallbackAttempted] = useState(false);

  const currentAyah = playlist[currentIndex];

  // Resolve active audio source and mirror fallback via QuranAudioEngine (strictly ayah-synced)
  const audioSourceInfo = resolveAyahAudio(currentAyah, surahId, reciter, fallbackAttempted);
  const audioSrc = audioSourceInfo.activeUrl;

  // Reset fallback attempt and stale timestamps when track index or audio source changes
  useEffect(() => {
    setFallbackAttempted(false);
  }, [currentIndex, playlist]);

  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
  }, [audioSrc]);

  // Reciter display profile
  const activeReciterProfile = QURAN_RECITERS[reciter] || QURAN_RECITERS['ar.alafasy'];

  // Handle navigate to active ayah in Mushaf view
  const handleNavigate = useCallback((e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    if (!currentAyah) return;
    hapticSelection();

    const targetAyahNumber = currentAyah.numberInSurah || 1;
    const targetSurahNumber = currentAyah.surahNumber || (surahId && surahId > 0 ? surahId : 1);

    if (surahId && surahId < 0) {
      if (onSelectJuz) {
        onSelectJuz(Math.abs(surahId), targetAyahNumber, targetSurahNumber);
      } else if (onSelectSurah) {
        onSelectSurah(targetSurahNumber, targetAyahNumber);
      }
    } else if (onSelectSurah) {
      onSelectSurah(targetSurahNumber, targetAyahNumber);
    }

    // Broadcast event for active views to highlight and scroll
    window.dispatchEvent(new CustomEvent('scroll-to-ayah', { 
      detail: { ayahNumber: targetAyahNumber, surahNumber: targetSurahNumber } 
    }));

    // If verse element is present in DOM, smoothly scroll and highlight
    setTimeout(() => {
      const el = document.getElementById(`ayah-${targetAyahNumber}`) || 
                 document.getElementById(`ayah-${targetSurahNumber}-${targetAyahNumber}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('bg-emerald-50', 'dark:bg-emerald-900/20', 'ring-2', 'ring-emerald-500/50', 'transition-all', 'duration-700');
        setTimeout(() => {
          el.classList.remove('bg-emerald-50', 'dark:bg-emerald-900/20', 'ring-2', 'ring-emerald-500/50');
        }, 2500);
      }
    }, 150);
  }, [currentAyah, surahId, onSelectJuz, onSelectSurah]);

  const handleContainerClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) {
      return;
    }
    handleNavigate(e);
  };

  // Handle track finished (support looping verse for Hifz memorization)
  const handleEnded = useCallback(() => {
    if (isLoopingAyah && audioRef.current) {
      try {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      } catch {}
    } else {
      next();
    }
  }, [isLoopingAyah, next]);

  // Synchronize audio focus & pause when external subsystem requests focus
  useEffect(() => {
    const handlePauseQuran = () => {
      pause();
    };
    window.addEventListener('pause-quran-audio', handlePauseQuran);
    return () => window.removeEventListener('pause-quran-audio', handlePauseQuran);
  }, [pause]);

  // Apply playback speed to native audio element whenever speed setting changes
  useEffect(() => {
    if (audioRef.current && globalAudioSpeed) {
      try {
        audioRef.current.playbackRate = globalAudioSpeed;
      } catch {}
    }
  }, [globalAudioSpeed, audioSrc]);

  // Main Audio Element Lifecycle & Playback Management (Immediate Swift Playback)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioSrc) return;

    let isMounted = true;

    const attemptPlay = () => {
      if (!isMounted || !isPlaying) return;
      audioFocusCoordinator.requestAudioFocus('quran').catch(() => {});

      // Apply playback speed before starting playback
      if (globalAudioSpeed) {
        try {
          audio.playbackRate = globalAudioSpeed;
        } catch {}
      }

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (isMounted) {
              setIsBuffering(false);
              setStoreBuffering(false);
              recordAudioOutcome(fallbackAttempted ? 'mirror' : 'cdn', true);
            }
          })
          .catch(e => {
            if (e.name !== 'AbortError') {
              console.warn("[QuranAudio] Playback interrupted or blocked:", e);
              if (e.name === 'NotAllowedError') {
                pause();
              }
            }
          });
      }
    };

    if (isPlaying) {
      attemptPlay();
    } else {
      audio.pause();
    }

    return () => {
      isMounted = false;
    };
  }, [isPlaying, audioSrc, currentIndex, globalAudioSpeed, fallbackAttempted, pause, setStoreBuffering]);

  // Swift Buffering Watchdog: If buffering stalls on active stream for > 1.8s, auto-switch to alternate mirror
  useEffect(() => {
    if (!isPlaying || !isBuffering || fallbackAttempted || !audioSrc) return;

    const timer = setTimeout(() => {
      if (isPlaying && isBuffering && !fallbackAttempted) {
        console.warn("[QuranAudio] Buffer timeout on active stream. Swiftly switching to secondary mirror.");
        recordAudioOutcome('cdn', false);
        setFallbackAttempted(true);
      }
    }, 1800);

    return () => clearTimeout(timer);
  }, [isPlaying, isBuffering, fallbackAttempted, audioSrc]);

  // Audio Event Listeners (timeupdate, loadedmetadata, buffering, playbackRate)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
      if (globalAudioSpeed) {
        try {
          audio.playbackRate = globalAudioSpeed;
        } catch {}
      }
    };

    const onWaiting = () => {
      setIsBuffering(true);
      setStoreBuffering(true);
    };

    const onPlaying = () => {
      setIsBuffering(false);
      setStoreBuffering(false);
      if (globalAudioSpeed) {
        try {
          audio.playbackRate = globalAudioSpeed;
        } catch {}
      }
    };

    const onCanPlay = () => {
      setIsBuffering(false);
      setStoreBuffering(false);
    };

    const onLoadedData = () => {
      setIsBuffering(false);
      setStoreBuffering(false);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('loadeddata', onLoadedData);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('loadeddata', onLoadedData);
    };
  }, [audioSrc, globalAudioSpeed, setStoreBuffering]);

  // Proactively preload the next audio track via the single-instance manager (gapless)
  useEffect(() => {
    if (currentIndex < playlist.length - 1) {
      const nextAyah = playlist[currentIndex + 1];
      if (nextAyah) {
        const nextInfo = resolveAyahAudio(nextAyah, surahId, reciter, fallbackAttempted);
        if (nextInfo.activeUrl) {
          ayahPreloadManager.preloadNextAyah(nextInfo.activeUrl);
        }
      }
    }
  }, [currentIndex, playlist, reciter, surahId, fallbackAttempted]);

  // Scrub progress handler
  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!audioRef.current || duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newPercent = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = newPercent * duration;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
    hapticSelection();
  };

  // Synchronize MediaSession API for lockscreen and smartwatch controls
  useEffect(() => {
    if (currentAyah) {
      const surahTitle = currentAyah.surahName || `Surah ${currentAyah.surahNumber || ''}`;
      syncMediaSession({
        title: `Ayah ${currentAyah.numberInSurah}`,
        artist: `${surahTitle} • ${activeReciterProfile.name}`,
        album: "The Holy Qur'an",
        playbackState: isPlaying ? 'playing' : 'paused',
        duration,
        position: currentTime,
        playbackRate: globalAudioSpeed || 1.0,
        onPlay: () => play(),
        onPause: () => pause(),
        onStop: () => stop(),
        onPrevious: currentIndex > 0 ? () => prev() : undefined,
        onNext: currentIndex < playlist.length - 1 ? () => next() : undefined,
        onSeek: (pos) => {
          if (audioRef.current) {
            audioRef.current.currentTime = pos;
            setCurrentTime(pos);
          }
        },
        onSkip: (secs) => {
          if (audioRef.current) {
            const target = Math.max(0, Math.min(duration, audioRef.current.currentTime + secs));
            audioRef.current.currentTime = target;
            setCurrentTime(target);
          }
        }
      });
    }

    return () => {
      if (!currentAyah) {
        clearMediaSession();
      }
    };
  }, [
    currentAyah, 
    currentIndex, 
    playlist.length, 
    isPlaying, 
    duration, 
    currentTime, 
    globalAudioSpeed, 
    activeReciterProfile.name, 
    play, 
    pause, 
    stop, 
    prev, 
    next
  ]);

  // Listen for native Android notification action clicks (Play, Pause, Next, Prev, Stop)
  useEffect(() => {
    const unsubscribe = subscribeToMediaActions((action) => {
      if (action === 'play') {
        play();
      } else if (action === 'pause') {
        pause();
      } else if (action === 'next') {
        if (currentIndex < playlist.length - 1) {
          next();
        }
      } else if (action === 'prev') {
        if (currentIndex > 0) {
          prev();
        }
      } else if (action === 'stop') {
        stop();
      }
    });
    return unsubscribe;
  }, [play, pause, next, prev, stop, currentIndex, playlist.length]);

  // Keyboard navigation shortcuts (Space: Play/Pause, Left/Right: Prev/Next)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' || 
        target.tagName === 'TEXTAREA' || 
        target.isContentEditable || 
        target.tagName === 'SELECT'
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        hapticImpact(ImpactStyle.Medium);
        if (isPlaying) {
          pause();
        } else {
          play();
        }
      } else if (e.code === 'ArrowRight') {
        if (currentIndex < playlist.length - 1) {
          e.preventDefault();
          hapticImpact(ImpactStyle.Light);
          next();
        }
      } else if (e.code === 'ArrowLeft') {
        if (currentIndex > 0) {
          e.preventDefault();
          hapticImpact(ImpactStyle.Light);
          prev();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, currentIndex, playlist.length, play, pause, next, prev]);

  // Cycle playback speed directly from player
  const handleCycleSpeed = (e: React.MouseEvent) => {
    e.stopPropagation();
    hapticSelection();
    const curSpeed = globalAudioSpeed || 1.0;
    const curIdx = SPEED_OPTIONS.findIndex(s => Math.abs(s - curSpeed) < 0.05);
    const nextIdx = (curIdx + 1) % SPEED_OPTIONS.length;
    const newSpeed = SPEED_OPTIONS[nextIdx];
    setGlobalAudioSpeed(newSpeed);
  };

  // Mafatih audio store subscription
  const mafatihTrack = useMafatihAudioStore((s) => s.currentTrack);
  const isMafatihPlaying = useMafatihAudioStore((s) => s.isPlaying);
  const isMafatihBuffering = useMafatihAudioStore((s) => s.isBuffering);
  const mafatihCurrentTime = useMafatihAudioStore((s) => s.currentTime);
  const mafatihDuration = useMafatihAudioStore((s) => s.duration);
  const toggleMafatihTrack = useMafatihAudioStore((s) => s.toggleTrack);
  const seekMafatih = useMafatihAudioStore((s) => s.seek);
  const skipMafatih = useMafatihAudioStore((s) => s.skip);
  const stopMafatih = useMafatihAudioStore((s) => s.stop);

  // Standalone Mossad audio store subscription (completely decoupled from ayah follower)
  const mossadSurahNumber = useMossadAudioStore((s) => s.currentSurahNumber);
  const mossadPartIndex = useMossadAudioStore((s) => s.currentPartIndex);
  const isMossadPlaying = useMossadAudioStore((s) => s.isPlaying);
  const isMossadBuffering = useMossadAudioStore((s) => s.isBuffering);
  const mossadCurrentTime = useMossadAudioStore((s) => s.currentTime);
  const mossadDuration = useMossadAudioStore((s) => s.duration);
  const toggleMossadPlay = useMossadAudioStore((s) => s.togglePlay);
  const seekMossad = useMossadAudioStore((s) => s.seek);
  const skipMossad = useMossadAudioStore((s) => s.skip);
  const stopMossad = useMossadAudioStore((s) => s.stop);

  const surahViewMode = useAudioStore((s) => s.surahViewMode);
  const mafatihViewMode = useAudioStore((s) => s.mafatihViewMode);
  const setSurahViewMode = useAudioStore((s) => s.setSurahViewMode);

  // The Native Quran Audio Tag Engine - MUST always remain mounted in DOM to stream audio swiftly
  const quranAudioEngine = audioSrc ? (
    <audio 
      ref={audioRef} 
      src={audioSrc} 
      preload="auto"
      onEnded={handleEnded} 
      onError={(e) => {
        const srcUrl = e.currentTarget.currentSrc || e.currentTarget.src || '';
        if (!srcUrl || srcUrl === window.location.href) return;
        console.warn("[QuranAudio] Primary audio load failure for:", audioSrc, e);
        if (!fallbackAttempted) {
          recordAudioOutcome('cdn', false);
          setFallbackAttempted(true);
        } else {
          recordAudioOutcome('mirror', false);
          pause();
        }
      }}
    />
  ) : null;

  // Must only exist in text mode / home while the sound is actively playing
  const isQuranSoundPlaying = (isPlaying || isBuffering) && playlist.length > 0 && !!currentAyah;
  const isMafatihSoundPlaying = (isMafatihPlaying || isMafatihBuffering) && !!mafatihTrack;
  const isMossadSoundPlaying = (isMossadPlaying || isMossadBuffering) && mossadSurahNumber !== null;

  // Determine whether any visible bottom floating bar should appear:
  // 1. In dedicated player mode, NO bottom bar should appear (neither Quran, Mossad, nor Mafatih)
  const isSurahInPlayerMode = Boolean(selectedSurah && surahViewMode === 'player');
  const isMafatihInPlayerMode = Boolean(selectedMafatihItem && mafatihViewMode === 'player');

  // 2. In Mafatih item text mode, MafatihItemView renders its own docked bar while sound is playing
  const isMafatihItemReaderActive = Boolean(selectedMafatihItem && isMafatihSoundPlaying);

  // 3. Floating bottom bars ONLY exist while sound is actively playing in text mode / home
  const showQuranBar = !isSurahInPlayerMode && !isMafatihInPlayerMode && isQuranSoundPlaying;
  const showMossadBar = !isSurahInPlayerMode && !isMafatihInPlayerMode && !showQuranBar && isMossadSoundPlaying && mossadSurahNumber !== null;
  const showMafatihBar = !isSurahInPlayerMode && !isMafatihInPlayerMode && !isMafatihItemReaderActive && !showQuranBar && !showMossadBar && isMafatihSoundPlaying && Boolean(mafatihTrack);

  // If no bottom bar should show (e.g. in Player mode, or when paused/stopped),
  // return ONLY the audio engine so Quran audio plays swiftly in the background without UI collision
  if (!showQuranBar && !showMossadBar && !showMafatihBar) {
    return quranAudioEngine;
  }

  // Render floating audio-only bar for Abdul Rahman Mossad (36 standalone Surahs)
  if (showMossadBar && mossadSurahNumber !== null) {
    const mossadSurah = ABDUL_RAHMAN_MOSSAD_COLLECTION[mossadSurahNumber];
    const mossadTrack = getMossadAudioForSurah(mossadSurahNumber, mossadPartIndex);
    const msProgress = mossadDuration > 0 ? Math.min(100, (mossadCurrentTime / mossadDuration) * 100) : 0;
    const formatMsTime = (secs: number) => {
      if (isNaN(secs) || secs <= 0) return isUrdu ? toUrduNumerals('00:00') : '00:00';
      const m = Math.floor(secs / 60);
      const s = Math.floor(secs % 60);
      const str = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
      return isUrdu ? toUrduNumerals(str) : str;
    };
    const surahTitle =
      isUrdu && SURAH_URDU_MAP[mossadSurahNumber]
        ? `سورۃ ${SURAH_URDU_MAP[mossadSurahNumber].urduName}`
        : mossadSurah?.nameEn || `Surah ${mossadSurahNumber}`;
    const partLabel =
      mossadTrack?.title === 'Full Surah'
        ? (isUrdu ? 'مکمل سورہ' : 'Full Surah')
        : mossadTrack?.title || (isUrdu ? `حصہ ${toUrduNumerals(mossadPartIndex)}` : `Part ${mossadPartIndex}`);

    return (
      <>
        {quranAudioEngine}
        <div
          id="global-mossad-audio-bar"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            hapticSelection();
            setSurahViewMode('player');
            onSelectSurah?.(mossadSurahNumber);
          }}
          className={`fixed ${isOnHome ? 'bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))]' : 'bottom-[max(1.25rem,env(safe-area-inset-bottom,0px))]'} left-1/2 -translate-x-1/2 w-[94%] max-w-lg liquid-glass-dock border border-white/60 dark:border-white/15 shadow-[0_20px_50px_-8px_rgba(0,0,0,0.5)] rounded-3xl sm:rounded-full px-4 py-2.5 sm:px-5 sm:py-3 z-50 flex flex-col gap-1.5 cursor-pointer transition-[box-shadow,border-color,background-color] duration-200 hover:border-emerald-400/70 group/bar gpu-layer`}
          title={isUrdu ? 'آڈیو پلیئر کھولنے کے لیے ٹیپ کریں' : 'Tap to open Audio Player'}
          dir={isUrdu ? 'rtl' : 'ltr'}
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (mossadDuration <= 0) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const newPercent = Math.max(0, Math.min(1, clickX / rect.width));
              seekMossad(newPercent * mossadDuration);
              hapticSelection();
            }}
            dir="ltr"
            className="w-full group/scrub py-1 -my-0.5 cursor-pointer"
          >
            <div className="w-full bg-slate-200/80 dark:bg-slate-800/80 h-1.5 group-hover/scrub:h-2 rounded-full overflow-hidden transition-all relative">
              <div
                className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-400 h-full rounded-full transition-[width] duration-200 ease-linear"
                style={{ width: `${msProgress}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden flex-1 p-1 -ms-1">
              <div className="shrink-0">
                <SacredAlbumArt
                  type="quran"
                  surahNumber={mossadSurahNumber}
                  title={mossadSurah?.nameEn || `Surah ${mossadSurahNumber}`}
                  isPlaying={isMossadPlaying}
                  size="sm"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-xs"
                />
              </div>
              <div className="truncate min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 truncate">
                    {surahTitle}
                  </span>
                  {mossadDuration > 0 && (
                    <span className="text-[10px] text-slate-400 shrink-0 font-mono tabular-nums" dir="ltr">
                      {formatMsTime(mossadCurrentTime)} / {formatMsTime(mossadDuration)}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block">
                  {isUrdu ? `عبد الرحمن مسعد · ${partLabel}` : `Abdul Rahman Mossad · ${partLabel}`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0" dir="ltr">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  hapticImpact(ImpactStyle.Light);
                  skipMossad(-10);
                }}
                className="text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 p-1.5 rounded-lg transition-colors cursor-pointer"
                aria-label={isUrdu ? '۱۰ سیکنڈ پیچھے' : 'Rewind 10 seconds'}
              >
                <RotateCcw size={16} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  hapticImpact(ImpactStyle.Medium);
                  toggleMossadPlay(mossadSurahNumber, mossadPartIndex);
                }}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
                aria-label={isUrdu ? (isMossadPlaying ? 'روکیں' : 'چلائیں') : (isMossadPlaying ? 'Pause' : 'Play')}
              >
                {isMossadBuffering ? (
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                ) : isMossadPlaying ? (
                  <Pause size={17} fill="currentColor" />
                ) : (
                  <Play size={17} fill="currentColor" className="ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  hapticImpact(ImpactStyle.Light);
                  skipMossad(10);
                }}
                className="text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 p-1.5 rounded-lg transition-colors cursor-pointer"
                aria-label={isUrdu ? '۱۰ سیکنڈ آگے' : 'Forward 10 seconds'}
              >
                <RotateCw size={16} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  hapticImpact(ImpactStyle.Light);
                  stopMossad();
                }}
                className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1.5 ml-0.5 cursor-pointer"
                aria-label={isUrdu ? 'بند کریں' : 'Close'}
              >
                <X size={17} />
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Render floating audio player for Mafatih when Quran/Mossad is not playing
  if (showMafatihBar && mafatihTrack) {
    const mProgress = mafatihDuration > 0 ? Math.min(100, (mafatihCurrentTime / mafatihDuration) * 100) : 0;
    const formatMTime = (secs: number) => {
      if (isNaN(secs) || secs <= 0) return isUrdu ? toUrduNumerals('00:00') : '00:00';
      const m = Math.floor(secs / 60);
      const s = Math.floor(secs % 60);
      const str = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
      return isUrdu ? toUrduNumerals(str) : str;
    };

    const displayMTitle = isUrdu ? getMafatihUrduTitle(mafatihTrack.id, mafatihTrack.title) : getMafatihEnglishTitle(mafatihTrack.id, mafatihTrack.title);
    const displayMCat = isUrdu ? getMafatihUrduCategory(mafatihTrack.category) : (mafatihTrack.category || 'Supplication Recitation');
    const arMTitle = getMafatihArabicTitle(mafatihTrack.id, mafatihTrack.title, mafatihTrack.category);

    return (
      <>
        {quranAudioEngine}
        <div 
          id="global-mafatih-audio-bar"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            if (mafatihTrack.id && onSelectMafatihItem) {
              hapticSelection();
              onSelectMafatihItem(mafatihTrack.id);
            }
          }}
          className={`fixed ${isOnHome ? 'bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))]' : 'bottom-[max(1.25rem,env(safe-area-inset-bottom,0px))]'} left-1/2 -translate-x-1/2 w-[94%] max-w-lg liquid-glass-dock border border-white/60 dark:border-white/15 shadow-[0_20px_50px_-8px_rgba(0,0,0,0.5)] rounded-3xl sm:rounded-full px-4 py-2.5 sm:px-5 sm:py-3 z-50 flex flex-col gap-1.5 cursor-pointer transition-[box-shadow,border-color,background-color] duration-200 hover:border-sky-400/70 group/bar gpu-layer`}
          title={isUrdu ? "متن پڑھنے کے لیے ٹیپ کریں" : "Tap to read supplication text"}
          dir={isUrdu ? "rtl" : "ltr"}
        >
        {/* Interactive Progress Bar */}
        <div 
          onClick={(e) => {
            e.stopPropagation();
            if (mafatihDuration <= 0) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const newPercent = Math.max(0, Math.min(1, clickX / rect.width));
            seekMafatih(newPercent * mafatihDuration);
            hapticSelection();
          }}
          className="w-full group/scrub py-1 -my-0.5 cursor-pointer"
          title={isUrdu ? "تلاش کریں" : "Tap to seek"}
        >
          <div className="w-full bg-slate-200/80 dark:bg-slate-800/80 h-1.5 group-hover/scrub:h-2 rounded-full overflow-hidden transition-all relative">
            <div 
              className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-400 h-full rounded-full transition-[width] duration-200 ease-linear"
              style={{ width: `${mProgress}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          {/* Track Info */}
          <div className="flex items-center gap-2.5 overflow-hidden flex-1 p-1 -ml-1">
            <div className="shrink-0">
              <SacredAlbumArt
                type="mafatih"
                itemId={mafatihTrack.id}
                title={mafatihTrack.title}
                arabicTitle={arMTitle}
                category={mafatihTrack.category}
                isPlaying={isMafatihPlaying}
                size="sm"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-xs"
              />
            </div>
            <div className="truncate min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 truncate">
                  {displayMTitle}
                </span>
                <span className="text-[10px] text-slate-400 shrink-0 font-mono tabular-nums">
                  {formatMTime(mafatihCurrentTime)} {mafatihDuration > 0 ? `/ ${formatMTime(mafatihDuration)}` : ''}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block">
                {displayMCat} • {isUrdu ? 'پڑھنے کے لیے ٹیپ کریں' : 'Tap to read'}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hapticImpact(ImpactStyle.Light);
                skipMafatih(-10);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 p-1.5 rounded-lg transition-colors cursor-pointer"
              title={isUrdu ? '۱۰ سیکنڈ پیچھے' : 'Rewind 10 seconds'}
              aria-label={isUrdu ? '۱۰ سیکنڈ پیچھے' : 'Rewind 10 seconds'}
            >
              <RotateCcw size={16} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hapticImpact(ImpactStyle.Medium);
                toggleMafatihTrack(mafatihTrack);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
              title={isUrdu ? (isMafatihPlaying ? 'روکیں' : 'سنیں') : (isMafatihPlaying ? 'Pause' : 'Play')}
              aria-label={isUrdu ? (isMafatihPlaying ? 'روکیں' : 'سنیں') : (isMafatihPlaying ? 'Pause' : 'Play')}
            >
              {isMafatihBuffering ? (
                <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : isMafatihPlaying ? (
                <Pause size={17} fill="currentColor" />
              ) : (
                <Play size={17} fill="currentColor" className={isUrdu ? 'mr-0.5' : 'ml-0.5'} />
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hapticImpact(ImpactStyle.Light);
                skipMafatih(10);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 p-1.5 rounded-lg transition-colors cursor-pointer"
              title={isUrdu ? '۱۰ سیکنڈ آگے' : 'Forward 10 seconds'}
              aria-label={isUrdu ? '۱۰ سیکنڈ آگے' : 'Forward 10 seconds'}
            >
              <RotateCw size={16} />
            </button>

            <button
              id="global-mafatih-stop-btn"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hapticImpact(ImpactStyle.Light);
                stopMafatih();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchEnd={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hapticImpact(ImpactStyle.Light);
                stopMafatih();
              }}
              className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1.5 ml-0.5 cursor-pointer"
              title={isUrdu ? 'پلیئر بند کریں' : 'Close player'}
              aria-label={isUrdu ? 'بند کریں' : 'Close'}
            >
              <X size={17} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const activeSurahNum = currentAyah.surahNumber || (surahId && surahId > 0 ? surahId : 1);
  const localizedSurahName =
    isUrdu && SURAH_URDU_MAP[activeSurahNum]
      ? `سورۃ ${SURAH_URDU_MAP[activeSurahNum].urduName}`
      : currentAyah.surahName || `Surah ${activeSurahNum}`;

  return (
    <div 
      id="bottom-audio-player-bar"
      onClick={handleContainerClick}
      dir={isUrdu ? 'rtl' : 'ltr'}
      className={`fixed ${selectedSurah ? 'lg:hidden ' : ''}${isOnHome ? 'bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))]' : 'bottom-[max(1.25rem,env(safe-area-inset-bottom,0px))]'} left-1/2 -translate-x-1/2 w-[94%] max-w-lg liquid-glass-dock border border-white/60 dark:border-white/15 shadow-[0_20px_50px_-8px_rgba(0,0,0,0.5)] rounded-3xl sm:rounded-full px-4 py-2.5 sm:px-5 sm:py-3 z-50 flex flex-col gap-1.5 cursor-pointer transition-[box-shadow,border-color,background-color] duration-200 hover:border-emerald-400/70 group/bar gpu-layer`}
      title={isUrdu ? 'تلاوت شدہ آیت پر واپس جانے کے لیے ٹیپ کریں' : 'Tap to return to playing verse'}
    >
      {/* Interactive Micro-Progress Bar Line across top of player */}
      <div 
        onClick={handleScrub}
        dir="ltr"
        className="w-full group/scrub py-1 -my-0.5 cursor-pointer"
        title={isUrdu ? 'آیت میں آگے پیچھے کرنے کے لیے ٹیپ کریں' : 'Tap or drag to seek in current Ayah'}
      >
        <div className="w-full bg-slate-200/80 dark:bg-slate-800/80 h-1.5 group-hover/scrub:h-2 rounded-full overflow-hidden transition-all relative">
          <div 
            className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-400 h-full rounded-full transition-[width] duration-200 ease-linear"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        {/* Clickable Track Info with Album Art */}
        <div className="flex items-center gap-2.5 overflow-hidden flex-1 p-1 -ms-1">
          <div className="shrink-0">
            <SacredAlbumArt
              type="quran"
              surahNumber={activeSurahNum}
              title={currentAyah.surahName || `Surah ${activeSurahNum}`}
              isPlaying={isPlaying}
              size="sm"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-xs"
            />
          </div>
          <button
            id="audio-player-track-info-btn"
            type="button"
            onClick={handleNavigate}
            className={`flex flex-col ${isUrdu ? 'text-right ms-2 sm:ms-3' : 'text-left mr-2 sm:mr-3'} overflow-hidden flex-1 group/info rounded-xl hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 transition-colors focus:outline-none`}
            aria-label={
              isUrdu
                ? `${localizedSurahName} آیت ${toUrduNumerals(currentAyah.numberInSurah)} پر جائیں`
                : `Go to ${currentAyah.surahName || `Surah ${currentAyah.surahNumber}`} Ayah ${currentAyah.numberInSurah}`
            }
          >
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 truncate">
                {localizedSurahName}
              </span>
              <ChevronRight size={13} className={`text-emerald-500 opacity-60 group-hover/info:opacity-100 transition-all shrink-0 ${isUrdu ? 'rotate-180 group-hover/info:-translate-x-0.5' : 'group-hover/info:translate-x-0.5'}`} />
              <span className="text-[10px] text-slate-400 dark:text-slate-500 hidden sm:inline truncate">
                • {isUrdu ? activeReciterProfile.arabicName : activeReciterProfile.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 truncate font-semibold">
                {isUrdu ? `${t('ayah', appLanguage)} ${toUrduNumerals(currentAyah.numberInSurah)}` : `Ayah ${currentAyah.numberInSurah}`}
              </span>
              {duration > 0 && (
                <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 tabular-nums" dir="ltr">
                  {Math.floor(currentTime / 60)}:{(Math.floor(currentTime % 60)).toString().padStart(2, '0')} / {Math.floor(duration / 60)}:{(Math.floor(duration % 60)).toString().padStart(2, '0')}
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0" dir="ltr">
          <button 
            id="audio-player-prev-btn"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hapticImpact(ImpactStyle.Light);
              prev();
            }}
            disabled={currentIndex === 0}
            className="text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 disabled:opacity-30 transition-colors p-1 cursor-pointer"
            aria-label={isUrdu ? 'پچھلی آیت' : 'Previous Ayah'}
          >
            <SkipBack size={18} fill="currentColor" />
          </button>
          
          <button 
            id="audio-player-play-pause-btn"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hapticImpact(ImpactStyle.Medium);
              if (isPlaying) {
                pause();
              } else {
                play();
              }
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform shrink-0 relative cursor-pointer"
            aria-label={isUrdu ? (isPlaying ? 'روکیں' : 'چلائیں') : (isPlaying ? 'Pause' : 'Play')}
          >
            {isBuffering ? (
              <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : isPlaying ? (
              <Pause size={18} fill="currentColor" />
            ) : (
              <Play size={18} fill="currentColor" className="ml-0.5" />
            )}
          </button>
          
          <button 
            id="audio-player-next-btn"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hapticImpact(ImpactStyle.Light);
              next();
            }}
            disabled={currentIndex === playlist.length - 1}
            className="text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 disabled:opacity-30 transition-colors p-1 cursor-pointer"
            aria-label={isUrdu ? 'اگلی آیت' : 'Next Ayah'}
          >
            <SkipForward size={18} fill="currentColor" />
          </button>
        </div>

        {/* Auxiliary Controls (Speed, Loop verse, Auto-scroll, Close) */}
        <div className="flex items-center gap-1 sm:gap-1.5 ms-1 sm:ms-2 shrink-0">
          {/* Universal Recitation Speed Pill */}
          <button
            type="button"
            onClick={handleCycleSpeed}
            title={isUrdu ? `تلاوت کی رفتار: ${globalAudioSpeed || 1.0}x` : `Recitation Speed: ${globalAudioSpeed || 1.0}x (Tap to cycle)`}
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all border cursor-pointer ${
              globalAudioSpeed && globalAudioSpeed !== 1.0
                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-400/60'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
            }`}
            aria-label={isUrdu ? `تلاوت کی رفتار: ${globalAudioSpeed || 1.0}x` : `Playback speed: ${globalAudioSpeed || 1.0}x`}
          >
            <div className="flex items-center gap-0.5">
              <Gauge size={11} className={globalAudioSpeed !== 1.0 ? 'text-amber-600' : 'text-slate-400'} />
              <span>{globalAudioSpeed || 1.0}x</span>
            </div>
          </button>

          {/* Loop Ayah (Hifz memorization) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hapticSelection();
              setIsLoopingAyah(!isLoopingAyah);
            }}
            title={
              isUrdu
                ? (isLoopingAyah ? 'آیت کا تکرار (حفظ): فعال' : 'آیت کا تکرار (حفظ): بند')
                : (isLoopingAyah ? 'Loop current Ayah (Hifz Mode): ON' : 'Loop current Ayah (Hifz Mode): OFF')
            }
            className={`p-1.5 rounded-full transition-all cursor-pointer ${
              isLoopingAyah
                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/70 ring-1 ring-emerald-500/50'
                : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
            aria-label={isUrdu ? 'آیت کا تکرار تبدیل کریں' : 'Toggle Repeat Ayah'}
          >
            <Repeat size={15} />
          </button>

          {/* Auto-scroll toggle */}
          <button 
            id="audio-player-autoscroll-btn"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hapticSelection();
              toggleAutoScrollAudio();
            }}
            title={
              isUrdu
                ? (autoScrollAudio ? 'تلاوت کے ساتھ اسکرول: فعال' : 'تلاوت کے ساتھ اسکرول: بند')
                : (autoScrollAudio ? 'Auto-scroll to active verse: ON' : 'Auto-scroll to active verse: OFF')
            }
            className={`p-1.5 rounded-full transition-all cursor-pointer ${
              autoScrollAudio 
                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 ring-1 ring-emerald-500/50' 
                : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
            }`}
            aria-label={isUrdu ? 'خودکار اسکرول تبدیل کریں' : 'Toggle Auto Scroll'}
          >
            <LocateFixed size={15} />
          </button>

          {/* Close Player */}
          <button 
            id="audio-player-stop-btn"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hapticImpact(ImpactStyle.Light);
              ayahPreloadManager.cleanup();
              stop();
            }}
            className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 cursor-pointer"
            aria-label={isUrdu ? 'پلیئر بند کریں' : 'Close Player'}
          >
            <X size={17} />
          </button>
        </div>
      </div>

      {quranAudioEngine}
    </div>
  );
}
