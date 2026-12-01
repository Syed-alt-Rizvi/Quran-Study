/**
 * SEO & Transliteration Intelligence for Shia Markaz.
 * Comprehensive mapping of Surahs, Duas, Ziyarats, search variations,
 * reciters, audio sources, and high-trust sourcing metadata.
 */

export interface SurahSeoEntry {
  number: number;
  slug: string;
  aliases: string[];
  primaryTitle: string;
  transliterations: string[];
  arabicTitle: string;
  urduTitle: string;
  englishMeaning: string;
  revelation: 'Meccan' | 'Medinan';
  versesCount: number;
  reciter: string;
  audioStreamUrl: string;
  recommendedTimes: string;
  merits: string;
  relatedSlugs: string[];
}

export interface DuaZiyaratSeoEntry {
  slug: string;
  mafatihId: string;
  category: 'duas' | 'ziyarat' | 'mafatih';
  primaryTitle: string;
  transliterations: string[];
  arabicTitle: string;
  urduTitle: string;
  contextSource: string;
  recommendedTimes: string;
  merits: string;
  translators: string;
  reciter: string;
  audioStreamUrl: string;
  relatedSlugs: string[];
}

// 1. Comprehensive Dua & Ziyarat Registry
export const DUA_ZIYARAT_LIST: DuaZiyaratSeoEntry[] = [
  {
    slug: 'dua-kumayl',
    mafatihId: 'maf_dua40',
    category: 'duas',
    primaryTitle: 'Dua Kumayl',
    transliterations: ['Dua-e-Kumail', 'Dua Kumail', 'Dua e Kumayl', 'Doa Kumail', 'Dua Kumayl ibn Ziyad'],
    arabicTitle: 'دعاء كميل',
    urduTitle: 'دعائے کمیل',
    contextSource: 'Taught by Amir al-Mu\'minin Imam Ali ibn Abi Talib (a.s) to his devoted companion Kumayl ibn Ziyad al-Nakha\'i; compiled in Mafatih al-Jinan by Muhaddith Shaykh Abbas Qummi (r.a) from authentic narrations of Allama al-Majlisi and Sayyid Ibn Tawus.',
    recommendedTimes: 'Every Thursday night (eve of Friday) and the 15th night of Sha\'ban (Shab-e-Barat).',
    merits: 'Spiritual purification, absolute forgiveness of sins, boundless expansion of sustenance (Rizq), and protection against the evil of enemies and deceivers.',
    translators: 'English translation by M.H. Shakir & Ali Quli Qara\'i; Urdu exegesis by Allama Sheikh Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/kumayal.m4a',
    relatedSlugs: ['dua-tawassul', 'ziyarat-ashura', 'hadith-al-kisa', 'dua-al-ahd', 'surah-yasin']
  },
  {
    slug: 'dua-tawassul',
    mafatihId: 'maf_dua51',
    category: 'duas',
    primaryTitle: 'Dua Tawassul',
    transliterations: ['Dua-e-Tawassul', 'Dua Tawasul', 'Dua e Tawassul', 'Tawassul Supplication', 'Dua e Tawasul'],
    arabicTitle: 'دعاء التوسل',
    urduTitle: 'دعائے توسل',
    contextSource: 'Narrated by Shaykh al-Tusi and Allama al-Majlisi in Bihar al-Anwar through the Holy Imams of Ahlulbayt (a.s); compiled in Mafatih al-Jinan by Shaykh Abbas Qummi.',
    recommendedTimes: 'Customarily recited on Tuesday nights after Isha prayers, and in moments of pressing need, hardship, and illness.',
    merits: 'Pleading intercession (Shafa\'at) before Allah through the sacred status of the Holy Prophet Muhammad (s.a.w.w) and the Fourteen Infallibles (a.s).',
    translators: 'English translation by World Islamic Network; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/twasal.m4a',
    relatedSlugs: ['dua-kumayl', 'ziyarat-ashura', 'dua-faraj', 'hadith-al-kisa', 'dua-mashlool']
  },
  {
    slug: 'ziyarat-ashura',
    mafatihId: 'maf_ziy86',
    category: 'ziyarat',
    primaryTitle: 'Ziyarat Ashura',
    transliterations: ['Ziyarat-e-Ashura', 'Ziyarat e Ashoora', 'Ziarat Ashura', 'Ziyarat Imam Husayn', 'Ziarat-e-Ashoora'],
    arabicTitle: 'زيارة عاشوراء',
    urduTitle: 'زیارت عاشورا',
    contextSource: 'A sacred Hadith Qudsi received through the 5th Imam Muhammad al-Baqir (a.s) and the 6th Imam Ja\'far al-Sadiq (a.s); recorded in Misbah al-Mutahajjid by Shaykh al-Tusi and Kamil al-Ziyarat by Ibn Qulawayh.',
    recommendedTimes: 'Daily recitation, especially on the Day of Ashura (10th Muharram), Arbaeen (20th Safar), and Thursday nights.',
    merits: 'Immense spiritual elevation, guaranteed intercession of Imam al-Husayn (a.s), granting of prayers, and safety from torment in the grave and hereafter.',
    translators: 'English translation by Sayyid Ali Quli Qara\'i; Urdu translation by Allama Zeeshan Haider Jawadi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/ashora.m4a',
    relatedSlugs: ['ziyarat-waritha', 'ziyarat-arbaeen', 'dua-kumayl', 'dua-al-ahd', 'hadith-al-kisa']
  },
  {
    slug: 'hadith-al-kisa',
    mafatihId: 'h_kisa',
    category: 'ziyarat',
    primaryTitle: 'Hadith al-Kisa',
    transliterations: ['Hadees-e-Kisa', 'Hadith Kisa', 'Hadees e Kisa', 'Tradition of the Cloak', 'Hadith-e-Kissa'],
    arabicTitle: 'حديث الكساء',
    urduTitle: 'حدیث کساء',
    contextSource: 'Narrated by the Mistress of the Women of the Worlds, Lady Fatimah az-Zahra (s.a), recounting the gathering of the Panjetan Pak (a.s) under the Yemeni cloak when Allah revealed the Verse of Purification (Ayat at-Tathir, Surah al-Ahzab 33:33).',
    recommendedTimes: 'Recited in religious gatherings, Thursday nights, times of distress, illness, and when seeking divine tranquility for households.',
    merits: 'Descent of divine angels, forgiveness of all participants, dispelling of distress, and immediate granting of lawful prayers.',
    translators: 'English translation by Islamic Humanitarian Service; Urdu translation by Allama Syed Murtaza Razavee.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/kisaa.m4a',
    relatedSlugs: ['dua-kumayl', 'dua-tawassul', 'ziyarat-ashura', 'ziyarat-ale-yasin', 'surah-yasin']
  },
  {
    slug: 'dua-al-ahd',
    mafatihId: 'maf_ziy128',
    category: 'duas',
    primaryTitle: 'Dua al-Ahd',
    transliterations: ['Dua-e-Ahad', 'Dua Ahd', 'Dua-e-Ahd', 'Dua Ahad', 'Pledge of Allegiance Dua'],
    arabicTitle: 'دعاء العهد',
    urduTitle: 'دعائے عہد',
    contextSource: 'Reported by Imam Ja\'far al-Sadiq (a.s) and documented in Mafatih al-Jinan, Zad al-Ma\'ad, and Misbah al-Zair.',
    recommendedTimes: 'Every morning at dawn after Salat al-Fajr for 40 consecutive days.',
    merits: 'One who recites it for 40 mornings will be numbered among the sincere companions of Imam al-Mahdi (a.t.f.s); if he passes away before the reappearance, Allah will raise him from his grave to assist the Imam.',
    translators: 'English translation by Stanmore Shia Ithna-Asheri Jamaat; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/ahad.m4a',
    relatedSlugs: ['dua-faraj', 'dua-nudba', 'ziyarat-ale-yasin', 'dua-kumayl', 'ziyarat-ashura']
  },
  {
    slug: 'dua-faraj',
    mafatihId: 'maf_dua46b',
    category: 'duas',
    primaryTitle: 'Dua al-Faraj',
    transliterations: ['Dua-e-Faraj', 'Dua Faraj', 'Ilahi Azuma al-Bala', 'Dua Salamat-e-Imam-e-Zamana', 'Dua Faraj Imam Mahdi'],
    arabicTitle: 'دعاء الفرج (إلهي عظم البلاء)',
    urduTitle: 'دعائے فرج',
    contextSource: 'Taught by the Twelfth Holy Imam, Imam Muhammad al-Mahdi (a.t.f.s) to Muhammad ibn Ahmad ibn Abi Layth while sheltering in the holy shrine of Kadhimiya; recorded in Mafatih al-Jinan.',
    recommendedTimes: 'Recited during Qunut in daily prayers, after obligatory prayers, and during moments of collective affliction and global difficulty.',
    merits: 'Expediting the universal reappearance of Imam al-Mahdi (a.t.f.s), relief from overwhelming calamity, and receiving divine protection.',
    translators: 'English translation by Islamic Texts Institute; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/faraj.m4a',
    relatedSlugs: ['dua-al-ahd', 'dua-nudba', 'ziyarat-ale-yasin', 'dua-tawassul', 'dua-kumayl']
  },
  {
    slug: 'dua-nudba',
    mafatihId: 'maf_ziy126a',
    category: 'duas',
    primaryTitle: 'Dua Nudba',
    transliterations: ['Dua-e-Nudbah', 'Dua Nudbah', 'Supplication of Lamentation', 'Dua e Noodba'],
    arabicTitle: 'دعاء الندبة',
    urduTitle: 'دعائے ندبہ',
    contextSource: 'Narrated through the 6th Imam Ja\'far al-Sadiq (a.s) and transmitted by Sayyid Ibn Tawus in Iqbal al-A\'mal and Shaykh Abbas Qummi in Mafatih al-Jinan.',
    recommendedTimes: 'Friday mornings at sunrise, and the four major Islamic festivals: Eid al-Fitr, Eid al-Adha, Eid al-Ghadir, and 15th Sha\'ban.',
    merits: 'Expressing spiritual longing for the divine justice and presence of the Living Imam (a.t.f.s) and renewing steadfast commitment to Wilayah.',
    translators: 'English translation by World Islamic Network; Urdu translation by Allama Zeeshan Haider Jawadi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/nodba.m4a',
    relatedSlugs: ['dua-al-ahd', 'dua-faraj', 'ziyarat-ale-yasin', 'dua-kumayl', 'ziyarat-ashura']
  },
  {
    slug: 'ziyarat-waritha',
    mafatihId: 'maf_ziy73a',
    category: 'ziyarat',
    primaryTitle: 'Ziyarat Waritha',
    transliterations: ['Ziyarat-e-Warisa', 'Ziyarat Waris', 'Ziarat Waritha', 'Ziyarat Warith', 'Ziarat-e-Warisa'],
    arabicTitle: 'زيارة وارث',
    urduTitle: 'زیارت وارث',
    contextSource: 'Taught by Imam Ja\'far al-Sadiq (a.s) to Safwan al-Jammal; establishes Imam al-Husayn (a.s) as the universal inheritor of all Prophets (Adam, Noah, Abraham, Moses, Jesus, and Muhammad s.a.w.w). Recorded in Mafatih al-Jinan.',
    recommendedTimes: 'Thursday nights, Friday eves, and upon visiting the holy sanctuary of Karbala.',
    merits: 'Reaffirming the unbroken line of divine prophecy and guardianship (Imamah), gaining martyr-like spiritual reward.',
    translators: 'English translation by Ali Quli Qara\'i; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/wareth.m4a',
    relatedSlugs: ['ziyarat-ashura', 'ziyarat-arbaeen', 'dua-kumayl', 'hadith-al-kisa', 'surah-yasin']
  },
  {
    slug: 'ziyarat-ale-yasin',
    mafatihId: 'maf_ziy126',
    category: 'ziyarat',
    primaryTitle: 'Ziyarat Ale Yasin',
    transliterations: ['Ziyarat-e-Al-e-Yasin', 'Ziarat Ale Yaseen', 'Ziyarat Al Yasin', 'Ziarat-e-Aal-e-Yaseen'],
    arabicTitle: 'زيارة آل يس',
    urduTitle: 'زیارت آلِ یٰسٓ',
    contextSource: 'Revealed via direct Tawqee (sacred epistle) by Imam al-Mahdi (a.t.f.s) to Abu Ja\'far Muhammad ibn Abdillah al-Himyari; recorded in al-Ihtijaj and Mafatih al-Jinan.',
    recommendedTimes: 'Fridays, mornings, and gatherings devoted to remembrance of the Master of the Era.',
    merits: 'Saluting the Living Hujjah in all his states (standing, sitting, bowing, prostrating) and confirming all theological tenets of the Shia faith.',
    translators: 'English translation by Shia Ithna-Asheri Jamat; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/ale_yasin.m4a',
    relatedSlugs: ['dua-al-ahd', 'dua-faraj', 'dua-nudba', 'ziyarat-ashura', 'surah-yasin']
  },
  {
    slug: 'ziyarat-arbaeen',
    mafatihId: 'maf_ziy97',
    category: 'ziyarat',
    primaryTitle: 'Ziyarat Arbaeen',
    transliterations: ['Ziyarat-e-Arbaeen', 'Ziarat Chehlum Imam Husain', 'Ziyarat Arba\'een', 'Ziarat-e-Arbaeen'],
    arabicTitle: 'زيارة الأربعين',
    urduTitle: 'زیارت اربعین',
    contextSource: 'Narrated by Safwan al-Jammal from Imam Ja\'far al-Sadiq (a.s); identified by Imam Hasan al-Askari (a.s) as one of the five distinguishing signs of a true Shia believer.',
    recommendedTimes: '20th day of Safar (40th day after the martyrdom of Imam Husayn a.s).',
    merits: 'Bearing witness to the sacrifice of the Master of Martyrs who gave his heart\'s blood to rescue Allah\'s servants from ignorance and misguidance.',
    translators: 'English translation by World Islamic Network; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/arbaeen.m4a',
    relatedSlugs: ['ziyarat-ashura', 'ziyarat-waritha', 'dua-kumayl', 'hadith-al-kisa', 'surah-al-mulk']
  },
  {
    slug: 'dua-iftitah',
    mafatihId: 'maf_aamal30',
    category: 'duas',
    primaryTitle: 'Dua Iftitah',
    transliterations: ['Dua-e-Iftitah', 'Dua Iftitaah', 'Ramadan Dua Iftitah', 'Dua-e-Iftitaah'],
    arabicTitle: 'دعاء الافتتاح',
    urduTitle: 'دعائے افتتاح',
    contextSource: 'Transmitted through the First Special Deputy of Imam az-Zaman, Uthman ibn Sa\'eed al-Amri from Imam al-Mahdi (a.t.f.s); recorded in Iqbal al-A\'mal and Mafatih al-Jinan.',
    recommendedTimes: 'Every single night during the holy month of Ramadan after Iftar.',
    merits: 'Sublime praise of divine mercy, governance, justice, and earnest prayer for the righteous Islamic global government of Ahlulbayt (a.s).',
    translators: 'English translation by Stanmore Shia Jamaat; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/eftetah.m4a',
    relatedSlugs: ['dua-jawshan-kabir', 'dua-mujir', 'dua-kumayl', 'dua-faraj', 'surah-al-qadr']
  },
  {
    slug: 'dua-sabah',
    mafatihId: 'maf_dua39',
    category: 'duas',
    primaryTitle: 'Dua Sabah',
    transliterations: ['Dua-e-Sabah', 'Dua as-Sabah', 'Imam Ali Morning Supplication', 'Dua-e-Subah'],
    arabicTitle: 'دعاء الصباح',
    urduTitle: 'دعائے صباح',
    contextSource: 'Composed by the Commander of the Faithful, Imam Ali ibn Abi Talib (a.s) in 25 AH; renowned for its unmatched Arabic eloquence, theology, and philosophy.',
    recommendedTimes: 'Every morning at sunrise or dawn.',
    merits: 'Unmatched eloquence praising Allah\'s creation of cosmic dawn, protection throughout the daytime, and spiritual tranquility.',
    translators: 'English translation by William Chittick; Urdu translation by Allama Zeeshan Haider Jawadi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/sabah.m4a',
    relatedSlugs: ['dua-kumayl', 'dua-al-ahd', 'dua-mashlool', 'surah-yasin', 'surah-ar-rahman']
  },
  {
    slug: 'dua-jawshan-kabir',
    mafatihId: 'maf_dua47',
    category: 'duas',
    primaryTitle: 'Dua Jawshan Kabir',
    transliterations: ['Dua Joshan Kabeer', 'Dua Jawshan al-Kabeer', '1000 Names of Allah', 'Dua-e-Joshan-e-Kabeer'],
    arabicTitle: 'دعاء الجوشن الكبير',
    urduTitle: 'دعائے جوشن کبیر',
    contextSource: 'Conveyed by Archangel Jibreel to the Holy Prophet (s.a.w.w) during an expedition as a spiritual divine armor surpassing any physical shield; recorded in Balad al-Amin and Mafatih al-Jinan.',
    recommendedTimes: 'The holy nights of Qadr (19th, 21st, 23rd Ramadan) and at the beginning of the holy month of Ramadan.',
    merits: 'Comprises 1,000 supreme attributes and names of Allah; reciting it safeguards against calamity and fire of hell.',
    translators: 'English translation by World Islamic Network; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Maytham al-Tammar',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/joshan_kabir.m4a',
    relatedSlugs: ['dua-mujir', 'dua-iftitah', 'dua-kumayl', 'surah-al-qadr', 'surah-al-mulk']
  },
  {
    slug: 'dua-mujir',
    mafatihId: 'maf_dua45',
    category: 'duas',
    primaryTitle: 'Dua Mujir',
    transliterations: ['Dua Mujeer', 'Dua-e-Mujeer', 'Dua al-Mujir', 'Dua-e-Mujir'],
    arabicTitle: 'دعاء المجير',
    urduTitle: 'دعائے مجیر',
    contextSource: 'Narrated through the Prophet (s.a.w.w) when Archangel Jibreel descended while he was praying in Maqam Ibrahim at the Holy Ka\'bah.',
    recommendedTimes: '13th, 14th, and 15th of the holy month of Ramadan (Ayyam al-Beed).',
    merits: 'Forgiveness of all sins even if as plentiful as raindrops or sand particles, curing of sickness, and alleviation of debts.',
    translators: 'English translation by Islamic Humanitarian Service; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/mojeer.m4a',
    relatedSlugs: ['dua-jawshan-kabir', 'dua-iftitah', 'dua-kumayl', 'dua-tawassul', 'surah-ar-rahman']
  },
  {
    slug: 'dua-mashlool',
    mafatihId: 'maf_dua43',
    category: 'duas',
    primaryTitle: 'Dua Mashlool',
    transliterations: ['Dua-e-Mashlool', 'Dua al-Shabab al-Makhooz bi-Zanbihi', 'Supplication of the Paralyzed'],
    arabicTitle: 'دعاء المشلول',
    urduTitle: 'دعائے مشلول',
    contextSource: 'Taught by Imam Ali (a.s) in the precinct of the Ka\'bah to a paralyzed youth whose father had cursed him for disobedience; reciting it restored the young man to full health.',
    recommendedTimes: 'Recited after Isha prayers, in times of severe physical illness, paralysis, and severe distress.',
    merits: 'Invoking the greatest names of Allah (Ism al-A\'zam) for healing, forgiveness, and deliverance from affliction.',
    translators: 'English translation by M.H. Shakir; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/mashlool.m4a',
    relatedSlugs: ['dua-kumayl', 'dua-sabah', 'dua-tawassul', 'surah-yasin', 'surah-al-waqiah']
  },
  {
    slug: 'dua-simaat',
    mafatihId: 'maf_dua41',
    category: 'duas',
    primaryTitle: 'Dua Simaat',
    transliterations: ['Dua-e-Semat', 'Dua Simat', 'Dua Shboor', 'Dua-e-Simaat'],
    arabicTitle: 'دعاء السمات',
    urduTitle: 'دعائے سمات',
    contextSource: 'Reported through Imam Muhammad al-Baqir (a.s) and Imam Ja\'far al-Sadiq (a.s); compiled in Misbah al-Mutahajjid and Mafatih al-Jinan.',
    recommendedTimes: 'The final hour of Friday before sunset (Ghurub).',
    merits: 'Shields against enemies, averts plagues and curses, and guarantees prompt acceptance of prayers at the threshold of twilight.',
    translators: 'English translation by World Islamic Network; Urdu translation by Allama Mohsin Ali Najafi.',
    reciter: 'Abuzar Al-Halwachi',
    audioStreamUrl: 'https://www.ya-mahdi.net/apps_audio/aba_thar/semat.m4a',
    relatedSlugs: ['dua-kumayl', 'dua-nudba', 'ziyarat-ashura', 'surah-yasin', 'surah-al-jumuah']
  }
];

