import instrumentalWedding from "../../assets/music/Instrumental Wedding Music (VioSounds Cover).m4a";
import waitingDay from "../../assets/music/ថ្ងៃដែលរង់ចាំ.mp3";

export const BOTANICAL_MUSIC_TRACK_ID = "chiwawa-pure-love";
export const BOTANICAL_MUSIC_URL = encodeURI("/music/CHIWAWA_ស្នេហ៍បរិសុទ្ធ_Seng_&_Cho.mp3");
export const PALACE_MUSIC_TRACK_ID = "palace-sneha-thomada";
export const PALACE_MUSIC_URL = encodeURI("/music/ស្នេហ៍ធម្មតា_.mp3");

/**
 * Wedding background music tracks.
 * Each track has an id, name, artist, duration, description, and url (imported asset or public URL).
 */
export const MUSIC_TRACKS = [
    {
        id: "waiting-day",
        name: "ថ្ងៃដែលរង់ចាំ",
        nameEn: "Waiting Day",
        artist: "VannDa",
        duration: "4:48",
        description: "បទភ្លេងគំរូសម្រាប់ធៀបការខ្មែរ",
        coverClass: "cover-1",
        url: waitingDay,
    },
    {
        id: "rien-chob",
        name: "រៀនចប់ (Love's Certificate)",
        nameEn: "Rien Chob (Love's Certificate)",
        artist: "All3rgy & Chan Sreykhouch",
        duration: "3:47",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-3",
        url: "/music/rien-chob-all3rgy-chan-sreykhouch.mp3",
    },
    {
        id: "soriya-eta-civil",
        name: "សូរិយា (អេតាស៊ីវិល)",
        nameEn: "Soriya (Eta Civil)",
        artist: "All3rgy & Jenna Norodom",
        duration: "6:41",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-2",
        url: "/music/soriya-all3rgy-jenna-norodom.mp3",
    },
    {
        id: "all3rgy-2000s",
        name: "2000s",
        nameEn: "2000s",
        artist: "All3rgy ft. Songha & Khat Sokhim",
        duration: "3:58",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-4",
        url: "/music/2000s-all3rgy-songha-khat-sokhim.mp3",
    },
    {
        id: "phchoab-nisai",
        name: "ភ្ជាប់និស្ស័យ (NISAI)",
        nameEn: "Phchoab Nisai (NISAI)",
        artist: "OLICA ft. KZ (Long & Chan)",
        duration: "4:25",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-1",
        url: "/music/phchoab-nisai-olica-kz.mp3",
    },
    {
        id: "stay-with-me",
        name: "Stay With Me",
        nameEn: "Stay With Me",
        artist: "Thol Sophiti",
        duration: "3:58",
        description: "បទមនោសញ្ចេតនាស្នេហា",
        coverClass: "cover-3",
        url: "/music/stay-with-me-thol-sophiti.mp3",
    },
    {
        id: "koun-kromom-bong",
        name: "កូនក្រមុំបងគ្រាន់តែជាមនុស្សស្រីធម្មតា",
        nameEn: "Koun Kromom Bong",
        artist: "នី រតនា (Ny Ratana)",
        duration: "4:49",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-2",
        url: "/music/koun-kromom-bong-ny-ratana.mp3",
    },
    {
        id: "kou-krong-chen",
        name: "គូគ្រង",
        nameEn: "Kou Krong",
        artist: "CHEN",
        duration: "6:40",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-4",
        url: "/music/kou-krong-chen.mp3",
    },
    {
        id: "thngai-dael-pouk-yeung-rong-cham",
        name: "ថ្ងៃដែលពួកយើងរង់ចាំ",
        nameEn: "Thngai Dael Pouk Yeung Rong Cham",
        artist: "ថុល សុភិទិ (Thol Sophiti)",
        duration: "3:05",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-1",
        url: "/music/thngai-dael-pouk-yeung-rong-cham-thol-sophiti.mp3",
    },
    {
        id: "apsara-ler-dei",
        name: "អប្សរលើដី",
        nameEn: "Apsara Ler Dei",
        artist: "Thol Sophiti",
        duration: "4:51",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-3",
        url: "/music/apsara-ler-dei-thol-sophiti.mp3",
    },
    {
        id: "nisai",
        name: "Nisai — និស្ស័យ",
        nameEn: "Nisai",
        artist: "Nisai",
        duration: "4:06",
        description: "Royal Garden Cinematic soundtrack",
        coverClass: "cover-2",
        url: "/music/Nisai-និស្ស័យ.mp3",
    },
    {
        id: "instrumental-wedding",
        name: "Instrumental Wedding (VioSounds)",
        nameEn: "Instrumental Wedding (VioSounds)",
        artist: "VioSounds Cover",
        duration: "3:25",
        description: "តន្ត្រី violin កក់ក្ដៅ សមរម្យសម្រាប់ពិធីបុរាណ",
        coverClass: "cover-2",
        url: instrumentalWedding,
    },
    {
        id: "noly-wedding",
        name: "Noly Record - Wedding Song",
        nameEn: "Noly Record - Wedding Song",
        artist: "Noly Record",
        duration: "3:34",
        description: "Wedding song",
        coverClass: "cover-2",
        url: "/music/Noly%20Record%20-%20wedding-Song.mp3",
    },
    {
        id: BOTANICAL_MUSIC_TRACK_ID,
        name: "ស្នេហ៍បរិសុទ្ធ — Seng & Cho",
        nameEn: "Pure Love — Seng & Cho",
        artist: "CHIWAWA · Seng & Cho",
        duration: "3:58",
        description: "Royal Botanical Heritage soundtrack",
        coverClass: "cover-3",
        url: BOTANICAL_MUSIC_URL,
    },
    {
        id: "pink-palace-courtyard",
        name: "Petals in the Courtyard",
        nameEn: "Petals in the Courtyard",
        artist: "Koupreng",
        duration: "",
        description: "Original Koupreng instrumental",
        coverClass: "cover-4",
        url: "/music/pink-palace-courtyard.mp3",
    },
    {
        id: PALACE_MUSIC_TRACK_ID,
        name: "ស្នេហ៍ធម្មតា",
        nameEn: "Sneha Thomada",
        artist: "Koupreng",
        duration: "4:52",
        description: "Pink Palace Editorial soundtrack",
        coverClass: "cover-1",
        url: PALACE_MUSIC_URL,
    },
    {
        id: "none",
        name: "មិនប្រើតន្ត្រី",
        nameEn: "No background music",
        artist: "បិទសំឡេង",
        duration: "",
        description: "គ្មានតន្ត្រី Background",
        coverClass: "cover-none",
        url: null,
    },
];

export function getMusicTrack(id) {
    return MUSIC_TRACKS.find((t) => t.id === id) || MUSIC_TRACKS[0];
}

export function getMusicTrackByUrl(url) {
    if (!url || typeof url !== "string") return null;
    const normalized = url.trim();
    if (!normalized) return null;
    return MUSIC_TRACKS.find((t) => {
        if (!t.url) return false;
        if (t.url === normalized) return true;
        try {
            return decodeURI(t.url) === decodeURI(normalized);
        } catch {
            return false;
        }
    }) || null;
}
