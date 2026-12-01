import staticSurahs from '../surahList.json';
import { resolveSurahSeo, resolveDuaZiyaratSeo, DUA_ZIYARAT_LIST } from './seoData';

export type AppRoute =
  | { type: 'surah'; surahId: number; targetAyah?: number; slug?: string }
  | { type: 'juz'; juzId: number }
  | { type: 'mafatih-item'; itemId: string; category?: 'duas' | 'ziyarat' | 'mafatih' }
  | { type: 'home'; tab: 'quran' | 'mafatih' | 'adhan' | 'calendar' | 'qibla' | 'discuss' }
  | { type: 'settings' };

const surahMap = new Map<number, (typeof staticSurahs)[0]>();
if (Array.isArray(staticSurahs)) {
  for (const s of staticSurahs) {
    surahMap.set(s.number, s);
  }
}

/**
 * Parse current browser URL into a structured AppRoute.
 * Supports dedicated clean paths (/quran/surah-yasin, /duas/dua-kumayl, /ziyarat/ziyarat-ashura)
 * as well as legacy /surah/:id, /mafatih/:id, language prefixes (/en/, /ur/), and #hash links.
 */
export function parseCurrentRoute(): AppRoute {
  if (typeof window === 'undefined') {
    return { type: 'home', tab: 'quran' };
  }

  let pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(window.location.search);
  const hash = window.location.hash.replace(/^#/, '').trim();

  // Strip optional language prefix (/en, /ur, /ar)
  if (pathname.startsWith('/en/') || pathname === '/en') {
    pathname = pathname.replace(/^\/en/, '') || '/';
  } else if (pathname.startsWith('/ur/') || pathname === '/ur') {
    pathname = pathname.replace(/^\/ur/, '') || '/';
  } else if (pathname.startsWith('/ar/') || pathname === '/ar') {
    pathname = pathname.replace(/^\/ar/, '') || '/';
  }

  // 1. Surah routes: /quran/surah-:slug, /quran/:id, /surah/:id
  const surahMatch =
    pathname.match(/^\/quran\/surah-([a-z0-9-]+)$/i) ||
    pathname.match(/^\/quran\/(\d+)$/i) ||
    pathname.match(/^\/surah\/(\d+)$/i);

  if (surahMatch) {
    const rawId = surahMatch[1];
    let surahId = parseInt(rawId, 10);
    const seo = isNaN(surahId) ? resolveSurahSeo(rawId) : resolveSurahSeo(surahId);

    if (seo) {
      surahId = seo.number;
    }

    const ayahParam = searchParams.get('ayah');
    const targetAyah = ayahParam ? parseInt(ayahParam, 10) : undefined;
    if (!isNaN(surahId) && surahId >= 1 && surahId <= 114) {
      return {
        type: 'surah',
        surahId,
        targetAyah: targetAyah && !isNaN(targetAyah) ? targetAyah : undefined,
        slug: seo?.slug
      };
    }
  }

  // 2. Juz route: /juz/:id
  if (pathname.startsWith('/juz/')) {
    const rawId = pathname.replace('/juz/', '');
    const juzId = parseInt(rawId, 10);
    if (!isNaN(juzId) && juzId >= 1 && juzId <= 30) {
      return { type: 'juz', juzId };
    }
  }

  // 3. Duas dedicated routes: /duas/:slug
  if (pathname.startsWith('/duas/')) {
    const rawSlug = pathname.replace('/duas/', '').trim();
    const seo = resolveDuaZiyaratSeo(rawSlug);
    const itemId = seo ? seo.mafatihId : rawSlug;
    return { type: 'mafatih-item', itemId, category: 'duas' };
  }

  // 4. Ziyarat dedicated routes: /ziyarat/:slug
  if (pathname.startsWith('/ziyarat/')) {
    const rawSlug = pathname.replace('/ziyarat/', '').trim();
    const seo = resolveDuaZiyaratSeo(rawSlug);
    const itemId = seo ? seo.mafatihId : rawSlug;
    return { type: 'mafatih-item', itemId, category: 'ziyarat' };
  }

  // 5. Mafatih routes: /mafatih/:id or /mafatih/:slug
  if (pathname.startsWith('/mafatih/')) {
    const rawId = pathname.replace('/mafatih/', '').trim();
    const seo = resolveDuaZiyaratSeo(rawId);
    const itemId = seo ? seo.mafatihId : rawId;
    return { type: 'mafatih-item', itemId, category: seo?.category || 'mafatih' };
  }

  // 6. Main Tab Routes
  if (pathname === '/mafatih') return { type: 'home', tab: 'mafatih' };
  if (pathname === '/quran') return { type: 'home', tab: 'quran' };
  if (pathname === '/adhan' || pathname === '/prayer-times') return { type: 'home', tab: 'adhan' };
  if (pathname === '/calendar' || pathname === '/events') return { type: 'home', tab: 'calendar' };
  if (pathname === '/qibla') return { type: 'home', tab: 'qibla' };
  if (pathname === '/discussions' || pathname === '/discuss') return { type: 'home', tab: 'discuss' };
  if (pathname === '/settings') return { type: 'settings' };

  // 7. Legacy hash fallback (#surah-1, #juz-1, #mafatih-ziyarat-ashura)
  if (hash) {
    if (hash.startsWith('surah-')) {
      const parts = hash.split('-');
      const sId = parseInt(parts[1], 10);
      const aIdx = hash.indexOf('-ayah-');
      const aId = aIdx !== -1 ? parseInt(hash.substring(aIdx + 6), 10) : undefined;
      if (!isNaN(sId) && sId >= 1 && sId <= 114) {
        return { type: 'surah', surahId: sId, targetAyah: aId && !isNaN(aId) ? aId : undefined };
      }
    } else if (hash.startsWith('juz-')) {
      const jId = parseInt(hash.replace('juz-', ''), 10);
      if (!isNaN(jId) && jId >= 1 && jId <= 30) {
        return { type: 'juz', juzId: jId };
      }
    } else if (hash.startsWith('mafatih-')) {
      const mId = hash.replace('mafatih-', '');
      if (mId) {
        return { type: 'mafatih-item', itemId: mId };
      }
    } else if (hash === 'settings') {
      return { type: 'settings' };
    }
  }

  return { type: 'home', tab: 'quran' };
}

/**
 * Generate metadata and clean dedicated page path based on route (Points 1, 2, 3, 4).
 */
export function getRouteMeta(route: AppRoute): { title: string; description: string; path: string } {
  switch (route.type) {
    case 'surah': {
      const seo = resolveSurahSeo(route.surahId);
      const s = surahMap.get(route.surahId);
      const name = seo ? seo.primaryTitle : s ? `${s.englishName} (${s.englishNameTranslation})` : `Surah ${route.surahId}`;
      const reciter = seo?.reciter || 'Mishary Rashid Alafasy';
      const slug = seo?.slug || `surah-${route.surahId}`;
      const ayahText = route.targetAyah ? ` - Ayah ${route.targetAyah}` : '';
      const cleanPath = route.targetAyah ? `/quran/${slug}?ayah=${route.targetAyah}` : `/quran/${slug}`;

      return {
        title: `${name}${ayahText} - Arabic Text, English & Urdu Translation, Audio MP3 | Shia Markaz`,
        description: `Read and listen to ${name} with authentic Shia Tafseer (Tafseer-e-Namoona & Al-Kauthar), word-by-word translations, and high-speed audio recitation by ${reciter}.`,
        path: cleanPath
      };
    }
    case 'juz': {
      return {
        title: `Juz ${route.juzId} - Holy Quran Recitation MP3 | Shia Markaz`,
        description: `Read and listen to Juz ${route.juzId} of the Holy Quran with verse-by-verse recitation and authentic Shia commentary.`,
        path: `/juz/${route.juzId}`
      };
    }
    case 'mafatih-item': {
      const seo = resolveDuaZiyaratSeo(route.itemId);
      const formattedTitle = seo ? seo.primaryTitle : route.itemId
        .split('-')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      const transliteration = seo && seo.transliterations[0] ? ` (${seo.transliterations[0]})` : '';
      const reciter = seo?.reciter || 'Abuzar Al-Halwachi';
      const folder = seo?.category === 'ziyarat' ? 'ziyarat' : seo?.category === 'duas' ? 'duas' : 'mafatih';
      const slug = seo?.slug || route.itemId;

      return {
        title: `${formattedTitle}${transliteration} - Arabic Text, English & Urdu Translation, Audio MP3 | Shia Markaz`,
        description: `Recite and listen to ${formattedTitle} from Mafatih al-Jinan with authentic Arabic text, Urdu and English translations, and audio recitation by ${reciter}.`,
        path: `/${folder}/${slug}`
      };
    }
    case 'home': {
      switch (route.tab) {
        case 'mafatih':
          return {
            title: `Mafatih al-Jinan - Shia Duas, Ziyarats & A'mal | Shia Markaz`,
            description: `Comprehensive digital edition of Mafatih al-Jinan by Sheikh Abbas Qummi featuring Daily Duas, Munajat, Ziyarat of Ahlulbayt (a.s), and A'mal for holy months.`,
            path: `/mafatih`
          };
        case 'adhan':
          return {
            title: `Shia Adhan & Prayer Times (Leap Year Accurate) | Shia Markaz`,
            description: `Precise Shia prayer times calculated according to the Leva Institute, Qum with GPS location tracking, monthly timetables, and automated Adhan reminders.`,
            path: `/adhan`
          };
        case 'calendar':
          return {
            title: `Shia Islamic Hijri Calendar & Ahlulbayt Events | Shia Markaz`,
            description: `Complete Shia Hijri Calendar tracking Wiladat, Shahadat, and sacred Islamic historical events with dynamic moon-sighting offset adjustments.`,
            path: `/calendar`
          };
        case 'qibla':
          return {
            title: `Qibla Finder & Kaaba Compass | Shia Markaz`,
            description: `Accurate real-time Kaaba direction and compass using device GPS and magnetic sensors.`,
            path: `/qibla`
          };
        case 'discuss':
          return {
            title: `Global Shia Community Discussions | Shia Markaz`,
            description: `Connect, ask spiritual questions, and engage in meaningful theological reflections with the global Shia community.`,
            path: `/discussions`
          };
        case 'quran':
        default:
          return {
            title: `The Holy Quran & Shia Tafseer | Shia Markaz`,
            description: `The complete Holy Quran with authentic Shia Tafseer (Tafseer-e-Namoona & Al-Kauthar), Mafatih al-Jinan, precise Shia Adhan prayer times, and Islamic calendar.`,
            path: `/`
          };
      }
    }
    case 'settings':
      return {
        title: `Settings | Shia Markaz`,
        description: `Personalize your Shia Markaz experience: font sizes, reciters, Shia prayer calculation methods, language preferences, and audio speed.`,
        path: `/settings`
      };
  }
}

/**
 * Synchronize browser URL, document.title, and meta description seamlessly.
 */
export function updateBrowserRoute(route: AppRoute, replace: boolean = false) {
  if (typeof window === 'undefined') return;

  const meta = getRouteMeta(route);

  // Update URL without reloading page
  const currentPathWithSearch = window.location.pathname + window.location.search;
  if (currentPathWithSearch !== meta.path) {
    if (replace) {
      window.history.replaceState({ route }, meta.title, meta.path);
    } else {
      window.history.pushState({ route }, meta.title, meta.path);
    }
  }

  // Update document title
  document.title = meta.title;

  // Update meta tags dynamically
  const descEl = document.querySelector('meta[name="description"]');
  if (descEl) {
    descEl.setAttribute('content', meta.description);
  }

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) {
    ogTitle.setAttribute('content', meta.title);
  }

  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) {
    ogDesc.setAttribute('content', meta.description);
  }

  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) {
    canonical.setAttribute('href', `${window.location.origin}${meta.path}`);
  }
}
