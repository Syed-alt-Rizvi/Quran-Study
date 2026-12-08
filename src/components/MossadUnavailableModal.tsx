import React, { useState } from 'react';
import { Check, X, Music, ChevronRight } from 'lucide-react';
import { ABDUL_RAHMAN_MOSSAD_COLLECTION, MOSSAD_AVAILABLE_SURAHS } from '../data/abdulRahmanMossadAudio';
import { hapticImpact, ImpactStyle, hapticSelection } from '../utils/haptics';
import { useSettingsStore } from '../store';
import staticSurahs from '../surahList.json';

interface MossadUnavailableModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetSurahNumber: number;
  targetSurahName?: string;
  onSwitchToAlafasy: () => void;
  onSelectMossadSurah: (surahNumber: number) => void;
}

export function MossadUnavailableModal({
  isOpen,
  onClose,
  targetSurahNumber,
  targetSurahName,
  onSwitchToAlafasy,
  onSelectMossadSurah,
}: MossadUnavailableModalProps) {
  const [showCatalog, setShowCatalog] = useState(false);
  const appLanguage = useSettingsStore((s) => s.appLanguage);
  const isUrdu = appLanguage === 'ur';

  if (!isOpen) return null;

  const surahList = Array.isArray(staticSurahs) ? staticSurahs : [];
  const currentSurahMeta = surahList.find((s: any) => s.number === targetSurahNumber);
  const displayName = targetSurahName || currentSurahMeta?.englishName || `Surah ${targetSurahNumber}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        className="w-full max-w-sm rounded-2xl liquid-glass border border-emerald-500/30 dark:border-emerald-400/25 p-5 shadow-2xl relative text-slate-900 dark:text-slate-100 animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => {
            hapticSelection();
            onClose();
          }}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X size={16} />
        </button>

        {!showCatalog ? (
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                {isUrdu ? '36 سورتیں دستیاب ہیں' : '36 Surahs in Library'}
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {isUrdu ? `سورۃ ${displayName} دستیاب نہیں` : `${displayName} Not Available`}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-normal">
                {isUrdu
                  ? 'شیخ عبد الرحمن مسعد نے یہ سورہ ریکارڈ نہیں کی۔ مشاری العفاسی کی تلاوت سنیں؟'
                  : 'Abdul Rahman Mossad recorded 36 Surahs. Play with Sheikh Mishary Alafasy instead?'}
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  hapticImpact(ImpactStyle.Light);
                  onSwitchToAlafasy();
                  onClose();
                }}
                className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Check size={15} />
                <span>{isUrdu ? 'مشاری العفاسی کے ساتھ سنیں' : 'Play with Mishary Alafasy'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  hapticSelection();
                  setShowCatalog(true);
                }}
                className="w-full py-2.5 px-3.5 rounded-xl liquid-glass border border-emerald-500/30 hover:border-emerald-500/60 text-slate-800 dark:text-slate-200 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Music size={14} className="text-emerald-600 dark:text-emerald-400" />
                  <span>{isUrdu ? 'عبد الرحمن مسعد کی 36 سورتیں' : "Browse Mossad's 36 Surahs"}</span>
                </div>
                <ChevronRight size={14} className="text-slate-400" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                hapticSelection();
                onClose();
              }}
              className="w-full text-center text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium transition-colors cursor-pointer pt-1"
            >
              {isUrdu ? 'منسوخ کریں' : 'Cancel'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-white/20 dark:border-white/10">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {isUrdu ? 'دستیاب سورتیں (36)' : 'Mossad Library (36 Surahs)'}
              </span>
              <button
                type="button"
                onClick={() => setShowCatalog(false)}
                className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
              >
                {isUrdu ? 'واپس' : 'Back'}
              </button>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
              {MOSSAD_AVAILABLE_SURAHS.map((sNum) => {
                const info = ABDUL_RAHMAN_MOSSAD_COLLECTION[sNum];
                const meta = surahList.find((s: any) => s.number === sNum);
                const title = info?.nameEn || meta?.englishName || `Surah ${sNum}`;
                const arName = info?.nameAr || meta?.name || '';

                return (
                  <button
                    key={`mossad-chip-${sNum}`}
                    type="button"
                    onClick={() => {
                      hapticImpact(ImpactStyle.Light);
                      onSelectMossadSurah(sNum);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-xl liquid-glass border border-white/30 dark:border-white/10 hover:border-emerald-500 text-left transition-colors cursor-pointer text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                        {sNum}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {title}
                      </span>
                    </div>
                    <span className="font-arabic text-xs text-emerald-700 dark:text-emerald-400">
                      {arName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
