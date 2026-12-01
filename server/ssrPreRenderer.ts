import fs from "fs";
import path from "path";
import { DUA_ZIYARAT_LIST, POPULAR_SURAHS_SEO, resolveSurahSeo, resolveDuaZiyaratSeo } from "../src/utils/seoData.ts";
import { loadMafatihIndex, getOrFetchMafatihItem } from "./mafatihService.ts";

// In-memory cache for Quran translations & Surah metadata
let cachedEnglishQuran: Record<string, string[]> = {};
let cachedUrduQuran: Record<string, string[]> = {};
let cachedSurahsList: any[] = [];

try {
  const enPath = path.join(process.cwd(), "public", "quran_english_translation.json");
  if (fs.existsSync(enPath)) {
    cachedEnglishQuran = JSON.parse(fs.readFileSync(enPath, "utf8"));
  }
} catch (e) {
  console.warn("[SSR] Could not load English Quran translations:", e);
}

try {
  const urPath = path.join(process.cwd(), "public", "quran_urdu_translation.json");
  if (fs.existsSync(urPath)) {
    cachedUrduQuran = JSON.parse(fs.readFileSync(urPath, "utf8"));
  }
} catch (e) {
  console.warn("[SSR] Could not load Urdu Quran translations:", e);
}

try {
  const surahsPath = path.join(process.cwd(), "src", "surahList.json");
  if (fs.existsSync(surahsPath)) {
    cachedSurahsList = JSON.parse(fs.readFileSync(surahsPath, "utf8"));
  }
} catch (e) {
  console.warn("[SSR] Could not load surahList.json:", e);
}

export interface SsrRenderResult {
  title: string;
  description: string;
  canonicalUrl: string;
  hreflangs: { lang: string; url: string }[];
  schemaJson: any;
  rootHtml: string;
  activeLanguage: 'en' | 'ur' | 'ar';
}

/**
 * Escapes HTML entities to prevent injection
 */
function escapeHtml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Generate full SSR payload (Head metadata + pre-rendered Root HTML)
 */
