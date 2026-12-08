/**
 * Curated Quran Recitation Audio Collection by Sheikh Abdul Rahman Mossad (عبد الرحمن مسعد)
 * Source: Way2Quran - High Quality MP3 Streams (Hafs an Asim)
 * 36 Surahs collection with direct CDN audio streams
 */

export interface MossadTrack {
  partIndex: number;
  isPartial: boolean;
  title: string;
  duration: number; // in seconds
  url: string;
}

export interface MossadSurahAudio {
  surahNumber: number;
  nameEn: string;
  nameAr: string;
  tracks: MossadTrack[];
  primaryUrl: string;
}

export const ABDUL_RAHMAN_MOSSAD_COLLECTION: Record<number, MossadSurahAudio> = {
  "2": {
    "surahNumber": 2,
    "nameEn": "Al-Baqarah",
    "nameAr": "سورة البقرة",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "آية الكرسي",
        "duration": 63,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/002-001.mp3"
      },
      {
        "partIndex": 2,
        "isPartial": true,
        "title": "الحج أشهر معلومات",
        "duration": 186,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/002-002.mp3"
      },
      {
        "partIndex": 3,
        "isPartial": true,
        "title": "Part 3",
        "duration": 820,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/002-003.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/002-001.mp3"
  },
  "3": {
    "surahNumber": 3,
    "nameEn": "Ali 'Imran",
    "nameAr": "سورة آل عمران",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 331,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/003-001.mp3"
      },
      {
        "partIndex": 2,
        "isPartial": true,
        "title": "Part 2",
        "duration": 516,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/003-002.mp3"
      },
      {
        "partIndex": 3,
        "isPartial": true,
        "title": "Part 3",
        "duration": 398,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/003-003.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/003-001.mp3"
  },
  "5": {
    "surahNumber": 5,
    "nameEn": "Al-Ma'idah",
    "nameAr": "سورة المائدة",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 435,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/005-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/005-001.mp3"
  },
  "7": {
    "surahNumber": 7,
    "nameEn": "Al-A'raf",
    "nameAr": "سورة الأعراف",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 195,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/007-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/007-001.mp3"
  },
  "10": {
    "surahNumber": 10,
    "nameEn": "Yunus",
    "nameAr": "سورة يونس",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 1068,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/010-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/010-001.mp3"
  },
  "11": {
    "surahNumber": 11,
    "nameEn": "Hud",
    "nameAr": "سورة هود",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 3613,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/011.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/011.mp3"
  },
  "13": {
    "surahNumber": 13,
    "nameEn": "Ar-Ra'd",
    "nameAr": "سورة الرعد",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 22,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/013-001.mp3"
      },
      {
        "partIndex": 2,
        "isPartial": true,
        "title": "Part 2",
        "duration": 21,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/013-002.mp3"
      },
      {
        "partIndex": 3,
        "isPartial": true,
        "title": "Part 3",
        "duration": 48,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/013-003.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/013-001.mp3"
  },
  "14": {
    "surahNumber": 14,
    "nameEn": "Ibrahim",
    "nameAr": "سورة إبراهيم",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 143,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/014-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/014-001.mp3"
  },
  "15": {
    "surahNumber": 15,
    "nameEn": "Al-Hijr",
    "nameAr": "سورة الحجر",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 1289,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/015.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/015.mp3"
  },
  "16": {
    "surahNumber": 16,
    "nameEn": "An-Nahl",
    "nameAr": "سورة النحل",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 256,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/016-001.mp3"
      },
      {
        "partIndex": 2,
        "isPartial": true,
        "title": "Part 2",
        "duration": 61,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/016-002.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/016-001.mp3"
  },
  "17": {
    "surahNumber": 17,
    "nameEn": "Al-Isra",
    "nameAr": "سورة الإسراء",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 2893,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/017.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/017.mp3"
  },
  "19": {
    "surahNumber": 19,
    "nameEn": "Maryam",
    "nameAr": "سورة مريم",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 399,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/019-001.mp3"
      },
      {
        "partIndex": 2,
        "isPartial": true,
        "title": "Part 2",
        "duration": 148,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/019-002.mp3"
      },
      {
        "partIndex": 3,
        "isPartial": true,
        "title": "Part 3",
        "duration": 75,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/019-003.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/019-001.mp3"
  },
  "21": {
    "surahNumber": 21,
    "nameEn": "Al-Anbiya",
    "nameAr": "سورة الأنبياء",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 718,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/021-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/021-001.mp3"
  },
  "23": {
    "surahNumber": 23,
    "nameEn": "Al-Mu'minun",
    "nameAr": "سورة المؤمنون",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 731,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/023-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/023-001.mp3"
  },
  "24": {
    "surahNumber": 24,
    "nameEn": "An-Nur",
    "nameAr": "سورة النور",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 68,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/024-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/024-001.mp3"
  },
  "25": {
    "surahNumber": 25,
    "nameEn": "Al-Furqan",
    "nameAr": "سورة الفرقان",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 1996,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/025.mp3"
      },
      {
        "partIndex": 2,
        "isPartial": true,
        "title": "Part 1",
        "duration": 224,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/025-001.mp3"
      },
      {
        "partIndex": 3,
        "isPartial": true,
        "title": "Part 2",
        "duration": 365,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/025-002.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/025.mp3"
  },
  "27": {
    "surahNumber": 27,
    "nameEn": "An-Naml",
    "nameAr": "سورة النمل",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 0,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/027-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/027-001.mp3"
  },
  "29": {
    "surahNumber": 29,
    "nameEn": "Al-'Ankabut",
    "nameAr": "سورة العنكبوت",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 499,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/029-001.mp3"
      },
      {
        "partIndex": 2,
        "isPartial": true,
        "title": "Part 2",
        "duration": 52,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/029-002.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/029-001.mp3"
  },
  "30": {
    "surahNumber": 30,
    "nameEn": "Ar-Rum",
    "nameAr": "سورة الروم",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 37,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/030-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/030-001.mp3"
  },
  "32": {
    "surahNumber": 32,
    "nameEn": "As-Sajdah",
    "nameAr": "سورة السجدة",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 614,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/032.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/032.mp3"
  },
  "39": {
    "surahNumber": 39,
    "nameEn": "Az-Zumar",
    "nameAr": "سورة الزمر",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": true,
        "title": "Part 1",
        "duration": 0,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/039-001.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/039-001.mp3"
  },
  "49": {
    "surahNumber": 49,
    "nameEn": "Al-Hujurat",
    "nameAr": "سورة الحجرات",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 622,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/049.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/049.mp3"
  },
  "67": {
    "surahNumber": 67,
    "nameEn": "Al-Mulk",
    "nameAr": "سورة الملك",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 650,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/067.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/067.mp3"
  },
  "73": {
    "surahNumber": 73,
    "nameEn": "Al-Muzzammil",
    "nameAr": "سورة المزمل",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 343,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/073.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/073.mp3"
  },
  "78": {
    "surahNumber": 78,
    "nameEn": "An-Naba",
    "nameAr": "سورة النبأ",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 327,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/078.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/078.mp3"
  },
  "87": {
    "surahNumber": 87,
    "nameEn": "Al-A'la",
    "nameAr": "سورة الأعلى",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 110,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/087.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/087.mp3"
  },
  "88": {
    "surahNumber": 88,
    "nameEn": "Al-Ghashiyah",
    "nameAr": "سورة الغاشية",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 155,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/088.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/088.mp3"
  },
  "93": {
    "surahNumber": 93,
    "nameEn": "Ad-Duhaa",
    "nameAr": "سورة الضحى",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 111,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/093.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/093.mp3"
  },
  "94": {
    "surahNumber": 94,
    "nameEn": "Ash-Sharh",
    "nameAr": "سورة الشرح",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 59,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/094.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/094.mp3"
  },
  "95": {
    "surahNumber": 95,
    "nameEn": "At-Tin",
    "nameAr": "سورة التين",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 70,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/095.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/095.mp3"
  },
  "100": {
    "surahNumber": 100,
    "nameEn": "Al-'Adiyat",
    "nameAr": "سورة العاديات",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 87,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/100.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/100.mp3"
  },
  "101": {
    "surahNumber": 101,
    "nameEn": "Al-Qari'ah",
    "nameAr": "سورة القارعة",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 84,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/101.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/101.mp3"
  },
  "107": {
    "surahNumber": 107,
    "nameEn": "Al-Ma'un",
    "nameAr": "سورة الماعون",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 44,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/107.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/107.mp3"
  },
  "112": {
    "surahNumber": 112,
    "nameEn": "Al-Ikhlas",
    "nameAr": "سورة الإخلاص",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 17,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/112.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/112.mp3"
  },
  "113": {
    "surahNumber": 113,
    "nameEn": "Al-Falaq",
    "nameAr": "سورة الفلق",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 30,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/113.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/113.mp3"
  },
  "114": {
    "surahNumber": 114,
    "nameEn": "An-Nas",
    "nameAr": "سورة الناس",
    "tracks": [
      {
        "partIndex": 1,
        "isPartial": false,
        "title": "Full Surah",
        "duration": 35,
        "url": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/114.mp3"
      }
    ],
    "primaryUrl": "https://media.way2quran.com/abdul-rahman-musaad/hafs-an-asim/114.mp3"
  }
};

export const MOSSAD_AVAILABLE_SURAHS: number[] = [
  2, 3, 5, 7, 10, 11, 13, 14, 15, 16, 17, 19, 21, 23, 24, 25, 27, 29, 30, 32, 39, 49, 67, 73, 78, 87, 88, 93, 94, 95, 100, 101, 107, 112, 113, 114
];

export function isMossadAudioAvailable(surahNumber: number): boolean {
  return Boolean(ABDUL_RAHMAN_MOSSAD_COLLECTION[surahNumber]);
}

export function getMossadAudioForSurah(surahNumber: number, partIndex: number = 1): MossadTrack | null {
  const item = ABDUL_RAHMAN_MOSSAD_COLLECTION[surahNumber];
  if (!item || !item.tracks || item.tracks.length === 0) return null;
  const found = item.tracks.find(t => t.partIndex === partIndex);
  return found || item.tracks[0];
}
