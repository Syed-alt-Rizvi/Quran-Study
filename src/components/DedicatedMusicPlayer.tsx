import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Repeat,
  Volume2,
  VolumeX,
  LocateFixed,
  Check,
  ChevronDown,
  BookOpen,
  Headphones,
} from 'lucide-react';
import { SacredAlbumArt } from './SacredAlbumArt';
import { useAudioStore } from '../audioStore';
import { useMafatihAudioStore, isSameTrack } from '../mafatihAudioStore';
import { useMossadAudioStore } from '../mossadAudioStore';
import { useSettingsStore } from '../store';
import { QURAN_RECITERS, ReciterProfile } from '../utils/quranAudioEngine';
import { hapticImpact, hapticSelection, ImpactStyle } from '../utils/haptics';
import { getMafatihUrduTitle, getMafatihUrduCategory, toUrduNumerals } from '../utils/mafatihUrdu';
import { getMafatihArabicTitle, getMafatihEnglishTitle } from '../utils/mafatihArabic';
import { MafatihDetail } from '../mafatihApi';
import { SURAH_URDU_MAP } from '../data/surahUrduNames';
import {
  ABDUL_RAHMAN_MOSSAD_COLLECTION,
  isMossadAudioAvailable,
  MOSSAD_AVAILABLE_SURAHS,
  getMossadAudioForSurah,
} from '../data/abdulRahmanMossadAudio';

export interface DedicatedQuranPlayerProps {
  mode: 'quran';
  surahNumber: number;
  surahNameArabic?: string;
  surahNameEnglish?: string;
  revelationType?: 'Meccan' | 'Medinan' | string;
  ayahCount?: number;
  ayahs?: Array<{ numberInSurah: number; text: string; translationEn?: string; translationUr?: string }>;
  variant?: 'sidebar' | 'full';
  onScrollToActiveAyah?: () => void;
  onSwitchToTextView?: () => void;
  onSelectSurah?: (surahId: number) => void;
}

export interface DedicatedMafatihPlayerProps {
  mode: 'mafatih';
  item: MafatihDetail;
  variant?: 'sidebar' | 'full';
  onSwitchToTextView?: () => void;
}

export type DedicatedMusicPlayerProps = DedicatedQuranPlayerProps | DedicatedMafatihPlayerProps;

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5];

