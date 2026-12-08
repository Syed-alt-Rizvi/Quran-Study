import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, Bell, BellRing, BellOff, 
  Star, Moon, Info, BookOpen, KeyRound, Search, Check, X, 
  Sliders, ExternalLink, CalendarDays, ListFilter, Bookmark, Share2, HelpCircle
} from 'lucide-react';
import { useSettingsStore } from '../store';
import { hapticImpact } from '../utils/haptics';
import { ImpactStyle } from '@capacitor/haptics';
import { 
  getCalendarMonthDays, getHijriDate, getHijriMonthInfo, 
  HIJRI_MONTHS, SHIA_CALENDAR_EVENTS, getTodayEvents, getUpcomingEvents 
} from '../utils/hijriCalendar';
import { 
  requestNotificationPermission, sendTestNotification, 
  checkAndDispatchCalendarNotifications, getNotificationPermission 
} from '../utils/calendarNotifications';
import { ShiaCalendarEvent, CalendarDay } from '../types/calendar';
import { getMafatihUrduTitle } from '../utils/mafatihUrdu';
import { getMafatihEnglishTitle } from '../utils/mafatihArabic';
import { normalizeSearchQuery, matchesSearch } from '../utils/arabicSearch';

interface CalendarViewProps {
  onSelectMafatihItem?: (itemId: string) => void;
  onOpenSettings?: () => void;
}

type EventFilter = 'all' | 'eid' | 'celebration' | 'urs' | 'fasting';
type EventSortMode = 'upcoming' | 'calendar' | 'alphabetical';

interface CalendarDayCellProps {
  day: CalendarDay;
  isToday: boolean;
  isCurrentMonth: boolean;
  isUrdu: boolean;
  onSelect: (day: CalendarDay) => void;
}

