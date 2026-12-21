export const OLIVE_STYLE = "royal-silk";
export const OLIVE_CODE = "angkor-olive-royale";
export const OLIVE_MEDIA = `/templates/${OLIVE_CODE}`;
export const isOlivePresentation = document => document?.opening?.style === OLIVE_STYLE;
export const oliveText = (english, en, km) => english ? en : km;

const SECTIONS = {
  FAMILY: "family", STORY: "story", EVENT_FILM: "preWeddingVideo", VIDEO: "preWeddingVideo", GALLERY: "gallery",
  COUNTDOWN: "countdown", EVENT_DETAILS: "eventInfo", SCHEDULE: "schedule", MAP: "map",
  DRESS_CODE: "dressCode", RSVP: "rsvp", WISHES: "wishes", BANK_QR: "gift", CLOSING: "closing",
};

export function oliveSection(node) {
  if (node.id === "olive-formal") return "invitation";
  if (node.id === "olive-save-date") return "saveTheDate";
  return SECTIONS[node.type];
}

export function orderOliveSections(nodes, sectionOrder) {
  if (!Array.isArray(sectionOrder) || !sectionOrder.length) return nodes;
  const rank = node => sectionOrder.indexOf(oliveSection(node));
  const ranked = nodes.filter(node => node.type !== "CLOSING" && rank(node) >= 0)
    .sort((a, b) => rank(a) - rank(b));
  let position = 0;
  return nodes.map(node => node.type !== "CLOSING" && rank(node) >= 0 ? ranked[position++] : node);
}

export function oliveNames(content, english) {
  return [
    english ? content.groomNameEn || content.groomEn || content.groomName || content.groom || content.couple?.groom
      : content.localizedContentV1?.km?.groomName || content.groomName || content.groom || content.couple?.groom,
    english ? content.brideNameEn || content.brideEn || content.brideName || content.bride || content.couple?.bride
      : content.localizedContentV1?.km?.brideName || content.brideName || content.bride || content.couple?.bride,
  ].filter(Boolean);
}

export function oliveMonogram(content, english) {
  const configured = content.coupleMonogram;
  if (configured?.enabled && configured.text?.trim()) return configured.text.trim();
  const locale = english ? "en" : "km";
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(locale, { granularity: "grapheme" }) : null;
  return oliveNames(content, english).map(name => {
    const first = name.trim().split(/\s+/u)[0];
    return (segmenter ? segmenter.segment(first).containing(0)?.segment : first)?.toLocaleUpperCase(locale);
  }).filter(Boolean).join(" · ");
}

export function oliveDemo(english) {
  const copy = (en, km) => oliveText(english, en, km);
  return {
    languageMode: english ? "EN" : "KH",
    groomName: copy("Dara", "តារា"), brideName: copy("Sophea", "សុភា"),
    groomNameEn: "Dara", brideNameEn: "Sophea",
    eventDate: "2027-12-19", eventTime: "16:00", eventTimezone: "Asia/Phnom_Penh",
    venueName: copy("Siem Reap", "សៀមរាប"), venueAddress: copy("Siem Reap, Cambodia", "សៀមរាប ប្រទេសកម្ពុជា"),
    googleMapUrl: "https://www.google.com/maps/search/?api=1&query=Siem+Reap%2C+Cambodia",
    coverImage: `${OLIVE_MEDIA}/portrait.webp`,
    gallery: [
      { src: `${OLIVE_MEDIA}/portrait.webp`, thumbnail: `${OLIVE_MEDIA}/portrait-small.webp`, alt: copy("Couple in ivory Cambodian wedding attire", "គូស្វាមីភរិយាស្លៀកសម្លៀកបំពាក់អាពាហ៍ពិពាហ៍ខ្មែរ") },
      { src: `${OLIVE_MEDIA}/hands.webp`, alt: copy("Joined hands and embroidered Khmer silk", "ដៃកាន់គ្នា និងក្រណាត់សូត្រប៉ាក់ខ្មែរ") },
      { src: `${OLIVE_MEDIA}/stationery.webp`, alt: copy("Olive wax seal and ivory ribbon", "ត្រាក្រមួនពណ៌អូលីវ និងខ្សែបូពណ៌ភ្លុក") },
    ],
    schedule: [
      { id: "arrival", time: "15:30", title: "ការទទួលភ្ញៀវ", titleEn: "Guest arrival" },
      { id: "ceremony", time: "16:00", title: "ពិធីសិរីមង្គលអាពាហ៍ពិពាហ៍", titleEn: "Wedding ceremony" },
      { id: "reception", time: "18:00", title: "ពិធីពិសាភោជនាហារ", titleEn: "Reception" },
    ],
    demoWishes: [],
  };
}

export function oliveQuality(device) {
  if (device.reducedMotion) return "static";
  if (device.saveData || (device.memory && device.memory < 4) || (device.cores && device.cores < 4)) return "low";
  if (device.memory >= 8 && device.cores >= 8) return "high";
  return "balanced";
}
