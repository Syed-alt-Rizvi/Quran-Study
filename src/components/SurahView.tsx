import { getApiUrl } from '../utils/apiBase';
import { hapticImpact, hapticSelection } from '../utils/haptics';
import { ImpactStyle } from '@capacitor/haptics';
import React, { useState, useEffect, useRef, memo } from 'react';
import { fetchSurahDetail, SurahDetail, Ayah } from '../api';
import { fetchTafseer, clearAyahTafseerCache } from '../services/tafseerScraper';
import { useSettingsStore } from '../store';
import { useAudioStore } from '../audioStore';
import Markdown from 'react-markdown';
import { ArrowLeft, Loader2, Link as LinkIcon, PlayCircle, FileText, BookOpen, ChevronDown, ChevronUp, Bookmark, BookmarkCheck, PauseCircle, MessageSquare, ZoomIn, ZoomOut, RotateCcw, AlertTriangle, Music } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import DiscussionModal from './DiscussionModal';
import { getArabicFontFamily } from '../utils/arabicFonts';
import { SURAH_URDU_MAP } from '../data/surahUrduNames';
import { DedicatedMusicPlayer } from './DedicatedMusicPlayer';

interface SurahViewProps {
  key?: string;
  surahId: number;
  targetAyah?: number;
  onBack: () => void;
}

