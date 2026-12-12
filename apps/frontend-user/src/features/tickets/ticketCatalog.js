export const TICKET_LAYOUTS = [
  { id: 'GOLD', nameEn: 'Royal Gold', nameKm: 'មាសរាជវង្ស', paper: '#ffffff', primary: '#292622', accent: '#c49a60', darkText: false },
  { id: 'PKA_HERITAGE', nameEn: 'Pka Heritage', nameKm: 'ផ្កាមរតកខ្មែរ', paper: '#ffffff', primary: '#292622', accent: '#c49a60', darkText: false },
  { id: 'APSARA', nameEn: 'Apsara Lotus', nameKm: 'អប្សរាឈូកមាស', paper: '#ffffff', primary: '#292622', accent: '#c49a60', darkText: false },
  { id: 'FLORAL', nameEn: 'Botanical Floral', nameKm: 'រុក្ខជាតិ និងផ្កា', paper: '#ffffff', primary: '#292622', accent: '#a98045', darkText: false },
  { id: 'IVORY', nameEn: 'Ivory Seal', nameKm: 'ត្រាភ្លុកបុរាណ', paper: '#ffffff', primary: '#292622', accent: '#c49a60', darkText: false },
  { id: 'CELESTIAL', nameEn: 'Ivory Heritage', nameKm: 'ភ្លុកមាសប្រណីត', paper: '#ffffff', primary: '#292622', accent: '#c49a60', darkText: false },
  { id: 'MINIMAL', nameEn: 'Modern Minimal', nameKm: 'សាមញ្ញទាន់សម័យ', paper: '#ffffff', primary: '#292622', accent: '#b89158', darkText: false },
];

export const TICKET_FRAMES = [
  { id: 'DOUBLE', en: 'Classic Gold Perimeter', km: 'ស៊ុមមាសប្រណីត' },
  { id: 'ORNATE_KBACH', en: 'Double Gold Line', km: 'ស៊ុមពីរជាន់' },
  { id: 'SINGLE', en: 'Single Line', km: 'ស៊ុមមួយជាន់' },
  { id: 'NONE', en: 'Minimal / Borderless', km: 'គ្មានស៊ុម' },
];

export const TICKET_CORNER_ORNAMENTS = [
  { id: 'KBACH_CLASSIC', en: 'Clean Reference Corners', km: 'ជ្រុងស្អាតបែបស្តង់ដារ' },
  { id: 'LOTUS', en: 'Lotus Petal', km: 'ត្របកផ្កាឈូក' },
  { id: 'DIAMOND', en: 'Royal Diamond', km: 'ពេជ្ររាជ' },
  { id: 'FLORAL_VINE', en: 'Botanical Vine', km: 'វល្លិ៍ផ្កា' },
  { id: 'NONE', en: 'None', km: 'គ្មាន' },
];

export const TICKET_PATTERNS = [
  { id: 'NONE', en: 'Clean White Paper', km: 'ផ្ទៃសស្អាត' },
  { id: 'KBACH_DIAMOND', en: 'Kbach lattice', km: 'ក្រឡាក្បាច់ពេជ្រ' },
  { id: 'SILK_STRIPE', en: 'Khmer silk weave', km: 'សរសៃសូត្រ' },
  { id: 'SUBTLE_GRID', en: 'Architectural grid', km: 'ក្រឡាសម័យ' },
  { id: 'CELESTIAL_STARS', en: 'Starlight dust', km: 'ពន្លឺផ្កាយ' },
];

export const TICKET_FONTS = [
  { id: 'MOUL', label: 'Moul (ក្បាច់ខ្មែរ)' },
  { id: 'KANTUMRUY', label: 'Kantumruy Pro (សម័យ)' },
  { id: 'PREAHVIHEAR', label: 'Preahvihear (វិចិត្រខ្មែរ)' },
  { id: 'SIEMREAP', label: 'Siemreap (ស្រាលស្រទន់)' },
  { id: 'CORMORANT', label: 'Cormorant Garamond (Latin)' },
];

export const TICKET_QR_POSITIONS = [
  { id: 'BOTTOM', en: 'Bottom center stub', km: 'កណ្ដាលខាងក្រោម' },
  { id: 'LEFT', en: 'Bottom left', km: 'ខាងក្រោមឆ្វេង' },
  { id: 'RIGHT', en: 'Bottom right', km: 'ខាងក្រោមស្ដាំ' },
];

export const TICKET_SCALE_TIERS = [
  { id: 'SM', en: 'Compact', km: 'តូចល្មម' },
  { id: 'MD', en: 'Standard', km: 'មធ្យម' },
  { id: 'LG', en: 'Large', km: 'ធំច្បាស់' },
];

const PATTERN_ALIASES = {
  SILK: 'SILK_STRIPE',
  DIAMOND: 'KBACH_DIAMOND',
  GRID: 'SUBTLE_GRID',
  STARS: 'CELESTIAL_STARS',
};

const CORNER_ALIASES = {
  KBACH: 'KBACH_CLASSIC',
  VINE: 'FLORAL_VINE',
};

export function normalizeTicketDesign(design = {}) {
  const corner = CORNER_ALIASES[design.cornerOrnament] || design.cornerOrnament;
  const pattern = PATTERN_ALIASES[design.backgroundPattern] || design.backgroundPattern;
  const qrPosition = design.qrPosition === 'BOTTOM_CENTER' ? 'BOTTOM' : design.qrPosition;
  return {
    ...design,
    cornerOrnament: corner,
    backgroundPattern: pattern,
    qrPosition,
  };
}

export function resolveTicketPalette(design = {}) {
  const preset = TICKET_LAYOUTS.find((l) => l.id === design.layout) || TICKET_LAYOUTS[0];
  const candidatePrimary = design.primaryColor;
  const validPrimary =
    candidatePrimary &&
    candidatePrimary.toLowerCase() !== preset.paper.toLowerCase() &&
    candidatePrimary.toLowerCase() !== '#fffaf0' &&
    candidatePrimary.toLowerCase() !== '#ffffff'
      ? candidatePrimary
      : '#292622';

  return {
    paper: '#ffffff',
    borderStroke: '#DFCFC0',
    darkSurface: false,
    primary: validPrimary,
    accent: '#C49A60',
    goldTitle: '#BA915C',
    goldTime: '#C19A67',
    goldBracket: '#B88D53',
    dateInk: '#2E3033',
    mutedInk: '#84858A',
    footerInk: '#8C867E',
    bodyInk: '#292622',
  };
}