// 2. Comprehensive Surah Registry with Variants, Merits & Transliterations
export const POPULAR_SURAHS_SEO: SurahSeoEntry[] = [
  {
    number: 1,
    slug: 'surah-al-fatihah',
    aliases: ['surah-al-fatiha', 'surah-fatihah', 'surah-fatiha', 'al-fatiha', 'fatiha', 'al-fatihah'],
    primaryTitle: 'Surah Al-Fatihah',
    transliterations: ['Surah Fatiha', 'Surat Al-Fatihah', 'Al-Hamd', 'Umm al-Kitab', 'Sab\'an min al-Mathani'],
    arabicTitle: 'سُورَةُ ٱلْفَاتِحَةِ',
    urduTitle: 'سورۃ الفاتحہ (الحمد)',
    englishMeaning: 'The Opening (The Opener)',
    revelation: 'Meccan',
    versesCount: 7,
    reciter: 'Mishary Rashid Alafasy',
    audioStreamUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3',
    recommendedTimes: 'Mandatory in every unit of Islamic prayer (Salah/Namaz), recited for physical and spiritual healing (Shifa).',
    merits: 'Referred to by the Prophet (s.a.w.w) as the greatest Surah in the Holy Quran and the Mother of the Book (Umm al-Kitab).',
    relatedSlugs: ['surah-yasin', 'surah-al-baqarah', 'surah-al-ikhlas', 'dua-kumayl', 'ziyarat-ashura']
  },
  {
    number: 36,
    slug: 'surah-yasin',
    aliases: ['surah-yaseen', 'surat-yasin', 'surat-yaseen', 'yasin', 'yaseen', 'ya-sin'],
    primaryTitle: 'Surah Yasin (Surah Yaseen)',
    transliterations: ['Surah Yaseen', 'Surat Yasin', 'Ya-Sin', 'Yaseen Shareef', 'Heart of the Quran'],
    arabicTitle: 'سُورَةُ يسٓ',
    urduTitle: 'سورۃ یٰسٓ (قلبِ قرآن)',
    englishMeaning: 'Ya-Seen (Heart of the Quran)',
    revelation: 'Meccan',
    versesCount: 83,
    reciter: 'Mishary Rashid Alafasy',
    audioStreamUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/3773.mp3',
    recommendedTimes: 'Thursday nights (eve of Friday), Friday mornings, in the morning after Fajr, and in times of illness or bereavement.',
    merits: 'Designated by the Holy Prophet (s.a.w.w) and Imam Ja\'far al-Sadiq (a.s) as the Heart of the Quran (Qalb al-Quran). Reciting it brings forgiveness of sins, angelic guardianship, and peace in this world and the grave.',
    relatedSlugs: ['surah-ar-rahman', 'surah-al-mulk', 'surah-al-waqiah', 'dua-kumayl', 'ziyarat-ashura']
  },
  {
    number: 55,
    slug: 'surah-ar-rahman',
    aliases: ['surah-rahman', 'surah-rehman', 'surat-ar-rahman', 'ar-rahman', 'rahman', 'rehman'],
    primaryTitle: 'Surah Ar-Rahman (Surah Rehman)',
    transliterations: ['Surah Rahman', 'Surah Rehman', 'Surat Ar-Rahman', 'The Bride of the Quran', 'Ar-Rehman'],
    arabicTitle: 'سُورَةُ الرَّحۡمَٰن',
    urduTitle: 'سورۃ الرحمٰن (عروس القرآن)',
    englishMeaning: 'The Beneficent (The All-Merciful)',
    revelation: 'Medinan',
    versesCount: 78,
    reciter: 'Mishary Rashid Alafasy',
    audioStreamUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/4904.mp3',
    recommendedTimes: 'Friday dawns, after Asr prayers, and when seeking relief from bodily ailment and anxiety.',
    merits: 'Revered as the Bride of the Quran (Aroos al-Quran). Imam al-Sadiq (a.s) stated that one who recites it repeatedly will have an illumined radiant face on the Day of Resurrection.',
    relatedSlugs: ['surah-yasin', 'surah-al-waqiah', 'surah-al-mulk', 'dua-kumayl', 'dua-tawassul']
  },
  {
    number: 67,
    slug: 'surah-al-mulk',
    aliases: ['surah-mulk', 'surat-al-mulk', 'surat-tabarak', 'surah-tabarak', 'al-mulk', 'mulk', 'tabarak'],
    primaryTitle: 'Surah Al-Mulk (Surat Tabarak)',
    transliterations: ['Surah Mulk', 'Surat Tabarak', 'Al-Mulk', 'The Sovereignty', 'Surah Tabarak'],
    arabicTitle: 'سُورَةُ المُلۡكِ',
    urduTitle: 'سورۃ الملک (تبارک الذی)',
    englishMeaning: 'The Sovereignty (The Kingdom)',
    revelation: 'Meccan',
    versesCount: 30,
    reciter: 'Mishary Rashid Alafasy',
    audioStreamUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/5248.mp3',
    recommendedTimes: 'Every night before going to sleep, and on Thursday nights.',
    merits: 'Shield from the torment of the grave (al-Mani\'ah). The Holy Prophet (s.a.w.w) stated that it intercedes for its companion until all his sins are forgiven.',
    relatedSlugs: ['surah-al-waqiah', 'surah-yasin', 'surah-ar-rahman', 'dua-kumayl', 'ziyarat-ashura']
  },
  {
    number: 56,
    slug: 'surah-al-waqiah',
    aliases: ['surah-waqiah', 'surah-waqia', 'surat-al-waqiah', 'al-waqiah', 'waqiah', 'waqia'],
    primaryTitle: 'Surah Al-Waqi\'ah (Surah Waqia)',
    transliterations: ['Surah Waqia', 'Surah Waqiah', 'Surat Al-Waqi\'ah', 'The Inevitable', 'Surah-e-Waqia'],
    arabicTitle: 'سُورَةُ الوَاقِعَةِ',
    urduTitle: 'سورۃ الواقعہ',
    englishMeaning: 'The Inevitable (The Event)',
    revelation: 'Meccan',
    versesCount: 96,
    reciter: 'Mishary Rashid Alafasy',
    audioStreamUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/4982.mp3',
    recommendedTimes: 'Every evening or night after Maghrib/Isha prayers.',
    merits: 'Imam Ja\'far al-Sadiq (a.s) stated: "Whoever recites Surah al-Waqi\'ah every night will never suffer from poverty or destitution in this world, and will be beloved by Allah and people."',
    relatedSlugs: ['surah-al-mulk', 'surah-yasin', 'surah-ar-rahman', 'dua-mashlool', 'dua-kumayl']
  },
  {
    number: 18,
    slug: 'surah-al-kahf',
    aliases: ['surah-kahf', 'surat-al-kahf', 'al-kahf', 'kahf'],
    primaryTitle: 'Surah Al-Kahf',
    transliterations: ['Surah Kahf', 'Surat Al-Kahf', 'The Cave', 'Ashab al-Kahf'],
    arabicTitle: 'سُورَةُ الكَهۡفِ',
    urduTitle: 'سورۃ الکہف',
    englishMeaning: 'The Cave',
    revelation: 'Meccan',
    versesCount: 110,
    reciter: 'Mishary Rashid Alafasy',
    audioStreamUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/2141.mp3',
    recommendedTimes: 'Thursday night and Friday day.',
    merits: 'Protection from tribulations and light between two Fridays.',
    relatedSlugs: ['surah-yasin', 'surah-al-mulk', 'surah-al-jumuah', 'dua-nudba', 'dua-simaat']
  },
  {
    number: 62,
    slug: 'surah-al-jumuah',
    aliases: ['surah-jumuah', 'surah-jumah', 'surat-al-jumuah', 'al-jumuah', 'jumuah', 'jumah'],
    primaryTitle: 'Surah Al-Jumu\'ah',
    transliterations: ['Surah Jumuah', 'Surah Jumah', 'Surat Al-Jumu\'ah', 'Friday Chapter'],
    arabicTitle: 'سُورَةُ الجُمُعَةِ',
    urduTitle: 'سورۃ الجمعۃ',
    englishMeaning: 'Friday (The Congregation)',
    revelation: 'Medinan',
    versesCount: 11,
    reciter: 'Mishary Rashid Alafasy',
    audioStreamUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/5184.mp3',
    recommendedTimes: 'Thursday night, Friday morning, and Friday congregational prayers.',
    merits: 'Imam al-Sadiq (a.s) commanded the recitation of Surah al-Jumu\'ah in Thursday night and Friday prayers for divine honor and reward.',
    relatedSlugs: ['surah-al-kahf', 'surah-al-munafiqoon', 'dua-nudba', 'dua-simaat', 'dua-kumayl']
  },
  {
    number: 112,
    slug: 'surah-al-ikhlas',
    aliases: ['surah-ikhlas', 'surat-al-ikhlas', 'surah-tawheed', 'al-ikhlas', 'ikhlas', 'tawheed'],
    primaryTitle: 'Surah Al-Ikhlas (Surah Tawheed)',
    transliterations: ['Surah Ikhlas', 'Surah Tawheed', 'Qul Huwallahu Ahad', 'The Purity'],
    arabicTitle: 'سُورَةُ الإِخۡلَاصِ',
    urduTitle: 'سورۃ الإخلاص (التوحید)',
    englishMeaning: 'Sincerity (The Oneness of God)',
    revelation: 'Meccan',
    versesCount: 4,
    reciter: 'Mishary Rashid Alafasy',
    audioStreamUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6222.mp3',
    recommendedTimes: 'Recited after every obligatory prayer and 3 times before sleeping.',
    merits: 'Equivalent to one-third of the entire Holy Quran. Reciting it three times equals reciting the entire Quran.',
    relatedSlugs: ['surah-al-fatihah', 'surah-al-falaq', 'surah-an-naas', 'ayat-al-kursi', 'dua-tawassul']
  }
];

