import React, { useState, useEffect } from 'react';
import { Flag, X, ShieldAlert, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { reportDiscussion, getGuestProfile } from '../utils/guestAuth';
import { hapticNotification } from '../utils/haptics';
import { registerModal } from '../utils/modalBackHandler';
import { db } from '../utils/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useSettingsStore } from '../store';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  discussionId: string;
  authorName: string;
  onReportSuccess: () => void;
}

const REPORT_REASONS = [
  { id: 'inappropriate', label: 'Inappropriate or offensive content', labelUr: 'نامناسب یا دل آزار مواد' },
  { id: 'harassment', label: 'Harassment, hate speech, or abuse', labelUr: 'ہراسانی، نفرت انگیز یا نازیبا گفتگو' },
  { id: 'spam', label: 'Spam, advertisement, or repetitive text', labelUr: 'اسپام، اشتہارات یا غیر متعلقہ تکرار' },
  { id: 'misinformation', label: 'Misleading religious information or distortion', labelUr: 'گمراہ کن یا غلط دینی معلومات' },
  { id: 'other', label: 'Other policy violation', labelUr: 'اصولوں کی کوئی اور خلاف ورزی' },
];

export default function ReportModal({
  isOpen,
  onClose,
  discussionId,
  authorName,
  onReportSuccess,
}: ReportModalProps) {
  const { appLanguage } = useSettingsStore();
  const isUrdu = appLanguage === 'ur';
  const [selectedReason, setSelectedReason] = useState<string>('inappropriate');
  const [customText, setCustomText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      return registerModal(onClose);
    }
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const reasonText = selectedReason === 'other' && customText.trim()
      ? customText.trim()
      : REPORT_REASONS.find(r => r.id === selectedReason)?.label || selectedReason;

    reportDiscussion(discussionId, reasonText);
    
    // Save report to Firestore for developer moderation
    try {
      const guest = getGuestProfile();
      addDoc(collection(db, 'reports'), {
        discussionId,
        reason: reasonText,
        reportedBy: guest?.userId || 'guest_device',
        createdAt: serverTimestamp()
      }).catch(() => {});
    } catch (e) {}

    hapticNotification('SUCCESS');
    setSubmitted(true);

    setTimeout(() => {
      setSubmitted(false);
      onReportSuccess();
      onClose();
    }, 1800);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          key="report-modal-portal" 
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
            key="report-modal-content"
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-md liquid-glass-dock rounded-2xl shadow-2xl border border-white/60 dark:border-white/15 p-6 overflow-hidden z-10"
          >
            {submitted ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                  <CheckCircle size={28} />
                </div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                  {isUrdu ? 'رپورٹ جمع ہو گئی' : 'Reflection Reported'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs mx-auto">
                  {isUrdu
                    ? 'کمیونٹی کو محفوظ رکھنے کا شکریہ۔ یہ تبصرہ آپ کی نظر سے چھپا دیا گیا ہے اور جلد جائزہ لیا جائے گا۔'
                    : 'Thank you for keeping our community safe. This comment has been hidden from your view and submitted for moderator review within 24 hours.'}
                </p>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-white/25 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                    <ShieldAlert size={20} />
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {isUrdu ? 'تبصرے کی شکایت درج کریں' : 'Report Comment'}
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
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isUrdu
                      ? <>آپ <strong className="text-slate-700 dark:text-slate-200">{authorName}</strong> کے اس تبصرے کی شکایت کیوں کر رہے ہیں؟</>
                      : <>Why are you reporting this reflection by <strong className="text-slate-700 dark:text-slate-200">{authorName}</strong>?</>}
                  </p>

                  <div className="space-y-2">
                    {REPORT_REASONS.map((r, rIdx) => (
                      <label
                        key={`report-reason-${r.id}-${rIdx}`}
                        className={`flex items-center gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          selectedReason === r.id
                            ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 font-medium'
                            : 'border-white/40 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="report-reason"
                          value={r.id}
                          checked={selectedReason === r.id}
                          onChange={(e) => setSelectedReason(e.target.value)}
                          className="text-rose-600 focus:ring-rose-500"
                        />
                        <span>{isUrdu ? r.labelUr : r.label}</span>
                      </label>
                    ))}
                  </div>

                  {selectedReason === 'other' && (
                    <textarea
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      placeholder={isUrdu ? 'برائے مہربانی مسئلے کی وضاحت لکھیں...' : 'Please describe the issue...'}
                      className="w-full text-xs p-3 rounded-xl border border-white/50 dark:border-slate-700 bg-white/70 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-rose-500"
                      rows={2}
                      required
                    />
                  )}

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
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all shadow-xs cursor-pointer"
                    >
                      {isUrdu ? 'رپورٹ بھیجیں' : 'Submit Report'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
