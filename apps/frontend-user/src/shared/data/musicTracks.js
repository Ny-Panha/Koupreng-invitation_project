import instrumentalWedding from "../../assets/music/Instrumental Wedding Music (VioSounds Cover).m4a";
import waitingDay from "../../assets/music/ថ្ងៃដែលរង់ចាំ.mp3";

export const BOTANICAL_MUSIC_TRACK_ID = "chiwawa-pure-love";
export const BOTANICAL_MUSIC_URL = encodeURI("/music/CHIWAWA_ស្នេហ៍បរិសុទ្ធ_Seng_&_Cho.mp3");
export const PALACE_MUSIC_TRACK_ID = "palace-sneha-thomada";
export const PALACE_MUSIC_URL = encodeURI("/music/ស្នេហ៍ធម្មតា_.mp3");

/**
 * Wedding background music tracks.
 * Each track has an id, name, and url (imported asset or remote URL).
 */
export const MUSIC_TRACKS = [
    {
        id: "waiting-day",
        name: "ថ្ងៃដែលរង់ចាំ",
        description: "បទភ្លេងគំរូសម្រាប់សន្លឹកការខ្មែរ",
        url: waitingDay,
    },
    {
        id: "nisai",
        name: "Nisai — និស្ស័យ",
        description: "Royal Garden Cinematic soundtrack",
        url: "/music/Nisai-និស្ស័យ.mp3",
    },
    {
        id: "instrumental-wedding",
        name: "Instrumental Wedding (VioSounds)",
        description: "តន្ត្រី violin កក់ក្ដៅ សមរម្យសម្រាប់ពិធីបុរាណ",
        url: instrumentalWedding,
    },
    {
        id: "noly-wedding",
        name: "Noly Record - Wedding Song",
        description: "Wedding song",
        url: "/music/Noly%20Record%20-%20wedding-Song.mp3",
    },
    {
        id: BOTANICAL_MUSIC_TRACK_ID,
        name: "ស្នេហ៍បរិសុទ្ធ — Seng & Cho",
        description: "Royal Botanical Heritage soundtrack",
        url: BOTANICAL_MUSIC_URL,
    },
    {
        id: "pink-palace-courtyard",
        name: "Petals in the Courtyard",
        description: "Original Koupreng instrumental",
        url: "/music/pink-palace-courtyard.mp3",
    },
    {
        id: PALACE_MUSIC_TRACK_ID,
        name: "ស្នេហ៍ធម្មតា",
        description: "Pink Palace Editorial soundtrack",
        url: PALACE_MUSIC_URL,
    },
    {
        id: "none",
        name: "មិនប្រើតន្ត្រី",
        description: "បិទតន្ត្រី background",
        url: null,
    },
];

export function getMusicTrack(id) {
    return MUSIC_TRACKS.find((t) => t.id === id) || MUSIC_TRACKS[0];
}
