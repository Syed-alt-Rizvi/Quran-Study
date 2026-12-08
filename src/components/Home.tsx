import { hapticImpact } from '../utils/haptics';
import { ImpactStyle } from '@capacitor/haptics';
import { useState, useEffect, useMemo, Suspense } from 'react';
import { fetchSurahs, SurahMeta, prefetchSurah, prefetchJuz } from '../api';
import staticSurahs from '../surahList.json';
import { 
  Search, BookOpen, Settings, ArrowRight, ChevronRight,
  MessageCircle, AlertTriangle, KeyRound, Check, X,
  LogOut, Calendar as CalendarIcon, Compass, Clock, Loader2
} from "lucide-react";
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { updateBrowserRoute } from '../utils/urlRouter';

// Code-split heavy sub-views into isolated chunks (<250kB initial bundle)
const GlobalDiscussions = lazyWithRetry(() => import("./GlobalDiscussions"), 'GlobalDiscussions');
const QiblaFinder = lazyWithRetry(() => import("./QiblaFinder"), 'QiblaFinder');
const MafatihView = lazyWithRetry(() => import("./MafatihView"), 'MafatihView');
const CalendarView = lazyWithRetry(() => import("./CalendarView"), 'CalendarView');
const AdhanMapScreen = lazyWithRetry(() => import("./AdhanMapScreen"), 'AdhanMapScreen');

// Background speculative prefetching triggers
export const prefetchMafatihView = () => import("./MafatihView").catch(() => {});
export const prefetchCalendarView = () => import("./CalendarView").catch(() => {});
export const prefetchAdhanMapScreen = () => import("./AdhanMapScreen").catch(() => {});
export const prefetchQiblaFinder = () => import("./QiblaFinder").catch(() => {});
export const prefetchGlobalDiscussions = () => import("./GlobalDiscussions").catch(() => {});

import { useSettingsStore, AppTab } from '../store';
import { t } from '../i18n';
import { PWAInstallButton } from './PWAInstallButton';
import { getArabicFontFamily } from '../utils/arabicFonts';
import { SURAH_URDU_MAP, JUZ_URDU_NAMES } from '../data/surahUrduNames';
import { normalizeSearchQuery, matchesSearch } from '../utils/arabicSearch';

const JUZ_NAMES = [
  'Alif Laam Meem', 'Sayaqool', 'Tilkal Rusul', 'Lan Tana Loo', 'Wal Mohsanat',
  'La Yuhibbullah', 'Wa Iza Samiu', 'Wa Lau Annana', 'Qalal Malao', 'Wa A\'lamu',
  'Yatazeroon', 'Wa Mamin Da\'abat', 'Wa Ma Ubrioo', 'Rubama', 'Subhanallahzi',
  'Qal Alam', 'Iqtaraba', 'Qadd Aflaha', 'Wa Qalallazina', 'A\'man Khalaqa',
  'Utlu Ma Oohi', 'Wa Manyaqnut', 'Wa Mali', 'Faman Azlam', 'Elahe Yuraddo',
  'Ha\'a Meem', 'Qala Fama Khatbukum', 'Qadd Sami Allah', 'Tabarakallazi', 'Amma Yatasa\'aloon'
];

const STATIC_JUZ_LIST = Array.from({ length: 30 }, (_, i) => ({
  number: i + 1,
  name: JUZ_NAMES[i]
}));

interface HomeProps {
  key?: string;
  onSelectSurah: (id: number, targetAyah?: number) => void;
  onSelectJuz: (id: number) => void;
  onSelectMafatihItem: (id: string) => void;
  onOpenSettings: () => void;
  onExit: () => void;
}

