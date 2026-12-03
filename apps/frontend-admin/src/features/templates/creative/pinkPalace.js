const art = name => `/creative-assets/pink-palace-${name}.webp`;

export const pinkPalaceStarter = {
  id: "pink-palace-editorial",
  names: ["Pink Palace Editorial", "វិមានពណ៌ផ្កាឈូក"],
  event: "WEDDING",
  category: "LUXURY",
  direction: "Palace editorial",
  image: art("poster"),
  premium: true,
  featured: false,
  description: "Carved ivory architecture, garden roses and a dimensional palace-door opening.",
  descriptionKm: "ក្លោងទ្វារពណ៌ភ្លុក ផ្កាកុលាប និងលំដាប់បើកទ្វារវិមានបីវិមាត្រ។",
};

const wine = "#67263e";
const section = { width: 88, padding: 18, color: wine };
const block = (id, type, props = {}, style = {}, extra = {}) => ({ id: `palace-${id}`, type, props, style, ...extra });
const imageLayer = (slot, filename) => block(slot, "PALACE_LAYER", { slot, asset: art(filename) });
const show = { preset: "rise", duration: 510, trigger: "scroll", easing: "ease-out" };
const editableSection = (id, type, props) => block(id, type, props, section, { motion: show, hostCanHide: true });

export function pinkPalaceDocument(base) {
  return {
    ...base,
    navigation: true,
    theme: { background: "#f5e9e7", color: "#4d3235", accent: wine, font: "noto-serif-khmer" },
    opening: {
      enabled: true, style: "palace-editorial", duration: 8000,
      title: "The Wedding Invitation", titleKm: "សិរីមង្គលអាពាហ៍ពិពាហ៍",
      label: "Open invitation", labelKm: "សូមគោរពអញ្ចើញ",
    },
    host: { accent: true, font: true, visibility: true, motion: true },
    components: [
      block("stage", "PALACE_STAGE", {
        perspective: 860, doorAngle: 78, doorTravel: 62, doorStart: 18, doorEnd: 42,
        nameStart: 43, nameHold: 71, easing: "ease-in-out",
        caption: "Save the Date", captionKm: "សូមរក្សាទុកកាលបរិច្ឆេទ",
        guestLabel: "With honor, we invite", guestLabelKm: "សូមគោរពអញ្ជើញ",
        englishFont: "great-vibes", khmerFont: "moulpali",
        musicEnabled: true, musicOnOpen: true, musicLoop: true, musicVolume: 45,
        musicTitle: "Petals in the Courtyard", musicArtist: "Koupreng",
      }, { color: wine }, { children: [
        imageLayer("paper", "pink-wash"),
        imageLayer("door-left", "door-left"),
        imageLayer("door-right", "door-right"),
        imageLayer("arch", "ivory-arch"),
        imageLayer("crest", "floral-crest"),
        imageLayer("flowers-left", "bouquet-left"),
        imageLayer("flowers-right", "bouquet-right"),
        block("monogram", "PALACE_MONOGRAM", {
          layout: "intertwined", flourish: "laurel", englishFont: "great-vibes", khmerFont: "moulpali",
          secondOffset: 8, firstRotation: -8, secondRotation: 9,
        }, { color: wine }),
      ] }),
      block("invitation", "GROUP", {}, { ...section, padding: 8, gap: 13 }, { children: [
        block("intro-title", "HEADING", { text: "Wedding Invitation", textKm: "សិរីមង្គលអាពាហ៍ពិពាហ៍" }, { padding: 0, font: "moulpali" }),
        block("family", "FAMILY", { text: "Together with our families", textKm: "តាងនាមគ្រួសារយើងខ្ញុំ" }, { padding: 0 }),
        block("wording", "CUSTOM_TEXT", { text: "We request the honor of your presence at the celebration of our marriage.",
          textKm: "យើងខ្ញុំសូមគោរពអញ្ជើញលោកអ្នកចូលរួមជាភ្ញៀវកិត្តិយសក្នុងពិធីអាពាហ៍ពិពាហ៍របស់យើងខ្ញុំ។" }, { padding: 0, leading: 1.85 }),
        block("date-divider", "DIVIDER", {}, { padding: 2, color: "#a46176" }),
        block("event-date", "EVENT_DETAILS", { text: "The wedding day", textKm: "ថ្ងៃមង្គលការ" }, { padding: 7 }),
      ] }),
      editableSection("countdown", "COUNTDOWN", { text: "Counting Down to the Big Day", textKm: "រាប់ថយក្រោយដល់ថ្ងៃមង្គលការ",
        completed: "We’re married!", completedKm: "យើងបានរៀបអាពាហ៍ពិពាហ៍ហើយ!" }),
      editableSection("gallery", "GALLERY", {
        text: "Captured Moments", textKm: "រូបភាពអនុស្សាវរីយ៍", editorial: true,
        asset: art("memory-1"), assetTwo: art("memory-2"), assetThree: art("memory-3"),
        assetFour: art("memory-4"), assetFive: art("memory-5"), assetSix: art("memory-6"), assetSeven: art("memory-7"), assetEight: art("memory-8"),
      }),
      editableSection("agenda", "SCHEDULE", { text: "The Wedding Schedule", textKm: "កម្មវិធីមង្គលការ" }),
      editableSection("venue", "MAP", { text: "The Venue", textKm: "ទីតាំងកម្មវិធី", label: "Get directions", labelKm: "បើកផែនទី", embed: true }),
      editableSection("gift", "BANK_QR", { text: "Wedding Gifts", textKm: "ចំណងដៃ",
        caption: "Your presence is our greatest gift.", captionKm: "វត្តមានរបស់លោកអ្នកជាកិត្តិយសដ៏ធំធេងសម្រាប់យើងខ្ញុំ។" }),
      editableSection("letter", "CLOSING", { text: "Thank you for sharing this day with us.",
        textKm: "សូមអរគុណដែលបានចូលរួមក្នុងថ្ងៃដ៏ពិសេសរបស់យើងខ្ញុំ។" }),
      editableSection("wishes", "WISHES", {}),
      block("rsvp", "RSVP", {}, section),
    ],
  };
}

const [stage, invitation, countdown, gallery, agenda] = pinkPalaceDocument({}).components;
const monogram = stage.children.find(component => component.type === "PALACE_MONOGRAM");
export const pinkPalacePresets = [
  [stage, ["Palace opening", "ការបើកទ្វារវិមាន"], "poster"],
  [monogram, ["Ornamental initials", "អក្សរកាត់លម្អ"], "floral-crest"],
  [imageLayer("column-left", "fluted-column"), ["Ivory column", "សសរពណ៌ភ្លុក"], "fluted-column"],
  [imageLayer("cornice", "cornice"), ["Carved cornice", "ជាយឆ្លាក់"], "cornice"],
  [invitation, ["Formal invitation", "សំបុត្រអញ្ជើញផ្លូវការ"], "ivory-paper"],
  [countdown, ["Wedding countdown", "រាប់ថយក្រោយ"], "sage-sprig"],
  [gallery, ["Editorial gallery", "រូបភាពអនុស្សាវរីយ៍"], "memory-1"],
  [agenda, ["Ceremony schedule", "កម្មវិធីមង្គលការ"], "rose-swag"],
].map(([component, names, image]) => ({ component, names, image: art(image) }));