// Helper to resolve any Surah slug or ID
export function resolveSurahSeo(input: string | number): SurahSeoEntry | null {
  const num = typeof input === 'number' ? input : parseInt(input, 10);
  if (!isNaN(num) && num >= 1 && num <= 114) {
    const found = POPULAR_SURAHS_SEO.find(s => s.number === num);
    if (found) return found;

    // Fallback dynamic generation for surahs not in POPULAR list
    const slug = `surah-${num}`;
    return {
      number: num,
      slug,
      aliases: [`surah-${num}`],
      primaryTitle: `Surah ${num}`,
      transliterations: [`Surat ${num}`, `Chapter ${num}`],
      arabicTitle: `سورة ${num}`,
      urduTitle: `سورۃ نمبر ${num}`,
      englishMeaning: `Chapter ${num} of the Holy Quran`,
      revelation: 'Meccan',
      versesCount: 0,
      reciter: 'Mishary Rashid Alafasy',
      audioStreamUrl: `https://server8.mp3quran.net/afs/${num.toString().padStart(3, '0')}.mp3`,
      recommendedTimes: 'Daily Quranic reflection and prayer.',
      merits: 'Recitation brings blessings, spiritual light, and connection with Allah.',
      relatedSlugs: ['surah-al-fatihah', 'surah-yasin', 'surah-ar-rahman', 'dua-kumayl', 'adhan']
    };
  }

  const clean = String(input).toLowerCase().trim().replace(/^surah-/, '').replace(/^surat-/, '');
  for (const s of POPULAR_SURAHS_SEO) {
    if (
      s.slug === input ||
      s.slug === `surah-${clean}` ||
      s.aliases.includes(clean) ||
      s.aliases.includes(`surah-${clean}`)
    ) {
      return s;
    }
  }

  return null;
}

// Helper to resolve any Dua or Ziyarat slug or alias
export function resolveDuaZiyaratSeo(slugOrAlias: string): DuaZiyaratSeoEntry | null {
  if (!slugOrAlias) return null;
  const clean = slugOrAlias.toLowerCase().trim().replace(/^\/+/, '').replace(/^duas\//, '').replace(/^ziyarat\//, '').replace(/^mafatih\//, '');

  for (const entry of DUA_ZIYARAT_LIST) {
    if (
      entry.slug === clean ||
      entry.mafatihId === clean ||
      entry.transliterations.some(t => t.toLowerCase().replace(/[^a-z0-9]/g, '') === clean.replace(/[^a-z0-9]/g, '')) ||
      entry.primaryTitle.toLowerCase().replace(/[^a-z0-9]/g, '') === clean.replace(/[^a-z0-9]/g, '')
    ) {
      return entry;
    }
  }

  return null;
}
