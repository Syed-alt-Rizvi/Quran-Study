import React, { useState, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ExternalLink,
  Headphones,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  RotateCw,
  Repeat,
} from 'lucide-react';
import { useAudioStore } from '../audioStore';
import { useMossadAudioStore } from '../mossadAudioStore';
import { useSettingsStore } from '../store';
import { fetchSurahDetail } from '../api';
import staticSurahs from '../surahList.json';
import { hapticImpact, hapticSelection, ImpactStyle } from '../utils/haptics';
import { SURAH_URDU_MAP } from '../data/surahUrduNames';
import { getArabicFontFamily } from '../utils/arabicFonts';
import { SacredAlbumArt } from './SacredAlbumArt';
import {
  ABDUL_RAHMAN_MOSSAD_COLLECTION,
  MOSSAD_AVAILABLE_SURAHS,
  getMossadAudioForSurah,
} from '../data/abdulRahmanMossadAudio';
import { toUrduNumerals } from '../utils/mafatihUrdu';

interface HomeQuranAudioWidgetProps {
  onSelectSurah: (surahId: number, targetAyah?: number) => void;
}

const POPULAR_SURAHS = [
  { id: 1, nameEn: 'Al-Fatiha', nameAr: 'الفاتحة' },
  { id: 36, nameEn: 'Yaseen', nameAr: 'يس' },
  { id: 55, nameEn: 'Ar-Rahman', nameAr: 'الرحمن' },
  { id: 56, nameEn: 'Al-Waqiah', nameAr: 'الواقعة' },
  { id: 67, nameEn: 'Al-Mulk', nameAr: 'الملك' },
  { id: 112, nameEn: 'Al-Ikhlas', nameAr: 'الإخلاص' },
];

const MOSSAD_POPULAR_SURAHS = [18, 36, 55, 56, 67, 78];