export async function renderSsrPage(
  pathname: string,
  origin: string,
  searchParams?: URLSearchParams
): Promise<SsrRenderResult> {
  // Strip trailing slashes
  let cleanPath = pathname.replace(/\/+$/, "") || "/";

  // Check language prefix (/en/..., /ur/..., /ar/...)
  let activeLanguage: 'en' | 'ur' | 'ar' = 'en';
  if (cleanPath.startsWith("/ur/") || cleanPath === "/ur") {
    activeLanguage = 'ur';
    cleanPath = cleanPath.replace(/^\/ur/, "") || "/";
  } else if (cleanPath.startsWith("/ar/") || cleanPath === "/ar") {
    activeLanguage = 'ar';
    cleanPath = cleanPath.replace(/^\/ar/, "") || "/";
  } else if (cleanPath.startsWith("/en/") || cleanPath === "/en") {
    activeLanguage = 'en';
    cleanPath = cleanPath.replace(/^\/en/, "") || "/";
  }

  // Canonical base URL without language prefix for clean indexing
  const baseCanonical = `${origin}${cleanPath === "/" ? "" : cleanPath}`;
  const hreflangs = [
    { lang: "en", url: `${origin}/en${cleanPath === "/" ? "" : cleanPath}` },
    { lang: "ur", url: `${origin}/ur${cleanPath === "/" ? "" : cleanPath}` },
    { lang: "ar", url: `${origin}/ar${cleanPath === "/" ? "" : cleanPath}` },
    { lang: "x-default", url: baseCanonical }
  ];

  // 1. SURAH ROUTES (/quran/surah-:slug, /surah/:id)
  const surahMatch =
    cleanPath.match(/^\/quran\/surah-([a-z0-9-]+)$/i) ||
    cleanPath.match(/^\/surah\/(\d+)$/i) ||
    cleanPath.match(/^\/quran\/(\d+)$/i);

  if (surahMatch) {
    const rawIdentifier = surahMatch[1];
    let surahNum = parseInt(rawIdentifier, 10);
    let seoEntry = isNaN(surahNum) ? resolveSurahSeo(rawIdentifier) : resolveSurahSeo(surahNum);

    if (seoEntry) {
      surahNum = seoEntry.number;
    } else if (!isNaN(surahNum) && surahNum >= 1 && surahNum <= 114) {
      seoEntry = resolveSurahSeo(surahNum)!;
    }

    if (seoEntry) {
      const staticMeta = cachedSurahsList.find((s: any) => s.number === surahNum);
      const enAyahs = cachedEnglishQuran[String(surahNum)] || [];
      const urAyahs = cachedUrduQuran[String(surahNum)] || [];
      const totalAyahs = staticMeta?.numberOfAyahs || seoEntry.versesCount || enAyahs.length;

      const pageTitle = `${seoEntry.primaryTitle} - Arabic Text, English & Urdu Translation, Audio MP3 | Shia Markaz`;
      const pageDesc = `Read and listen to ${seoEntry.primaryTitle} (${seoEntry.arabicTitle}) with authentic Shia Tafseer (Tafseer-e-Namoona & Al-Kauthar), complete Urdu and English translation, and audio recitation by ${seoEntry.reciter}.`;

      // Schema.org Chapter + AudioObject
      const schemaJson = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Chapter",
            "@id": `${baseCanonical}#chapter`,
            "name": seoEntry.primaryTitle,
            "headline": `${seoEntry.primaryTitle} (${seoEntry.arabicTitle})`,
            "alternateName": seoEntry.transliterations,
            "description": pageDesc,
            "inLanguage": ["ar", "en", "ur"],
            "url": baseCanonical,
            "isPartOf": {
              "@type": "Book",
              "name": "The Holy Quran",
              "inLanguage": "ar"
            }
          },
          {
            "@type": "AudioObject",
            "@id": `${baseCanonical}#audio`,
            "name": `${seoEntry.primaryTitle} Recitation by ${seoEntry.reciter}`,
            "description": `Full Quranic recitation of ${seoEntry.primaryTitle} by ${seoEntry.reciter}`,
            "contentUrl": seoEntry.audioStreamUrl,
            "encodingFormat": "audio/mpeg",
            "inLanguage": "ar",
            "actor": {
              "@type": "Person",
              "name": seoEntry.reciter
            }
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Shia Markaz", "item": origin },
              { "@type": "ListItem", "position": 2, "name": "Holy Quran", "item": `${origin}/quran` },
              { "@type": "ListItem", "position": 3, "name": seoEntry.primaryTitle, "item": baseCanonical }
            ]
          }
        ]
      };

      // Generate pre-rendered HTML for root
      let rootHtml = `
<div class="ssr-page-wrapper font-sans text-slate-800 dark:text-slate-100 max-w-4xl mx-auto px-4 py-8">
  <nav class="ssr-breadcrumbs text-sm text-emerald-800 dark:text-emerald-400 mb-6 flex items-center space-x-2">
    <a href="/" class="hover:underline">Shia Markaz</a>
    <span>/</span>
    <a href="/quran" class="hover:underline">Holy Quran</a>
    <span>/</span>
    <span class="text-slate-600 dark:text-slate-400 font-medium">${escapeHtml(seoEntry.primaryTitle)}</span>
  </nav>

  <header class="ssr-header mb-8 bg-gradient-to-r from-emerald-950/10 via-emerald-900/5 to-transparent dark:from-emerald-950/40 p-6 rounded-2xl border border-emerald-500/20">
    <div class="flex flex-wrap items-center gap-2 mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
      <span class="bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-full">Surah ${seoEntry.number}</span>
      <span class="bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-full">${totalAyahs} Verses</span>
      <span class="bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-full">${seoEntry.revelation} Revelation</span>
    </div>
    
    <div class="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4">
      <h1 class="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white">
        ${escapeHtml(seoEntry.primaryTitle)}
      </h1>
      <span class="text-3xl md:text-4xl font-serif text-emerald-800 dark:text-emerald-300" dir="rtl" lang="ar">
        ${escapeHtml(seoEntry.arabicTitle)}
      </span>
    </div>

    <p class="mt-3 text-sm text-slate-600 dark:text-slate-300">
      <strong>Also searched as:</strong> ${seoEntry.transliterations.map(t => escapeHtml(t)).join(", ")} &bull; 
      <span dir="rtl" lang="ur">${escapeHtml(seoEntry.urduTitle)}</span>
    </p>
  </header>

  <!-- Point 4: Trust & Context Sourcing Card -->
  <section class="ssr-trust-card mb-8 p-6 bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/20 rounded-2xl">
    <h2 class="text-lg font-bold text-amber-900 dark:text-amber-200 mb-2 flex items-center gap-2">
      <span>📖</span> Theological Context, Merits &amp; Sourcing
    </h2>
    <p class="text-sm text-slate-700 dark:text-slate-300 mb-2 leading-relaxed">
      <strong>Merits &amp; Significance:</strong> ${escapeHtml(seoEntry.merits)}
    </p>
    <p class="text-sm text-slate-700 dark:text-slate-300 mb-2 leading-relaxed">
      <strong>Recommended Recitation Times:</strong> ${escapeHtml(seoEntry.recommendedTimes)}
    </p>
    <p class="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-3 border-t border-amber-500/20">
      <strong>Scholarly Shia Exegesis:</strong> Includes verse-by-verse commentary from <em>Tafseer-e-Namoona</em> (supervised by Grand Ayatullah Naser Makarim Shirazi) and <em>Tafseer Al-Kauthar</em> (Allama Sheikh Mohsin Ali Najafi).
    </p>
  </section>

  <!-- Point 3: Audio & Recitation Player Card -->
  <section class="ssr-audio-card mb-8 p-6 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl">
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
      <div>
        <h2 class="text-base font-bold text-slate-900 dark:text-white">
          Audio Recitation (MP3 Stream)
        </h2>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          Recited by <strong>${escapeHtml(seoEntry.reciter)}</strong> &bull; High-speed EveryAyah CDN stream
        </p>
      </div>
      <div class="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full self-start md:self-auto font-medium">
        Playable Offline &bull; Zero Delay
      </div>
    </div>
    
    <audio controls preload="metadata" class="w-full" src="${escapeHtml(seoEntry.audioStreamUrl)}">
      Your browser does not support the audio element.
    </audio>
  </section>

  <!-- Pre-rendered Verses Preview (Point 1 & 2) -->
  <section class="ssr-verses-section mb-12">
    <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-6 border-b border-slate-200 dark:border-slate-800 pb-3">
      Verses &amp; Translations
    </h2>
    <div class="space-y-6">`;

      // Render up to 15 ayahs for immediate crawlability
      const ayahsToRender = Math.min(totalAyahs, 15);
      for (let i = 1; i <= ayahsToRender; i++) {
        const enText = enAyahs[i - 1] || "Translation loading...";
        const urText = urAyahs[i - 1] || "";
        rootHtml += `
      <article class="ssr-verse-card p-5 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-xl shadow-sm">
        <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
          <span class="font-bold text-emerald-700 dark:text-emerald-400">Ayah ${seoEntry.number}:${i}</span>
          <span>Part of Juz</span>
        </div>
        
        <p class="ssr-verse-arabic text-2xl md:text-3xl text-right font-serif leading-loose text-slate-900 dark:text-emerald-100 my-4" dir="rtl" lang="ar">
          ${i === 1 && seoEntry.number !== 1 && seoEntry.number !== 9 ? "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ " : ""}${escapeHtml(seoEntry.number === 1 ? ["بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", "الرَّحْمَٰنِ الرَّحِيمِ", "مَالِكِ يَوْمِ الدِّينِ", "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ", "صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ"][i - 1] || "" : "")}
        </p>

        <div class="ssr-verse-translations space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <p class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <span class="text-xs font-semibold text-slate-500 uppercase mr-1">EN:</span> ${escapeHtml(enText)}
          </p>
          ${urText ? `
          <p class="text-base text-right text-slate-800 dark:text-slate-200 leading-relaxed font-serif pt-1" dir="rtl" lang="ur">
            <span class="text-xs font-sans text-slate-500 uppercase ml-1">اردو:</span> ${escapeHtml(urText)}
          </p>` : ""}
        </div>
      </article>`;
      }

      rootHtml += `
    </div>
    ${totalAyahs > ayahsToRender ? `
    <div class="text-center mt-6 text-sm text-emerald-700 dark:text-emerald-400 font-medium">
      <em>Showing first ${ayahsToRender} of ${totalAyahs} ayahs. Load Shia Markaz interactive reader for complete verse-by-verse audio sync and Tafseer.</em>
    </div>` : ""}
  </section>

  <!-- Point 4: Interlink Related Content Section -->
  <nav class="ssr-related-links p-6 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-2xl">
    <h3 class="text-base font-bold text-slate-900 dark:text-white mb-4">
      Related Chapters, Supplications &amp; Shia Prayers
    </h3>
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
      <a href="/quran/surah-yasin" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Surah Yasin</strong>
        <span class="block text-xs text-slate-500">Heart of the Quran</span>
      </a>
      <a href="/quran/surah-ar-rahman" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Surah Ar-Rahman</strong>
        <span class="block text-xs text-slate-500">Bride of the Quran</span>
      </a>
      <a href="/quran/surah-al-mulk" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Surah Al-Mulk</strong>
        <span class="block text-xs text-slate-500">Protection in Grave</span>
      </a>
      <a href="/duas/dua-kumayl" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Dua Kumayl</strong>
        <span class="block text-xs text-slate-500">Thursday Night Supplication</span>
      </a>
      <a href="/ziyarat/ziyarat-ashura" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Ziyarat Ashura</strong>
        <span class="block text-xs text-slate-500">Sacred Salutation to Imam Husayn</span>
      </a>
      <a href="/adhan" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Shia Prayer Times &amp; Adhan</strong>
        <span class="block text-xs text-slate-500">Ja'fari Method &amp; GPS Compass</span>
      </a>
    </div>
  </nav>
</div>`;

      return {
        title: pageTitle,
        description: pageDesc,
        canonicalUrl: baseCanonical,
        hreflangs,
        schemaJson,
        rootHtml,
        activeLanguage
      };
    }
  }

  // 2. DUA & ZIYARAT ROUTES (/duas/:slug, /ziyarat/:slug, /mafatih/:id)
  const duaMatch =
    cleanPath.match(/^\/duas\/([a-z0-9_-]+)$/i) ||
    cleanPath.match(/^\/ziyarat\/([a-z0-9_-]+)$/i) ||
    cleanPath.match(/^\/mafatih\/([a-z0-9_-]+)$/i);

  if (duaMatch) {
    const rawSlug = duaMatch[1];
    let duaEntry = resolveDuaZiyaratSeo(rawSlug);

    // Fallback lookup in Mafatih index
    let mafatihDetail: any = null;
    try {
      const mafId = duaEntry ? duaEntry.mafatihId : rawSlug;
      mafatihDetail = await getOrFetchMafatihItem(mafId);
    } catch (e) {}

    const title = duaEntry?.primaryTitle || mafatihDetail?.title || rawSlug.replace(/-/g, " ");
    const arabicTitle = duaEntry?.arabicTitle || "";
    const urduTitle = duaEntry?.urduTitle || "";
    const transliterations = duaEntry?.transliterations || [title];
    const reciter = duaEntry?.reciter || "Abuzar Al-Halwachi";
    const audioUrl = duaEntry?.audioStreamUrl || mafatihDetail?.audioUrl || "";
    const proxiedAudioUrl = audioUrl ? `/api/mafatih/audio-proxy?url=${encodeURIComponent(audioUrl)}` : "";
    const contextSource = duaEntry?.contextSource || mafatihDetail?.introduction || "Compiled in Mafatih al-Jinan by Muhaddith Shaykh Abbas Qummi (r.a).";
    const recommendedTimes = duaEntry?.recommendedTimes || "Recited in holy gatherings and during auspicious nights.";
    const merits = duaEntry?.merits || "Immense spiritual purification, closeness to the Holy Ahlulbayt (a.s), and fulfillment of needs.";

    const pageTitle = `${title} (${transliterations[0] || title}) - Arabic Text, English & Urdu Translation, Audio MP3 | Shia Markaz`;
    const pageDesc = `Recite and listen to ${title} (${arabicTitle}) with authentic Arabic text, English and Urdu translation, and streaming audio recitation by ${reciter}. ${recommendedTimes}`;

    // Schema.org CreativeWork + AudioObject
    const schemaJson = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CreativeWork",
          "@id": `${baseCanonical}#work`,
          "name": title,
          "headline": `${title} (${arabicTitle})`,
          "alternateName": transliterations,
          "description": pageDesc,
          "inLanguage": ["ar", "en", "ur"],
          "url": baseCanonical,
          "author": {
            "@type": "Person",
            "name": "Sheikh Abbas Qummi (Mafatih al-Jinan)"
          }
        },
        ...(audioUrl ? [{
          "@type": "AudioObject",
          "@id": `${baseCanonical}#audio`,
          "name": `${title} Audio Recitation by ${reciter}`,
          "description": `Synchronous audio recitation of ${title} by ${reciter}`,
          "contentUrl": proxiedAudioUrl ? `${origin}${proxiedAudioUrl}` : audioUrl,
          "encodingFormat": "audio/mp4",
          "inLanguage": "ar",
          "actor": {
            "@type": "Person",
            "name": reciter
          }
        }] : []),
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Shia Markaz", "item": origin },
            { "@type": "ListItem", "position": 2, "name": "Mafatih al-Jinan", "item": `${origin}/mafatih` },
            { "@type": "ListItem", "position": 3, "name": title, "item": baseCanonical }
          ]
        }
      ]
    };

    let rootHtml = `
<div class="ssr-page-wrapper font-sans text-slate-800 dark:text-slate-100 max-w-4xl mx-auto px-4 py-8">
  <nav class="ssr-breadcrumbs text-sm text-emerald-800 dark:text-emerald-400 mb-6 flex items-center space-x-2">
    <a href="/" class="hover:underline">Shia Markaz</a>
    <span>/</span>
    <a href="/mafatih" class="hover:underline">Mafatih al-Jinan</a>
    <span>/</span>
    <span class="text-slate-600 dark:text-slate-400 font-medium">${escapeHtml(title)}</span>
  </nav>

  <header class="ssr-header mb-8 bg-gradient-to-r from-emerald-950/10 via-emerald-900/5 to-transparent dark:from-emerald-950/40 p-6 rounded-2xl border border-emerald-500/20">
    <div class="flex flex-wrap items-center gap-2 mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
      <span class="bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-full">Mafatih al-Jinan</span>
      <span class="bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-full">Authentic Shia Supplication</span>
      ${audioUrl ? `<span class="bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-full">Audio Available</span>` : ""}
    </div>
    
    <div class="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4">
      <h1 class="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white">
        ${escapeHtml(title)}
      </h1>
      ${arabicTitle ? `
      <span class="text-3xl md:text-4xl font-serif text-emerald-800 dark:text-emerald-300" dir="rtl" lang="ar">
        ${escapeHtml(arabicTitle)}
      </span>` : ""}
    </div>

    <p class="mt-3 text-sm text-slate-600 dark:text-slate-300">
      <strong>Also searched as:</strong> ${transliterations.map(t => escapeHtml(t)).join(", ")}
      ${urduTitle ? ` &bull; <span dir="rtl" lang="ur">${escapeHtml(urduTitle)}</span>` : ""}
    </p>
  </header>

  <!-- Point 4: Trust & Context Sourcing Card -->
  <section class="ssr-trust-card mb-8 p-6 bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/20 rounded-2xl">
    <h2 class="text-lg font-bold text-amber-900 dark:text-amber-200 mb-2 flex items-center gap-2">
      <span>📜</span> Authentic Origin, Sourcing &amp; Merits
    </h2>
    <p class="text-sm text-slate-700 dark:text-slate-300 mb-2 leading-relaxed">
      <strong>Sourcing &amp; Chain:</strong> ${escapeHtml(contextSource)}
    </p>
    <p class="text-sm text-slate-700 dark:text-slate-300 mb-2 leading-relaxed">
      <strong>Recommended Recitation Times:</strong> ${escapeHtml(recommendedTimes)}
    </p>
    <p class="text-sm text-slate-700 dark:text-slate-300 mb-2 leading-relaxed">
      <strong>Spiritual Benefits:</strong> ${escapeHtml(merits)}
    </p>
    <p class="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-3 border-t border-amber-500/20">
      <strong>Translator Notes:</strong> English translation provided by Ali Quli Qara'i &amp; M.H. Shakir; Urdu translation from authentic Hawza exegesis.
    </p>
  </section>

  <!-- Point 3: Audio & Recitation Player Card -->
  ${audioUrl ? `
  <section class="ssr-audio-card mb-8 p-6 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl">
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
      <div>
        <h2 class="text-base font-bold text-slate-900 dark:text-white">
          Listen to ${escapeHtml(title)} (Audio Recitation)
        </h2>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          Recited by <strong>${escapeHtml(reciter)}</strong> &bull; Complete streaming audio
        </p>
      </div>
      <div class="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full self-start md:self-auto font-medium">
        Synchronous Recitation &bull; MP3/M4A
      </div>
    </div>
    
    <audio controls preload="metadata" class="w-full" src="${escapeHtml(proxiedAudioUrl || audioUrl)}">
      Your browser does not support the audio element.
    </audio>
  </section>` : ""}

  <!-- Pre-rendered Verses Preview (Point 1 & 2) -->
  <section class="ssr-verses-section mb-12">
    <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-6 border-b border-slate-200 dark:border-slate-800 pb-3">
      Arabic Text &amp; Translations
    </h2>
    <div class="space-y-6">`;

    if (mafatihDetail?.verses && Array.isArray(mafatihDetail.verses) && mafatihDetail.verses.length > 0) {
      const versesCount = Math.min(mafatihDetail.verses.length, 15);
      for (let i = 0; i < versesCount; i++) {
        const v = mafatihDetail.verses[i];
        rootHtml += `
      <article class="ssr-verse-card p-5 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-xl shadow-sm">
        <div class="text-xs text-slate-500 dark:text-slate-400 mb-3 font-bold text-emerald-700 dark:text-emerald-400">
          Verse ${i + 1}
        </div>
        
        <p class="ssr-verse-arabic text-2xl md:text-3xl text-right font-serif leading-loose text-slate-900 dark:text-emerald-100 my-4" dir="rtl" lang="ar">
          ${escapeHtml(v.arabic)}
        </p>

        <div class="ssr-verse-translations pt-3 border-t border-slate-100 dark:border-slate-800">
          <p class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            ${escapeHtml(v.translation)}
          </p>
        </div>
      </article>`;
      }
    } else {
      rootHtml += `
      <article class="ssr-verse-card p-6 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl">
        <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Open the Shia Markaz interactive viewer to browse the full synchronous Arabic verses, Urdu translation, line-by-line audio player, and personal notes for ${escapeHtml(title)}.
        </p>
      </article>`;
    }

    rootHtml += `
    </div>
  </section>

  <!-- Point 4: Interlink Related Content Section -->
  <nav class="ssr-related-links p-6 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-2xl">
    <h3 class="text-base font-bold text-slate-900 dark:text-white mb-4">
      Related Shia Duas, Ziyarats &amp; Quran Chapters
    </h3>
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
      <a href="/duas/dua-kumayl" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Dua Kumayl</strong>
        <span class="block text-xs text-slate-500">Thursday Night Forgiveness</span>
      </a>
      <a href="/duas/dua-tawassul" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Dua Tawassul</strong>
        <span class="block text-xs text-slate-500">Intercession of 14 Infallibles</span>
      </a>
      <a href="/ziyarat/hadith-al-kisa" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Hadith al-Kisa</strong>
        <span class="block text-xs text-slate-500">The Purified Cloak</span>
      </a>
      <a href="/ziyarat/ziyarat-ashura" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Ziyarat Ashura</strong>
        <span class="block text-xs text-slate-500">Salutations to Imam Husayn</span>
      </a>
      <a href="/quran/surah-yasin" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Surah Yasin (Yaseen)</strong>
        <span class="block text-xs text-slate-500">Heart of the Holy Quran</span>
      </a>
      <a href="/adhan" class="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:border-emerald-500 transition-colors">
        <strong>Shia Prayer Times</strong>
        <span class="block text-xs text-slate-500">Ja'fari Method Calculations</span>
      </a>
    </div>
  </nav>
</div>`;

    return {
      title: pageTitle,
      description: pageDesc,
      canonicalUrl: baseCanonical,
      hreflangs,
      schemaJson,
      rootHtml,
      activeLanguage
    };
  }

  // 3. MAIN APP TABS & TOOL ROUTES (/adhan, /calendar, /qibla, /discussions, /mafatih, /quran, /)
  let pageTitle = "Shia Markaz: Holy Quran, Shia Tafseer & Mafatih Al Jinan";
  let pageDesc = "Explore the Holy Quran with authentic Shia Tafseer (Namoona & Al-Kauthar), complete Mafatih Al Jinan supplications, Shia prayer times, Adhan, and Ahlulbayt insights.";
  let badgeText = "Official Islamic Study Sanctuary";

  if (cleanPath === "/adhan" || cleanPath === "/prayer-times") {
    pageTitle = "Shia Adhan & Prayer Times (Leap Year Accurate) - Shia Markaz";
    pageDesc = "Precise Shia prayer times calculated according to the Leva Institute, Qum with GPS location tracking, monthly timetables, and automated Adhan reminders with Ali Waliyyullah.";
    badgeText = "Ja'fari Ithna Ashari Prayer Times";
  } else if (cleanPath === "/calendar" || cleanPath === "/events") {
    pageTitle = "Shia Islamic Hijri Calendar & Ahlulbayt Events - Shia Markaz";
    pageDesc = "Complete Shia Hijri Calendar tracking Wiladat, Shahadat, and sacred Islamic historical events with dynamic moon-sighting offset adjustments.";
    badgeText = "Ahlulbayt (a.s) Sacred Historical Chronology";
  } else if (cleanPath === "/qibla") {
    pageTitle = "Qibla Finder & Kaaba Compass - Shia Markaz";
    pageDesc = "Accurate real-time Kaaba direction and compass using device GPS and magnetic sensors worldwide.";
    badgeText = "Sacred Kaaba Geolocation Tool";
  } else if (cleanPath === "/discussions" || cleanPath === "/discuss") {
    pageTitle = "Global Shia Community Discussions - Shia Markaz";
    pageDesc = "Connect, ask spiritual questions, and engage in meaningful theological reflections with the global Shia community.";
    badgeText = "Community Reflection & Study Forum";
  } else if (cleanPath === "/mafatih") {
    pageTitle = "Mafatih al-Jinan - Shia Duas, Ziyarats & A'mal - Shia Markaz";
    pageDesc = "Comprehensive digital edition of Mafatih al-Jinan by Sheikh Abbas Qummi featuring Daily Duas, Munajat, Ziyarat of Ahlulbayt (a.s), and A'mal for holy months.";
    badgeText = "Complete 1,307 Supplications & Ziyarats Catalog";
  }

  const schemaJson = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${origin}/#app`,
        "name": "Shia Markaz",
        "alternateName": ["شیعہ مرکز", "Shia Quran", "Tafseer Namoona App", "Mafatih Al Jinan Digital"],
        "applicationCategory": "LifestyleApplication",
        "operatingSystem": "All",
        "url": baseCanonical,
        "description": pageDesc,
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "USD"
        },
        "author": {
          "@type": "Person",
          "name": "Syed Murtaza Razavee"
        }
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Shia Markaz", "item": origin },
          { "@type": "ListItem", "position": 2, "name": pageTitle.split(" - ")[0], "item": baseCanonical }
        ]
      }
    ]
  };

  const rootHtml = `
<div class="ssr-page-wrapper font-sans text-slate-800 dark:text-slate-100 max-w-4xl mx-auto px-4 py-8">
  <header class="ssr-header mb-8 bg-gradient-to-r from-emerald-950/10 via-emerald-900/5 to-transparent dark:from-emerald-950/40 p-6 rounded-2xl border border-emerald-500/20">
    <div class="mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
      <span class="bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-1 rounded-full">${escapeHtml(badgeText)}</span>
    </div>
    <h1 class="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white mb-3">
      ${escapeHtml(pageTitle.split(" - ")[0])}
    </h1>
    <p class="text-base text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
      ${escapeHtml(pageDesc)}
    </p>
  </header>

  <nav class="ssr-main-features grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-12">
    <a href="/quran" class="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors shadow-sm">
      <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-1">Holy Quran &amp; Tafseer</h2>
      <p class="text-xs text-slate-600 dark:text-slate-400">114 Surahs with Tafseer Namoona &amp; Al-Kauthar commentaries.</p>
    </a>
    <a href="/mafatih" class="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors shadow-sm">
      <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-1">Mafatih al-Jinan</h2>
      <p class="text-xs text-slate-600 dark:text-slate-400">Complete Duas, Munajat &amp; Ziyarats by Shaykh Abbas Qummi.</p>
    </a>
    <a href="/adhan" class="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors shadow-sm">
      <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-1">Shia Prayer Times</h2>
      <p class="text-xs text-slate-600 dark:text-slate-400">Exact Ja'fari astronomical calculations &amp; Shia Adhan.</p>
    </a>
    <a href="/calendar" class="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors shadow-sm">
      <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-1">Shia Hijri Calendar</h2>
      <p class="text-xs text-slate-600 dark:text-slate-400">Sacred Ahlulbayt (a.s) Wiladat &amp; Shahadat historical chronology.</p>
    </a>
    <a href="/qibla" class="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors shadow-sm">
      <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-1">Qibla Compass</h2>
      <p class="text-xs text-slate-600 dark:text-slate-400">GPS-based direction towards the Holy Kaaba in Makkah.</p>
    </a>
    <a href="/discussions" class="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors shadow-sm">
      <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-1">Community Forum</h2>
      <p class="text-xs text-slate-600 dark:text-slate-400">Reflect on verses and theological questions with global believers.</p>
    </a>
  </nav>

  <section class="ssr-popular-chapters mb-12">
    <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-4">
      Frequently Recited Surahs &amp; Supplications
    </h2>
    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-sm">
      <a href="/quran/surah-yasin" class="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg hover:text-emerald-600 font-medium border border-slate-200 dark:border-slate-800">Surah Yasin (Yaseen)</a>
      <a href="/quran/surah-ar-rahman" class="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg hover:text-emerald-600 font-medium border border-slate-200 dark:border-slate-800">Surah Ar-Rahman</a>
      <a href="/quran/surah-al-mulk" class="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg hover:text-emerald-600 font-medium border border-slate-200 dark:border-slate-800">Surah Al-Mulk</a>
      <a href="/quran/surah-al-waqiah" class="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg hover:text-emerald-600 font-medium border border-slate-200 dark:border-slate-800">Surah Al-Waqi'ah</a>
      <a href="/duas/dua-kumayl" class="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg hover:text-emerald-600 font-medium border border-slate-200 dark:border-slate-800">Dua Kumayl</a>
      <a href="/duas/dua-tawassul" class="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg hover:text-emerald-600 font-medium border border-slate-200 dark:border-slate-800">Dua Tawassul</a>
      <a href="/ziyarat/ziyarat-ashura" class="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg hover:text-emerald-600 font-medium border border-slate-200 dark:border-slate-800">Ziyarat Ashura</a>
      <a href="/ziyarat/hadith-al-kisa" class="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg hover:text-emerald-600 font-medium border border-slate-200 dark:border-slate-800">Hadith al-Kisa</a>
    </div>
  </section>
</div>`;

  return {
    title: pageTitle,
    description: pageDesc,
    canonicalUrl: baseCanonical,
    hreflangs,
    schemaJson,
    rootHtml,
    activeLanguage
  };
}

