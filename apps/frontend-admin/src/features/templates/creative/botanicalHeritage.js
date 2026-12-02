const asset = name => `/creative-assets/botanical-heritage-${name}.webp`;
const ink = "#4e2430";
const ivory = "#faf4e7";
const section = { width: 92, padding: 28 };
const paper = { ...section, background: ivory, texture: asset("ivory"), repeatTexture: true, radius: 18 };

function block(id, type, props = {}, style = {}, settings = {}) {
  return { id, type, props, style, ...settings };
}

const cover = block("garden-cover", "ORNATE_COVER", {
  asset: asset("wetland"), alt: "A Cambodian lotus wetland at dawn", coverPhoto: true,
  frame: asset("arch"), florals: asset("lotus"), bird: asset("sunbird"), petals: asset("petals"),
  caption: "Together with our families", captionKm: "ជាមួយក្រុមគ្រួសាររបស់យើង",
  label: "Invitation details", labelKm: "ព័ត៌មានសំបុត្រអញ្ជើញ",
}, { padding: 0, color: ivory, font: "cormorant-garamond" }, {
  motion: { preset: "fade", duration: 450, trigger: "open" },
});

const monogram = block("garden-monogram", "MONOGRAM", {
  asset: asset("medallion"), florals: asset("lotus"),
}, { ...section, padding: 25, color: ink, font: "cormorant-garamond", texture: asset("sage"), repeatTexture: true });

const title = block("garden-title", "TITLE_LOCKUP", {
  text: "Our Wedding", textKm: "សិរីមង្គលអាពាហ៍ពិពាហ៍",
  caption: "We would be honored to celebrate with you", captionKm: "យើងខ្ញុំមានកិត្តិយសដែលបានប្រារព្ធពិធីជាមួយលោកអ្នក",
  asset: asset("divider"),
}, { ...paper, color: "#74502b" });

const invitation = block("garden-invitation", "GROUP", {}, paper, { children: [
  block("garden-invitation-message", "CUSTOM_TEXT", {
    text: "Please join our families as we begin our life together and share an evening of ceremony, dinner and celebration.",
    textKm: "យើងខ្ញុំសូមគោរពអញ្ជើញលោកអ្នកចូលរួមក្នុងពិធីមង្គលការ និងពិសាអាហារជាមួយក្រុមគ្រួសាររបស់យើងខ្ញុំ។",
  }, { padding: 0, leading: 1.85 }),
  block("garden-families", "FAMILY", { text: "Our families", textKm: "ក្រុមគ្រួសាររបស់យើង" }, { padding: 4 }),
  block("garden-date", "EVENT_DETAILS", { text: "The wedding day", textKm: "ថ្ងៃមង្គលការ" }, { padding: 10, color: ink }),
] });

const agenda = block("garden-agenda", "SCHEDULE", { text: "Ceremony and celebration", textKm: "កម្មវិធីមង្គលការ" }, paper);
const venue = block("garden-venue", "MAP", {
  label: "Get directions", labelKm: "មើលផ្លូវ", embed: true,
}, section);
const gift = block("garden-gift", "BANK_QR", {
  text: "Wedding gifts", textKm: "ចំណងដៃអាពាហ៍ពិពាហ៍",
  caption: "If you wish to send a gift, please use the details provided by our families.",
  captionKm: "ប្រសិនបើលោកអ្នកមានបំណងផ្ញើចំណងដៃ សូមប្រើព័ត៌មានដែលក្រុមគ្រួសារយើងខ្ញុំបានផ្ដល់ជូន។",
}, paper, { hostCanHide: true });
const gallery = block("garden-gallery", "GALLERY", {
  text: "Memories", textKm: "រូបភាពអនុស្សាវរីយ៍", editorial: true,
  asset: asset("pavilion"), assetTwo: asset("offerings"), assetThree: asset("wetland"),
}, section, { hostCanHide: true });
const story = block("garden-letter", "GROUP", {}, paper, { hostCanHide: true, children: [
  block("garden-story", "STORY", { text: "Our story", textKm: "រឿងរ៉ាវរបស់យើង" }, { padding: 0 }),
  block("garden-divider", "ORNAMENT", { asset: asset("divider") }, { width: 50, padding: 0 }),
  block("garden-thanks", "CUSTOM_TEXT", {
    text: "Your presence and blessings mean so much to us. Thank you for being part of this day.",
    textKm: "វត្តមាន និងពរជ័យរបស់លោកអ្នកមានអត្ថន័យយ៉ាងធំធេងសម្រាប់យើងខ្ញុំ។ សូមអរគុណដែលបានចូលរួមក្នុងថ្ងៃដ៏ពិសេសនេះ។",
  }, { padding: 0, leading: 1.85 }),
] });

export const botanicalStarter = {
  id: "botanical-heritage", names: ["Royal Botanical Heritage", "រុក្ខជាតិមរតករាជវង្ស"],
  image: asset("poster"), event: "WEDDING", premium: true,
};

export const botanicalPresets = [
  [cover, "Lotus arch cover", "គម្របស៊ុមកោងផ្កាឈូក", "poster"],
  [monogram, "Oval monogram", "អក្សរកាត់រាងពងក្រពើ", "medallion"],
  [title, "Ceremonial Khmer title", "ចំណងជើងពិធីជាខ្មែរ", "divider"],
  [invitation, "Family invitation", "សំបុត្រអញ្ជើញគ្រួសារ", "sage"],
  [agenda, "Wedding program", "កម្មវិធីមង្គលការ", "ivory"],
  [venue, "Venue and map", "ទីតាំង និងផែនទី", "pavilion"],
  [gift, "Wedding gift card", "កាតចំណងដៃ", "offerings"],
  [gallery, "Editorial gallery", "វិចិត្រសាល", "pavilion"],
  [story, "Story and blessings", "រឿងរ៉ាវ និងពរជ័យ", "lotus"],
].map(([component, en, km, image]) => ({ component, names: [en, km], image: asset(image) }));

export function botanicalDocument(base) {
  return {
    ...base, navigation: true,
    theme: { background: "#e3e8db", color: "#292c20", accent: "#702e43", font: "noto-serif-khmer" },
    opening: { enabled: true, style: "botanical-cinematic", duration: 4300,
      title: "You’re invited", titleKm: "សូមគោរពអញ្ជើញ",
      label: "Open invitation", labelKm: "បើកសំបុត្រអញ្ជើញ" },
    host: { font: true, accent: true, motion: true, visibility: true },
    components: structuredClone([
      cover, monogram, title,
      block("garden-paper", "GROUP", {}, { padding: 0, gap: 28, texture: asset("sage"), repeatTexture: true }, { children: [
        invitation, block("garden-calendar", "COUNTDOWN", {}, section), agenda, venue, gift, gallery, story,
        block("garden-rsvp", "RSVP", {}, section),
      ] }),
    ]),
  };
}