const SYNCED_RECITERS = [
  { id: 'ar.alafasy', name: 'Mishary Alafasy', arabicName: 'مشاری راشد العفاسی' },
  { id: 'ar.abdulbasitmurattal', name: 'Abdul Basit', arabicName: 'عبد الباسط عبد الصمد' },
  { id: 'ar.minshawi', name: 'Mohamed Al-Minshawi', arabicName: 'محمد صدیق المنشاوی' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdur-Rahman As-Sudais', arabicName: 'عبد الرحمن السدیس' },
];

export default function HomeQuranAudioWidget({ onSelectSurah }: HomeQuranAudioWidgetProps) {
  const {
    playlist,
    currentIndex,
    isPlaying,
    surahId,
    play,
    pause,
    setPlaylist,
    setSurahViewMode,
  } = useAudioStore();

  const mossadAudio = useMossadAudioStore();
  const { reciter, setReciter, appLanguage, arabicFont, mossadSelectedParts } = useSettingsStore();
  const isUrdu = appLanguage === 'ur';

  const [playerMode, setPlayerMode] = useState<'synced' | 'mossad'>(() =>
    mossadAudio.isPlaying || mossadAudio.currentSurahNumber !== null ? 'mossad' : 'synced'
  );
  const [selectedSurahId, setSelectedSurahId] = useState<number>(surahId && surahId > 0 ? surahId : 1);
  const [mossadSurahId, setMossadSurahId] = useState<number>(
    mossadAudio.currentSurahNumber || 18
  );
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Keep synced selectedSurahId updated when global playback switches surahs
  React.useEffect(() => {
    if (surahId && surahId > 0 && surahId !== selectedSurahId) {
      setSelectedSurahId(surahId);
    }
  }, [surahId, selectedSurahId]);

  // Keep selected mossadSurahId updated when standalone Mossad playback switches surahs
  React.useEffect(() => {
    if (mossadAudio.currentSurahNumber && mossadAudio.currentSurahNumber !== mossadSurahId) {
      setMossadSurahId(mossadAudio.currentSurahNumber);
    }
  }, [mossadAudio.currentSurahNumber, mossadSurahId]);

  const syncedReciterId = SYNCED_RECITERS.some((r) => r.id === reciter) ? reciter : 'ar.alafasy';

  // Active surah metadata (synced)
  const currentSurahMeta = useMemo(() => {
    const list = Array.isArray(staticSurahs) ? staticSurahs : [];
    return (
      list.find((s: any) => s.number === selectedSurahId) || {
        number: 1,
        name: 'سُورَةُ ٱلْفَاتِحَةِ',
        englishName: 'Al-Faatiha',
        englishNameTranslation: 'The Opening',
        numberOfAyahs: 7,
      }
    );
  }, [selectedSurahId]);

  const mossadSurahMeta = ABDUL_RAHMAN_MOSSAD_COLLECTION[mossadSurahId] || ABDUL_RAHMAN_MOSSAD_COLLECTION[18];
  const activeMossadPart =
    mossadAudio.currentSurahNumber === mossadSurahId
      ? mossadAudio.currentPartIndex
      : mossadSelectedParts?.[mossadSurahId] || mossadSurahMeta?.tracks[0]?.partIndex || 1;
  const activeMossadTrack = getMossadAudioForSurah(mossadSurahId, activeMossadPart);

  const isCurrentSurahPlaying = isPlaying && surahId === selectedSurahId;
  const isThisMossadPlaying = mossadAudio.isPlaying && mossadAudio.currentSurahNumber === mossadSurahId;
  const isThisMossadLoaded = mossadAudio.currentSurahNumber === mossadSurahId;

  const formatSecs = (secs: number) => {
    if (!secs || isNaN(secs) || secs <= 0) return isUrdu ? toUrduNumerals('00:00') : '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const str = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return isUrdu ? toUrduNumerals(str) : str;
  };

  const handlePlaySurah = async (sId: number) => {
    hapticImpact(ImpactStyle.Light);
    setSelectedSurahId(sId);

    if (surahId === sId && playlist.length > 0) {
      if (isPlaying) {
        pause();
      } else {
        play();
      }
      return;
    }

    try {
      setLoadingAudio(true);
      const data = await fetchSurahDetail(sId);
      if (data?.ayahs && data.ayahs.length > 0) {
        setPlaylist(sId, data.ayahs, 0);
      }
    } catch (err) {
      console.error('Failed to load audio for surah:', err);
    } finally {
      setLoadingAudio(false);
    }
  };

  const currentAyah = playlist[currentIndex];
  const urduSurahName = SURAH_URDU_MAP[selectedSurahId]?.urduName;
  const mossadUrduName = SURAH_URDU_MAP[mossadSurahId]?.urduName;

  const collapsedIsMossad = playerMode === 'mossad' || mossadAudio.isPlaying;
  const collapsedPlaying = collapsedIsMossad ? isThisMossadPlaying : isCurrentSurahPlaying;

  // Collapsed narrow bar matching Adhan bar
  if (!isExpanded) {
    return (
      <div
        onClick={() => {
          hapticImpact(ImpactStyle.Light);
          setIsExpanded(true);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsExpanded(true);
          }
        }}
        className="mb-3 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl liquid-glass-card glass-emerald-fusion border border-emerald-400/40 dark:border-emerald-500/20 shadow-xs hover:border-emerald-400/70 active:scale-[0.99] transition-all flex items-center justify-between gap-2 cursor-pointer select-none"
        title={isUrdu ? 'قرآن آڈیو پلیئر کھولیں' : 'Expand Quran Audio Player'}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Headphones
            size={17}
            strokeWidth={1.6}
            className={`shrink-0 text-emerald-600 dark:text-emerald-400 ${
              collapsedPlaying ? 'animate-pulse text-emerald-500' : ''
            }`}
          />

          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold truncate">
            {collapsedIsMossad ? (
              <>
                <span className="font-black text-slate-950 dark:text-white tracking-tight truncate">
                  {isUrdu && mossadUrduName ? `سورۃ ${mossadUrduName}` : mossadSurahMeta?.nameEn}
                </span>
                <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-bold truncate">
                  {isUrdu ? '· عبد الرحمن مسعد' : '· Mossad (Audio)'}
                </span>
              </>
            ) : (
              <>
                <span className="font-black text-slate-950 dark:text-white tracking-tight">
                  {isUrdu && urduSurahName ? `سورۃ ${urduSurahName}` : currentSurahMeta.englishName}
                </span>
                <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-bold">
                  {isCurrentSurahPlaying && currentAyah
                    ? isUrdu
                      ? `(آیت ${currentAyah.numberInSurah}/${currentSurahMeta.numberOfAyahs})`
                      : `(Ayah ${currentAyah.numberInSurah}/${currentSurahMeta.numberOfAyahs})`
                    : isUrdu
                    ? `(${currentSurahMeta.numberOfAyahs} آیات)`
                    : `(${currentSurahMeta.numberOfAyahs} Ayahs)`}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (collapsedIsMossad) {
                hapticImpact(ImpactStyle.Light);
                mossadAudio.togglePlay(mossadSurahId, activeMossadPart);
              } else {
                handlePlaySurah(selectedSurahId);
              }
            }}
            disabled={loadingAudio || (collapsedIsMossad && mossadAudio.isBuffering)}
            className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
              collapsedPlaying
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-xs'
                : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs'
            }`}
            title={
              isUrdu
                ? collapsedPlaying
                  ? 'آڈیو روکیں'
                  : 'آڈیو سنیں'
                : collapsedPlaying
                ? 'Pause Audio'
                : 'Play Audio'
            }
            aria-label={isUrdu ? (collapsedPlaying ? 'روکیں' : 'سنیں') : collapsedPlaying ? 'Pause' : 'Play'}
          >
            {loadingAudio || (collapsedIsMossad && mossadAudio.isBuffering) ? (
              <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : collapsedPlaying ? (
              <Pause size={12} className="fill-current" />
            ) : (
              <Play size={12} className="fill-current ml-0.5" />
            )}
          </button>

          <ChevronDown size={15} strokeWidth={1.6} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
        </div>
      </div>
    );
  }

  const mossadIdxInList = MOSSAD_AVAILABLE_SURAHS.indexOf(mossadSurahId);
  const mossadElapsed = isThisMossadLoaded ? mossadAudio.currentTime : 0;
  const mossadTotal = isThisMossadLoaded
    ? mossadAudio.duration
    : activeMossadTrack?.duration || 0;
  const mossadProgress = mossadTotal > 0 ? Math.min(100, (mossadElapsed / mossadTotal) * 100) : 0;

  return (
    <div className="mb-4 rounded-3xl liquid-glass-card glass-emerald-fusion text-slate-900 dark:text-white p-4 sm:p-5 shadow-lg border border-emerald-400/40 dark:border-emerald-500/20 relative overflow-hidden">
      <div className="absolute top-0 right-1/4 w-40 h-40 bg-radial from-emerald-500/15 to-transparent pointer-events-none rounded-full blur-2xl" />

      {/* Header with Segmented Player Mode Switch (Synced vs Mossad Audio Only) */}
      <div className="flex items-center justify-between gap-2 mb-3 relative z-10">
        <div className="flex items-center gap-2 min-w-0">
          <Headphones size={18} strokeWidth={1.6} className="text-emerald-700 dark:text-emerald-300 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
              {isUrdu ? 'قرآن آڈیو پلیئر' : "Holy Qur'an Audio Player"}
            </span>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {playerMode === 'mossad'
                ? isUrdu
                  ? 'عبد الرحمن مسعد · ۳۶ سورتیں'
                  : 'Abdul Rahman Mossad · 36 Surahs'
                : isUrdu && urduSurahName
                ? `سورۃ ${urduSurahName}`
                : currentSurahMeta.englishName}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticImpact(ImpactStyle.Light);
            setIsExpanded(false);
          }}
          className="p-1.5 rounded-xl liquid-glass border border-emerald-500/20 hover:border-emerald-500/40 text-slate-600 hover:text-slate-900 dark:text-emerald-300 dark:hover:text-white transition-colors cursor-pointer shrink-0"
          title={isUrdu ? 'آڈیو پلیئر بند کریں' : 'Collapse Audio Player'}
          aria-label={isUrdu ? 'بند کریں' : 'Collapse'}
        >
          <ChevronUp size={15} strokeWidth={1.6} />
        </button>
      </div>

      {/* Mode Switcher Tabs: Synced Reciters (All 114) vs Abdul Rahman Mossad (Audio Only) */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl liquid-glass border border-emerald-500/25 mb-3 relative z-10">
        <button
          type="button"
          onClick={() => {
            hapticSelection();
            setPlayerMode('synced');
          }}
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer truncate ${
            playerMode === 'synced'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300'
          }`}
        >
          {isUrdu ? 'مرتل قراء (۱۱۴ سورتیں)' : 'Synced Reciters (114)'}
        </button>
        <button
          type="button"
          onClick={() => {
            hapticSelection();
            setPlayerMode('mossad');
          }}
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer truncate ${
            playerMode === 'mossad'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300'
          }`}
        >
          {isUrdu ? 'عبد الرحمن مسعد (۳۶ سورتیں)' : 'Abdul Rahman Mossad (36)'}
        </button>
      </div>

      {playerMode === 'synced' ? (
        <>
          {/* Synced Reciter Dropdown */}
          <div className="mb-2.5 flex items-center justify-between gap-2 relative z-10">
            <span className="text-[11px] text-slate-600 dark:text-slate-400">
              {isUrdu ? 'آیات کے ساتھ ہم آہنگ تلاوت' : 'Verse-synced recitation'}
            </span>
            <select
              value={syncedReciterId}
              onChange={(e) => {
                hapticImpact(ImpactStyle.Light);
                setReciter(e.target.value);
                if (surahId) {
                  fetchSurahDetail(surahId)
                    .then((data) => {
                      if (data?.ayahs) setPlaylist(surahId, data.ayahs, currentIndex);
                    })
                    .catch(() => {});
                }
              }}
              className="liquid-glass text-slate-800 dark:text-emerald-200 text-[11px] font-medium rounded-xl px-2.5 py-1.5 border border-emerald-500/30 dark:border-emerald-800/60 focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer"
              title={isUrdu ? 'قاری منتخب کریں' : 'Select Reciter'}
            >
              {SYNCED_RECITERS.map((r) => (
                <option key={r.id} value={r.id} className="bg-slate-900 text-white">
                  {isUrdu ? r.arabicName : r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Center Surah Card */}
          <div className="my-2.5 p-3 rounded-2xl liquid-glass border border-emerald-500/20 dark:border-emerald-800/40 flex items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="shrink-0">
                <SacredAlbumArt
                  type="quran"
                  surahNumber={currentSurahMeta.number}
                  title={currentSurahMeta.englishName}
                  isPlaying={isCurrentSurahPlaying}
                  size="sm"
                  className="w-11 h-11 rounded-xl shadow-xs"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-lg sm:text-xl text-emerald-800 dark:text-emerald-200 font-normal truncate leading-relaxed"
                  style={{ fontFamily: getArabicFontFamily(arabicFont) }}
                >
                  {currentSurahMeta.name}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                  {isCurrentSurahPlaying && currentAyah
                    ? isUrdu
                      ? `آیت ${currentAyah.numberInSurah} جاری ہے`
                      : `Reciting Ayah ${currentAyah.numberInSurah} of ${currentSurahMeta.numberOfAyahs}`
                    : isUrdu
                    ? SURAH_URDU_MAP[currentSurahMeta.number]?.urduMeaning || 'قرآن مجید کی سورہ'
                    : currentSurahMeta.englishNameTranslation || 'Chapter of the Holy Quran'}
                </p>
              </div>
            </div>

            <button
              onClick={() => handlePlaySurah(selectedSurahId)}
              disabled={loadingAudio}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-md cursor-pointer shrink-0 ${
                isCurrentSurahPlaying
                  ? 'bg-amber-500 hover:bg-amber-400 text-emerald-950 active:scale-95'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
              }`}
              title={
                isUrdu
                  ? isCurrentSurahPlaying
                    ? 'آڈیو روکیں'
                    : 'سورہ سنیں'
                  : isCurrentSurahPlaying
                  ? 'Pause Audio'
                  : 'Play Surah'
              }
            >
              {loadingAudio ? (
                <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : isCurrentSurahPlaying ? (
                <Pause size={22} className="fill-current" />
              ) : (
                <Play size={22} className="fill-current ml-0.5" />
              )}
            </button>
          </div>

          {/* 114 Surah Picker & Nav */}
          <div className="flex items-center justify-between gap-2 mt-2 relative z-10">
            <div className="flex items-center gap-1" dir="ltr">
              <button
                onClick={() => selectedSurahId > 1 && handlePlaySurah(selectedSurahId - 1)}
                disabled={selectedSurahId <= 1}
                className="p-1.5 rounded-lg liquid-glass border border-emerald-500/20 hover:border-emerald-500/40 disabled:opacity-40 text-slate-700 dark:text-white transition-colors cursor-pointer"
                title={isUrdu ? 'پچھلی سورہ' : 'Previous Surah'}
              >
                <SkipBack size={15} />
              </button>
              <button
                onClick={() => selectedSurahId < 114 && handlePlaySurah(selectedSurahId + 1)}
                disabled={selectedSurahId >= 114}
                className="p-1.5 rounded-lg liquid-glass border border-emerald-500/20 hover:border-emerald-500/40 disabled:opacity-40 text-slate-700 dark:text-white transition-colors cursor-pointer"
                title={isUrdu ? 'اگلی سورہ' : 'Next Surah'}
              >
                <SkipForward size={15} />
              </button>
            </div>

            <select
              value={selectedSurahId}
              onChange={(e) => {
                const sId = parseInt(e.target.value, 10);
                if (!isNaN(sId) && sId >= 1 && sId <= 114) handlePlaySurah(sId);
              }}
              className="flex-1 liquid-glass text-slate-800 dark:text-slate-200 text-xs rounded-xl px-2.5 py-1.5 border border-emerald-500/25 dark:border-emerald-800/50 focus:outline-none focus:border-emerald-500 transition-colors truncate cursor-pointer"
            >
              {Array.isArray(staticSurahs) &&
                staticSurahs.map((s: any) => {
                  const sUrduName = SURAH_URDU_MAP[s.number]?.urduName;
                  return (
                    <option key={`surah-opt-${s.number}`} value={s.number} className="bg-slate-900 text-white">
                      {isUrdu ? `${s.number}. ${sUrduName || s.name}` : `${s.number}. ${s.englishName} (${s.name})`}
                    </option>
                  );
                })}
            </select>

            <button
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                onSelectSurah(selectedSurahId);
              }}
              className="p-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white transition-colors flex items-center gap-1 cursor-pointer"
              title={isUrdu ? 'مکمل سورہ دیکھیں' : 'Open Full Surah View'}
            >
              <ExternalLink size={15} />
            </button>
          </div>

          {/* Quick Play Chips */}
          <div className="mt-3 pt-2.5 border-t border-emerald-500/20 dark:border-emerald-800/50 relative z-10">
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1.5 font-medium uppercase tracking-wider">
              {isUrdu ? 'مقبول سورتیں:' : 'Quick Recitations:'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_SURAHS.map((s) => (
                <button
                  key={`popular-${s.id}`}
                  onClick={() => handlePlaySurah(s.id)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedSurahId === s.id
                      ? 'bg-emerald-600 text-white shadow-xs ring-1 ring-emerald-400/50'
                      : 'liquid-glass text-slate-700 dark:text-emerald-200/90 border border-emerald-500/20 dark:border-emerald-800/40 hover:border-emerald-500'
                  }`}
                >
                  <span>{isUrdu && SURAH_URDU_MAP[s.id] ? SURAH_URDU_MAP[s.id].urduName : s.nameEn}</span>
                  <span className="font-arabic text-xs font-normal opacity-80">{s.nameAr}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        /* STANDALONE ABDUL RAHMAN MOSSAD PLAYER (36 SURAHS · AUDIO ONLY) */
        <>
          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 relative z-10">
            <span>
              {isUrdu
                ? 'صرف آڈیو تلاوت · آیات سے منسلک نہیں'
                : 'Audio-only recitation · Standalone collection'}
            </span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {formatSecs(mossadTotal)}
            </span>
          </div>

          {/* Center Track Card */}
          <div className="my-2 p-3 rounded-2xl liquid-glass border border-emerald-500/20 dark:border-emerald-800/40 flex items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="shrink-0">
                <SacredAlbumArt
                  type="quran"
                  surahNumber={mossadSurahId}
                  title={mossadSurahMeta?.nameEn || `Surah ${mossadSurahId}`}
                  isPlaying={isThisMossadPlaying}
                  size="sm"
                  className="w-11 h-11 rounded-xl shadow-xs"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-lg sm:text-xl text-emerald-800 dark:text-emerald-200 font-normal truncate leading-relaxed"
                  style={{ fontFamily: getArabicFontFamily(arabicFont) }}
                >
                  {mossadSurahMeta?.nameAr}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                  {activeMossadTrack?.title === 'Full Surah'
                    ? isUrdu
                      ? 'مکمل سورہ تلاوت'
                      : 'Full Surah Recitation'
                    : activeMossadTrack?.title || (isUrdu ? 'منتخب تلاوت' : 'Selected Recitation')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                mossadAudio.togglePlay(mossadSurahId, activeMossadPart);
              }}
              disabled={mossadAudio.isBuffering && isThisMossadLoaded}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-md cursor-pointer shrink-0 ${
                isThisMossadPlaying
                  ? 'bg-amber-500 hover:bg-amber-400 text-emerald-950 active:scale-95'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
              }`}
              title={isUrdu ? (isThisMossadPlaying ? 'روکیں' : 'سنیں') : isThisMossadPlaying ? 'Pause' : 'Play'}
            >
              {mossadAudio.isBuffering && isThisMossadLoaded ? (
                <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : isThisMossadPlaying ? (
                <Pause size={22} className="fill-current" />
              ) : (
                <Play size={22} className="fill-current ml-0.5" />
              )}
            </button>
          </div>

          {/* Part / Recording Selector if Surah has multiple parts */}
          {mossadSurahMeta && mossadSurahMeta.tracks.length > 1 && (
            <div className="flex flex-wrap gap-1.5 mb-2.5 relative z-10">
              {mossadSurahMeta.tracks.map((tr) => {
                const isSelectedPart = activeMossadPart === tr.partIndex;
                return (
                  <button
                    key={`home-mossad-part-${mossadSurahId}-${tr.partIndex}`}
                    type="button"
                    onClick={() => {
                      hapticSelection();
                      mossadAudio.playTrack(mossadSurahId, tr.partIndex);
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelectedPart
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                        : 'liquid-glass text-slate-700 dark:text-slate-300 border-emerald-500/20 hover:border-emerald-500/50'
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
                      <span className="font-mono text-[10px] opacity-80">{formatSecs(tr.duration)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Audio Timeline Scrubber */}
          <div className="mb-2.5 space-y-1 relative z-10" dir="ltr">
            <input
              type="range"
              min={0}
              max={mossadTotal || 100}
              step={0.5}
              value={mossadElapsed}
              onChange={(e) => {
                if (isThisMossadLoaded) {
                  mossadAudio.seek(parseFloat(e.target.value));
                }
              }}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
              style={{
                background: `linear-gradient(to right, #059669 0%, #10b981 ${mossadProgress}%, rgba(148, 163, 184, 0.3) ${mossadProgress}%, rgba(148, 163, 184, 0.3) 100%)`,
              }}
              aria-label={isUrdu ? 'آڈیو وقت' : 'Seek audio'}
            />
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{formatSecs(mossadElapsed)}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => isThisMossadLoaded && mossadAudio.skip(-10)}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                  title={isUrdu ? '۱۰ سیکنڈ پیچھے' : '-10s'}
                >
                  <RotateCcw size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => mossadAudio.toggleLoop()}
                  className={`cursor-pointer ${
                    mossadAudio.isLooping ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''
                  }`}
                  title={isUrdu ? 'تکرار' : 'Repeat'}
                >
                  <Repeat size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => isThisMossadLoaded && mossadAudio.skip(10)}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                  title={isUrdu ? '۱۰ سیکنڈ آگے' : '+10s'}
                >
                  <RotateCw size={12} />
                </button>
              </div>
              <span>{mossadTotal > 0 ? formatSecs(mossadTotal) : '--:--'}</span>
            </div>
          </div>

          {/* 36 Surah Selector Dropdown + Nav */}
          <div className="flex items-center justify-between gap-2 mt-2 relative z-10">
            <div className="flex items-center gap-1" dir="ltr">
              <button
                type="button"
                onClick={() => {
                  if (mossadIdxInList > 0) {
                    const prevSurah = MOSSAD_AVAILABLE_SURAHS[mossadIdxInList - 1];
                    setMossadSurahId(prevSurah);
                    mossadAudio.playTrack(prevSurah);
                  }
                }}
                disabled={mossadIdxInList <= 0}
                className="p-1.5 rounded-lg liquid-glass border border-emerald-500/20 hover:border-emerald-500/40 disabled:opacity-40 text-slate-700 dark:text-white transition-colors cursor-pointer"
                title={isUrdu ? 'پچھلی دستیاب سورہ' : 'Previous Available Surah'}
              >
                <SkipBack size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (mossadIdxInList < MOSSAD_AVAILABLE_SURAHS.length - 1) {
                    const nextSurah = MOSSAD_AVAILABLE_SURAHS[mossadIdxInList + 1];
                    setMossadSurahId(nextSurah);
                    mossadAudio.playTrack(nextSurah);
                  }
                }}
                disabled={mossadIdxInList >= MOSSAD_AVAILABLE_SURAHS.length - 1}
                className="p-1.5 rounded-lg liquid-glass border border-emerald-500/20 hover:border-emerald-500/40 disabled:opacity-40 text-slate-700 dark:text-white transition-colors cursor-pointer"
                title={isUrdu ? 'اگلی دستیاب سورہ' : 'Next Available Surah'}
              >
                <SkipForward size={15} />
              </button>
            </div>

            <select
              value={mossadSurahId}
              onChange={(e) => {
                const sId = parseInt(e.target.value, 10);
                if (!isNaN(sId) && ABDUL_RAHMAN_MOSSAD_COLLECTION[sId]) {
                  setMossadSurahId(sId);
                  mossadAudio.playTrack(sId);
                }
              }}
              className="flex-1 liquid-glass text-slate-800 dark:text-slate-200 text-xs rounded-xl px-2.5 py-1.5 border border-emerald-500/25 dark:border-emerald-800/50 focus:outline-none focus:border-emerald-500 transition-colors truncate cursor-pointer"
            >
              {MOSSAD_AVAILABLE_SURAHS.map((sNum) => {
                const item = ABDUL_RAHMAN_MOSSAD_COLLECTION[sNum];
                const sUrdu = SURAH_URDU_MAP[sNum]?.urduName;
                return (
                  <option key={`mossad-opt-${sNum}`} value={sNum} className="bg-slate-900 text-white">
                    {isUrdu
                      ? `${sNum}. ${sUrdu || item.nameAr}`
                      : `${sNum}. ${item.nameEn} (${item.nameAr})`}
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                setSurahViewMode('player');
                onSelectSurah(mossadSurahId);
              }}
              className="p-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white transition-colors flex items-center gap-1 cursor-pointer"
              title={isUrdu ? 'مکمل پلیئر کھولیں' : 'Open Player'}
            >
              <ExternalLink size={15} />
            </button>
          </div>

          {/* Mossad Popular 36-Collection Quick Picks */}
          <div className="mt-3 pt-2.5 border-t border-emerald-500/20 dark:border-emerald-800/50 relative z-10">
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1.5 font-medium uppercase tracking-wider">
              {isUrdu ? 'منتخب تلاوتیں:' : 'Featured Mossad Recitations:'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MOSSAD_POPULAR_SURAHS.map((sNum) => {
                const info = ABDUL_RAHMAN_MOSSAD_COLLECTION[sNum];
                if (!info) return null;
                const isSel = mossadSurahId === sNum;
                return (
                  <button
                    key={`mossad-quick-${sNum}`}
                    type="button"
                    onClick={() => {
                      setMossadSurahId(sNum);
                      mossadAudio.playTrack(sNum);
                    }}
                    className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSel
                        ? 'bg-emerald-600 text-white shadow-xs ring-1 ring-emerald-400/50'
                        : 'liquid-glass text-slate-700 dark:text-emerald-200/90 border border-emerald-500/20 dark:border-emerald-800/40 hover:border-emerald-500'
                    }`}
                  >
                    <span>{isUrdu && SURAH_URDU_MAP[sNum] ? SURAH_URDU_MAP[sNum].urduName : info.nameEn}</span>
                    <span className="font-arabic text-xs font-normal opacity-80">{info.nameAr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
