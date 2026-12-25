import { USER_APP_URL } from "../../../shared/config/runtime";
import { resolveApiBaseUrl } from "../../../shared/api/adminHttpClient";
import { botanicalDocument, botanicalStarter } from "./botanicalHeritage";
import { pinkPalaceDocument, pinkPalaceStarter } from "./pinkPalace";
import angkorMatchaSilk from "./angkorMatchaSilk.json";
import angkorOliveRoyale from "./angkorOliveRoyale.json";

export const creativeMediaUrl = url => {
  if (typeof url !== "string" || !url) return url;
  if (/^\/(creative-assets|templates|music)\//.test(url)) return `${USER_APP_URL}${url}`;
  if (url.startsWith("/uploads/")) {
    const apiBase = resolveApiBaseUrl(import.meta.env.VITE_API_URL);
    if (/^https?:\/\//i.test(apiBase)) {
      try {
        return `${new URL(apiBase).origin}${url}`;
      } catch {
        return url;
      }
    }
  }
  return url;
};

const oliveStarter = {
  id: "angkor-olive-royale",
  names: ["Angkor Olive Royale", "អង្គរអូលីវរាជវង្ស"],
  image: "/templates/angkor-olive-royale/catalog.webp",
  event: "WEDDING",
  premium: true,
};

const matchaStarter = {
  id: "angkor-matcha-silk",
  names: ["Angkor Matcha Silk", "ស្បៃមាសអង្គរ"],
  image: "/templates/angkor-matcha-silk/cover.webp",
  event: "WEDDING",
  premium: true,
};

export const keyFor = () => `node-${crypto.randomUUID()}`;
export const DEVICE_SIZES = { mobile: [390, 760], tablet: [768, 900], desktop: [1200, 800] };
export const COVER_COMPONENT_TYPES = new Set([
  "ORNATE_COVER", "HERO_COVER", "PALACE_STAGE", "PALACE_LAYER", "PALACE_MONOGRAM", "MONOGRAM", "TITLE_LOCKUP",
]);

export function resolveNodeStage(node) {
  if (node?.stage === "cover" || node?.stage === "content") return node.stage;
  return COVER_COMPONENT_TYPES.has(node?.type) ? "cover" : "content";
}

export function withExperienceStage(document, activeStage) {
  return {
    ...document,
    experience: {
      activeStage,
      flow: [
        { id: "cover", type: "COVER", order: 0 },
        { id: "opening", type: "OPENING_TRANSITION", order: 1 },
        { id: "content", type: "INVITATION_CONTENT", order: 2 },
      ],
    },
  };
}

export function changedField(record, key, value) {
  const next = { ...record };
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next;
}
const defaults = {
  HEADING: { binding: "event.title" }, CUSTOM_TEXT: { text: "Invitation message", textKm: "សារអញ្ជើញ" },
  CUSTOM_IMAGE: { coverPhoto: true, alt: "Invitation cover" }, ORNAMENT: { asset: "/creative-assets/garden-sprig.webp" },
  CLOSING: { text: "Thank you for celebrating with us.", textKm: "សូមអរគុណដែលបានចូលរួមអបអរសាទរ។" },
};

export function makeNode(type, props = defaults[type] || {}, style = {}) {
  return { id: keyFor(), type, props: { ...props }, style: { ...style }, ...(["GROUP", "PALACE_STAGE"].includes(type) ? { children: [] } : {}) };
}

export function walkNodes(nodes, depth = 1, parent = null) {
  return nodes.flatMap((node, index) => [{ node, index, parent, depth }, ...walkNodes(node.children || [], depth + 1, node.id)]);
}

export function replaceNode(nodes, id, transform) {
  return nodes.flatMap(node => {
    if (node.id === id) {
      const next = transform(node);
      return next ? [next] : [];
    }
    return [{ ...node, ...(node.children ? { children: replaceNode(node.children, id, transform) } : {}) }];
  });
}

export function insertNode(nodes, node, parent = null, index) {
  const place = items => items.toSpliced(index ?? items.length, 0, node);
  return parent ? replaceNode(nodes, parent, group => ({ ...group, children: place(group.children || []) })) : place(nodes);
}

export function moveNode(nodes, id, parent, index) {
  const previous = walkNodes(nodes).find(row => row.node.id === id);
  if (!previous || id === parent || walkNodes(previous.node.children || []).some(item => item.node.id === parent)) return nodes;
  const targetIndex = parent === previous.parent && index > previous.index ? index - 1 : index;
  if (parent === previous.parent && targetIndex === previous.index) return nodes;
  return insertNode(replaceNode(nodes, id, () => null), previous.node, parent, targetIndex);
}

export function duplicateNode(node) {
  return { ...node, id: keyFor(), ...(node.children ? { children: node.children.map(duplicateNode) } : {}) };
}

export function validTree(nodes, limits) {
  const flat = walkNodes(nodes);
  return flat.length <= limits.components && flat.every(row => row.depth <= limits.depth);
}

export function starterDocument(contract, starter) {
  const base = { schemaVersion: contract.schemaVersion, rendererMode: contract.rendererMode, components: [],
    theme: { background: "#f7f3e9", color: "#253127", accent: "#705822", font: "serif" } };
  if (!starter) return base;
  if (starter === botanicalStarter.id) return botanicalDocument(base);
  if (starter === pinkPalaceStarter.id) return pinkPalaceDocument(base);
  if (starter === matchaStarter.id) return structuredClone(angkorMatchaSilk);
  if (starter === oliveStarter.id) return structuredClone(angkorOliveRoyale);
  const node = makeNode;
  const core = [node("EVENT_DETAILS"), node("MAP"), node("SCHEDULE"), node("GALLERY"), node("RSVP"), node("CLOSING")];
  if (starter === "essential") return { ...base, navigation: true, components: [node("HERO_COVER"), node("DIVIDER"), ...core] };
  if (starter === "birthday") return { ...base, theme: { background: "#f4e3cd", color: "#382635", accent: "#80385d", font: "sans" },
    components: [node("ORNAMENT", { asset: "/creative-assets/lotus.webp" }), node("HERO_COVER"), node("STORY"), ...core] };
  const royal = starter === "royal";
  const theme = royal ? { background: "#263324", color: "#faefd5", accent: "#dfc47d", font: "khmer" }
    : { background: "#f7ede4", color: "#391f2b", accent: "#794959", font: "serif" };
  const ornament = { ...node("ORNAMENT", { asset: royal ? "/creative-assets/garden-sprig.webp" : "/creative-assets/gold-frame.webp" }),
    motion: { preset: "sway", duration: 1000, trigger: "open" } };
  const cover = { ...node("HERO_COVER", {}, { padding: 36, border: theme.accent, radius: 4 }), motion: { preset: "rise", duration: 760, delay: 120, trigger: "open" } };
  return { ...base, theme, navigation: true,
    opening: { enabled: true, duration: 1050, label: "Open invitation", labelKm: "បើកធៀបអញ្ជើញ",
      artwork: royal ? "/creative-assets/garden-envelope.webp" : "/creative-assets/silk-envelope.webp" },
    host: { font: true, accent: true, motion: true, visibility: true },
    components: [ornament, cover, node("FAMILY"), node("STORY"), node("COUNTDOWN"), ...core.slice(0, -2), node("DRESS_CODE"),
      { ...node("BANK_QR"), hostCanHide: true }, ...core.slice(-2, -1), node("WISHES"), ...core.slice(-1)],
  };
}

export const STARTERS = [
  { id: "", names: ["Blank canvas", "ផ្ទាំងទទេ"], event: "WEDDING" },
  botanicalStarter,
  matchaStarter,
  oliveStarter,
  { id: "essential", names: ["Essential Celebration", "ពិធីអបអរសាមញ្ញ"], image: "/creative-assets/essential-cover.webp", event: "OTHER" },
  { id: "royal", names: ["Khmer Royal Botanical", "រុក្ខជាតិរាជវង្សខ្មែរ"], image: "/creative-assets/royal-cover.webp", event: "WEDDING", premium: true },
  { id: "birthday", names: ["Modern Birthday", "ខួបកំណើតទំនើប"], image: "/creative-assets/birthday-cover.webp", event: "BIRTHDAY" },
  { id: "editorial", names: ["Silk & Ink Editorial", "សូត្រ និងទឹកខ្មៅ"], image: "/creative-assets/editorial-cover.webp", event: "WEDDING", premium: true },
  pinkPalaceStarter,
];

export const LABELS = {
  Layout: ["Layout", "ប្លង់"], Text: ["Text", "អត្ថបទ"], Media: ["Media", "មេឌា"], Invitation: ["Invitation", "ធៀបអញ្ជើញ"],
  Decorative: ["Decorative", "ក្បាច់លម្អ"],
  text: ["Text in English", "អត្ថបទជាអង់គ្លេស"], textKm: ["Text in Khmer", "អត្ថបទជាខ្មែរ"],
  binding: ["Data field", "ទិន្នន័យ"], alt: ["Alternative text", "អត្ថបទជំនួស"], asset: ["Library asset", "ឯកសារក្នុងបណ្ណាល័យ"], coverPhoto: ["Use host cover photo", "ប្រើរូបគម្របរបស់ម្ចាស់កម្មវិធី"],
  assetTwo: ["Second gallery image", "រូបទីពីរក្នុងវិចិត្រសាល"], assetThree: ["Third gallery image", "រូបទីបីក្នុងវិចិត្រសាល"],
  label: ["Button label in English", "ស្លាកប៊ូតុងជាអង់គ្លេស"], labelKm: ["Button label in Khmer", "ស្លាកប៊ូតុងជាខ្មែរ"],
  caption: ["Caption in English", "អត្ថបទរងជាអង់គ្លេស"], captionKm: ["Caption in Khmer", "អត្ថបទរងជាខ្មែរ"],
  florals: ["Flowers", "ផ្កា"], bird: ["Bird", "បក្សី"], petals: ["Petals", "ស្រទាប់ផ្កា"],
  embed: ["Offer interactive map", "បង្ហាញផែនទីអន្តរកម្ម"], editorial: ["Editorial gallery layout", "ប្លង់វិចិត្រសាលចម្រុះ"], repeatTexture: ["Tile texture", "រៀបវាយនភាពជាក្បឿង"],
  color: ["Text color", "ពណ៌អក្សរ"], background: ["Background", "ផ្ទៃខាងក្រោយ"], gradient: ["Gradient end color", "ពណ៌ចុងជម្រាល"],
  motif: ["Motif", "ក្បាច់"], padding: ["Padding", "គម្លាតខាងក្នុង"], gap: ["Gap", "ចន្លោះ"], radius: ["Corner radius", "កាំជ្រុង"], width: ["Width (%)", "ទទឹង (%)"],
  opacity: ["Opacity", "ភាពថ្លា"], border: ["Border color", "ពណ៌ស៊ុម"], shadow: ["Shadow", "ស្រមោល"], align: ["Alignment", "តម្រឹម"],
  font: ["Font", "ពុម្ពអក្សរ"], fontSize: ["Font size", "ទំហំអក្សរ"], weight: ["Font weight", "ទម្ងន់អក្សរ"],
  leading: ["Line height", "គម្លាតបន្ទាត់"], tracking: ["Letter spacing", "គម្លាតអក្សរ"], columns: ["Columns", "ជួរឈរ"], hidden: ["Hide", "លាក់"],
  accent: ["Accent color", "ពណ៌លម្អ"], motion: ["Animation", "ចលនា"], visibility: ["Component visibility", "ការបង្ហាញធាតុ"],
  mobile: ["Phone", "ទូរសព្ទ"], tablet: ["Tablet", "ថេប្លេត"], desktop: ["Desktop", "កុំព្យូទ័រ"],
  rise: ["Rise", "រំកិលឡើង"], fade: ["Fade", "បង្ហាញបន្តិចម្តង"], slide: ["Slide", "រំកិល"], scale: ["Scale", "បម្លែងទំហំ"], reveal: ["Reveal", "បើកបង្ហាញ"], sway: ["Sway", "យោល"],
  enter: ["On render", "ពេលបង្ហាញ"], open: ["After opening", "ក្រោយបើក"], scroll: ["On scroll into view", "ពេលអូសមកដល់"],
  serif: ["Serif", "អក្សរជើង"], sans: ["Sans serif", "អក្សរគ្មានជើង"], khmer: ["Moul", "អក្សរមូល"],
  "event.title": ["Event title", "ឈ្មោះកម្មវិធី"], "event.date": ["Date", "កាលបរិច្ឆេទ"], "event.time": ["Time", "ម៉ោង"],
  "event.venue": ["Venue", "ទីតាំង"], "event.address": ["Address", "អាសយដ្ឋាន"], "event.story": ["Story", "រឿងរ៉ាវ"],
  "host.name": ["Host name", "ឈ្មោះម្ចាស់កម្មវិធី"], "wedding.groom": ["Groom", "កូនកំលោះ"], "wedding.bride": ["Bride", "កូនក្រមុំ"],
  "guest.name": ["Guest name", "ឈ្មោះភ្ញៀវ"],
  cover: ["Cover photography", "រូបគម្រប"], frame: ["Frames", "ស៊ុម"],
  botanical: ["Botanical", "រុក្ខជាតិ"], texture: ["Textures", "វាយនភាព"], opening: ["Opening artwork", "រូបភាពបើក"],
  butterfly: ["Butterflies", "មេអំបៅ"], petal: ["Petals", "ស្រទាប់ផ្កា"],
  envelope: ["Envelope", "ស្រោមសំបុត្រ"], "ceremonial-gate": ["Ceremonial gate", "ទ្វារពិធី"],
  "botanical-cinematic": ["Botanical ceremony", "ពិធីក្នុងសួនរុក្ខជាតិ"],
  "palace-editorial": ["Ivory palace doors", "ទ្វារវិមានពណ៌ភ្លុក"],
  "matcha-silk": ["Matcha silk curtains", "វាំងននសូត្រពណ៌បៃតង"],
  "royal-silk": ["Royal Silk Ceremony", "ពិធីស្បៃសូត្ររាជវង្ស"],
  poster: ["Video poster", "រូបគម្របវីដេអូ"],
  gateArtwork: ["Curtain artwork", "រូបវាំងនន"],
  perspective: ["Door perspective (px)", "ជម្រៅទ្វារ (ភីកសែល)"],
  doorAngle: ["Door swing angle (°)", "មុំបើកទ្វារ"],
  buttonArtwork: ["Opening button artwork", "រូបប៊ូតុងបើកសំបុត្រ"],
  gardenEffects: ["Floral and wildlife accents", "ផ្កា និងសត្វលម្អ"],
  flowerCanopy: ["Floral canopy", "ជាយផ្កាខាងលើ"],
  flowerLeftAccent: ["Left floral accent", "ផ្កាលម្អខាងឆ្វេង"],
  flowerRightAccent: ["Right floral accent", "ផ្កាលម្អខាងស្តាំ"],
  flowerCorner: ["Corner flowers", "ផ្កាលម្អតាមជ្រុង"],
  flowerHem: ["Bottom floral garland", "កម្រងផ្កាលម្អខាងក្រោម"],
  doorTravel: ["Door withdrawal (%)", "ចម្ងាយរំកិលទ្វារ (%)"],
  doorStart: ["Door start (% of opening)", "ចំណុចចាប់ផ្តើមបើកទ្វារ (%)"],
  doorEnd: ["Door end (% of opening)", "ចំណុចទ្វារបើកចប់ (%)"],
  nameStart: ["Name reveal (% of opening)", "ចំណុចបង្ហាញឈ្មោះ (%)"],
  nameHold: ["Name exit (% of opening)", "ចំណុចឈ្មោះចាកចេញ (%)"],
  slot: ["Layer position", "ទីតាំងស្រទាប់"],
  flourish: ["Monogram ornament", "ក្បាច់អក្សរកាត់"],
  musicVolume: ["Music volume (%)", "កម្រិតសំឡេងតន្ត្រី (%)"],
  musicOnOpen: ["Play after opening", "ចាក់ពេលបើក"],
  musicLoop: ["Repeat track", "ចាក់ឡើងវិញ"],
  musicEnabled: ["Background music", "តន្ត្រីផ្ទៃខាងក្រោយ"],
  musicAsset: ["Background music track", "បទចម្រៀងផ្ទៃខាងក្រោយ"],
  music: ["Music", "បទចម្រៀង"],
  musicTitle: ["Track title", "ចំណងជើងបទ"],
  musicArtist: ["Artist", "សិល្បករ"],
  coverExit: ["Cover exit", "ចលនាចាកចេញគម្រប"],
  contentEntrance: ["Content entrance", "ចលនាបង្ហាញខ្លឹមសារ"],
  particleEffect: ["Ambient effect", "បែបផែនបរិយាកាស"],
  delay: ["Start delay (ms)", "ពន្យារពេលចាប់ផ្តើម (ms)"],
  stagger: ["Section stagger (ms)", "ចន្លោះបង្ហាញផ្នែក (ms)"],
  easing: ["Easing curve", "ខ្សែកោងល្បឿន"],
  reducedMotionFallback: ["Reduced motion", "កាត់បន្ថយចលនា"],
  audioUrl: ["Opening soundtrack", "ភ្លេងពេលបើកសំបុត្រ"],
  audioOnOpen: ["Start audio on Open click", "ចាប់ផ្តើមភ្លេងពេលចុចបើក"],
  zoom: ["Zoom", "ពង្រីក"],
  "slide-up": ["Slide up", "រំកិលឡើង"],
  curtain: ["Curtain", "វាំងនន"],
  "gate-split": ["Ceremonial gate", "ទ្វារពិធីបើក"],
  flip: ["Card flip", "ត្រឡប់សន្លឹក"],
  none: ["None", "គ្មាន"],
  "gold-dust": ["Gold dust", "លម្អងមាស"],
  "lotus-petals": ["Lotus petals", "ស្រទាប់ផ្កាឈូក"],
  "light-glints": ["Light glints", "ពន្លឺភ្លឺផ្លេក"],
  instant: ["Instant reveal", "បង្ហាញភ្លាមៗ"],
  "ease-out": ["Ease out", "យឺតនៅចុង"],
  "ease-in-out": ["Ease in-out", "យឺតនៅដើម និងចុង"],
  ease: ["Smooth ease", "រលូន"],
  linear: ["Linear", "ថេរ"],
};

export function optionLabel(key, copy) {
  return LABELS[key] ? copy(...LABELS[key]) : key;
}

const fontGroupNames = {
  default: ["Template roles", "ពុម្ពតាមតួនាទី"],
  "khmer-serif": ["Khmer Serif", "អក្សរខ្មែរជើង"],
  "khmer-display": ["Khmer Display", "អក្សរខ្មែរចំណងជើង"],
  "khmer-body": ["Khmer Body", "អក្សរខ្មែរតួអត្ថបទ"],
  "english-serif": ["English Serif", "អក្សរអង់គ្លេសមានជើង"],
  "english-script": ["English Script", "អក្សរអង់គ្លេសសរសេរដៃ"],
  "english-sans": ["English Sans", "អក្សរអង់គ្លេសគ្មានជើង"],
};

export function creativeFontGroups(contract, copy) {
  const catalog = new Map((contract.fontCatalog || []).map(font => [font.id, font]));
  const entries = contract.fonts.map(id => catalog.get(id) || { id, label: optionLabel(id, copy), group: "default" });
  return Object.entries(Object.groupBy(entries, font => font.group))
    .map(([group, fonts]) => ({ group, fonts, label: copy(...fontGroupNames[group]) }));
}

export const fontSpecimen = font => font.group.startsWith("khmer") || font.id === "khmer"
  ? "សិរីមង្គលអាពាហ៍ពិពាហ៍" : "Together in the garden";

export const specimenFamily = font => ({
  serif: "Georgia, 'Noto Serif Khmer', serif",
  sans: "'Kantumruy Pro', system-ui, sans-serif",
  khmer: "'Moul', 'Kantumruy Pro', serif",
})[font.id] || `var(--creative-font-${font.id})`;