export const DedicatedMusicPlayer: React.FC<DedicatedMusicPlayerProps> = (props) => {
  const { mode, variant = 'sidebar' } = props;
  const appLanguage = useSettingsStore((s) => s.appLanguage);
  const isUrdu = appLanguage === 'ur';

  // Synced Quran audio state
  const quranAudio = useAudioStore();
  const {
    reciter,
    setReciter,
    globalAudioSpeed,
    setGlobalAudioSpeed,
    autoScrollAudio,
    toggleAutoScrollAudio,
    mossadSelectedParts,
  } = useSettingsStore();

  // Standalone Mossad audio state (completely independent of Ayah follower)
  const mossadAudio = useMossadAudioStore();

  // Mafatih audio state
  const mafatihAudio = useMafatihAudioStore();

  const [showReciterPicker, setShowReciterPicker] = useState(false);
  const [quranPlayerTab, setQuranPlayerTab] = useState<'synced' | 'mossad'>(() =>
    mossadAudio.isPlaying || mossadAudio.currentSurahNumber !== null ? 'mossad' : 'synced'
  );
  const [selectedMossadSurah, setSelectedMossadSurah] = useState<number>(() => {
    if (mossadAudio.currentSurahNumber) return mossadAudio.currentSurahNumber;
    if (mode === 'quran' && isMossadAudioAvailable(props.surahNumber)) return props.surahNumber;
    return 18;
  });

  useEffect(() => {
    if (mode === 'quran' && quranPlayerTab === 'mossad' && isMossadAudioAvailable(props.surahNumber)) {
      if (!mossadAudio.isPlaying || mossadAudio.currentSurahNumber === props.surahNumber) {
        setSelectedMossadSurah(props.surahNumber);
      }
    }
  }, [mode, props, quranPlayerTab, mossadAudio.isPlaying, mossadAudio.currentSurahNumber]);

  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs) || secs <= 0) return isUrdu ? toUrduNumerals('00:00') : '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const str = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return isUrdu ? toUrduNumerals(str) : str;
  };

  if (mode === 'quran') {
    const {
      surahNumber,
      surahNameArabic,
      surahNameEnglish,
      revelationType,
      ayahCount,
      ayahs = [],
      onScrollToActiveAyah,
      onSwitchToTextView,
    } = props;

    // -------------------------------------------------------------
    // TAB 2: STANDALONE ABDUL RAHMAN MOSSAD PLAYER (36 SURAHS ONLY)
    // -------------------------------------------------------------
    if (quranPlayerTab === 'mossad') {
      const targetMossadSurah = ABDUL_RAHMAN_MOSSAD_COLLECTION[selectedMossadSurah]
        ? selectedMossadSurah
        : MOSSAD_AVAILABLE_SURAHS[0];
      const mossadInfo = ABDUL_RAHMAN_MOSSAD_COLLECTION[targetMossadSurah];
      const activePart =
        mossadAudio.currentSurahNumber === targetMossadSurah
          ? mossadAudio.currentPartIndex
          : mossadSelectedParts?.[targetMossadSurah] || mossadInfo?.tracks[0]?.partIndex || 1;
      const activeTrack = getMossadAudioForSurah(targetMossadSurah, activePart);
      const isThisPlaying = mossadAudio.isPlaying && mossadAudio.currentSurahNumber === targetMossadSurah;
      const isThisBuffering = mossadAudio.isBuffering && mossadAudio.currentSurahNumber === targetMossadSurah;
      const isThisLoaded = mossadAudio.currentSurahNumber === targetMossadSurah;
      const elapsed = isThisLoaded ? mossadAudio.currentTime : 0;
      const totalDur = isThisLoaded
        ? mossadAudio.duration
        : activeTrack?.duration || 0;
      const msProgress = totalDur > 0 ? Math.min(100, (elapsed / totalDur) * 100) : 0;

      const sIdx = MOSSAD_AVAILABLE_SURAHS.indexOf(targetMossadSurah);
      const urduName = SURAH_URDU_MAP[targetMossadSurah]?.urduName;

      return (
        <div
          className={`w-full flex flex-col items-center liquid-glass-card border border-white/50 dark:border-white/10 rounded-3xl p-3.5 sm:p-5 shadow-xl relative ${
            variant === 'full'
              ? 'max-w-md mx-auto my-auto min-h-0 max-h-[86vh] justify-between gap-2.5 sm:gap-3.5 overflow-y-auto'
              : 'sticky top-20'
          }`}
        >
          <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
            <div className="absolute -top-20 -left-20 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
          </div>

          {/* Mode Toggle: Synced Reciters vs Mossad Audio Collection */}
          <div className="w-full grid grid-cols-2 gap-1 p-1 rounded-2xl liquid-glass border border-white/40 dark:border-white/10 relative z-20">
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setQuranPlayerTab('synced');
              }}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer truncate"
            >
              {isUrdu ? 'مرتل قراء (آیات)' : 'Synced Reciters'}
            </button>
            <button
              type="button"
              onClick={() => hapticSelection()}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 text-white shadow-xs cursor-pointer truncate"
            >
              {isUrdu ? 'عبد الرحمن مسعد (۳۶)' : 'Mossad (36 Audio)'}
            </button>
          </div>

          {/* Select from Mossad's 36 Available Surahs */}
          <div className="w-full relative z-10 space-y-2 mt-1">
            {!isMossadAudioAvailable(surahNumber) && (
              <p className="text-[11px] text-center text-slate-600 dark:text-slate-300">
                {isUrdu
                  ? 'شیخ عبد الرحمن مسعد کی دستیاب ۳۶ سورتوں میں سے منتخب کریں'
                  : "Browse Sheikh Mossad's 36 standalone audio recitations"}
              </p>
            )}

            <select
              value={targetMossadSurah}
              onChange={(e) => {
                const sNum = parseInt(e.target.value, 10);
                if (!isNaN(sNum) && ABDUL_RAHMAN_MOSSAD_COLLECTION[sNum]) {
                  setSelectedMossadSurah(sNum);
                  mossadAudio.playTrack(sNum);
                }
              }}
              className="w-full liquid-glass text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-xl px-3 py-2 border border-emerald-500/30 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {MOSSAD_AVAILABLE_SURAHS.map((sNum) => {
                const entry = ABDUL_RAHMAN_MOSSAD_COLLECTION[sNum];
                const uName = SURAH_URDU_MAP[sNum]?.urduName;
                return (
                  <option key={`dmp-mossad-${sNum}`} value={sNum} className="bg-slate-900 text-white">
                    {isUrdu
                      ? `${sNum}. سورۃ ${uName || entry.nameAr}`
                      : `${sNum}. ${entry.nameEn} (${entry.nameAr})`}
                  </option>
                );
              })}
            </select>

            {/* Parts selector if multi-part Surah */}
            {mossadInfo && mossadInfo.tracks.length > 1 && (
              <div className="flex flex-wrap gap-1.5 justify-center">
                {mossadInfo.tracks.map((tr) => {
                  const isSel = activePart === tr.partIndex;
                  return (
                    <button
                      key={`dmp-part-${targetMossadSurah}-${tr.partIndex}`}
                      type="button"
                      onClick={() => {
                        hapticImpact(ImpactStyle.Light);
                        mossadAudio.playTrack(targetMossadSurah, tr.partIndex);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${
                        isSel
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                          : 'liquid-glass text-slate-700 dark:text-slate-300 border-white/40 dark:border-white/10 hover:border-emerald-400/50'
                      }`}
                    >
                      <span>
                        {tr.title === 'Full Surah'
                          ? isUrdu
                            ? 'مکمل سورہ'
                            : 'Full Surah'
                          : tr.title}
                      </span>
                      {tr.duration > 0 && (
                        <span className="font-mono text-[10px] opacity-80">{formatTime(tr.duration)}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Album Art */}
          <div className="my-1 relative z-0 flex flex-col items-center">
            <SacredAlbumArt
              type="quran"
              surahNumber={targetMossadSurah}
              surahNameArabic={mossadInfo?.nameAr}
              surahNameEnglish={mossadInfo?.nameEn}
              isPlaying={isThisPlaying}
              size="lg"
            />
          </div>

          {/* Title & Audio-Only Caption (No active Ayah card / No follower binding) */}
          <div className="w-full text-center relative z-10 space-y-0.5">
            <h3 className="text-base font-black text-slate-900 dark:text-white truncate">
              {isUrdu && urduName ? `سورۃ ${urduName}` : mossadInfo?.nameEn}
            </h3>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold truncate">
              {isUrdu ? 'عبد الرحمن مسعد' : 'Abdul Rahman Mossad'} ·{' '}
              {activeTrack?.title === 'Full Surah'
                ? isUrdu
                  ? 'مکمل سورہ'
                  : 'Full Surah'
                : activeTrack?.title}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isUrdu ? 'صرف آڈیو تلاوت · آیات سے منسلک نہیں' : 'Audio-only recitation · Not synced to text'}
            </p>
          </div>

          {/* Real MP3 Time Scrubber */}
          <div className="w-full mt-2 space-y-1 relative z-10" dir="ltr">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{formatTime(elapsed)}</span>
              <span className="font-bold text-emerald-800 dark:text-emerald-400">
                {isUrdu ? toUrduNumerals(Math.round(msProgress)) : Math.round(msProgress)}%
              </span>
              <span>{totalDur > 0 ? formatTime(totalDur) : '--:--'}</span>
            </div>

            <input
              type="range"
              min={0}
              max={totalDur || 100}
              step={0.5}
              value={elapsed}
              onChange={(e) => {
                if (isThisLoaded) mossadAudio.seek(parseFloat(e.target.value));
              }}
              className="w-full h-2 rounded-full appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
              style={{
                background: `linear-gradient(to right, #059669 0%, #10b981 ${msProgress}%, rgba(148, 163, 184, 0.3) ${msProgress}%, rgba(148, 163, 184, 0.3) 100%)`,
              }}
              aria-label={isUrdu ? 'آڈیو وقت تلاش کریں' : 'Seek audio time'}
            />
          </div>

          {/* Transport Controls */}
          <div className="w-full flex items-center justify-between gap-2 mt-2 relative z-10" dir="ltr">
            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                mossadAudio.toggleLoop();
              }}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                mossadAudio.isLooping
                  ? 'bg-emerald-600 text-white shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
              title={isUrdu ? 'تکرار' : 'Repeat Track'}
            >
              <Repeat size={18} />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                if (isThisLoaded) mossadAudio.skip(-10);
              }}
              className="p-2 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-xl transition-colors cursor-pointer"
              title={isUrdu ? '۱۰ سیکنڈ پیچھے' : 'Rewind 10s'}
            >
              <RotateCcw size={19} />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                if (sIdx > 0) {
                  const prevS = MOSSAD_AVAILABLE_SURAHS[sIdx - 1];
                  setSelectedMossadSurah(prevS);
                  mossadAudio.playTrack(prevS);
                }
              }}
              disabled={sIdx <= 0}
              className="p-2 text-slate-700 dark:text-slate-300 hover:text-emerald-600 disabled:opacity-30 rounded-xl transition-colors cursor-pointer"
              title={isUrdu ? 'پچھلی دستیاب سورہ' : 'Previous Surah'}
            >
              <SkipBack size={20} fill="currentColor" />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Heavy);
                mossadAudio.togglePlay(targetMossadSurah, activePart);
              }}
              className="w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.45)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              title={isUrdu ? (isThisPlaying ? 'روکیں' : 'چلائیں') : isThisPlaying ? 'Pause' : 'Play'}
            >
              {isThisBuffering ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isThisPlaying ? (
                <Pause size={24} fill="currentColor" />
              ) : (
                <Play size={24} fill="currentColor" className="ml-1" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                if (sIdx < MOSSAD_AVAILABLE_SURAHS.length - 1) {
                  const nextS = MOSSAD_AVAILABLE_SURAHS[sIdx + 1];
                  setSelectedMossadSurah(nextS);
                  mossadAudio.playTrack(nextS);
                }
              }}
              disabled={sIdx >= MOSSAD_AVAILABLE_SURAHS.length - 1}
              className="p-2 text-slate-700 dark:text-slate-300 hover:text-emerald-600 disabled:opacity-30 rounded-xl transition-colors cursor-pointer"
              title={isUrdu ? 'اگلی دستیاب سورہ' : 'Next Surah'}
            >
              <SkipForward size={20} fill="currentColor" />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                if (isThisLoaded) mossadAudio.skip(10);
              }}
              className="p-2 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-xl transition-colors cursor-pointer"
              title={isUrdu ? '۱۰ سیکنڈ آگے' : 'Forward 10s'}
            >
              <RotateCw size={19} />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                mossadAudio.cycleSpeed();
              }}
              className="px-2 py-1 text-xs font-mono font-bold rounded-xl liquid-glass border border-white/40 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-emerald-600 cursor-pointer"
              title={isUrdu ? 'رفتار' : 'Playback Speed'}
            >
              {mossadAudio.playbackSpeed}x
            </button>
          </div>

          {/* Footer: Volume & Return to Text */}
          <div className="w-full flex items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-200/50 dark:border-slate-700/50 text-xs relative z-10">
            <div className="flex items-center gap-1.5 text-slate-500" dir="ltr">
              <button
                type="button"
                onClick={() => {
                  hapticImpact(ImpactStyle.Light);
                  mossadAudio.toggleMute();
                }}
                className="p-1 hover:text-emerald-600 transition-colors cursor-pointer"
                title={isUrdu ? (mossadAudio.isMuted ? 'آواز کھولیں' : 'آواز بند کریں') : mossadAudio.isMuted ? 'Unmute' : 'Mute'}
              >
                {mossadAudio.isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={mossadAudio.isMuted ? 0 : mossadAudio.volume}
                onChange={(e) => mossadAudio.setVolume(parseFloat(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #059669 0%, #10b981 ${(mossadAudio.isMuted ? 0 : mossadAudio.volume) * 100}%, rgba(148, 163, 184, 0.3) ${(mossadAudio.isMuted ? 0 : mossadAudio.volume) * 100}%, rgba(148, 163, 184, 0.3) 100%)`,
                }}
                className="w-16 sm:w-20 h-1.5 rounded-full appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
                aria-label={isUrdu ? 'آواز کی سطح' : 'Volume'}
              />
            </div>

            {onSwitchToTextView && (
              <button
                type="button"
                onClick={onSwitchToTextView}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold liquid-glass border border-white/40 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-emerald-600 cursor-pointer shadow-2xs"
              >
                <BookOpen size={14} />
                <span>{isUrdu ? 'متن دیکھیں' : 'Read Ayahs'}</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    // -------------------------------------------------------------
    // TAB 1: AYAH-SYNCED QURAN RECITERS
    // -------------------------------------------------------------
    const isThisSurahInStore = quranAudio.surahId === surahNumber && quranAudio.playlist.length > 0;
    const isPlaying = isThisSurahInStore && quranAudio.isPlaying;
    const isBuffering = isThisSurahInStore && quranAudio.isBuffering;
    const currentAyahIndex = isThisSurahInStore ? quranAudio.currentIndex : 0;
    const activeAyah = ayahs[currentAyahIndex] || (isThisSurahInStore && quranAudio.playlist[currentAyahIndex]);
    const currentAyahNumber = activeAyah?.numberInSurah || currentAyahIndex + 1;

    const activeReciter = QURAN_RECITERS[reciter] || QURAN_RECITERS['ar.alafasy'];

    const handlePlayPause = () => {
      hapticImpact(ImpactStyle.Heavy);
      if (isPlaying) {
        quranAudio.pause();
      } else {
        if ((!isThisSurahInStore || quranAudio.playlist.length === 0) && ayahs.length > 0) {
          quranAudio.setPlaylist(surahNumber, ayahs as any, currentAyahIndex);
        } else {
          quranAudio.play();
        }
      }
    };

    const handleNext = () => {
      hapticImpact(ImpactStyle.Light);
      if (isThisSurahInStore) {
        quranAudio.next();
      } else if (ayahs.length > 0) {
        quranAudio.setPlaylist(surahNumber, ayahs as any, Math.min(ayahs.length - 1, currentAyahIndex + 1));
      }
    };

    const handlePrev = () => {
      hapticImpact(ImpactStyle.Light);
      if (isThisSurahInStore) {
        quranAudio.prev();
      } else if (ayahs.length > 0) {
        quranAudio.setPlaylist(surahNumber, ayahs as any, Math.max(0, currentAyahIndex - 1));
      }
    };

    const handleSpeedChange = () => {
      hapticImpact(ImpactStyle.Light);
      const cur = globalAudioSpeed || 1.0;
      const nextIdx = (SPEED_OPTIONS.indexOf(cur) + 1) % SPEED_OPTIONS.length;
      setGlobalAudioSpeed(SPEED_OPTIONS[nextIdx]);
    };

    const totalAyahs = ayahCount || ayahs.length || 1;
    const progressPercent = Math.min(100, Math.round(((currentAyahIndex + 1) / totalAyahs) * 100));

    return (
      <div
        className={`w-full flex flex-col items-center liquid-glass-card border border-white/50 dark:border-white/10 rounded-3xl p-3.5 sm:p-5 shadow-xl relative ${
          variant === 'full'
            ? 'max-w-md mx-auto my-auto min-h-0 max-h-[86vh] justify-between gap-2.5 sm:gap-3.5 overflow-y-auto'
            : 'sticky top-20'
        }`}
      >
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Mode Toggle: Synced Reciters vs Mossad Audio Collection */}
        <div className="w-full grid grid-cols-2 gap-1 p-1 rounded-2xl liquid-glass border border-white/40 dark:border-white/10 relative z-20 mb-2">
          <button
            type="button"
            onClick={() => hapticSelection()}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 text-white shadow-xs cursor-pointer truncate"
          >
            {isUrdu ? 'مرتل قراء (آیات)' : 'Synced Reciters'}
          </button>
          <button
            type="button"
            onClick={() => {
              hapticSelection();
              setQuranPlayerTab('mossad');
            }}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer truncate"
          >
            {isUrdu ? 'عبد الرحمن مسعد (۳۶)' : 'Mossad (36 Audio)'}
          </button>
        </div>

        {/* Top Bar: Synced Player Title & Reciter Selector */}
        <div className={`w-full flex items-center justify-between gap-2 mb-2 relative ${showReciterPicker ? 'z-50' : 'z-20'}`}>
          <div className="flex items-center gap-2">
            {isPlaying ? (
              <div className="flex items-end gap-0.5 h-3.5 w-3.5" aria-hidden="true">
                <span className="w-1 bg-emerald-500 rounded-xs animate-[pulse_0.8s_ease-in-out_infinite] h-full" />
                <span className="w-1 bg-emerald-400 rounded-xs animate-[pulse_0.5s_ease-in-out_infinite] h-2/3" />
                <span className="w-1 bg-teal-400 rounded-xs animate-[pulse_0.9s_ease-in-out_infinite] h-4/5" />
              </div>
            ) : (
              <span className="w-2 h-2 rounded-full bg-slate-400/60 dark:bg-slate-500/60" />
            )}
            <span className="text-[11px] font-bold tracking-wider text-slate-700 dark:text-slate-300 uppercase">
              {isUrdu ? 'آیات کے ساتھ تلاوت' : 'Synced Player'}
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                setShowReciterPicker((prev) => !prev);
              }}
              className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full liquid-glass border border-white/40 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 transition-all cursor-pointer shadow-2xs"
            >
              <Headphones size={13} className="text-emerald-600 dark:text-emerald-400" />
              <span className="truncate max-w-[110px]">
                {isUrdu ? activeReciter.arabicName : activeReciter.name.split(' ')[0]}
              </span>
              <ChevronDown size={12} />
            </button>

            {showReciterPicker && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowReciterPicker(false)} />
                <div
                  dir={isUrdu ? 'rtl' : 'ltr'}
                  className={`absolute ${isUrdu ? 'left-0' : 'right-0'} top-full mt-2 w-72 max-h-80 overflow-y-auto p-2 rounded-2xl border border-white/70 dark:border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 animate-in fade-in zoom-in-95 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl`}
                >
                  <div className="px-2.5 py-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {isUrdu ? 'قاری منتخب کریں' : 'Select Reciter'}
                  </div>
                  {(Object.values(QURAN_RECITERS) as ReciterProfile[]).map((r) => {
                    const reciterDisplayName = isUrdu ? r.arabicName : r.name;
                    const reciterUrduStyle =
                      r.id === 'ar.alafasy'
                        ? 'کویت • صاف اور خوش الحان'
                        : r.id === 'ar.abdulbasitmurattal'
                        ? 'مصر • مستند و معروف قاری'
                        : r.id === 'ar.abdurrahmaansudais'
                        ? 'مکہ مکرمہ • پُروقار تلاوت'
                        : r.id === 'ar.minshawi'
                        ? 'مصر • رقت انگیز و روح پرور'
                        : r.style;

                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          hapticSelection();
                          setReciter(r.id);
                          setShowReciterPicker(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl ${isUrdu ? 'text-right' : 'text-left'} text-xs transition-colors cursor-pointer my-0.5 ${
                          activeReciter.id === r.id
                            ? 'bg-emerald-600 text-white font-bold shadow-xs'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="min-w-0 pe-2">
                          <div className="truncate font-semibold">{reciterDisplayName}</div>
                          <div className={`text-[10px] truncate ${activeReciter.id === r.id ? 'text-white/80' : 'text-slate-400'}`}>
                            {isUrdu ? reciterUrduStyle : r.style}
                          </div>
                        </div>
                        {activeReciter.id === r.id && <Check size={14} className="shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Central Album Artwork */}
        <div className="my-2 relative z-0 flex flex-col items-center">
          <SacredAlbumArt
            type="quran"
            surahNumber={surahNumber}
            surahNameArabic={surahNameArabic}
            surahNameEnglish={surahNameEnglish}
            revelationType={revelationType}
            ayahCount={totalAyahs}
            isPlaying={isPlaying}
            size="lg"
          />
        </div>

        {/* Live Active Ayah Snippet Card */}
        {activeAyah && (
          <div
            onClick={onScrollToActiveAyah}
            className="w-full mt-3 p-3 rounded-2xl liquid-glass border border-emerald-500/30 text-center relative z-10 cursor-pointer group hover:border-emerald-500/60 transition-all shadow-xs"
            title={isUrdu ? 'متن میں اس آیت پر جانے کے لیے کلک کریں' : 'Click to jump to this Ayah in reading text'}
          >
            <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-1">
              <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400">
                {isUrdu ? `آیت ${toUrduNumerals(currentAyahNumber)}` : `Ayah ${currentAyahNumber} of ${totalAyahs}`}
              </span>
              <span className="flex items-center gap-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                <LocateFixed size={12} />
                <span>{isUrdu ? 'متن دیکھیں' : 'Jump to Text'}</span>
              </span>
            </div>
            <p
              dir="rtl"
              className="font-arabic text-sm sm:text-base text-slate-800 dark:text-slate-200 line-clamp-2 leading-relaxed"
            >
              {activeAyah.text}
            </p>
          </div>
        )}

        {/* Progress Bar & Interactive Ayah Scrubber */}
        <div className="w-full mt-4 space-y-1.5 relative z-10">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>{isUrdu ? `${toUrduNumerals(currentAyahNumber)} / ${toUrduNumerals(totalAyahs)}` : `Ayah ${currentAyahNumber}`}</span>
            <span className="font-bold text-emerald-800 dark:text-emerald-400">{isUrdu ? toUrduNumerals(progressPercent) : progressPercent}%</span>
            <span>{isUrdu ? `${toUrduNumerals(totalAyahs)} آیات` : `${totalAyahs} Ayahs`}</span>
          </div>

          <div className="relative group/scrub flex items-center py-1" dir="ltr">
            <input
              type="range"
              min={1}
              max={totalAyahs}
              step={1}
              value={currentAyahNumber}
              onChange={(e) => {
                const targetAyah = parseInt(e.target.value, 10);
                const targetIdx = Math.max(0, Math.min(totalAyahs - 1, targetAyah - 1));
                if (ayahs.length > 0) {
                  quranAudio.setPlaylist(surahNumber, ayahs as any, targetIdx);
                }
              }}
              className="w-full h-2 rounded-full appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
              style={{
                background: `linear-gradient(to right, #059669 0%, #10b981 ${progressPercent}%, rgba(148, 163, 184, 0.3) ${progressPercent}%, rgba(148, 163, 184, 0.3) 100%)`,
              }}
              aria-label={isUrdu ? 'آیت منتخب کریں' : 'Seek Ayah'}
            />
          </div>
        </div>

        {/* Main Controls Row */}
        <div className="w-full flex items-center justify-between gap-2 mt-4 relative z-10" dir="ltr">
          <button
            type="button"
            onClick={() => {
              hapticImpact(ImpactStyle.Light);
              quranAudio.toggleLoopAyah();
            }}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              quranAudio.isLoopingAyah
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
            title={
              isUrdu
                ? quranAudio.isLoopingAyah
                  ? 'آیت کا تکرار: فعال'
                  : 'آیت کا تکرار: بند'
                : quranAudio.isLoopingAyah
                ? 'Repeat Ayah: ON'
                : 'Repeat Ayah: OFF'
            }
          >
            <Repeat size={18} />
          </button>

          <button
            type="button"
            onClick={handlePrev}
            disabled={currentAyahIndex <= 0}
            className="p-2.5 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 disabled:opacity-30 rounded-xl transition-colors cursor-pointer"
            title={isUrdu ? 'پچھلی آیت' : 'Previous Ayah'}
          >
            <SkipBack size={22} fill="currentColor" />
          </button>

          <button
            type="button"
            onClick={handlePlayPause}
            className="w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.45)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
            title={isUrdu ? (isPlaying ? 'روکیں' : 'چلائیں') : isPlaying ? 'Pause' : 'Play'}
          >
            {isBuffering ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : isPlaying ? (
              <Pause size={24} fill="currentColor" />
            ) : (
              <Play size={24} fill="currentColor" className="ml-1" />
            )}
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={currentAyahIndex >= totalAyahs - 1}
            className="p-2.5 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 disabled:opacity-30 rounded-xl transition-colors cursor-pointer"
            title={isUrdu ? 'اگلی آیت' : 'Next Ayah'}
          >
            <SkipForward size={22} fill="currentColor" />
          </button>

          <button
            type="button"
            onClick={handleSpeedChange}
            className="px-2 py-1 text-xs font-mono font-bold rounded-xl liquid-glass border border-white/40 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            title={isUrdu ? 'تلاوت کی رفتار' : 'Playback Speed'}
          >
            {globalAudioSpeed || 1.0}x
          </button>
        </div>

        {/* Footer Actions: Auto-scroll sync & View Switch */}
        <div className="w-full flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-200/50 dark:border-slate-700/50 text-xs relative z-10">
          <button
            type="button"
            onClick={() => {
              hapticImpact(ImpactStyle.Light);
              toggleAutoScrollAudio();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
              autoScrollAudio
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                : 'text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <LocateFixed size={14} className={autoScrollAudio ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
            <span>{isUrdu ? 'آیت فالو کریں' : 'Follow Ayah'}</span>
          </button>

          {onSwitchToTextView && (
            <button
              type="button"
              onClick={onSwitchToTextView}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold liquid-glass border border-white/40 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-emerald-600 cursor-pointer shadow-2xs"
            >
              <BookOpen size={14} />
              <span>{isUrdu ? 'متن دیکھیں' : 'Read Ayahs'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MAFATIH MODE RENDER
  // -------------------------------------------------------------
  const { item, onSwitchToTextView } = props;
  const isThisItemActive = isSameTrack(mafatihAudio.currentTrack, {
    id: item.id,
    title: item.title,
    audioUrl: item.audioUrl || '',
  });
  const isPlaying = isThisItemActive && mafatihAudio.isPlaying;
  const isBuffering = isThisItemActive && mafatihAudio.isBuffering;
  const activeCurrentTime = isThisItemActive ? mafatihAudio.currentTime : 0;
  const activeDuration = isThisItemActive ? mafatihAudio.duration : 0;

  const handleTogglePlay = () => {
    hapticImpact(ImpactStyle.Heavy);
    const effectiveAudioUrl = item.audioUrl || (isThisItemActive ? mafatihAudio.currentTrack?.audioUrl : null);
    if (!effectiveAudioUrl) return;
    mafatihAudio.toggleTrack({
      id: item.id,
      title: item.title,
      category: (item.categoryChain || []).join(' › ') || item.mainCategory,
      audioUrl: effectiveAudioUrl,
    });
  };

  const progressPercent = activeDuration > 0 ? Math.min(100, (activeCurrentTime / activeDuration) * 100) : 0;
  const displayTitle = isUrdu ? getMafatihUrduTitle(item.id, item.title) : getMafatihEnglishTitle(item.id, item.title);
  const displayCategory = isUrdu ? getMafatihUrduCategory(item.mainCategory) : item.mainCategory;
  const arTitle = getMafatihArabicTitle(item.id, item.title, item.mainCategory);

  return (
    <div
      className={`w-full flex flex-col items-center liquid-glass-card border border-white/50 dark:border-white/10 rounded-3xl p-4 sm:p-6 shadow-xl relative ${
        variant === 'full' ? 'max-w-md mx-auto my-auto min-h-[500px] justify-around' : 'sticky top-20'
      }`}
    >
      <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-48 h-48 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      <div className="w-full flex items-center justify-between gap-2 mb-4 relative z-10">
        <div className="flex items-center gap-2">
          {isPlaying ? (
            <div className="flex items-end gap-0.5 h-3.5 w-3.5" aria-hidden="true">
              <span className="w-1 bg-emerald-500 rounded-xs animate-[pulse_0.8s_ease-in-out_infinite] h-full" />
              <span className="w-1 bg-emerald-400 rounded-xs animate-[pulse_0.5s_ease-in-out_infinite] h-2/3" />
              <span className="w-1 bg-teal-400 rounded-xs animate-[pulse_0.9s_ease-in-out_infinite] h-4/5" />
            </div>
          ) : (
            <span className="w-2 h-2 rounded-full bg-slate-400/60 dark:bg-slate-500/60" />
          )}
          <span className="text-[11px] font-bold tracking-wider text-slate-700 dark:text-slate-300 uppercase">
            {isUrdu ? 'مفاتیح آڈیو پلیئر' : 'Devotional Player'}
          </span>
        </div>

        <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 tracking-wider uppercase font-semibold">
          {item.audioUrl ? (isUrdu ? 'ایچ ڈی آڈیو' : 'HD Audio') : isUrdu ? 'صرف متن' : 'Text Only'}
        </span>
      </div>

      <div className="my-2 relative z-0 flex flex-col items-center">
        <SacredAlbumArt
          type="mafatih"
          itemId={item.id}
          title={item.title}
          arabicTitle={arTitle}
          category={item.mainCategory}
          isPlaying={isPlaying}
          size="lg"
        />
      </div>

      <div className="w-full text-center mt-3 relative z-10">
        <h2 className="text-base sm:text-lg font-black text-slate-950 dark:text-white truncate">{displayTitle}</h2>
        {arTitle && (
          <p dir="rtl" className="font-arabic text-sm sm:text-base font-bold text-emerald-700 dark:text-emerald-300 mt-0.5 truncate drop-shadow-xs">
            {arTitle}
          </p>
        )}
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
          {displayCategory} • {isUrdu ? 'تالیف: شیخ عباس قمی (رح)' : 'Sheikh Abbas Qummi (r.a)'}
        </p>
      </div>

      <div className="w-full mt-4 space-y-1 relative z-10" dir="ltr">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span>{formatTime(activeCurrentTime)}</span>
          <span className="text-emerald-800 dark:text-emerald-400 font-bold">
            {isUrdu ? toUrduNumerals(Math.round(progressPercent)) : Math.round(progressPercent)}%
          </span>
          <span>{activeDuration > 0 ? formatTime(activeDuration) : '--:--'}</span>
        </div>

        <input
          type="range"
          min={0}
          max={activeDuration || 100}
          step={0.1}
          value={activeCurrentTime}
          onChange={(e) => {
            const target = parseFloat(e.target.value);
            if (isThisItemActive) {
              mafatihAudio.seek(target);
            }
          }}
          className="w-full h-2 rounded-full appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
          style={{
            background: `linear-gradient(to right, #059669 0%, #10b981 ${progressPercent}%, rgba(148, 163, 184, 0.3) ${progressPercent}%, rgba(148, 163, 184, 0.3) 100%)`,
          }}
          aria-label={isUrdu ? 'آڈیو تلاش کریں' : 'Seek audio'}
        />
      </div>

      <div className="w-full flex items-center justify-between gap-2 mt-4 relative z-10" dir="ltr">
        <button
          type="button"
          onClick={() => {
            hapticImpact(ImpactStyle.Light);
            mafatihAudio.toggleLoop();
          }}
          className={`p-2 rounded-xl transition-all cursor-pointer ${
            mafatihAudio.isLooping
              ? 'bg-emerald-600 text-white shadow-xs font-bold'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
          title={
            isUrdu
              ? mafatihAudio.isLooping
                ? 'تکرار: فعال'
                : 'تکرار: بند'
              : mafatihAudio.isLooping
              ? 'Loop Track: ON'
              : 'Loop Track: OFF'
          }
        >
          <Repeat size={18} />
        </button>

        <button
          type="button"
          onClick={() => {
            hapticImpact(ImpactStyle.Light);
            if (isThisItemActive) mafatihAudio.skip(-10);
          }}
          className="p-2.5 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-xl transition-colors cursor-pointer"
          title={isUrdu ? '۱۰ سیکنڈ پیچھے' : 'Rewind 10 seconds'}
        >
          <RotateCcw size={20} />
        </button>

        <button
          type="button"
          onClick={handleTogglePlay}
          className="w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.45)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
          title={isUrdu ? (isPlaying ? 'روکیں' : 'چلائیں') : isPlaying ? 'Pause' : 'Play'}
        >
          {isBuffering ? (
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : isPlaying ? (
            <Pause size={24} fill="currentColor" />
          ) : (
            <Play size={24} fill="currentColor" className="ml-1" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            hapticImpact(ImpactStyle.Light);
            if (isThisItemActive) mafatihAudio.skip(10);
          }}
          className="p-2.5 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-xl transition-colors cursor-pointer"
          title={isUrdu ? '۱۰ سیکنڈ آگے' : 'Forward 10 seconds'}
        >
          <RotateCw size={20} />
        </button>

        <button
          type="button"
          onClick={() => {
            hapticImpact(ImpactStyle.Light);
            mafatihAudio.cycleSpeed();
          }}
          className="px-2 py-1 text-xs font-mono font-bold rounded-xl liquid-glass border border-white/40 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          title={isUrdu ? 'آواز کی رفتار' : 'Playback Speed'}
        >
          {mafatihAudio.playbackSpeed}x
        </button>
      </div>

      <div className="w-full flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-200/50 dark:border-slate-700/50 text-xs relative z-10">
        <div className="flex items-center gap-1.5 text-slate-500" dir="ltr">
          <button
            type="button"
            onClick={() => {
              hapticImpact(ImpactStyle.Light);
              mafatihAudio.toggleMute();
            }}
            className="p-1 hover:text-emerald-600 transition-colors cursor-pointer"
            title={isUrdu ? (mafatihAudio.isMuted ? 'آواز کھولیں' : 'آواز بند کریں') : mafatihAudio.isMuted ? 'Unmute' : 'Mute'}
          >
            {mafatihAudio.isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={mafatihAudio.isMuted ? 0 : mafatihAudio.volume}
            onChange={(e) => mafatihAudio.setVolume(parseFloat(e.target.value))}
            style={{
              background: `linear-gradient(to right, #059669 0%, #10b981 ${(mafatihAudio.isMuted ? 0 : mafatihAudio.volume) * 100}%, rgba(148, 163, 184, 0.3) ${(mafatihAudio.isMuted ? 0 : mafatihAudio.volume) * 100}%, rgba(148, 163, 184, 0.3) 100%)`,
            }}
            className="w-16 sm:w-20 h-1.5 rounded-full appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
            aria-label={isUrdu ? 'آواز کی سطح' : 'Volume'}
          />
        </div>

        {onSwitchToTextView && (
          <button
            type="button"
            onClick={onSwitchToTextView}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold liquid-glass border border-white/40 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-emerald-600 cursor-pointer shadow-2xs"
          >
            <BookOpen size={14} />
            <span>{isUrdu ? 'متن دیکھیں' : 'Read Text'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
