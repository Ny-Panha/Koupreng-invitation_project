const asset = name => `/creative-assets/botanical-heritage-${name}.webp`;
const photo = index => `/templates/royal-garden/v4/pich-pisey/photo-${String(index).padStart(2, "0")}-1280.webp`;
const ink = "#4e2430";
const ivory = "#faf4e7";
const section = { width: 92, padding: 28 };
const paper = { ...section, background: ivory, texture: asset("ivory"), repeatTexture: true, radius: 18 };

function block(id, type, props = {}, style = {}, settings = {}) {
  return { id, type, props, style, ...settings };
}

const cover = block("garden-cover", "ORNATE_COVER", {
  asset: asset("mountain-garden"), alt: "A garden path with crimson flowers overlooking a mountain lake", coverPhoto: false,
  frame: asset("carved-frame"), frameMask: asset("carved-frame-mask"),
  bird: asset("sunbird"), petals: "/creative-assets/single-lotus-petal.webp", scalloped: true,
  glint: "/templates/khmer-floral-gold/effects/gold-star.webp", butterfly: "/creative-assets/golden-birdwing.webp",
  caption: "You are warmly invited", captionKm: "សូមគោរពអញ្ចើញ",
  label: "Invitation details", labelKm: "ព័ត៌មានសំបុត្រអញ្ជើញ",
}, { padding: 0, color: ivory, font: "cormorant-garamond" }, {
  motion: { preset: "fade", duration: 450, trigger: "open" },
});

const monogram = block("garden-monogram", "MONOGRAM", {
  asset: asset("relief-medallion"), gate: asset("gilded-gate"), lantern: "/creative-assets/lotus-brass-lantern.webp",
}, { ...section, padding: 25, color: ink, font: "moul", background: "#a3ad88", texture: asset("woven-lattice") });

const title = block("garden-title", "TITLE_LOCKUP", {
  text: "Our Wedding", textKm: "សិរីមង្គលអាពាហ៍ពិពាហ៍",
  asset: asset("gold-flourish"), coupleLogo: true, khmerFont: "moul", englishFont: "great-vibes",
}, { ...paper, color: "#74502b" });

const invitation = block("garden-invitation", "GROUP", { bilingual: true }, { ...section, gap: 12 }, { children: [
  block("garden-invitation-heading", "HEADING", {
    text: "Wedding Invitation", textKm: "សិរីមង្គលអាពាហ៍ពិពាហ៍",
  }, { padding: 0, color: ink }),
  block("garden-families", "FAMILY", { text: "Our families", textKm: "ក្រុមគ្រួសាររបស់យើង" }, { padding: 4 }),
  block("garden-invitation-message", "CUSTOM_TEXT", {
    text: "Please join our families as we begin our life together and share an evening of ceremony, dinner and celebration.",
    textKm: "យើងខ្ញុំសូមគោរពអញ្ជើញលោកអ្នកចូលរួមក្នុងពិធីមង្គលការ និងពិសាអាហារជាមួយក្រុមគ្រួសាររបស់យើងខ្ញុំ។",
  }, { padding: 0, leading: 1.85 }),
  block("garden-date", "EVENT_DETAILS", { text: "The wedding day", textKm: "ថ្ងៃមង្គលការ" }, { padding: 10, color: ink }),
] });

const agenda = block("garden-agenda", "SCHEDULE", { text: "Ceremony and celebration", textKm: "កម្មវិធីមង្គលការ" }, section);
const venue = block("garden-venue", "MAP", {
  text: "Venue", textKm: "ទីតាំងកម្មវិធី", label: "Get directions", labelKm: "មើលផ្លូវ", embed: true, satellite: true,
}, section);
const gift = block("garden-gift", "BANK_QR", {
  text: "Wedding gifts", textKm: "ចំណងដៃអាពាហ៍ពិពាហ៍",
  caption: "If you wish to send a gift, please use the details provided by our families.",
  captionKm: "ប្រសិនបើលោកអ្នកមានបំណងផ្ញើចំណងដៃ សូមប្រើព័ត៌មានដែលក្រុមគ្រួសារយើងខ្ញុំបានផ្ដល់ជូន។",
}, section, { hostCanHide: true });
const gallery = block("garden-gallery", "GALLERY", {
  text: "Memories", textKm: "រូបភាពអនុស្សាវរីយ៍", editorial: true,
  asset: photo(8), assetTwo: photo(1), assetThree: photo(12), assetFour: photo(11),
  assetFive: photo(2), assetSix: photo(9), assetSeven: photo(3),
}, section, { hostCanHide: true });
const story = block("garden-letter", "GROUP", {}, { ...section, gap: 14 }, { hostCanHide: true, children: [
  block("garden-story", "STORY", { text: "Our story", textKm: "រឿងរ៉ាវរបស់យើង" }, { padding: 0 }),
  block("garden-divider", "ORNAMENT", { asset: asset("divider") }, { width: 50, padding: 0 }),
  block("garden-thanks-heading", "HEADING", { text: "With gratitude", textKm: "លិខិតថ្លែងអំណរគុណ" }, { padding: 0 }),
  block("garden-thanks", "CUSTOM_TEXT", {
    text: "Your presence and blessings mean so much to us. Thank you for being part of this day.",
    textKm: "វត្តមាន និងពរជ័យរបស់លោកអ្នកមានអត្ថន័យយ៉ាងធំធេងសម្រាប់យើងខ្ញុំ។ សូមអរគុណដែលបានចូលរួមក្នុងថ្ងៃដ៏ពិសេសនេះ។",
  }, { padding: 0, leading: 1.85 }),
] });

