import bgMusicUrl from "../assets/audio/celebration-theme.m4a";
import portrait from "../assets/photos/sokha.webp";
import cake from "../assets/photos/birthday-cake.webp";
import toast from "../assets/photos/birthday-toast.webp";
import dinner from "../assets/photos/birthday-dinner.webp";

export const demoContent = {
  templateId: "birthday-la-vie-001",
  templateCode: "la-vie",
  monogram: "LV",
  celebrant: {
    nameKm: "សុខា វឌ្ឍនា",
    nameEn: "Sokha Vathana",
    age: 25,
    ageKm: "២៥",
    titleKm: "រីករាយពិធីខួបកំណើត",
    titleEn: "ROYAL BIRTHDAY CELEBRATION",
    subtitleKm: "គម្រប់ខួប ២៥ ឆ្នាំ",
    subtitleEn: "25th Milestone Soirée",
    portrait: portrait,
    welcomeKm:
      "ដោយក្តីរីករាយ និងមោទនភាព យើងខ្ញុំសូមគោរពអញ្ជើញភ្ញៀវកិត្តិយស មិត្តភក្តិ និងក្រុមគ្រួសារ ចូលរួមអបអរសាទររាត្រីខួបកំណើតដ៏កក់ក្តៅនេះ។",
    welcomeEn:
      "With warmth and gratitude, you are warmly invited to an evening of champagne, music, and cherished memories celebrating a golden milestone.",
  },
  guest: {
    salutationKm: "សូមគោរពអញ្ជើញ",
    salutationEn: "Cordially Inviting",
    nameKm: "ភ្ញៀវកិត្តិយស",
    nameEn: "Honored Guest",
  },
  date: {
    iso: "2027-11-23T17:00:00+07:00",
    displayKm: "២៣.១១.២០២៧",
    displayEn: "23 . 11 . 2027",
    pillDayKm: "អង្គារ",
    pillDayEn: "Tuesday",
    pillDateKm: "២៣ វិច្ឆិកា",
    pillDateEn: "23 November",
    year: 2027,
    monthIndex: 10, // November (0-indexed)
    dayOfMonth: 23,
    monthLabelKm: "វិច្ឆិកា ២០២៧",
    monthLabelEn: "November 2027",
  },
  venue: {
    nameKm: "សណ្ឋាគារ រ៉ូយ៉ាល់ ផាលេស ភ្នំពេញ",
    nameEn: "The Royal Pavilion, Phnom Penh",
    addressKm: "ផ្លូវ ៣៤៧ កែងផ្លូវ ៥២៨ សង្កាត់បឹងកក់១ ខណ្ឌទួលគោក រាជធានីភ្នំពេញ",
    addressEn: "St. 347 & 528, Boeung Kak 1, Toul Kork, Phnom Penh",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Street+347+and+528+Toul+Kork+Phnom+Penh",
  },
  schedule: [
    {
      id: "dinner",
      timeKm: "០៥:០០ – ០៦:៣០ ល្ងាច",
      timeEn: "05:00 – 06:30 PM",
      titleKm: "ទទួលភ្ញៀវ និងពិសាភោជនាហារពេលល្ងាច",
      titleEn: "Guest Arrival & Evening Dinner",
      icon: "utensils",
    },
    {
      id: "cake",
      timeKm: "០៦:៣០ – ០៧:០០ ល្ងាច",
      timeEn: "06:30 – 07:00 PM",
      titleKm: "កាត់នំខួបកំណើត បើកកាដូ និងថតរូប",
      titleEn: "Cake Cutting, Toast & Portraits",
      icon: "cake",
    },
    {
      id: "party",
      timeKm: "០៧:០០ – ០៨:០០ យប់",
      timeEn: "07:00 – 08:00 PM",
      titleKm: "តន្ត្រីផ្ទាល់ ល្បែងកម្សាន្ត និងរាំលេង",
      titleEn: "Live Music, Games & Celebration",
      icon: "music",
    },
    {
      id: "farewell",
      timeKm: "០៨:០០ – ០៨:៣០ យប់",
      timeEn: "08:00 – 08:30 PM",
      titleKm: "ថ្លែងអំណរគុណ និងបញ្ចប់កម្មវិធី",
      titleEn: "Closing Toast & Farewell",
      icon: "sparkles",
    },
  ],
  dressCode: {
    titleKm: "សម្លៀកបំពាក់",
    titleEn: "Dress Code",
    subtitleKm: "សូមអញ្ជើញស្លៀកពាក់តាមពណ៌ប្រចាំកម្មវិធី ដើម្បីបង្កើនភាពស្រស់ស្អាតនៃរាត្រីនេះ",
    subtitleEn: "We kindly suggest attire in our evening palette to harmonize the celebration",
    themeTitleKm: "រាត្រីខ្មៅ និងមាស (Black & Gold Elegance)",
    themeTitleEn: "Black & Gold Evening Elegance",
    themeDescKm: "សម្លៀកបំពាក់ផ្លូវការ ឬសំលៀកបំពាក់រាត្រីពណ៌ខ្មៅ មាស ឬសាំប៉ាញ។",
    themeDescEn: "Formal evening wear or cocktail attire in obsidian black, brushed gold, or champagne.",
    swatches: [
      { hex: "#0C0C0F", nameKm: "ខ្មៅរាត្រី", nameEn: "Obsidian" },
      { hex: "#D4AF37", nameKm: "មាសប្រណិត", nameEn: "Royal Gold" },
      { hex: "#E8D297", nameKm: "សាំប៉ាញ", nameEn: "Champagne" },
      { hex: "#F5EFE3", nameKm: "ភ្លុកស", nameEn: "Warm Ivory" },
    ],
  },
  gallery: [
    {
      id: "g1",
      src: portrait,
      captionKm: "រូបថតម្ចាស់ខួប",
      captionEn: "Birthday portrait",
    },
    {
      id: "g2",
      src: cake,
      captionKm: "ទៀនលើនំខួបកំណើត",
      captionEn: "Birthday candles",
    },
    {
      id: "g3",
      src: toast,
      captionKm: "លើកកែវជាមួយមិត្តភក្តិ",
      captionEn: "A toast with friends",
    },
    {
      id: "g4",
      src: dinner,
      captionKm: "អាហារពេលល្ងាចក្រោមពន្លឺទៀន",
      captionEn: "Dinner by candlelight",
    },
  ],
  initialWishes: [
    {
      id: "w1",
      author: "ដារ៉ា និងគ្រួសារ",
      message: "សូមជូនពរឱ្យមានសុខភាពល្អ សំណាងល្អ និងសម្រេចគ្រប់បំណងប្រាថ្នាក្នុងជីវិតជានិច្ច!",
      createdAt: "មុននេះបន្តិច",
    },
    {
      id: "w2",
      author: "Sreynit Ch.",
      message: "Happy 25th Birthday! Wishing you a golden year ahead filled with love, success, and laughter.",
      createdAt: "2h ago",
    },
    {
      id: "w3",
      author: "វិសាល & ម៉ាលី",
      message: "រីករាយថ្ងៃខួបកំណើត! ជួបគ្នារាត្រីថ្ងៃអង្គារណា។",
      createdAt: "Yesterday",
    },
  ],
  musicUrl: bgMusicUrl,
};