const AyahCard = memo(function AyahCard({ ayah, surah, isLast }: { key?: string | number; ayah: Ayah; surah: SurahDetail; isLast?: boolean }) {
  const isDarkMode = useSettingsStore(s => s.isDarkMode);
  const appLanguage = useSettingsStore(s => s.appLanguage);
  const fontSize = useSettingsStore(s => s.fontSize);
  const arabicFont = useSettingsStore(s => s.arabicFont);
  const showTranslation = useSettingsStore(s => s.showTranslation);
  const translationLanguages = useSettingsStore(s => s.translationLanguages);
  const tafseerLanguages = useSettingsStore(s => s.tafseerLanguages);
  const tafseerProvider = useSettingsStore(s => s.tafseerProvider);
  const tafseerZoom = useSettingsStore(s => s.tafseerZoom);
  const setTafseerZoom = useSettingsStore(s => s.setTafseerZoom);
  const autoScrollAudio = useSettingsStore(s => s.autoScrollAudio);
  const bookmarked = useSettingsStore(s => s.bookmarks.some(b => b.surahId === surah.number && b.ayahNumber === ayah.numberInSurah));
  const isLastRead = useSettingsStore(s => s.lastRead?.surahId === surah.number && s.lastRead?.ayahNumber === ayah.numberInSurah);
  const addBookmark = useSettingsStore(s => s.addBookmark);
  const removeBookmark = useSettingsStore(s => s.removeBookmark);
  const setLastRead = useSettingsStore(s => s.setLastRead);
  const incrementAyahsRead = useSettingsStore(s => s.incrementAyahsRead);

  // High-performance granular audio selectors (prevents 280+ Ayah cards from re-rendering on audio ticks)
  const isActivePlaying = useAudioStore(s => 
    s.surahId === surah.number && s.activeAyahNumber === ayah.numberInSurah && s.activeSurahNumber === surah.number && s.isPlaying
  );
  const isAudioPlaying = useAudioStore(s => s.isPlaying);
  const pause = useAudioStore(s => s.pause);
  const setPlaylist = useAudioStore(s => s.setPlaylist);

  const [activeTab, setActiveTab] = useState<'none' | 'translation' | 'tafseer'>('none');
  const [lazyTafseer, setLazyTafseer] = useState<any>(null);
  const [lazyLoading, setLazyLoading] = useState(false);
  const pressTimer = useRef<NodeJS.Timeout | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const ayahRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (pressTimer.current) {
        clearTimeout(pressTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (autoScrollAudio && isActivePlaying && isAudioPlaying && ayahRef.current) {
      const rect = ayahRef.current.getBoundingClientRect();
      const isInView = rect.top >= 80 && rect.bottom <= (window.innerHeight - 120);
      if (!isInView) {
        ayahRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [isActivePlaying, isAudioPlaying, autoScrollAudio]);

  useEffect(() => {
    setLazyTafseer(null);
  }, [tafseerProvider]);

  useEffect(() => {
    if (activeTab === 'tafseer' && !lazyTafseer && !lazyLoading) {
      setLazyLoading(true);
      fetchTafseer(surah.number, ayah.numberInSurah, tafseerProvider)
        .then(res => setLazyTafseer(res))
        .catch(err => {
          console.error(err);
          setLazyTafseer(err?.message || "Tafseer for this Ayah could not be found or failed to load.");
        })
        .finally(() => setLazyLoading(false));
    }
  }, [activeTab, surah.number, ayah.numberInSurah, lazyTafseer, lazyLoading, tafseerProvider]);

  const handlePressStart = () => {
    pressTimer.current = setTimeout(() => {
      toggleBookmark();
    }, 600); // 600ms long press
  };

  const handlePressEnd = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const toggleBookmark = () => {
    if (bookmarked) {
      removeBookmark(surah.number, ayah.numberInSurah);
    } else {
      addBookmark({ surahId: surah.number, ayahNumber: ayah.numberInSurah });
      setShowTooltip(true);
      setTimeout(() => setShowTooltip(false), 2000);
    }
  };

  const handleMarkAsRead = () => {
    setLastRead({
      surahId: surah.number,
      ayahNumber: ayah.numberInSurah,
      type: 'text',
      surahName: surah.englishName
    });
    
    // Also track daily habit
    const today = new Date().toISOString().split('T')[0];
    incrementAyahsRead(today);
  };

  const handlePlayAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isActivePlaying && isAudioPlaying) {
      pause();
    } else {
      const index = surah.ayahs.findIndex(a => a.numberInSurah === ayah.numberInSurah);
      setPlaylist(surah.number, surah.ayahs, index !== -1 ? index : 0);
    }
  };

  return (
    <div className="flex flex-col">
      <div 
        id={`ayah-${ayah.numberInSurah}`}
        ref={ayahRef}
        className={`ayah-card-render ayah-card group relative py-4 sm:py-5 px-3.5 sm:px-6 transition-all duration-200 rounded-2xl sm:rounded-3xl liquid-glass-card border ${
          isActivePlaying
            ? 'glass-emerald-fusion border-emerald-500/80 ring-2 ring-emerald-500/30 shadow-lg'
            : isLastRead
            ? 'border-emerald-500/60 ring-1 ring-emerald-500/20 shadow-md'
            : 'border-white/60 dark:border-white/10 hover:border-emerald-400/50 shadow-xs'
        }`}
        onPointerDown={handlePressStart}
        onPointerUp={handlePressEnd}
        onPointerLeave={handlePressEnd}
        onContextMenu={(e) => {
          // Prevent context menu on long press for mobile
          if (window.matchMedia('(pointer: coarse)').matches) {
            e.preventDefault();
          }
        }}
      >
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-3">
            <span 
              className={`w-8 h-8 flex items-center justify-center rounded-xl text-xs font-black transition-all border-2 shadow-2xs ${
                isActivePlaying
                  ? 'bg-gradient-to-tr from-emerald-500 to-amber-400 text-slate-950 border-amber-300 shadow-[0_0_14px_rgba(245,158,11,0.6)]'
                  : isLastRead
                    ? 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-amber-400 shadow-[0_0_12px_rgba(16,185,129,0.5)] ring-2 ring-amber-400/30'
                    : 'bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white border-emerald-400 dark:border-emerald-300 shadow-[0_2px_8px_rgba(5,150,105,0.4)] dark:shadow-[0_0_12px_rgba(16,185,129,0.5)]'
              }`}
            >
              {ayah.numberInSurah}
            </span>
            
            <button 
              onClick={handlePlayAudio}
              className={`w-9 h-9 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full transition-colors active:scale-95 cursor-pointer ${
                isActivePlaying 
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-100/60 dark:bg-emerald-950/60' 
                  : 'text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={
                appLanguage === 'ur'
                  ? (isActivePlaying && isAudioPlaying ? 'آڈیو روکیں' : 'اس آیت سے سنیں')
                  : (isActivePlaying && isAudioPlaying ? 'Pause Audio' : 'Play from this Ayah')
              }
            >
              {isActivePlaying && isAudioPlaying ? <PauseCircle size={22} fill="currentColor" /> : <PlayCircle size={22} />}
            </button>
            {bookmarked && (
              <BookmarkCheck size={20} className="text-emerald-500" />
            )}
            {isLastRead && (
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400">
                {appLanguage === 'ur' ? 'آخری مطالعہ' : 'Last Read'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => {
                const text = `Qur'an ${surah.number}:${ayah.numberInSurah}`;
                try {
                  navigator.clipboard?.writeText?.(text)?.catch?.(() => {});
                } catch (e) {}
                const event = new CustomEvent('open-discussion', { detail: { ayah, surah } });
                window.dispatchEvent(event);
              }}
              className="w-10 h-10 min-w-[40px] min-h-[40px] sm:w-9 sm:h-9 flex items-center justify-center text-slate-400 hover:text-emerald-500 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-900/20 active:scale-95 transition-all cursor-pointer"
              title={appLanguage === 'ur' ? 'حوالہ و گفتگو' : 'Cite & Discuss'}
            >
              <MessageSquare size={18} />
            </button>
            <button 
              onClick={toggleBookmark}
              className="w-10 h-10 min-w-[40px] min-h-[40px] sm:w-9 sm:h-9 flex items-center justify-center text-slate-400 hover:text-emerald-500 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-900/20 active:scale-95 transition-all cursor-pointer"
              title={appLanguage === 'ur' ? 'محفوظ کریں' : 'Bookmark (or Long Press)'}
            >
              {bookmarked ? <BookmarkCheck size={18} className="text-emerald-500" /> : <Bookmark size={18} />}
            </button>
          </div>
        </div>
        
        <AnimatePresence>
          {showTooltip && (
            <motion.div 
              key={`tooltip-${surah.number}-${ayah.numberInSurah}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute top-0 right-1/2 translate-x-1/2 -mt-12 bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg shadow-lg z-10 font-bold"
            >
              {appLanguage === 'ur' ? 'محفوظ ہو گیا!' : 'Bookmarked!'}
            </motion.div>
          )}
        </AnimatePresence>

        <p 
          dir="rtl"
          lang="ar"
          className="ayah-arabic-text font-arabic text-right leading-[2.5] select-none mb-3 font-bold text-slate-950 dark:text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
          style={{ 
            fontSize: `${fontSize}px`, 
            fontFamily: getArabicFontFamily(arabicFont),
            unicodeBidi: 'isolate'
          }}
        >
          {ayah.text}
        </p>

        {/* Clean, high-contrast Ayah Tabs with subtle divider */}
        <div className="flex items-center justify-center gap-3 mt-4 mb-2">
          <div className="flex-1 h-px bg-white/20 dark:bg-white/10"></div>
          <div className="flex gap-1.5 p-1 rounded-xl liquid-glass border border-white/40 dark:border-white/10 shadow-inner">
            {showTranslation && (
              <button 
                onClick={() => setActiveTab(activeTab === 'translation' ? 'none' : 'translation')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'translation'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs font-black'
                    : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {appLanguage === 'ur' ? 'ترجمہ' : 'Translation'}
              </button>
            )}
            <button 
              onClick={() => setActiveTab(activeTab === 'tafseer' ? 'none' : 'tafseer')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'tafseer'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs font-black'
                  : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {appLanguage === 'ur' ? 'تفسیر' : 'Tafseer'}
            </button>
          </div>
          <div className="flex-1 h-px bg-white/20 dark:bg-white/10"></div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'translation' && (
            <motion.div
              key={`ayah-tab-trans-${ayah.numberInSurah}`}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="py-4 space-y-4">
                {translationLanguages.includes('en') && (
                  <div className="relative pt-2">
                    <span className="block text-[10px] font-bold text-emerald-600/70 dark:text-emerald-400/70 uppercase tracking-widest mb-1">
                      {appLanguage === 'ur' ? 'انگریزی' : 'English'}
                    </span>
                    <p 
                      className="leading-relaxed text-slate-700 dark:text-slate-300 font-normal"
                      style={{
                        fontSize: `${Math.max(15, Math.round(fontSize * 0.44))}px`,
                        lineHeight: 1.75
                      }}
                    >
                      {ayah.translationEn}
                    </p>
                  </div>
                )}
                {translationLanguages.includes('ur') && (
                  <div className="relative pt-2">
                    <span className="block text-[10px] font-bold text-emerald-600/70 dark:text-emerald-400/70 uppercase tracking-widest text-right mb-1">اردو</span>
                    <p 
                      className="leading-relaxed text-slate-700 dark:text-slate-300 font-arabic text-right font-normal"
                      style={{
                        fontSize: `${Math.max(18, Math.round(fontSize * 0.55))}px`,
                        lineHeight: 2.2
                      }}
                    >
                      {ayah.translationUr}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'tafseer' && (
            <motion.div
              key={`ayah-tab-tafseer-${ayah.numberInSurah}`}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="py-4">
                
                <>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <h4 className="text-[11px] font-bold text-emerald-600/80 dark:text-emerald-400/80 uppercase tracking-widest flex items-center gap-2">
                      <FileText size={13} />
                      {tafseerProvider === 'kauthar' ? 'تفسیر الکوثر — علامہ شیخ محسن علی نجفی' : 'تفسیرِ نمونہ — آیت اللہ ناصر مکارم شیرازی'}
                    </h4>

                    {/* Accessible Zoom / Readability Controls */}
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/90 rounded-lg p-0.5 border border-slate-200/60 dark:border-slate-700/60 shadow-xs">
                      <button
                        id={`surah-zoom-out-btn-${ayah.numberInSurah}`}
                        type="button"
                        title={appLanguage === 'ur' ? 'کم زوم' : 'Zoom Out'}
                        onClick={() => {
                          hapticSelection();
                          setTafseerZoom(tafseerZoom - 20);
                        }}
                        disabled={tafseerZoom <= 70}
                        className="p-1 rounded text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <ZoomOut size={13} />
                      </button>
                      <button
                        id={`surah-zoom-reset-btn-${ayah.numberInSurah}`}
                        type="button"
                        title={appLanguage === 'ur' ? 'اصل سائز' : 'Reset Zoom'}
                        onClick={() => {
                          hapticSelection();
                          setTafseerZoom(130);
                        }}
                        className="px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:text-emerald-600 transition-colors"
                      >
                        {tafseerZoom}%
                      </button>
                      <button
                        id={`surah-zoom-in-btn-${ayah.numberInSurah}`}
                        type="button"
                        title={appLanguage === 'ur' ? 'زیادہ زوم (بزرگوں اور کمزور نظر کے لیے)' : 'Zoom In'}
                        onClick={() => {
                          hapticSelection();
                          setTafseerZoom(tafseerZoom + 20);
                        }}
                        disabled={tafseerZoom >= 400}
                        className="p-1 rounded text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <ZoomIn size={13} />
                      </button>
                    </div>
                  </div>
                  <div 
                    className="prose prose-slate dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 transition-[font-size] duration-150"
                    style={{
                      fontSize: `${Math.round(16 * (tafseerZoom / 100))}px`,
                      lineHeight: 1.8
                    }}
                  >
                    {lazyLoading ? (
                      <div className="py-8 flex flex-col items-center justify-center text-center">
                        <Loader2 className="w-5 h-5 text-emerald-600 animate-spin mb-3" />
                        <p className="text-slate-400 text-xs uppercase tracking-widest">
                          {appLanguage === 'ur' ? 'تفسیر لوڈ ہو رہی ہے...' : 'Loading Tafseer Content...'}
                        </p>
                      </div>
                    ) : typeof lazyTafseer === 'string' ? (
                      <div className="py-4 text-center">
                        <p className="text-red-500 text-sm mb-3 font-urdu leading-relaxed">{lazyTafseer}</p>
                        <button
                          type="button"
                          onClick={() => {
                            clearAyahTafseerCache(surah.number, ayah.numberInSurah);
                            setLazyTafseer(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {appLanguage === 'ur' ? 'دوبارہ کوشش کریں' : 'Retry'}
                        </button>
                      </div>
                    ) : (
                      <div>
                        {tafseerLanguages.includes('en') && lazyTafseer?.en && (
                          <div className="mb-4">
                            <h5 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                              {appLanguage === 'ur' ? 'انگریزی' : 'English'}
                            </h5>
                            <Markdown>{lazyTafseer.en}</Markdown>
                          </div>
                        )}
                        {tafseerLanguages.includes('ur') && lazyTafseer?.tafseer_text ? (
                          <div 
                            className="tafseer-html-content text-slate-800 dark:text-slate-200 font-urdu leading-loose" 
                            style={{
                              fontSize: `${Math.round(18 * (tafseerZoom / 100))}px`,
                              lineHeight: 2.2
                            }}
                            dangerouslySetInnerHTML={{ __html: lazyTafseer.tafseer_text }} 
                          />
                        ) : tafseerLanguages.includes('ur') && lazyTafseer?.ur ? (
                          <div 
                            dir="rtl" 
                            className="font-arabic leading-loose text-right text-slate-800 dark:text-slate-200"
                            style={{
                              fontSize: `${Math.round(18 * (tafseerZoom / 100))}px`,
                              lineHeight: 2.2
                            }}
                          >
                            <h5 dir={appLanguage === 'ur' ? 'rtl' : 'ltr'} className={`font-semibold text-slate-800 dark:text-slate-200 mb-2 ${appLanguage === 'ur' ? 'text-right' : 'text-left'}`}>
                              {appLanguage === 'ur' ? 'اردو' : 'Urdu'}
                            </h5>
                            <Markdown>{lazyTafseer.ur}</Markdown>
                          </div>
                        ) : null}
                        {tafseerLanguages.length === 0 && (
                          <p className="text-amber-600 dark:text-amber-400 italic text-sm">
                            {appLanguage === 'ur'
                              ? 'تفسیر پڑھنے کے لیے براہِ کرم سیٹنگز میں اردو یا انگریزی زبان منتخب کریں۔'
                              : 'Please enable Urdu or English in Tafseer Settings (sidebar) to view commentary.'}
                          </p>
                        )}
                        {tafseerLanguages.length > 0 && !lazyTafseer?.en && !lazyTafseer?.ur && !lazyTafseer?.tafseer_text && (
                          <p className="text-slate-500 italic text-sm">
                            {appLanguage === 'ur'
                              ? 'منتخب تفسیر میں اس آیت کا مواد دستیاب نہیں ہے۔'
                              : 'No tafseer content available for this ayah in the selected provider.'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {!isLast && (
        <div className="w-full flex items-center justify-center py-2">
          <div className="w-24 flex items-center justify-center opacity-30">
            <div className="w-2 h-2 rounded-full bg-emerald-500/50"></div>
            <div className="w-16 h-[0.5px] bg-emerald-500/30"></div>
            <div className="w-2 h-2 rounded-full bg-emerald-500/50"></div>
          </div>
        </div>
      )}
    </div>
  );
});

export default function SurahView({ surahId, targetAyah, onBack }: SurahViewProps) {
  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { fontSize, setFontSize, arabicFont, appLanguage } = useSettingsStore();
  const { play, pause, isPlaying, surahId: audioSurahId, setPlaylist, activeAyahNumber } = useAudioStore();
  const [discussionAyah, setDiscussionAyah] = useState<{ ayah: Ayah, surah: SurahDetail } | null>(null);
  const viewMode = useAudioStore((s) => s.surahViewMode);
  const setViewMode = useAudioStore((s) => s.setSurahViewMode);
  const hasScrolledTargetRef = useRef(false);

  useEffect(() => {
    return () => {
      useAudioStore.getState().setSurahViewMode('text');
    };
  }, [surahId]);

  useEffect(() => {
    // Reset scroll lock when target ayah or surah changes
    hasScrolledTargetRef.current = false;

    // Clear any dirty hash from URL so native browser layout doesn't jump
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    
    // If opening without a specific target ayah, guarantee starting at the top
    if (!targetAyah) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [surahId, targetAyah]);

  useEffect(() => {
    const handleOpenDiscussion = (e: CustomEvent) => {
      setDiscussionAyah(e.detail);
    };
    const handleScrollToAyah = (e: CustomEvent<{ ayahNumber?: number; surahNumber?: number }>) => {
      const sNum = e.detail?.surahNumber;
      const aNum = e.detail?.ayahNumber;
      if (aNum && (!sNum || sNum === surahId)) {
        let attempts = 0;
        const tryScroll = () => {
          const el = document.getElementById(`ayah-${aNum}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('bg-emerald-50', 'dark:bg-emerald-900/20', 'ring-2', 'ring-emerald-500/50', 'transition-all', 'duration-700');
            setTimeout(() => {
              el.classList.remove('bg-emerald-50', 'dark:bg-emerald-900/20', 'ring-2', 'ring-emerald-500/50');
            }, 3000);
          } else if (attempts < 10) {
            attempts++;
            setTimeout(tryScroll, 100);
          }
        };
        tryScroll();
      }
    };

    window.addEventListener('open-discussion', handleOpenDiscussion as EventListener);
    window.addEventListener('scroll-to-ayah', handleScrollToAyah as EventListener);
    return () => {
      window.removeEventListener('open-discussion', handleOpenDiscussion as EventListener);
      window.removeEventListener('scroll-to-ayah', handleScrollToAyah as EventListener);
    };
  }, [surahId]);

  const loadSurah = () => {
    setLoading(true);
    setError(null);
    hasScrolledTargetRef.current = false;
    fetchSurahDetail(surahId)
      .then((surahData) => {
        setSurah(surahData);
        setLoading(false);
      })
      .catch((e) => {
        console.error("Failed to load Surah:", e);
        setError("Unable to load Surah verses. Please check your internet connection.");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadSurah();
  }, [surahId]);

  // One-time smooth scroll to target ayah if specifically requested
  useEffect(() => {
    if (loading || !surah || hasScrolledTargetRef.current) return;
    
    if (targetAyah) {
      let attempts = 0;
      let timeoutId: any;
      const tryScroll = () => {
        const el = document.getElementById(`ayah-${targetAyah}`);
        if (el) {
          hasScrolledTargetRef.current = true;
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('bg-emerald-50', 'dark:bg-emerald-900/20', 'ring-2', 'ring-emerald-500/50', 'transition-all', 'duration-700');
          setTimeout(() => {
            el.classList.remove('bg-emerald-50', 'dark:bg-emerald-900/20', 'ring-2', 'ring-emerald-500/50');
          }, 3000);
        } else if (attempts < 10) {
          attempts++;
          timeoutId = setTimeout(tryScroll, 100);
        }
      };
      timeoutId = setTimeout(tryScroll, 80);
      return () => clearTimeout(timeoutId);
    }
  }, [loading, surah, targetAyah]);

  const isThisSurahPlaying = audioSurahId === surah?.number && isPlaying;

  const handlePlaySurah = () => {
    if (isThisSurahPlaying) {
      pause();
    } else if (surah) {
      setPlaylist(surah.number, surah.ayahs, 0);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
      </div>
    );
  }

  if (error || !surah) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        <header className="sticky top-0 z-30 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md border-b-[0.5px] border-slate-200 dark:border-slate-800 app-header-safe pb-3.5">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <button 
              onClick={() => { hapticImpact(ImpactStyle.Light); onBack(); }}
              className="p-2 -ml-2 text-slate-600 hover:text-emerald-600 dark:text-slate-400 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {appLanguage === 'ur' ? `سورۃ ${SURAH_URDU_MAP[surahId]?.urduName || surahId}` : `Surah ${surahId}`}
            </span>
            <div className="w-8" />
          </div>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
            <AlertTriangle size={32} />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
            {appLanguage === 'ur' ? 'سورہ لوڈ نہیں ہو سکی' : 'Could Not Load Surah'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
            {error || (appLanguage === 'ur' ? 'قرآنی آیات حاصل کرنے میں غیر متوقع خرابی پیش آگئی۔' : 'An unexpected error occurred while fetching the Quran verses.')}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => onBack()}
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              {appLanguage === 'ur' ? 'واپس جائیں' : 'Go Back'}
            </button>
            <button
              onClick={loadSurah}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-md transition-colors"
            >
              {appLanguage === 'ur' ? 'دوبارہ کوشش کریں' : 'Retry'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isAudioActive = (isPlaying || isThisSurahPlaying) && audioSurahId === surah.number;

  return (
    <div className={`min-h-screen ${viewMode === 'player' ? 'pb-8' : isAudioActive ? 'pb-36 sm:pb-32' : 'pb-16'} pb-safe text-slate-900 dark:text-slate-100`}>
      <header className="sticky top-0 z-30 liquid-glass border-b border-white/30 dark:border-white/10 app-header-safe pb-2.5 shadow-xs gpu-layer">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between gap-2.5 sm:gap-4">
            {/* Left: Back Button + Surah Title */}
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <button 
                onClick={() => { hapticImpact(ImpactStyle.Light); onBack(); }}
                className="p-2 -ms-1 sm:-ms-2 text-slate-700 dark:text-slate-300 hover:text-emerald-600 rounded-xl hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors cursor-pointer shrink-0"
                title={appLanguage === 'ur' ? 'سورتوں کی فہرست پر واپس جائیں' : 'Return to Quran List'}
                aria-label={appLanguage === 'ur' ? 'واپس' : 'Back'}
              >
                <ArrowLeft size={20} className={appLanguage === 'ur' ? 'rotate-180' : ''} />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="font-black text-base sm:text-lg text-slate-950 dark:text-white leading-snug truncate">
                  {appLanguage === 'ur' && SURAH_URDU_MAP[surah.number]
                    ? `${SURAH_URDU_MAP[surah.number].urduName} (${SURAH_URDU_MAP[surah.number].urduMeaning})`
                    : surah.englishName}
                </h1>
                <p className="text-[11px] sm:text-xs text-emerald-700 dark:text-emerald-400 font-arabic font-bold leading-tight truncate mt-0.5">
                  {surah.name} • {surah.numberOfAyahs} {appLanguage === 'ur' ? 'آیات' : 'Ayahs'}
                </p>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* View Switcher: Inline on sm+ screens */}
              <div className="hidden sm:flex items-center gap-1 p-0.5 liquid-glass rounded-full border border-white/40 dark:border-white/10 shadow-2xs">
                <button
                  type="button"
                  onClick={() => { hapticImpact(ImpactStyle.Light); setViewMode('text'); }}
                  className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    viewMode === 'text'
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {appLanguage === 'ur' ? 'آیات' : 'Ayahs'}
                </button>
                <button
                  type="button"
                  onClick={() => { hapticImpact(ImpactStyle.Light); setViewMode('player'); }}
                  className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    viewMode === 'player'
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isThisSurahPlaying ? (
                    <span className="flex items-end gap-0.5 h-3 w-3 shrink-0" aria-hidden="true">
                      <span className="w-0.5 bg-current rounded-full h-full animate-[pulse_0.8s_ease-in-out_infinite]" />
                      <span className="w-0.5 bg-current rounded-full h-2/3 animate-[pulse_0.5s_ease-in-out_infinite]" />
                      <span className="w-0.5 bg-current rounded-full h-4/5 animate-[pulse_0.9s_ease-in-out_infinite]" />
                    </span>
                  ) : (
                    <Music size={13} className="shrink-0" />
                  )}
                  <span>{appLanguage === 'ur' ? 'پلیئر' : 'Player'}</span>
                </button>
              </div>

              {/* Quick Arabic Font Size Adjuster (sm+) */}
              <div className="hidden sm:flex items-center liquid-glass rounded-full p-0.5 border border-white/40 dark:border-white/10 shadow-2xs">
                <button
                  type="button"
                  onClick={() => {
                    hapticImpact(ImpactStyle.Light);
                    setFontSize(Math.max(fontSize - 3, 28));
                  }}
                  disabled={fontSize <= 28}
                  title={appLanguage === 'ur' ? 'عربی متن کا سائز کم کریں' : 'Decrease Verse Text Size'}
                  className="px-2 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 disabled:opacity-30 cursor-pointer"
                >
                  A-
                </button>
                <span className="text-[11px] font-mono font-bold px-1 text-slate-700 dark:text-slate-300 select-none">
                  {fontSize}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    hapticImpact(ImpactStyle.Light);
                    setFontSize(Math.min(fontSize + 3, 96));
                  }}
                  disabled={fontSize >= 96}
                  title={appLanguage === 'ur' ? 'عربی متن کا سائز بڑھائیں' : 'Increase Verse Text Size'}
                  className="px-2 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 disabled:opacity-30 cursor-pointer"
                >
                  A+
                </button>
              </div>

              {/* Primary Play Button */}
              <button 
                onClick={() => { hapticImpact(ImpactStyle.Heavy); handlePlaySurah(); }}
                className={`p-1.5 sm:p-2 rounded-xl transition-colors flex items-center gap-1.5 text-xs sm:text-sm font-medium pe-3 cursor-pointer shrink-0 ${
                  isThisSurahPlaying 
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' 
                    : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                }`}
              >
                {isThisSurahPlaying ? (
                  <>
                    <PauseCircle size={18} fill="currentColor" />
                    <span className="hidden sm:inline">{appLanguage === 'ur' ? 'روکیں' : 'Pause'}</span>
                  </>
                ) : (
                  <>
                    <PlayCircle size={18} fill="currentColor" className="ms-0.5" />
                    <span className="hidden sm:inline">{appLanguage === 'ur' ? 'سنیں' : 'Play'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mobile View Switcher Sub-Bar (sm:hidden): Guaranteed 0% overlap */}
          <div className="flex sm:hidden items-center justify-center pt-2 mt-2 border-t border-white/20 dark:border-white/5">
            <div className="flex items-center p-0.5 liquid-glass rounded-full border border-white/40 dark:border-white/10 shadow-2xs w-full max-w-[280px]">
              <button
                type="button"
                onClick={() => { hapticImpact(ImpactStyle.Light); setViewMode('text'); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold rounded-full text-center transition-all cursor-pointer ${
                  viewMode === 'text'
                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BookOpen size={13} />
                <span>{appLanguage === 'ur' ? 'آیات' : 'Ayahs'}</span>
              </button>
              <button
                type="button"
                onClick={() => { hapticImpact(ImpactStyle.Light); setViewMode('player'); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold rounded-full text-center transition-all cursor-pointer ${
                  viewMode === 'player'
                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isThisSurahPlaying ? (
                  <span className="flex items-end gap-0.5 h-3 w-3 shrink-0" aria-hidden="true">
                    <span className="w-0.5 bg-current rounded-full h-full animate-[pulse_0.8s_ease-in-out_infinite]" />
                    <span className="w-0.5 bg-current rounded-full h-2/3 animate-[pulse_0.5s_ease-in-out_infinite]" />
                    <span className="w-0.5 bg-current rounded-full h-4/5 animate-[pulse_0.9s_ease-in-out_infinite]" />
                  </span>
                ) : (
                  <Music size={13} className="shrink-0" />
                )}
                <span>{appLanguage === 'ur' ? 'پلیئر' : 'Player'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container with 2-Column Side-by-Side Player Layout on Desktop */}
      <main className="w-full max-w-7xl mx-auto px-2.5 sm:px-4 py-3 sm:py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Column: Quran Ayah Text Cards */}
          <div className={`flex-1 min-w-0 w-full ${viewMode === 'player' ? 'hidden lg:block' : 'block'}`}>
            {surah.number !== 1 && surah.number !== 9 && (
              <div className="text-center mb-4 sm:mb-6 py-4 sm:py-6 px-4 liquid-glass-card glass-emerald-fusion border border-emerald-400/50 dark:border-emerald-500/30 rounded-2xl sm:rounded-3xl shadow-sm">
                <h2 
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-emerald-950 dark:text-emerald-100 font-bold leading-[2.2] drop-shadow-[0_1px_1px_rgba(0,0,0,0.08)]" 
                  style={{ 
                    fontSize: `${Math.max(Math.round(fontSize * 1.1), 32)}px`,
                    fontFamily: getArabicFontFamily(arabicFont)
                  }}
                >
                  بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                </h2>
              </div>
            )}

            <div className="flex flex-col space-y-3 sm:space-y-4">
              {surah.ayahs.map((ayah, index) => {
                const isLast = index === surah.ayahs.length - 1;
                return (
                  <AyahCard 
                    key={`ayah-s${surah.number}-a${ayah.numberInSurah}-${index}`} 
                    ayah={ayah} 
                    surah={surah} 
                    isLast={isLast}
                  />
                );
              })}
            </div>
          </div>

          {/* Right Column: Dedicated Music Player (Beside text on desktop, or full screen when viewMode === 'player') */}
          <div className={`w-full lg:w-80 xl:w-96 shrink-0 lg:sticky lg:top-20 ${viewMode === 'player' ? 'block' : 'hidden lg:block'}`}>
            <DedicatedMusicPlayer
              mode="quran"
              surahNumber={surah.number}
              surahNameArabic={surah.name}
              surahNameEnglish={surah.englishName}
              revelationType={surah.revelationType}
              ayahCount={surah.numberOfAyahs}
              ayahs={surah.ayahs}
              variant={viewMode === 'player' ? 'full' : 'sidebar'}
              onScrollToActiveAyah={() => {
                setViewMode('text');
                const aNum = (audioSurahId === surah.number && activeAyahNumber) ? activeAyahNumber : 1;
                const el = document.getElementById(`ayah-${aNum}`);
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              onSwitchToTextView={() => setViewMode('text')}
            />
          </div>
        </div>

        {/* Citation Box at the bottom */}
        <div className={`mt-16 bg-emerald-50 dark:bg-emerald-900/20 border-[0.5px] border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-6 ${viewMode === 'player' ? 'hidden lg:block' : 'block'}`}>
          <h3 className="font-semibold text-emerald-800 dark:text-emerald-400 mb-2 flex items-center gap-2">
            <LinkIcon size={18} />
            Supporting Documents & Citations
          </h3>
          <div className="space-y-3">
            <a 
              href={`https://www.tafseerenamoona.net/surahs/${surah.number}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl hover:shadow-md transition-shadow group border-[0.5px] border-transparent hover:border-emerald-200 dark:hover:border-emerald-800"
            >
              <FileText className="text-emerald-500 mt-0.5 shrink-0" size={18} />
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  Tafseer-e-Namoona (Official Reference)
                </p>
                <p className="text-sm text-slate-500 mt-1 line-clamp-1">
                  Complete extensive commentary for {surah.englishName}
                </p>
              </div>
            </a>
            <a 
              href="https://quran.com/en"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl hover:shadow-md transition-shadow group border-[0.5px] border-transparent hover:border-emerald-200 dark:hover:border-emerald-800"
            >
              <FileText className="text-emerald-500 mt-0.5 shrink-0" size={18} />
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  Quran.com Audio & Text Resources
                </p>
                <p className="text-sm text-slate-500 mt-1 line-clamp-1">
                  Verified text and recitations used in this compilation.
                </p>
              </div>
            </a>
          </div>
        </div>

        {/* Standardized Global Footer */}
        <footer className={`mt-12 pt-6 pb-8 border-t border-slate-200/80 dark:border-slate-800/80 text-center ${viewMode === 'player' ? 'hidden lg:block' : 'block'}`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            &copy; 2026 Shia Markaz. All Rights Reserved.
          </p>
        </footer>
      </main>
      
      {discussionAyah && (
        <DiscussionModal
          isOpen={true}
          onClose={() => setDiscussionAyah(null)}
          ayah={discussionAyah.ayah}
          surah={discussionAyah.surah}
        />
      )}
    </div>
  );
}