/**
 * Generate automated, comprehensive XML Sitemap covering all 114 Surahs,
 * 30 Juz, major Duas, Ziyarats, tools, and policy pages with hreflang alternates (Point 5).
 */
export function generateAutomatedXmlSitemap(origin: string): string {
  const currentDate = new Date().toISOString().split("T")[0];

  interface SitemapUrl {
    loc: string;
    priority: string;
    changefreq: string;
    alternates?: { lang: string; href: string }[];
  }

  const urls: SitemapUrl[] = [
    {
      loc: `${origin}/`,
      priority: "1.0",
      changefreq: "daily",
      alternates: [
        { lang: "en", href: `${origin}/` },
        { lang: "ur", href: `${origin}/ur` },
        { lang: "ar", href: `${origin}/ar` },
        { lang: "x-default", href: `${origin}/` }
      ]
    },
    { loc: `${origin}/quran`, priority: "0.95", changefreq: "weekly" },
    { loc: `${origin}/mafatih`, priority: "0.95", changefreq: "weekly" },
    { loc: `${origin}/adhan`, priority: "0.90", changefreq: "daily" },
    { loc: `${origin}/calendar`, priority: "0.90", changefreq: "daily" },
    { loc: `${origin}/qibla`, priority: "0.85", changefreq: "monthly" },
    { loc: `${origin}/discussions`, priority: "0.80", changefreq: "daily" },
  ];

  // 1. Add all 114 Surahs with dedicated slug and surah ID routes
  for (let i = 1; i <= 114; i++) {
    const seo = resolveSurahSeo(i);
    const slug = seo?.slug || `surah-${i}`;

    urls.push({
      loc: `${origin}/quran/${slug}`,
      priority: seo && POPULAR_SURAHS_SEO.some(p => p.number === i) ? "0.90" : "0.80",
      changefreq: "weekly",
      alternates: [
        { lang: "en", href: `${origin}/en/quran/${slug}` },
        { lang: "ur", href: `${origin}/ur/quran/${slug}` },
        { lang: "ar", href: `${origin}/ar/quran/${slug}` },
        { lang: "x-default", href: `${origin}/quran/${slug}` }
      ]
    });

    // Also support /surah/:id for backwards compatibility
    urls.push({
      loc: `${origin}/surah/${i}`,
      priority: "0.75",
      changefreq: "monthly"
    });
  }

  // 2. Add all 30 Juz
  for (let j = 1; j <= 30; j++) {
    urls.push({
      loc: `${origin}/juz/${j}`,
      priority: "0.75",
      changefreq: "monthly"
    });
  }

  // 3. Add all major Duas and Ziyarats
  for (const item of DUA_ZIYARAT_LIST) {
    const folder = item.category === "ziyarat" ? "ziyarat" : "duas";
    urls.push({
      loc: `${origin}/${folder}/${item.slug}`,
      priority: "0.90",
      changefreq: "weekly",
      alternates: [
        { lang: "en", href: `${origin}/en/${folder}/${item.slug}` },
        { lang: "ur", href: `${origin}/ur/${folder}/${item.slug}` },
        { lang: "ar", href: `${origin}/ar/${folder}/${item.slug}` },
        { lang: "x-default", href: `${origin}/${folder}/${item.slug}` }
      ]
    });
  }

  // 4. Policy pages
  urls.push(
    { loc: `${origin}/privacy`, priority: "0.40", changefreq: "monthly" },
    { loc: `${origin}/terms`, priority: "0.40", changefreq: "monthly" },
    { loc: `${origin}/data-deletion`, priority: "0.40", changefreq: "monthly" }
  );

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`;

  for (const u of urls) {
    xml += `  <url>\n`;
    xml += `    <loc>${u.loc}</loc>\n`;
    xml += `    <lastmod>${currentDate}</lastmod>\n`;
    xml += `    <changefreq>${u.changefreq}</changefreq>\n`;
    xml += `    <priority>${u.priority}</priority>\n`;
    if (u.alternates && u.alternates.length > 0) {
      for (const alt of u.alternates) {
        xml += `    <xhtml:link rel="alternate" hreflang="${alt.lang}" href="${alt.href}" />\n`;
      }
    }
    xml += `  </url>\n`;
  }

  xml += `</urlset>`;
  return xml;
}