export const botanicalStarter = {
  id: "botanical-heritage", names: ["Royal Botanical Heritage", "រុក្ខជាតិមរតករាជវង្ស"],
  image: asset("mountain-garden"), event: "WEDDING", premium: true,
};

export const botanicalPresets = [
  [cover, "Mountain garden cover", "គម្របសួនជាប់បឹងភ្នំ", "mountain-garden"],
  [monogram, "Oval monogram", "អក្សរកាត់រាងពងក្រពើ", "relief-medallion"],
  [title, "Ceremonial Khmer title", "ចំណងជើងពិធីជាខ្មែរ", "gold-flourish"],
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
    theme: { background: "#e9e8dc", color: "#352e25", accent: "#702e43", font: "noto-serif-khmer" },
    opening: { enabled: true, style: "botanical-cinematic", duration: 15000, artwork: asset("damask-paper"),
      title: "Wedding invitation", titleKm: "សិរីសួស្តីអាពាហ៍ពីពាហ៍",
      label: "Open invitation", labelKm: "សូមគោរពអញ្ចើញ" },
    host: { font: true, accent: true, motion: true, visibility: true },
    components: structuredClone([
      cover, monogram,
      block("garden-paper", "GROUP", { editorialPaper: true, bird: asset("sunbird") },
        { padding: 0, gap: 28, background: "#e3e6d6", texture: asset("damask-paper"), repeatTexture: true }, { children: [
        invitation, block("garden-calendar", "COUNTDOWN", {}, section), agenda, venue, gift, gallery, story,
        block("garden-rsvp", "RSVP", {}, section),
      ] }),
    ]),
  };
}

export function canUpgradeBotanicalDocument(document) {
  return document.opening?.style === "botanical-cinematic" &&
    document.components.some(node => node.id === "garden-cover" && node.type === "ORNATE_COVER") &&
    document.components.some(node => node.id === "garden-cover" && !node.props.scalloped
      || node.id === "garden-title" && !node.props.coupleLogo);
}

export function upgradeBotanicalDocument(document) {
  if (!canUpgradeBotanicalDocument(document)) return document;
  const patches = {
    "garden-cover": node => ({ ...node, props: {
      ...node.props,
      ...(node.props.asset === asset("wetland") ? { asset: cover.props.asset, alt: cover.props.alt, coverPhoto: false } : {}),
      ...(node.props.frame === asset("arch") ? { frame: cover.props.frame, frameMask: cover.props.frameMask } : {}),
      glint: node.props.glint || cover.props.glint,
      butterfly: node.props.butterfly || cover.props.butterfly,
      scalloped: true,
    } }),
    "garden-monogram": node => ({ ...node, props: { gate: monogram.props.gate, lantern: monogram.props.lantern, ...node.props,
      ...(node.props.asset === asset("medallion") ? { asset: monogram.props.asset } : {}) },
      style: node.style?.texture === asset("sage") ? monogram.style : node.style }),
    "garden-title": node => ({ ...node, props: { ...node.props,
      ...(node.props.asset === asset("divider") ? { asset: title.props.asset } : {}),
      coupleLogo: true, khmerFont: node.props.khmerFont || title.props.khmerFont, englishFont: node.props.englishFont || title.props.englishFont,
      ...(node.props.caption === "We would be honored to celebrate with you" ? { caption: "", captionKm: "" } : {}),
    } }),
    "garden-paper": node => ({ ...node, props: { editorialPaper: true, bird: asset("sunbird"), ...node.props },
      style: node.style?.texture === asset("sage")
        ? { ...node.style, texture: asset("damask-paper"), background: "#e3e6d6" } : node.style }),
    "garden-venue": node => ({ ...node, props: { satellite: true, ...node.props } }),
    "garden-gallery": node => node.props.asset === asset("pavilion") && node.props.assetTwo === asset("offerings")
      ? { ...node, props: { ...gallery.props, text: node.props.text, textKm: node.props.textKm } } : node,
  };
  const upgrade = nodes => nodes.map(node => {
    const next = Object.hasOwn(patches, node.id) ? patches[node.id](node) : node;
    return next.children ? { ...next, children: upgrade(next.children) } : next;
  });
  return { ...document, components: upgrade(document.components), opening: {
    ...document.opening, artwork: document.opening.artwork || asset("damask-paper"),
    duration: [4300, 24000, 27000].includes(document.opening.duration) ? 15000 : document.opening.duration,
  } };
}