export default function Home({ onSelectSurah, onSelectJuz, onSelectMafatihItem, onOpenSettings, onExit }: HomeProps) {
  const [surahs, setSurahs] = useState<SurahMeta[]>(() => {
    return Array.isArray(staticSurahs) && staticSurahs.length === 114 ? (staticSurahs as SurahMeta[]) : [];
  });
  const [loading, setLoading] = useState(() => surahs.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const { 
    readProgress, lastRead, defaultAppTab, currentAppTab, 
    setCurrentAppTab, arabicFont, appLanguage 
  } = useSettingsStore();

  const isUrdu = appLanguage === 'ur';

  const activeTab = currentAppTab || defaultAppTab || 'quran';
  const setActiveTab = (tab: AppTab) => {
    setCurrentAppTab(tab);
    updateBrowserRoute({ type: 'home', tab });
  };

  // Speculative idle prefetching of heavy sub-views after initial Quran catalog renders
  useEffect(() => {
    const preloader = () => {
      prefetchMafatihView();
      setTimeout(prefetchCalendarView, 400);
      setTimeout(prefetchAdhanMapScreen, 800);
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as any).requestIdleCallback(preloader, { timeout: 2500 });
    } else {
      setTimeout(preloader, 1200);
    }
  }, []);
  const [quranMode, setQuranMode] = useState<'surah' | 'juz'>('surah');

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    if (defaultAppTab && !currentAppTab) {
      setCurrentAppTab(defaultAppTab);
    }
  }, [defaultAppTab, currentAppTab, setCurrentAppTab]);

  // Idle background prefetching for zero-latency instant opening
  useEffect(() => {
    if (lastRead?.surahId) {
      prefetchSurah(lastRead.surahId);
    }
    prefetchSurah(1); // Al-Fatiha
    prefetchSurah(36); // Yaseen
    prefetchSurah(67); // Al-Mulk
  }, [lastRead?.surahId]);

  const loadSurahs = () => {
    if (surahs.length === 0) {
      setLoading(true);
    }
    setError(null);
    fetchSurahs()
      .then(data => {
        setSurahs(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch surahs:", err);
        if (surahs.length === 0) {
          setError(
            appLanguage === 'ur'
              ? 'قرآن پاک کی سورتیں لوڈ نہیں ہو سکیں۔ براہ کرم اپنا انٹرنیٹ کنکشن چیک کریں۔'
              : 'Unable to load Quran chapters. Please check your internet connection.'
          );
        }
        setLoading(false);
      });
  };

  useEffect(() => {
    if (surahs.length < 114) {
      loadSurahs();
    }
  }, [surahs.length]);

  const qNormal = useMemo(() => normalizeSearchQuery(searchQuery), [searchQuery]);

  const filteredSurahs = useMemo(() => {
    if (!qNormal.raw) return [...surahs].sort((a, b) => a.number - b.number);

    return surahs.filter(s => {
      // 1. Direct number match (supports ASCII "112", Eastern Arabic "١١٢", Urdu "۱۱۲")
      if (qNormal.asciiDigits && s.number.toString() === qNormal.asciiDigits) {
        return true;
      }
      // 2. English name & translation
      if (matchesSearch(s.englishName, qNormal) || matchesSearch(s.englishNameTranslation, qNormal)) {
        return true;
      }
      // 3. Arabic Quranic name (diacritics-insensitive: "البقرة" matches "سُورَةُ البَقَرَةِ")
      if (matchesSearch(s.name, qNormal)) {
        return true;
      }
      // 4. Urdu name & meaning
      const urduInfo = SURAH_URDU_MAP[s.number];
      if (urduInfo) {
        if (matchesSearch(urduInfo.urduName, qNormal) || matchesSearch(urduInfo.urduMeaning, qNormal)) {
          return true;
        }
      }
      return false;
    }).sort((a, b) => a.number - b.number);
  }, [surahs, qNormal]);
  
  const filteredJuzs = useMemo(() => {
    if (!qNormal.raw) return STATIC_JUZ_LIST;
    return STATIC_JUZ_LIST.filter(j => {
      // Direct number match
      if (qNormal.asciiDigits && j.number.toString() === qNormal.asciiDigits) {
        return true;
      }
      if (matchesSearch(`juz ${j.number}`, qNormal) || matchesSearch(j.name, qNormal)) {
        return true;
      }
      const urduJuz = JUZ_URDU_NAMES[j.number];
      if (urduJuz && matchesSearch(urduJuz, qNormal)) {
        return true;
      }
      return false;
    });
  }, [qNormal]);

  return (
    <div className="min-h-screen pb-32 text-slate-900 dark:text-slate-100">
      {/* Liquid Glass Minimalist Header with Fine Gold Sheen & Balanced Centered Layout */}
      <header className="sticky top-0 z-30 liquid-glass border-b border-emerald-500/20 dark:border-emerald-400/15 app-header-safe pb-2.5 sm:pb-3 shadow-xs gpu-layer relative">
        {/* Ethereal Gold Ambient Highlight Line */}
        <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-amber-400/40 dark:via-amber-400/25 to-transparent pointer-events-none" />

        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 sm:gap-4 relative z-10 px-1 sm:px-2">
          {/* Left Balancing Space */}
          <div className="flex-1 min-w-0" />

          {/* Center: Shia Markaz Golden Calligraphy */}
          <div className="flex-shrink-0 flex items-center justify-center">
            <h1 
              dir="rtl"
              lang="ar"
              className="font-arabic font-black text-2xl sm:text-3xl leading-none select-none tracking-wide transition-colors shia-markaz-calligraphy py-0.5"
            >
              {appLanguage === 'ur' ? 'شیعہ مرکز' : 'شِيعَة مَرْكَز'}
            </h1>
          </div>

          {/* Right Action Elements: PWA Jewel + Exit App Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0 justify-end shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                onExit();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] font-bold rounded-full liquid-glass border border-slate-300/60 dark:border-white/15 text-slate-700 hover:text-emerald-700 dark:text-slate-200 dark:hover:text-amber-300 hover:border-emerald-500/40 dark:hover:border-amber-400/40 shadow-2xs transition-all active:scale-95 cursor-pointer shrink-0"
              title={isUrdu ? 'ایپ بند کریں (دعائے ختمِ قرآن)' : 'Exit App (Dua e Khatm e Quran)'}
              aria-label={isUrdu ? 'ایپ بند کریں اور دعائے ختمِ قرآن پڑھیں' : 'Exit App and Recite Dua e Khatm e Quran'}
            >
              <LogOut size={13} strokeWidth={2.2} className="shrink-0" />
              <span className="hidden sm:inline font-bold">{t('exit', appLanguage)}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="w-full max-w-4xl mx-auto px-3 sm:px-4 py-3 sm:py-4 pb-28 sm:pb-32 pb-safe overflow-x-hidden min-w-0">
        {/* Last Read Ayah Quick Resume (Clean, single-line bold pill) */}
        {lastRead && activeTab === 'quran' && typeof lastRead.surahId === 'number' && lastRead.surahId >= 1 && lastRead.surahId <= 114 && (
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="mb-3.5 px-3.5 py-2.5 rounded-2xl liquid-glass border border-emerald-500/30 dark:border-emerald-400/25 flex items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-600/15 dark:bg-emerald-400/15 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
                <BookOpen size={16} strokeWidth={2.4} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {appLanguage === 'ur' ? 'آخری مطالعہ' : 'Continue Reading'}
                </p>
                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                  {appLanguage === 'ur' && SURAH_URDU_MAP[lastRead.surahId]
                    ? `سورۃ ${SURAH_URDU_MAP[lastRead.surahId].urduName} • آیت ${lastRead.ayahNumber}`
                    : `${lastRead.surahName || ('Surah ' + lastRead.surahId)} • Ayah ${lastRead.ayahNumber}`}
                </p>
              </div>
            </div>
            <button 
              onClick={() => onSelectSurah(lastRead.surahId, lastRead.ayahNumber)}
              onMouseEnter={() => prefetchSurah(lastRead.surahId)}
              onTouchStart={() => prefetchSurah(lastRead.surahId)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-extrabold text-xs rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>{appLanguage === 'ur' ? 'پڑھیں' : 'Resume'}</span>
              <ChevronRight size={14} strokeWidth={2.6} className={isUrdu ? 'rotate-180' : ''} />
            </button>
          </div>
        )}

        {/* View Switcher Content with Smooth Modular Chunk Fallback */}
        <Suspense fallback={
          <div className="min-h-[50vh] flex flex-col items-center justify-center py-16 px-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-400/10 flex items-center justify-center mb-3 text-emerald-600 dark:text-emerald-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <p className="text-xs font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest">
              {isUrdu
                ? `${({ quran: 'قرآنِ پاک', mafatih: 'مفاتیح الجنان', adhan: 'اوقاتِ نماز', calendar: 'اسلامی تقویم', qibla: 'سمتِ قبلہ', discuss: 'تبادلۂ خیال' } as Record<string, string>)[activeTab] || ''} لوڈ ہو رہا ہے...`
                : `Loading ${activeTab.toUpperCase()}...`}
            </p>
          </div>
        }>
          {activeTab === 'mafatih' ? (
            <MafatihView onSelectItem={onSelectMafatihItem} />
          ) : activeTab === 'calendar' ? (
            <CalendarView onSelectMafatihItem={onSelectMafatihItem} onOpenSettings={onOpenSettings} />
          ) : activeTab === 'adhan' ? (
            <AdhanMapScreen onBack={() => setActiveTab('quran')} />
          ) : activeTab === 'qibla' ? (
            <QiblaFinder onBack={() => setActiveTab('quran')} />
          ) : activeTab === 'discuss' ? (
            <GlobalDiscussions />
          ) : (
            <div>
              {/* Sleek, Bold Quran Search Input */}
              <div className="relative mb-3 group" dir={isUrdu ? 'rtl' : 'ltr'}>
                <div className={`absolute inset-y-0 ${isUrdu ? 'right-0 pr-3.5' : 'left-0 pl-3.5'} flex items-center pointer-events-none text-emerald-700 dark:text-emerald-400`}>
                  <Search size={18} strokeWidth={2.4} />
                </div>
                <input
                  type="text"
                  placeholder={quranMode === 'surah' ? t('search_surah_placeholder', appLanguage) : t('search_juz_placeholder', appLanguage)}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 sm:py-3.5 rounded-2xl liquid-glass border-2 border-white/60 dark:border-white/10 hover:border-emerald-500/40 dark:hover:border-emerald-500/40 focus:border-emerald-600 dark:focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 transition-all font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-semibold shadow-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={`absolute inset-y-0 ${isUrdu ? 'left-0 pl-3.5' : 'right-0 pr-3.5'} flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer`}
                    title={isUrdu ? 'تلاش صاف کریں' : 'Clear search'}
                    aria-label={isUrdu ? 'تلاش صاف کریں' : 'Clear search'}
                  >
                    <X size={16} strokeWidth={2.4} />
                  </button>
                )}
              </div>

              {/* Bold Segmented Switch: 114 Surahs vs 30 Juz */}
              <div className="flex items-center justify-center mb-3.5">
                <div className="flex gap-1.5 p-1.5 liquid-glass rounded-2xl w-full sm:max-w-sm border-2 border-white/60 dark:border-white/10 shadow-inner">
                  <button
                    onClick={() => { hapticImpact(ImpactStyle.Light); setQuranMode('surah'); }}
                    className={`flex-1 py-2 sm:py-2.5 text-xs sm:text-sm font-black tracking-wide rounded-xl transition-all duration-200 cursor-pointer select-none ${
                      quranMode === 'surah'
                        ? 'glass-slab-tab-active font-black shadow-sm text-emerald-950 dark:text-white'
                        : 'glass-slab-tab font-extrabold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t('quran_114_surahs', appLanguage)}
                  </button>
                  <button
                    onClick={() => { hapticImpact(ImpactStyle.Light); setQuranMode('juz'); }}
                    className={`flex-1 py-2 sm:py-2.5 text-xs sm:text-sm font-black tracking-wide rounded-xl transition-all duration-200 cursor-pointer select-none ${
                      quranMode === 'juz'
                        ? 'glass-slab-tab-active font-black shadow-sm text-emerald-950 dark:text-white'
                        : 'glass-slab-tab font-extrabold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t('quran_30_juz', appLanguage)}
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="space-y-2.5">
                  {[...Array(8)].map((_, i) => (
                    <div key={`skeleton-${i}`} className="h-16 bg-slate-200/80 dark:bg-slate-800/80 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : error && surahs.length === 0 ? (
                <div dir={isUrdu ? 'rtl' : 'ltr'} className="p-8 text-center liquid-glass-card border border-white/40 dark:border-white/10 rounded-2xl shadow-xs max-w-md mx-auto my-4">
                  <AlertTriangle size={24} className="text-rose-500 mx-auto mb-2" />
                  <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm mb-1">
                    {isUrdu ? 'لوڈ کرنے میں دشواری' : 'Failed to Load'}
                  </h3>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-3">{error}</p>
                  <button
                    onClick={loadSurahs}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    {isUrdu ? 'دوبارہ کوشش کریں' : 'Retry'}
                  </button>
                </div>
              ) : quranMode === 'surah' ? (
                filteredSurahs.length === 0 ? (
                  <div dir={isUrdu ? 'rtl' : 'ltr'} className="text-center py-10 px-4 liquid-glass-card rounded-2xl border border-white/40 dark:border-white/10">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                      {isUrdu
                        ? `"${searchQuery}" کے مطابق کوئی سورۃ نہیں ملی`
                        : `No Surahs found matching "${searchQuery}"`}
                    </p>
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {t('clear', appLanguage)}
                    </button>
                  </div>
                ) : (
                  <div className="responsive-surah-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                    {filteredSurahs.map((surah, surahIdx) => {
                      const highestRead = readProgress?.[surah.number] || 0;
                      const progressPercent = Math.min(100, Math.round((highestRead / surah.numberOfAyahs) * 100));
                      
                      return (
                        <button
                          key={`surah-card-${surah.number || 's'}-${surahIdx}`}
                          onClick={() => { hapticImpact(ImpactStyle.Light); onSelectSurah(surah.number); }}
                          onMouseEnter={() => prefetchSurah(surah.number)}
                          onTouchStart={() => prefetchSurah(surah.number)}
                          className="surah-card-render w-full text-left group flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl liquid-glass-card border border-white/60 dark:border-white/10 hover:border-emerald-500/70 dark:hover:border-amber-400/50 hover:shadow-md transition-all duration-150 active:scale-[0.99] cursor-pointer"
                        >
                          {/* Top Row: Jewel Number Badge + Arabic Name */}
                          <div className="flex items-center justify-between w-full gap-2.5">
                            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white font-mono font-black text-xs sm:text-sm border-2 border-emerald-400 dark:border-emerald-300 shadow-[0_2px_8px_rgba(5,150,105,0.4)] dark:shadow-[0_0_12px_rgba(16,185,129,0.5)] group-hover:from-amber-400 group-hover:to-amber-500 group-hover:border-amber-300 group-hover:text-slate-950 flex items-center justify-center tracking-wider transition-all select-none shrink-0">
                              {String(surah.number).padStart(2, '0')}
                            </span>
                            <div className="text-right flex-1 min-w-0">
                              <span 
                                dir="rtl"
                                lang="ar"
                                className="ayah-arabic-text font-arabic font-extrabold text-xl sm:text-2xl text-slate-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-amber-300 transition-colors block leading-tight tracking-wide"
                                style={{ fontFamily: getArabicFontFamily(arabicFont) }}
                              >
                                {surah.name}
                              </span>
                            </div>
                          </div>

                          {/* Bottom Row: Bold English Title + Ayahs Count / Revelation Type */}
                          <div className="w-full mt-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-baseline justify-between gap-1.5">
                            <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate group-hover:text-emerald-700 dark:group-hover:text-amber-300 transition-colors">
                              {appLanguage === 'ur' && SURAH_URDU_MAP[surah.number]
                                ? `${SURAH_URDU_MAP[surah.number].urduName} (${SURAH_URDU_MAP[surah.number].urduMeaning})`
                                : surah.englishName}
                            </h3>
                            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                              <span>{surah.numberOfAyahs} {t('ayahs', appLanguage)}</span>
                              <span className="text-amber-500 dark:text-amber-400">·</span>
                              <span className="uppercase tracking-wider">
                                {appLanguage === 'ur'
                                  ? (SURAH_URDU_MAP[surah.number]?.typeUrdu || (surah.revelationType === 'Meccan' ? 'مکی' : 'مدنی'))
                                  : surah.revelationType}
                              </span>
                            </div>
                          </div>

                          {highestRead > 0 && (
                            <div className="w-full h-1.5 bg-slate-200/70 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
                              <div className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )
              ) : (
                filteredJuzs.length === 0 ? (
                  <div className="text-center py-10 px-4 liquid-glass-card rounded-2xl border border-white/40 dark:border-white/10">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                      {appLanguage === 'ur' ? `کوئی پارہ نہیں ملا برائے "${searchQuery}"` : `No Juz found matching "${searchQuery}"`}
                    </p>
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {t('clear', appLanguage)}
                    </button>
                  </div>
                ) : (
                  <div className="responsive-surah-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                    {filteredJuzs.map((juz, juzIdx) => (
                      <button
                        key={`juz-card-${juz.number || 'j'}-${juzIdx}`}
                        onClick={() => onSelectJuz(juz.number)}
                        onMouseEnter={() => prefetchJuz(juz.number)}
                        onTouchStart={() => prefetchJuz(juz.number)}
                        className="juz-card-render w-full text-left group flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl liquid-glass-card border border-white/60 dark:border-white/10 hover:border-emerald-500/70 dark:hover:border-amber-400/50 hover:shadow-md transition-all duration-150 active:scale-[0.99] cursor-pointer"
                      >
                        {/* Top Row: Jewel Number Badge + Arabic Name */}
                        <div className="flex items-center justify-between w-full gap-2.5">
                          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white font-mono font-black text-xs sm:text-sm border-2 border-emerald-400 dark:border-emerald-300 shadow-[0_2px_8px_rgba(5,150,105,0.4)] dark:shadow-[0_0_12px_rgba(16,185,129,0.5)] group-hover:from-amber-400 group-hover:to-amber-500 group-hover:border-amber-300 group-hover:text-slate-950 flex items-center justify-center tracking-wider transition-all select-none shrink-0">
                            {String(juz.number).padStart(2, '0')}
                          </span>
                          <span 
                            dir="rtl"
                            lang="ar"
                            className="ayah-arabic-text font-arabic font-extrabold text-xl sm:text-2xl text-slate-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-amber-300 transition-colors leading-tight"
                            style={{ fontFamily: getArabicFontFamily(arabicFont) }}
                          >
                            الجزء {juz.number}
                          </span>
                        </div>

                        {/* Bottom Row */}
                        <div className="w-full mt-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-baseline justify-between gap-1.5">
                          <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate">
                            {appLanguage === 'ur' ? (JUZ_URDU_NAMES[juz.number] || juz.name) : juz.name}
                          </h3>
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0 uppercase tracking-wider">
                            {appLanguage === 'ur' ? `پارہ ${juz.number}` : `Juz ${juz.number}`}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          )}
        </Suspense>

        {/* Standardized Global Footer */}
        <footer className="mt-12 pt-6 pb-8 border-t border-white/20 dark:border-white/10 text-center" dir={isUrdu ? 'rtl' : 'ltr'}>
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wide">
            &copy; {isUrdu ? '۲۰۲۶ شیعہ مرکز۔ جملہ حقوق محفوظ ہیں۔' : '2026 Shia Markaz. All Rights Reserved.'}
          </p>
        </footer>
      </main>

      {/* Floating Liquid Glass Dock - VisionOS Native Mobile Touch Bar */}
      <nav 
        className="fixed inset-x-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 max-w-lg w-auto sm:w-full z-40 liquid-glass-dock rounded-3xl p-1 sm:p-2 shadow-[0_20px_50px_-8px_rgba(0,0,0,0.65)] gpu-layer"
        style={{ bottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="grid grid-cols-7 gap-0.5 sm:gap-1.5 items-center">
          <button
            onClick={() => { hapticImpact(ImpactStyle.Light); setActiveTab('quran'); }}
            className={`flex flex-col items-center justify-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-2xl transition-all duration-200 min-w-0 cursor-pointer ${
              activeTab === 'quran'
                ? 'glass-slab-tab-active font-black'
                : 'glass-slab-tab text-slate-600 dark:text-slate-300 font-bold'
            }`}
          >
            <BookOpen size={17} strokeWidth={2.2} className="shrink-0" />
            <span className="text-[7.5px] xs:text-[8.5px] sm:text-[10px] font-black leading-tight truncate max-w-full text-center mt-0.5">{t('tab_quran', appLanguage)}</span>
          </button>

          <button
            onClick={() => { hapticImpact(ImpactStyle.Light); setActiveTab('mafatih'); }}
            onMouseEnter={prefetchMafatihView}
            onTouchStart={prefetchMafatihView}
            className={`flex flex-col items-center justify-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-2xl transition-all duration-200 min-w-0 cursor-pointer ${
              activeTab === 'mafatih'
                ? 'glass-slab-tab-active font-black'
                : 'glass-slab-tab text-slate-600 dark:text-slate-300 font-bold'
            }`}
          >
            <KeyRound size={17} strokeWidth={2.2} className="shrink-0" />
            <span className="text-[7.5px] xs:text-[8.5px] sm:text-[10px] font-black leading-tight truncate max-w-full text-center mt-0.5">{t('tab_mafatih', appLanguage)}</span>
          </button>

          <button
            onClick={() => { hapticImpact(ImpactStyle.Light); setActiveTab('adhan'); }}
            onMouseEnter={prefetchAdhanMapScreen}
            onTouchStart={prefetchAdhanMapScreen}
            className={`flex flex-col items-center justify-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-2xl transition-all duration-200 min-w-0 cursor-pointer ${
              activeTab === 'adhan'
                ? 'glass-slab-tab-active font-black'
                : 'glass-slab-tab text-slate-600 dark:text-slate-300 font-bold'
            }`}
          >
            <Clock size={17} strokeWidth={2.2} className="shrink-0" />
            <span className="text-[7.5px] xs:text-[8.5px] sm:text-[10px] font-black leading-tight truncate max-w-full text-center mt-0.5">{t('tab_adhan', appLanguage)}</span>
          </button>

          <button
            onClick={() => { hapticImpact(ImpactStyle.Light); setActiveTab('calendar'); }}
            onMouseEnter={prefetchCalendarView}
            onTouchStart={prefetchCalendarView}
            className={`flex flex-col items-center justify-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-2xl transition-all duration-200 min-w-0 cursor-pointer ${
              activeTab === 'calendar'
                ? 'glass-slab-tab-active font-black'
                : 'glass-slab-tab text-slate-600 dark:text-slate-300 font-bold'
            }`}
          >
            <CalendarIcon size={17} strokeWidth={2.2} className="shrink-0" />
            <span className="text-[7.5px] xs:text-[8.5px] sm:text-[10px] font-black leading-tight truncate max-w-full text-center mt-0.5">{t('tab_calendar', appLanguage)}</span>
          </button>

          <button
            onClick={() => { hapticImpact(ImpactStyle.Light); setActiveTab('qibla'); }}
            onMouseEnter={prefetchQiblaFinder}
            onTouchStart={prefetchQiblaFinder}
            className={`flex flex-col items-center justify-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-2xl transition-all duration-200 min-w-0 cursor-pointer ${
              activeTab === 'qibla'
                ? 'glass-slab-tab-active font-black'
                : 'glass-slab-tab text-slate-600 dark:text-slate-300 font-bold'
            }`}
          >
            <Compass size={17} strokeWidth={2.2} className="shrink-0" />
            <span className="text-[7.5px] xs:text-[8.5px] sm:text-[10px] font-black leading-tight truncate max-w-full text-center mt-0.5">{t('tab_qibla', appLanguage)}</span>
          </button>

          <button
            onClick={() => { hapticImpact(ImpactStyle.Light); setActiveTab('discuss'); }}
            onMouseEnter={prefetchGlobalDiscussions}
            onTouchStart={prefetchGlobalDiscussions}
            className={`flex flex-col items-center justify-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-2xl transition-all duration-200 min-w-0 cursor-pointer ${
              activeTab === 'discuss'
                ? 'glass-slab-tab-active font-black'
                : 'glass-slab-tab text-slate-600 dark:text-slate-300 font-bold'
            }`}
          >
            <MessageCircle size={17} strokeWidth={2.2} className="shrink-0" />
            <span className="text-[7.5px] xs:text-[8.5px] sm:text-[10px] font-black leading-tight truncate max-w-full text-center mt-0.5">{t('tab_discuss', appLanguage)}</span>
          </button>

          <button
            onClick={() => { hapticImpact(ImpactStyle.Light); onOpenSettings(); }}
            className="flex flex-col items-center justify-center py-1.5 sm:py-2 px-0.5 sm:px-1 rounded-2xl glass-slab-tab text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 font-bold transition-all min-w-0 cursor-pointer"
          >
            <Settings size={17} strokeWidth={2.2} className="shrink-0" />
            <span className="text-[7.5px] xs:text-[8.5px] sm:text-[10px] font-black leading-tight truncate max-w-full text-center mt-0.5">{t('tab_settings', appLanguage)}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