const CalendarDayCell = React.memo(function CalendarDayCell({
  day,
  isToday,
  isCurrentMonth,
  isUrdu,
  onSelect
}: CalendarDayCellProps) {
  const hasEvents = day.events.length > 0;
  const hasEid = day.events.some(e => e.type === 'eid');
  const hasWiladat = day.events.some(e => e.type === 'celebration');
  const hasUrs = day.events.some(e => e.type === 'urs' || e.type === 'commemoration');
  const hasFasting = day.events.some(e => e.isFastingRecommended);

  return (
    <button
      onClick={() => onSelect(day)}
      className={`min-h-[58px] xs:min-h-[68px] sm:min-h-[86px] p-1 sm:p-2 flex flex-col justify-between ${isUrdu ? 'text-right' : 'text-left'} transition-all relative group gpu-layer border border-white/40 dark:border-white/10 ${
        isCurrentMonth
          ? 'bg-white/50 dark:bg-slate-900/60 hover:bg-emerald-500/20 dark:hover:bg-emerald-500/25 hover:border-emerald-500/60'
          : 'bg-white/15 dark:bg-slate-950/30 text-slate-400 dark:text-slate-600'
      } ${isToday ? 'ring-2 ring-inset ring-emerald-500 dark:ring-emerald-400 bg-emerald-500/25 dark:bg-emerald-950/60 shadow-sm' : ''}`}
    >
      {/* Top Bar: Gregorian Day & Today Dot */}
      <div className="flex items-center justify-between w-full">
        <span className={`text-xs sm:text-sm font-black ${
          isToday
            ? 'w-7 h-7 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-black shadow-md'
            : isCurrentMonth
            ? 'text-slate-950 dark:text-white'
            : 'text-slate-400 dark:text-slate-600'
        }`}>
          {day.gregorianDay}
        </span>

        {/* Hijri Day Indicator */}
        <span className="text-xs sm:text-sm font-arabic font-black text-amber-700 dark:text-amber-400">
          {day.hijri.day}
        </span>
      </div>

      {/* Middle: Event Indicators or Event Name Pill */}
      <div className="my-1 space-y-0.5">
        {hasEvents && (
          <div className="w-full">
            {/* Compact view on mobile: Color dots */}
            <div className="flex items-center gap-1 sm:hidden">
              {hasEid && <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-xs" />}
              {hasWiladat && <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs" />}
              {hasUrs && <span className="w-2.5 h-2.5 rounded-full bg-purple-600 shadow-xs" />}
              {hasFasting && !hasEid && <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-xs" />}
            </div>

            {/* Expanded view on tablet / desktop: Mini pills */}
            <div className="hidden sm:block space-y-0.5">
              {day.events.slice(0, 2).map((ev, evIdx) => (
                <div
                  key={`ev-pill-${ev.id}-${evIdx}`}
                  className={`text-[9.5px] font-black px-1.5 py-0.5 rounded-md truncate leading-tight shadow-2xs ${
                    ev.type === 'eid'
                      ? 'bg-amber-500 text-slate-950 border border-amber-400'
                      : ev.type === 'celebration'
                      ? 'bg-emerald-600 text-white border border-emerald-500'
                      : ev.type === 'urs' || ev.type === 'commemoration'
                      ? 'bg-purple-700 text-white border border-purple-600'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                  }`}
                >
                  {isUrdu ? (ev.arabicName || ev.name) : ev.name}
                </div>
              ))}
              {day.events.length > 2 && (
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold">
                  {isUrdu ? `+${day.events.length - 2} مزید` : `+${day.events.length - 2} more`}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom: Subtitle / Hijri month name on 1st of month */}
      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold truncate w-full">
        {day.hijri.day === 1 ? (
          <span className="font-black text-emerald-700 dark:text-emerald-300">
            1 {isUrdu ? day.hijri.monthNameUr.split(' ')[0] : day.hijri.monthNameEn.split(' ')[0]}
          </span>
        ) : null}
      </div>
    </button>
  );
});

export default function CalendarView({ onSelectMafatihItem }: CalendarViewProps) {
  const { 
    hijriOffset, setHijriOffset, 
    calendarNotificationSettings, updateCalendarNotificationSettings,
    isDarkMode, appLanguage 
  } = useSettingsStore();
  const isUrdu = appLanguage === 'ur';

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<'month' | 'list'>('month');
  const [selectedEvent, setSelectedEvent] = useState<ShiaCalendarEvent | null>(null);
  const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<EventFilter>('all');
  const [eventSortMode, setEventSortMode] = useState<EventSortMode>('upcoming');
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [isOffsetModalOpen, setIsOffsetModalOpen] = useState(false);
  const [testNotificationStatus, setTestNotificationStatus] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<string>('default');

  const handleSelectDay = React.useCallback((day: CalendarDay) => {
    hapticImpact(ImpactStyle.Light);
    setSelectedDay(day);
    if (day.events.length === 1) {
      setSelectedEvent(day.events[0]);
    }
  }, []);

  // Sync notification permissions
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPermissionState(getNotificationPermission());
    }
  }, [isNotificationDrawerOpen]);

  // Run initial background notification check
  useEffect(() => {
    if (calendarNotificationSettings.enabled) {
      checkAndDispatchCalendarNotifications(
        calendarNotificationSettings, 
        hijriOffset,
        (notifiedDate) => {
          updateCalendarNotificationSettings({ lastNotifiedDate: notifiedDate });
        }
      ).catch(() => {});
    }
  }, [calendarNotificationSettings.enabled, hijriOffset]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInGrid = useMemo(() => {
    return getCalendarMonthDays(year, month, hijriOffset);
  }, [year, month, hijriOffset]);

  const todayHijri = useMemo(() => {
    return getHijriDate(new Date(), hijriOffset);
  }, [hijriOffset]);

  const todayData = useMemo(() => {
    return getTodayEvents(hijriOffset);
  }, [hijriOffset]);

  const upcomingList = useMemo(() => {
    return getUpcomingEvents(60, hijriOffset);
  }, [hijriOffset]);

  const getEventTypeLabel = (type: string) => {
    if (!isUrdu) {
      if (type === 'urs') return 'Urs / Shahadat';
      return type;
    }
    switch (type) {
      case 'eid': return 'عید';
      case 'celebration': return 'ولادت / جشن';
      case 'urs':
      case 'commemoration': return 'عرس / شہادت';
      default: return 'اہم دن';
    }
  };

  // Compute Hijri months spanned by the current Gregorian month
  const hijriMonthSpan = useMemo(() => {
    const firstDay = daysInGrid.find(d => d.isCurrentMonth) || daysInGrid[0];
    const lastDay = [...daysInGrid].reverse().find(d => d.isCurrentMonth) || daysInGrid[daysInGrid.length - 1];
    if (!firstDay || !lastDay) return '';
    const firstMonth = isUrdu ? firstDay.hijri.monthNameUr : firstDay.hijri.monthNameEn;
    const lastMonth = isUrdu ? lastDay.hijri.monthNameUr : lastDay.hijri.monthNameEn;
    const suffix = isUrdu ? 'ہجری' : 'AH';
    if (firstDay.hijri.month === lastDay.hijri.month) {
      return `${firstMonth} ${firstDay.hijri.year} ${suffix}`;
    }
    return `${firstMonth} / ${lastMonth} ${lastDay.hijri.year} ${suffix}`;
  }, [daysInGrid, isUrdu]);

  const gregorianMonthName = useMemo(() => {
    return currentDate.toLocaleString(isUrdu ? 'ur-PK' : 'default', { month: 'long', year: 'numeric' });
  }, [currentDate, isUrdu]);

  const handlePrevMonth = () => {
    hapticImpact(ImpactStyle.Light);
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    hapticImpact(ImpactStyle.Light);
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleJumpToToday = () => {
    hapticImpact(ImpactStyle.Medium);
    const now = new Date();
    setCurrentDate(now);
    const todayCard = daysInGrid.find(d => d.isToday);
    if (todayCard && todayCard.events.length > 0) {
      setSelectedDay(todayCard);
    }
  };

  const handleTestNotification = async () => {
    hapticImpact(ImpactStyle.Medium);
    setTestNotificationStatus(isUrdu ? 'اجازت طلب کی جا رہی ہے...' : 'Requesting permission...');
    const ok = await sendTestNotification();
    if (ok) {
      setTestNotificationStatus(isUrdu ? '✅ اطلاع کامیابی سے بھیج دی گئی!' : '✅ Notification sent successfully!');
      setPermissionState(getNotificationPermission());
    } else {
      setTestNotificationStatus(isUrdu ? '❌ براؤزر میں اطلاعات کی اجازت بند ہے۔' : '❌ Permission denied or notifications disabled in browser.');
      setPermissionState(getNotificationPermission());
    }
    setTimeout(() => setTestNotificationStatus(null), 4000);
  };

  // Filtered and sorted events for list view
  const filteredEvents = useMemo(() => {
    const qNormal = normalizeSearchQuery(searchQuery);
    const list = SHIA_CALENDAR_EVENTS.filter(ev => {
      // Type filtering
      if (filterType === 'eid' && ev.type !== 'eid') return false;
      if (filterType === 'celebration' && ev.type !== 'celebration') return false;
      if (filterType === 'urs' && ev.type !== 'urs' && ev.type !== 'commemoration') return false;
      if (filterType === 'fasting' && !ev.isFastingRecommended) return false;

      // Search query
      if (qNormal.raw) {
        const monthInfo = getHijriMonthInfo(ev.hijriMonth);
        return (
          matchesSearch(ev.name, qNormal) ||
          matchesSearch(ev.arabicName, qNormal) ||
          matchesSearch(ev.shortDescription, qNormal) ||
          matchesSearch(monthInfo.nameEn, qNormal) ||
          matchesSearch(monthInfo.nameAr, qNormal)
        );
      }

      return true;
    });

    if (eventSortMode === 'alphabetical') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    if (eventSortMode === 'calendar') {
      return [...list].sort((a, b) => {
        if (a.hijriMonth !== b.hijriMonth) return a.hijriMonth - b.hijriMonth;
        return a.hijriDay - b.hijriDay;
      });
    }

    // Default 'upcoming' relative to today's Hijri date
    const curMonth = todayHijri.month;
    const curDay = todayHijri.day;
    return [...list].sort((a, b) => {
      const diffA = (a.hijriMonth - curMonth + 12) % 12 * 30 + (a.hijriDay - curDay);
      const normA = diffA < 0 ? diffA + 355 : diffA;
      const diffB = (b.hijriMonth - curMonth + 12) % 12 * 30 + (b.hijriDay - curDay);
      const normB = diffB < 0 ? diffB + 355 : diffB;
      return normA - normB;
    });
  }, [filterType, searchQuery, eventSortMode, todayHijri]);

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-4 pb-12 animate-in fade-in duration-300">
      {/* Top Banner & Hijri Masthead */}
      <section className="relative overflow-hidden rounded-3xl liquid-glass-card glass-amber-fusion text-slate-900 dark:text-white p-5 sm:p-6 shadow-xl border border-amber-400/40 dark:border-amber-500/20">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className={`flex items-center gap-2 text-amber-800 dark:text-amber-300 text-xs font-semibold ${isUrdu ? '' : 'tracking-wider uppercase'}`}>
              <Moon size={15} strokeWidth={1.6} className="text-amber-600 dark:text-amber-400" />
              <span>{isUrdu ? 'شیعہ اسلامی تقویم' : 'Shia Islamic Calendar'}</span>
              <span className="text-amber-500/60">·</span>
              <span>{todayHijri.year} {isUrdu ? 'ہجری' : 'AH'}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-arabic text-amber-900 dark:text-amber-100">
              {isUrdu
                ? `${todayHijri.day} ${todayHijri.monthNameUr} ${todayHijri.year} ہجری`
                : todayHijri.formatted}
            </h2>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-emerald-100/90 font-medium">
              {new Date().toLocaleDateString(isUrdu ? 'ur-PK' : 'default', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Moon sighting adjustment badge */}
            <button
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                setIsOffsetModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-glass active:scale-95 text-xs font-medium text-slate-800 dark:text-white transition-all border border-white/40 dark:border-white/15 shadow-2xs cursor-pointer"
              title={isUrdu ? 'مقامی رویتِ ہلال کے مطابق ہجری تاریخ ایڈجسٹ کریں' : 'Adjust Hijri Date based on local moon sighting'}
            >
              <Sliders size={13} className="text-amber-600 dark:text-amber-400" />
              <span>
                {isUrdu
                  ? `ہلال فرق: ${hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset} دن`
                  : `Moon Offset: ${hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset}d`}
              </span>
            </button>

            {/* Notification Manager Button */}
            <button
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                setIsNotificationDrawerOpen(true);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border active:scale-95 cursor-pointer ${
                calendarNotificationSettings.enabled 
                  ? 'bg-amber-600 text-white border-amber-500 font-semibold shadow-xs' 
                  : 'liquid-glass text-slate-700 dark:text-white/80 border-white/40 dark:border-white/15 hover:bg-white/20'
              }`}
              title={isUrdu ? 'شیعہ تقویم کی اطلاعات' : 'Shia Calendar Notifications'}
            >
              {calendarNotificationSettings.enabled ? (
                <>
                  <BellRing size={13} />
                  <span>{isUrdu ? 'اطلاعات فعال' : 'Alerts Active'}</span>
                </>
              ) : (
                <>
                  <BellOff size={13} />
                  <span>{isUrdu ? 'اطلاعات بند' : 'Alerts Off'}</span>
                </>
              )}
            </button>

            {/* Jump to Today Button */}
            <button
              onClick={handleJumpToToday}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
            >
              {isUrdu ? 'آج' : 'Today'}
            </button>
          </div>
        </div>

        {/* Today's Sacred Day Highlight */}
        {todayData.events.length > 0 && (
          <div className="mt-4 pt-4 border-t border-amber-400/30 dark:border-amber-500/20">
            <div className="flex items-start gap-3 liquid-glass rounded-2xl p-3.5 border border-white/40 dark:border-white/10 shadow-xs">
              <div className="p-2 rounded-xl bg-amber-500 text-slate-950 shrink-0 mt-0.5 shadow-xs">
                <Star size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className={`text-[11px] font-semibold ${isUrdu ? '' : 'uppercase tracking-wider'} text-amber-700 dark:text-amber-300`}>
                    {isUrdu ? 'آج کی مناسبت' : 'Observed Today'}
                  </span>
                  {todayData.events[0].type === 'eid' && (
                    <>
                      <span className="text-amber-500/60" aria-hidden="true">·</span>
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                        {isUrdu ? 'عید مبارک!' : 'Eid Mubarak!'}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                  {todayData.events[0].name}
                </h3>
                {todayData.events[0].arabicName && (
                  <p className="font-arabic text-amber-700 dark:text-amber-200 text-sm mt-0.5">
                    {todayData.events[0].arabicName}
                  </p>
                )}
                <p className="text-xs text-slate-600 dark:text-emerald-100/80 mt-1 line-clamp-2">
                  {todayData.events[0].shortDescription}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setSelectedEvent(todayData.events[0])}
                    className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isUrdu ? 'اعمال اور مکمل تاریخ دیکھیں' : 'View Amaal & Full History'}</span>
                    <ChevronRight size={14} className={isUrdu ? 'rotate-180' : ''} />
                  </button>
                  {todayData.events[0].recommendedDuas && todayData.events[0].recommendedDuas[0]?.mafatihId && onSelectMafatihItem && (
                    <button
                      onClick={() => onSelectMafatihItem(todayData.events[0].recommendedDuas![0].mafatihId!)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer shadow-xs"
                    >
                      <KeyRound size={12} />
                      <span>
                        {isUrdu
                          ? getMafatihUrduTitle(todayData.events[0].recommendedDuas[0].mafatihId || '', todayData.events[0].recommendedDuas[0].title)
                          : getMafatihEnglishTitle(todayData.events[0].recommendedDuas[0].mafatihId || '', todayData.events[0].recommendedDuas[0].title)}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* View Switcher, Filter & Search Controls */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 liquid-glass rounded-2xl p-3 border border-white/60 dark:border-white/10 shadow-xs">
        <div className="flex items-center gap-1.5 liquid-glass p-1.5 rounded-2xl shrink-0 border-2 border-white/60 dark:border-white/10 shadow-inner">
          <button
            onClick={() => {
              hapticImpact(ImpactStyle.Light);
              setViewMode('month');
            }}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
              viewMode === 'month'
                ? 'glass-slab-tab-active font-black shadow-sm'
                : 'glass-slab-tab font-extrabold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <CalendarDays size={15} strokeWidth={2.4} />
            <span>{isUrdu ? 'ماہانہ کلینڈر' : 'Month Grid'}</span>
          </button>

          <button
            onClick={() => {
              hapticImpact(ImpactStyle.Light);
              setViewMode('list');
            }}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
              viewMode === 'list'
                ? 'glass-slab-tab-active font-black shadow-sm'
                : 'glass-slab-tab font-extrabold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <ListFilter size={15} strokeWidth={2.4} />
            <span>{isUrdu ? 'اہم ایام و تاریخ' : 'Chronicle / Events'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1 group">
            <div className={`absolute inset-y-0 ${isUrdu ? 'right-0 pr-3.5' : 'left-0 pl-3.5'} flex items-center pointer-events-none text-emerald-700 dark:text-emerald-400`}>
              <Search size={16} strokeWidth={2.4} />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isUrdu ? 'شیعہ ایام، دعائیں اور اعمال تلاش کریں...' : 'Search Shia events, Duas, Amaal...'}
              className={`w-full ${isUrdu ? 'pr-10 pl-9' : 'pl-10 pr-9'} py-2.5 sm:py-3 rounded-2xl liquid-glass border-2 border-white/60 dark:border-white/10 hover:border-emerald-500/40 dark:hover:border-emerald-500/40 focus:border-emerald-600 dark:focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-semibold shadow-xs`}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className={`absolute inset-y-0 ${isUrdu ? 'left-0 pl-3' : 'right-0 pr-3'} flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer`}
              >
                <X size={15} strokeWidth={2.4} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* MONTH GRID VIEW */}
      {viewMode === 'month' && (
        <section className="liquid-glass-card rounded-3xl border border-white/50 dark:border-white/10 shadow-md overflow-hidden backdrop-blur-xl">
          {/* Month Header Navigation */}
          <div className="flex items-center justify-between p-4 border-b border-white/20 dark:border-white/10">
            <div className="space-y-0.5">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {gregorianMonthName}
              </h3>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {hijriMonthSpan}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handlePrevMonth}
                className="p-2 rounded-xl liquid-glass border border-white/30 dark:border-white/10 hover:border-emerald-500/40 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                title={isUrdu ? 'پچھلا مہینہ' : 'Previous Month'}
              >
                <ChevronLeft size={16} className={isUrdu ? 'rotate-180' : ''} />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-2 rounded-xl liquid-glass border border-white/30 dark:border-white/10 hover:border-emerald-500/40 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                title={isUrdu ? 'اگلا مہینہ' : 'Next Month'}
              >
                <ChevronRight size={16} className={isUrdu ? 'rotate-180' : ''} />
              </button>
            </div>
          </div>

          {/* Weekday Legend */}
          <div className={`grid grid-cols-7 text-center py-2.5 liquid-glass border-b border-white/20 dark:border-white/10 text-[11px] font-bold text-slate-500 dark:text-slate-400 ${isUrdu ? '' : 'uppercase tracking-wider'}`}>
            <span>{isUrdu ? 'اتوار' : 'Sun'}</span>
            <span>{isUrdu ? 'پیر' : 'Mon'}</span>
            <span>{isUrdu ? 'منگل' : 'Tue'}</span>
            <span>{isUrdu ? 'بدھ' : 'Wed'}</span>
            <span>{isUrdu ? 'جمعرات' : 'Thu'}</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-extrabold">{isUrdu ? 'جمعہ' : 'Fri (Jum)'}</span>
            <span>{isUrdu ? 'ہفتہ' : 'Sat'}</span>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-px bg-white/20 dark:bg-white/5 gpu-layer">
            {daysInGrid.map((day, idx) => (
              <CalendarDayCell
                key={`cal-grid-${day.gregorianYear}-${day.gregorianMonth}-${day.gregorianDay}-${idx}`}
                day={day}
                isToday={day.isToday}
                isCurrentMonth={day.isCurrentMonth}
                isUrdu={isUrdu}
                onSelect={handleSelectDay}
              />
            ))}
          </div>

          {/* Grid Footer Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 liquid-glass border-t border-white/20 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span>{isUrdu ? 'عید و عظیم دن' : 'Eid & Greater Day'}</span>
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>{isUrdu ? 'ولادت باسعادت' : 'Wiladat (Birth)'}</span>
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                <span>{isUrdu ? 'عرس و شہادت' : 'Urs & Shahadat'}</span>
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                <span>{isUrdu ? 'روزہ و اعمال' : 'Fasting & Amaal'}</span>
              </span>
            </div>
            <span className="text-slate-400">
              {isUrdu ? 'تاریخی پس منظر اور اعمال دیکھنے کے لیے کسی بھی تاریخ پر ٹیپ کریں' : 'Tap any date to inspect historical background & deeds'}
            </span>
          </div>
        </section>
      )}

      {/* LIST / CHRONICLE VIEW */}
      {viewMode === 'list' && (
        <section className="space-y-3">
          {/* Quick Filter Pills & Sort Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {[
                { id: 'all', label: isUrdu ? 'تمام ایام' : 'All Days' },
                { id: 'eid', label: isUrdu ? 'اعیاد' : 'Eids' },
                { id: 'celebration', label: isUrdu ? 'ولادات' : 'Wiladats' },
                { id: 'urs', label: isUrdu ? 'عرس و شہادت' : 'Urs & Shahadats' },
                { id: 'fasting', label: isUrdu ? 'مستحب روزے' : 'Fasting Days' }
              ].map(f => (
                <button
                  key={`filter-tab-${f.id}`}
                  onClick={() => {
                    hapticImpact(ImpactStyle.Light);
                    setFilterType(f.id as EventFilter);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    filterType === f.id
                      ? 'glass-slab-tab-active font-bold'
                      : 'glass-slab-tab text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Sort Order Selector */}
            <div className="flex items-center gap-1 liquid-glass p-1 rounded-xl shrink-0 self-start sm:self-auto border border-white/40 dark:border-white/10 shadow-inner">
              <span className="text-[10px] uppercase font-bold text-slate-400 px-1.5">
                {isUrdu ? 'ترتیب:' : 'Sort:'}
              </span>
              <button
                onClick={() => {
                  hapticImpact(ImpactStyle.Light);
                  setEventSortMode('upcoming');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  eventSortMode === 'upcoming'
                    ? 'glass-slab-tab-active font-bold'
                    : 'glass-slab-tab text-slate-500 dark:text-slate-400'
                }`}
                title={isUrdu ? 'آج سے آنے والے ایام کے مطابق ترتیب' : 'Sort chronologically starting from today'}
              >
                {isUrdu ? 'آنے والے' : 'Upcoming'}
              </button>
              <button
                onClick={() => {
                  hapticImpact(ImpactStyle.Light);
                  setEventSortMode('calendar');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  eventSortMode === 'calendar'
                    ? 'glass-slab-tab-active font-bold'
                    : 'glass-slab-tab text-slate-500 dark:text-slate-400'
                }`}
                title={isUrdu ? 'محرم سے ذی الحجہ کے مطابق ترتیب' : 'Sort by Islamic month 1 to 12'}
              >
                {isUrdu ? 'ہجری ۱-۱۲' : 'Hijri 1-12'}
              </button>
              <button
                onClick={() => {
                  hapticImpact(ImpactStyle.Light);
                  setEventSortMode('alphabetical');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  eventSortMode === 'alphabetical'
                    ? 'glass-slab-tab-active font-bold'
                    : 'glass-slab-tab text-slate-500 dark:text-slate-400'
                }`}
                title={isUrdu ? 'حروفِ تہجی کے مطابق ترتیب' : 'Sort alphabetically by event name'}
              >
                {isUrdu ? 'ا-ی' : 'A-Z'}
              </button>
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="text-center py-12 px-4 liquid-glass-card rounded-3xl border border-white/40 dark:border-white/10">
              <CalendarIcon size={32} className="mx-auto text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {isUrdu
                  ? `“${searchQuery}” سے متعلق کوئی شیعہ تقویمی دن نہیں ملا`
                  : `No Shia events found matching “${searchQuery}”`}
              </p>
              <button
                onClick={() => { setSearchQuery(''); setFilterType('all'); }}
                className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {isUrdu ? 'فلٹر صاف کریں' : 'Reset filters'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredEvents.map((ev, evIdx) => {
                const monthInfo = getHijriMonthInfo(ev.hijriMonth);
                return (
                  <div
                    key={`event-list-card-${ev.id}-${evIdx}`}
                    onClick={() => {
                      hapticImpact(ImpactStyle.Light);
                      setSelectedEvent(ev);
                    }}
                    className="p-4 rounded-3xl liquid-glass-card border border-white/50 dark:border-white/10 hover:border-emerald-500/50 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`text-[11px] font-semibold ${isUrdu ? '' : 'uppercase tracking-wider'} ${
                          ev.type === 'eid'
                            ? 'text-amber-600 dark:text-amber-400'
                            : ev.type === 'celebration'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : ev.type === 'urs' || ev.type === 'commemoration'
                            ? 'text-purple-600 dark:text-purple-400'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}>
                          {getEventTypeLabel(ev.type)}
                        </span>

                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-arabic">
                          {ev.hijriDay} {isUrdu ? monthInfo.nameUr : monthInfo.nameEn}
                        </span>
                      </div>

                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                        {ev.name}
                      </h4>

                      {ev.arabicName && (
                        <p className="font-arabic text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                          {ev.arabicName}
                        </p>
                      )}

                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                        {ev.shortDescription}
                      </p>
                    </div>

                    <div className="mt-3 pt-3 border-t border-white/25 dark:border-white/10 flex items-center justify-between text-xs">
                      {ev.isFastingRecommended ? (
                        <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 flex items-center gap-1">
                          <Star size={12} />
                          <span>{isUrdu ? 'مستحب روزہ' : 'Recommended Fast'}</span>
                        </span>
                      ) : ev.isFastingForbidden ? (
                        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          {isUrdu ? 'روزہ حرام ہے' : 'Fasting Forbidden (Haram)'}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {monthInfo.isSacred ? (isUrdu ? 'حرمت والا مہینہ' : 'Sacred Month') : ''}
                        </span>
                      )}

                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 transition-transform">
                        <span>{isUrdu ? 'تفصیلات' : 'Details'}</span>
                        <ChevronRight size={14} className={isUrdu ? 'rotate-180' : ''} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Upcoming Events */}
      <section className="liquid-glass-card rounded-3xl p-5 border border-white/50 dark:border-white/10 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-amber-500" />
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
              {isUrdu ? 'آنے والے مقدس ایام (اگلے ۶۰ دن)' : 'Upcoming Holy Days (Next 60 Days)'}
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            {isUrdu ? `${upcomingList.length} ایام` : `${upcomingList.length} events`}
          </span>
        </div>

        <div className="space-y-2">
          {upcomingList.slice(0, 5).map((item, idx) => (
            <div
              key={`upcoming-${item.event.id}-${idx}`}
              onClick={() => {
                hapticImpact(ImpactStyle.Light);
                setSelectedEvent(item.event);
              }}
              className="flex items-center justify-between p-3 rounded-2xl liquid-glass hover:bg-emerald-500/10 border border-white/40 dark:border-white/10 cursor-pointer transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-10 rounded-xl liquid-glass border border-white/40 dark:border-white/10 flex flex-col items-center justify-center shrink-0 px-1">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 leading-none truncate max-w-full">
                    {isUrdu ? item.hijri.monthNameUr.split(' ')[0] : item.hijri.monthNameEn.substring(0, 3)}
                  </span>
                  <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 leading-none mt-0.5">
                    {item.hijri.day}
                  </span>
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">
                    {item.event.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.daysUntil === 0
                      ? (isUrdu ? 'آج' : 'Today')
                      : item.daysUntil === 1
                      ? (isUrdu ? 'کل' : 'Tomorrow')
                      : (isUrdu ? `${item.daysUntil} دن بعد` : `In ${item.daysUntil} days`)} • {item.date.toLocaleDateString(isUrdu ? 'ur-PK' : 'default', { month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </div>

              <div className={`${isUrdu ? 'text-left' : 'text-right'} shrink-0`}>
                <span className={`text-[11px] font-semibold ${isUrdu ? '' : 'capitalize'} ${
                  item.event.type === 'eid'
                    ? 'text-amber-600 dark:text-amber-400'
                    : item.event.type === 'celebration'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-purple-600 dark:text-purple-400'
                }`}>
                  {getEventTypeLabel(item.event.type)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DAY INSPECTION SHEET / MODAL */}
      {selectedDay && !selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-md p-0 sm:p-4">
          <div className="liquid-glass-dock w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-white/60 dark:border-white/15 max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="p-4 border-b border-white/20 dark:border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                  {selectedDay.date.toLocaleDateString(isUrdu ? 'ur-PK' : 'default', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                </h3>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 font-arabic">
                  {isUrdu
                    ? `${selectedDay.hijri.day} ${selectedDay.hijri.monthNameUr} ${selectedDay.hijri.year} ہجری`
                    : selectedDay.hijri.formatted}
                </p>
              </div>
              <button
                onClick={() => setSelectedDay(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {selectedDay.events.length === 0 ? (
                <div className="py-8 text-center text-slate-400 space-y-2">
                  <Moon size={28} className="mx-auto text-emerald-500/50" />
                  <p className="text-sm font-medium">
                    {isUrdu ? 'اس تاریخ کو کوئی بڑا تاریخی واقعہ درج نہیں۔' : 'No major historical events recorded on this date.'}
                  </p>
                  <p className="text-xs">
                    {isUrdu ? 'پرسکون غور و فکر کریں اور تسبیحِ حضرت فاطمہ زہراؑ پڑھیں۔' : 'Enjoy peaceful reflection and recite the daily Tasbeeh of Fatima Zahra (s.a).'}
                  </p>
                </div>
              ) : (
                selectedDay.events.map((ev, evIdx) => (
                  <div
                    key={`day-ev-${ev.id}-${evIdx}`}
                    onClick={() => setSelectedEvent(ev)}
                    className="p-4 rounded-2xl liquid-glass border border-white/40 dark:border-white/10 hover:border-emerald-500/60 cursor-pointer transition-all shadow-2xs"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[10px] font-bold ${isUrdu ? '' : 'uppercase tracking-wider'} px-2 py-0.5 rounded liquid-glass border border-emerald-500/30 text-emerald-800 dark:text-emerald-300`}>
                        {getEventTypeLabel(ev.type)}
                      </span>
                      {ev.isFastingRecommended && (
                        <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">
                          {isUrdu ? 'مستحب روزہ' : 'Recommended Fast'}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                      {ev.name}
                    </h4>
                    {ev.arabicName && (
                      <p className="font-arabic text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {ev.arabicName}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {ev.shortDescription}
                    </p>
                    <div className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <span>{isUrdu ? 'پس منظر اور اعمال دیکھیں' : 'View Full Background & Amaal'}</span>
                      <ChevronRight size={14} className={isUrdu ? 'rotate-180' : ''} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* FULL EVENT DETAIL MODAL / SHEET */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-md p-0 sm:p-4">
          <div className="liquid-glass-dock w-full max-w-2xl rounded-t-3xl sm:rounded-3xl border border-white/60 dark:border-white/15 max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="relative p-5 sm:p-6 bg-gradient-to-r from-emerald-900 to-teal-950 text-white border-b border-white/10">
              <button
                onClick={() => setSelectedEvent(null)}
                className={`absolute top-4 ${isUrdu ? 'left-4' : 'right-4'} p-2 rounded-xl bg-black/30 hover:bg-black/50 text-white transition-colors cursor-pointer`}
                title={isUrdu ? 'بند کریں' : 'Close'}
              >
                <X size={18} />
              </button>

              <div className={`space-y-1 ${isUrdu ? 'pl-8' : 'pr-8'}`}>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className={`text-[11px] font-semibold ${isUrdu ? '' : 'uppercase tracking-wider'} text-amber-300`}>
                    {getEventTypeLabel(selectedEvent.type)}
                  </span>
                  <span className="text-amber-400/60" aria-hidden="true">·</span>
                  <span className="text-xs font-bold text-amber-200 font-arabic">
                    {selectedEvent.hijriDay} {isUrdu ? getHijriMonthInfo(selectedEvent.hijriMonth).nameUr : getHijriMonthInfo(selectedEvent.hijriMonth).nameEn}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  {selectedEvent.name}
                </h3>

                {selectedEvent.arabicName && (
                  <p className="font-arabic text-lg text-amber-200 font-medium">
                    {selectedEvent.arabicName}
                  </p>
                )}
              </div>
            </div>

            {/* Content Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-slate-800 dark:text-slate-200 text-sm">
              {/* Fasting Notice Banner */}
              {selectedEvent.isFastingRecommended && (
                <div className="p-3.5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 flex items-start gap-3">
                  <Star size={18} className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-sky-900 dark:text-sky-300 text-xs">
                      {isUrdu ? 'مستحب روزہ (فضیلت والا دن)' : 'Highly Recommended Fasting (Mustahab)'}
                    </h5>
                    <p className="text-xs text-sky-800/80 dark:text-sky-300/80 mt-0.5">
                      {isUrdu
                        ? 'اہلِ بیت علیہم السلام کی روایات کے مطابق اس دن کا روزہ عظیم ثواب اور مغفرت کا باعث ہے۔'
                        : 'Fasting on this day carries abundant spiritual rewards and forgiveness according to the traditions of the Ahlul Bayt (a.s).'}
                    </p>
                  </div>
                </div>
              )}

              {selectedEvent.isFastingForbidden && (
                <div className="p-3.5 rounded-2xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-3">
                  <Info size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-rose-900 dark:text-rose-300 text-xs">
                      {isUrdu ? 'اس دن روزہ رکھنا حرام ہے' : 'Fasting is Strictly Forbidden (Haram)'}
                    </h5>
                    <p className="text-xs text-rose-800/80 dark:text-rose-300/80 mt-0.5">
                      {isUrdu
                        ? 'عید کے اس دن روزہ رکھنا شرعاً ممنوع ہے۔ خوشی منائیں، صلہ رحمی اور صدقہ و خیرات کریں۔'
                        : 'It is religiously prohibited to fast on this Eid day. Celebrate with joy, family gatherings, and charity.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Comprehensive Description & History */}
              <div className="space-y-2">
                <h4 className={`font-bold text-xs ${isUrdu ? '' : 'uppercase tracking-wider'} text-slate-500 dark:text-slate-400`}>
                  {isUrdu ? 'تاریخی اہمیت اور پس منظر' : 'Historical Significance & Background'}
                </h4>
                <div className="prose dark:prose-invert text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                  {selectedEvent.description || selectedEvent.shortDescription}
                </div>
              </div>

              {/* Recommended Amaal (Deeds) */}
              {selectedEvent.recommendedAmaal && selectedEvent.recommendedAmaal.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/25 dark:border-white/10">
                  <h4 className={`font-bold text-xs ${isUrdu ? '' : 'uppercase tracking-wider'} text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5`}>
                    <BookOpen size={14} />
                    <span>{isUrdu ? 'مستحب اعمال و عبادات' : 'Recommended Amaal & Observances'}</span>
                  </h4>
                  <ul className="space-y-2">
                    {selectedEvent.recommendedAmaal.map((amaal, aIdx) => (
                      <li key={`amaal-${aIdx}`} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                        <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{amaal}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Direct Links to Mafatih Duas */}
              {selectedEvent.recommendedDuas && selectedEvent.recommendedDuas.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/25 dark:border-white/10">
                  <h4 className={`font-bold text-xs ${isUrdu ? '' : 'uppercase tracking-wider'} text-amber-700 dark:text-amber-400 flex items-center gap-1.5`}>
                    <KeyRound size={14} />
                    <span>
                      {isUrdu ? 'مفاتیح الجنان سے مستحب ادعیہ و زیارات' : 'Recommended Supplications & Ziyarats in Mafatih'}
                    </span>
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedEvent.recommendedDuas.map((dua, dIdx) => {
                      const duaTitle = isUrdu ? getMafatihUrduTitle(dua.mafatihId || '', dua.title) : getMafatihEnglishTitle(dua.mafatihId || '', dua.title);
                      return (
                        <button
                          key={`dua-btn-${dIdx}`}
                          onClick={() => {
                            if (dua.mafatihId && onSelectMafatihItem) {
                              setSelectedEvent(null);
                              onSelectMafatihItem(dua.mafatihId);
                            }
                          }}
                          className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <BookOpen size={14} />
                          <span>{isUrdu ? `${duaTitle} پڑھیں` : `Open "${dua.title}"`}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Citations & Source */}
              {selectedEvent.source && (
                <div className="pt-2 border-t border-white/25 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{isUrdu ? `حوالہ: ${selectedEvent.source}` : `Source: ${selectedEvent.source}`}</span>
                  {selectedEvent.sourceLink && (
                    <a
                      href={selectedEvent.sourceLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      <span>{isUrdu ? 'مستند حوالہ' : 'Authentic Citation'}</span>
                      <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Footer Action */}
            <div className="p-4 border-t border-white/20 dark:border-white/10 flex items-center justify-end">
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-bold cursor-pointer"
              >
                {isUrdu ? 'بند کریں' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATION PREFERENCES DRAWER */}
      {isNotificationDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="liquid-glass-dock w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-white/60 dark:border-white/15 overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="p-4 border-b border-white/20 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing size={18} className="text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                  {isUrdu ? 'تقویم کی اطلاعات و یاددہانی' : 'Calendar Notifications & Alerts'}
                </h3>
              </div>
              <button
                onClick={() => setIsNotificationDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {/* Permission Banner */}
              <div className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                permissionState === 'granted'
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 text-amber-800 dark:text-amber-300'
              }`}>
                <div>
                  <p className="font-bold text-xs">
                    {permissionState === 'granted'
                      ? (isUrdu ? 'اطلاعات کی اجازت فعال ہے' : 'Notification Permission Granted')
                      : (isUrdu ? 'اطلاعات کی اجازت درکار ہے' : 'Permission Required')}
                  </p>
                  <p className="text-[11px] opacity-80 mt-0.5">
                    {permissionState === 'granted'
                      ? (isUrdu ? 'ایپ مقدس شیعہ ایام پر خودکار یاددہانی بھیجے گی۔' : 'The app will send notifications on holy Shia days.')
                      : (isUrdu ? 'ایام و نماز کی اطلاعات پانے کے لیے اجازت دیں۔' : 'Grant browser permission to receive prayer and event alerts.')}
                  </p>
                </div>
                {permissionState !== 'granted' && (
                  <button
                    onClick={async () => {
                      hapticImpact(ImpactStyle.Light);
                      const granted = await requestNotificationPermission();
                      setPermissionState(getNotificationPermission());
                      if (granted) {
                        updateCalendarNotificationSettings({ enabled: true });
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-bold shrink-0 hover:bg-amber-700 cursor-pointer"
                  >
                    {isUrdu ? 'فعال کریں' : 'Enable'}
                  </button>
                )}
              </div>

              {/* Master Switch */}
              <div className="flex items-center justify-between p-3 rounded-2xl liquid-glass border border-white/40 dark:border-white/10">
                <div>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {isUrdu ? 'بنیادی اطلاعات' : 'Master Alerts'}
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {isUrdu ? 'ایپ بھر میں کیلنڈر کی یاددہانیاں فعال کریں' : 'Enable calendar notifications across app'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={calendarNotificationSettings.enabled}
                  onChange={(e) => updateCalendarNotificationSettings({ enabled: e.target.checked })}
                  className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                />
              </div>

              {/* Granular Categories */}
              <div className="space-y-2 pt-2 border-t border-white/25 dark:border-white/10">
                <span className={`text-[11px] font-bold ${isUrdu ? '' : 'uppercase tracking-wider'} text-slate-400`}>
                  {isUrdu ? 'مناسبتوں کے زمروں کا انتخاب' : 'Select Event Categories'}
                </span>

                {[
                  {
                    key: 'notifyOnEids',
                    label: isUrdu
                      ? 'اعیادِ مقدسہ (غدیر، فطر، اضحیٰ، مباہلہ، مبعث)'
                      : "Holy Eids (Ghadir, Fitr, Adha, Mubahala, Mab'ath)"
                  },
                  {
                    key: 'notifyOnWiladats',
                    label: isUrdu
                      ? 'ایامِ ولادت (چودہ معصومین علیہم السلام)'
                      : "Wiladats (Births of 14 Ma'soomeen)"
                  },
                  {
                    key: 'notifyOnShahadats',
                    label: isUrdu
                      ? 'شہادات و عرس (عاشورہ، اربعین، ایامِ فاطمیہ)'
                      : 'Shahadats & Urs (Ashura, Arbaeen, Ayyam-e-Fatimiyya)'
                  },
                  {
                    key: 'notifyOnFastingDays',
                    label: isUrdu
                      ? 'مستحب روزوں کے ایام (دحوالارض، رجب، شعبان)'
                      : "Recommended Fasting Days (Dahwul Ardh, Rajab, Sha'ban)"
                  },
                  {
                    key: 'notifyDayBefore',
                    label: isUrdu
                      ? 'ایک دن پہلے پیشگی اطلاع'
                      : 'Advance Alert on the Eve / Day Before'
                  }
                ].map(item => (
                  <label
                    key={`toggle-${item.key}`}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/40 dark:hover:bg-slate-800/50 cursor-pointer"
                  >
                    <span className="text-slate-700 dark:text-slate-300 font-medium pe-2">
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={(calendarNotificationSettings as any)[item.key]}
                      onChange={(e) => updateCalendarNotificationSettings({ [item.key]: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600 rounded"
                    />
                  </label>
                ))}
              </div>

              {/* Test Notification Button */}
              <div className="pt-3 border-t border-white/25 dark:border-white/10">
                <button
                  onClick={handleTestNotification}
                  className="w-full py-2.5 px-4 rounded-xl liquid-glass hover:bg-white/40 font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer border border-white/40 dark:border-white/10"
                >
                  <Bell size={14} />
                  <span>{isUrdu ? 'ابھی ٹیسٹ اطلاع بھیجیں' : 'Send Test Notification Now'}</span>
                </button>
                {testNotificationStatus && (
                  <p className="mt-2 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {testNotificationStatus}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MOON SIGHTING / HIJRI OFFSET MODAL */}
      {isOffsetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="liquid-glass-dock w-full max-w-sm rounded-3xl border border-white/60 dark:border-white/15 overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Moon size={18} className="text-amber-500" />
                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                  {isUrdu ? 'مقامی رویتِ ہلال' : 'Local Moon Sighting'}
                </h3>
              </div>
              <button
                onClick={() => setIsOffsetModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isUrdu
                ? 'قمری مہینوں کا آغاز مقامی چاند نظر آنے (رویتِ ہلال) پر منحصر ہے۔ اگر آپ کے علاقے میں مجتہدِ اعلم (مثلاً آیت اللہ سیستانی / خامنہ ای) کے دفتر کے مطابق تاریخ ایک دن آگے یا پیچھے ہو تو نیچے سے ایڈجسٹ کریں:'
                : "Islamic lunar months depend on the naked-eye sighting of the crescent moon (Ru'yat al-Hilal). If your local Shia religious authority (e.g., Ayatullah Sistani / Khamenei in your region) announced the month 1 day earlier or later, adjust the offset below:"}
            </p>

            {/* Offset Selector */}
            <div dir="ltr" className="grid grid-cols-5 gap-1.5 liquid-glass p-1.5 rounded-2xl border border-white/40 dark:border-white/10">
              {[-2, -1, 0, 1, 2].map(offset => (
                <button
                  key={`offset-${offset}`}
                  onClick={() => {
                    hapticImpact(ImpactStyle.Light);
                    setHijriOffset(offset);
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    hijriOffset === offset
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-slate-700'
                  }`}
                >
                  {offset > 0 ? `+${offset}` : offset}
                </button>
              ))}
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 text-center">
              <span className={`text-[10px] ${isUrdu ? '' : 'uppercase'} font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5`}>
                {isUrdu ? 'موجودہ ایڈجسٹ شدہ تاریخ:' : 'Current Adjusted Date:'}
              </span>
              <span className="font-bold text-sm text-slate-900 dark:text-slate-100 font-arabic">
                {isUrdu
                  ? `${todayHijri.day} ${todayHijri.monthNameUr} ${todayHijri.year} ہجری`
                  : todayHijri.formatted}
              </span>
            </div>

            <button
              onClick={() => setIsOffsetModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs cursor-pointer"
            >
              {isUrdu ? 'مکمل' : 'Done'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
