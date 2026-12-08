import React, { useState, useEffect } from 'react';
import { User, X, Check, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { saveGuestProfile, acceptGuidelines, GuestProfile } from '../utils/guestAuth';
import { hapticNotification } from '../utils/haptics';
import { registerModal } from '../utils/modalBackHandler';
import { useSettingsStore } from '../store';

interface SignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (profile: GuestProfile) => void;
}

export default function SignInModal({ isOpen, onClose, onSuccess }: SignInModalProps) {
  const { appLanguage } = useSettingsStore();
  const isUrdu = appLanguage === 'ur';
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      return registerModal(onClose);
    }
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(isUrdu ? 'برائے مہربانی اپنا نام درج کریں' : 'Please enter a display name');
      return;
    }
    if (!agreed) {
      setError(isUrdu ? 'پوسٹ کرنے کے لیے اصولوں سے اتفاق ضروری ہے' : 'You must agree to the Community Guidelines to post');
      return;
    }

    const profile = saveGuestProfile(name.trim());
    acceptGuidelines();
    hapticNotification('SUCCESS');
    onSuccess(profile);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          key="signin-modal-portal" 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div
            className="absolute inset-0"
            onClick={onClose}
          />
          <motion.div
            key="signin-modal-content"
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-md liquid-glass-dock rounded-2xl shadow-2xl border border-white/60 dark:border-white/15 p-6 z-10"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/25 dark:border-slate-800">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <User size={20} />
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {isUrdu ? 'تدبرِ قرآن میں شامل ہوں' : 'Join Quran Reflections'}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isUrdu ? 'اپنا نام منتخب کریں' : 'Choose a Display Name'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={isUrdu ? 'مثلاً علی رضا، فاطمہ...' : 'e.g. Student of Quran, Ali, Fatima'}
                  maxLength={30}
                  className="w-full text-xs p-3 rounded-xl border border-white/50 dark:border-slate-700 bg-white/70 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-emerald-500"
                  autoFocus
                />
                {error && <p className="text-[11px] text-rose-500 mt-1">{error}</p>}
              </div>

              {/* Community Guidelines Agreement */}
              <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck size={16} />
                  <span>{isUrdu ? 'کمیونٹی کے اصول و ضوابط' : 'Community Guidelines & Safety'}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isUrdu
                    ? 'تمام تبصرے باادب اور علمی ہونے چاہئیں۔ نازیبا الفاظ، ہراسانی، منافرت یا فرقہ وارانہ مواد سختی سے ممنوع ہے اور فوری ہٹا دیا جائے گا۔'
                    : 'Reflections must remain respectful and scholarly. Obscene language, harassment, hate speech, sectarian slander, or commercial spam is strictly prohibited and subject to immediate removal and author bans.'}
                </p>
                <label className="flex items-start gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 rounded-sm text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                    {isUrdu ? 'میں کمیونٹی کے اصولوں اور شرائط سے اتفاق کرتا/کرتی ہوں' : 'I agree to the Community Guidelines & Terms of Service'}
                  </span>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-white/40 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {isUrdu ? 'منسوخ' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!agreed}
                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-all shadow-xs cursor-pointer ${
                    agreed
                      ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-95'
                      : 'bg-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isUrdu ? 'توثیق کریں اور شامل ہوں' : 'Confirm & Join'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
