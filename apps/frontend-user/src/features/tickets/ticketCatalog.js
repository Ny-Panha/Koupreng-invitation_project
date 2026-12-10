export const TICKET_LAYOUTS = [
  { id: 'GOLD', nameEn: 'Royal Gold', nameKm: 'មាសរាជវង្ស', paper: '#fffaf0', primary: '#17372d', accent: '#b88c38', darkText: false },
  { id: 'PKA_HERITAGE', nameEn: 'Pka Heritage', nameKm: 'ផ្កាមរតកខ្មែរ', paper: '#fdf6ea', primary: '#6f1d2b', accent: '#c59b43', darkText: false },
  { id: 'APSARA', nameEn: 'Apsara Lotus', nameKm: 'អប្សរាឈូកមាស', paper: '#fcf7ee', primary: '#4b2c17', accent: '#c9973b', darkText: false },
  { id: 'FLORAL', nameEn: 'Botanical Floral', nameKm: 'រុក្ខជាតិ និងផ្កា', paper: '#f3f6ef', primary: '#1c3b2e', accent: '#7c8f5c', darkText: false },
  { id: 'IVORY', nameEn: 'Ivory Seal', nameKm: 'ត្រាភ្លុកបុរាណ', paper: '#faf8f3', primary: '#2d261e', accent: '#a8844c', darkText: false },
  { id: 'CELESTIAL', nameEn: 'Celestial Emerald', nameKm: 'ត្បូងមរកតរាត្រី', paper: '#0f2720', primary: '#fdf7e7', accent: '#d8b467', darkText: true },
  { id: 'MINIMAL', nameEn: 'Modern Minimal', nameKm: 'សាមញ្ញទាន់សម័យ', paper: '#ffffff', primary: '#18181b', accent: '#9a7a3e', darkText: false },
];

export const TICKET_FRAMES = [
  { id: 'DOUBLE', en: 'Double frame', km: 'ស៊ុមពីរជាន់' },
  { id: 'ORNATE_KBACH', en: 'Ornate Kbach Khmer', km: 'ស៊ុមក្បាច់ខ្មែរប្រណីត' },
  { id: 'SINGLE', en: 'Single line', km: 'ស៊ុមមួយជាន់' },
  { id: 'NONE', en: 'Minimal / No frame', km: 'គ្មានស៊ុម' },
];

export const TICKET_CORNER_ORNAMENTS = [
  { id: 'KBACH_CLASSIC', en: 'Kbach Classic', km: 'ក្បាច់ភ្ញីទេស' },
  { id: 'LOTUS', en: 'Lotus Petal', km: 'ត្របកផ្កាឈូក' },
  { id: 'DIAMOND', en: 'Royal Diamond', km: 'ពេជ្ររាជ' },
  { id: 'FLORAL_VINE', en: 'Botanical Vine', km: 'វល្លិ៍ផ្កា' },
  { id: 'NONE', en: 'None', km: 'គ្មាន' },
];

export const TICKET_PATTERNS = [
  { id: 'NONE', en: 'Clean paper', km: 'ផ្ទៃរលោង' },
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

export function resolveTicketPalette(design = {}) {
  const preset = TICKET_LAYOUTS.find((l) => l.id === design.layout) || TICKET_LAYOUTS[0];
  return {
    paper: preset.paper,
    darkSurface: preset.darkText,
    primary: design.primaryColor || preset.primary,
    accent: design.accent || preset.accent,
    mutedInk: preset.darkText ? '#d9cdb3' : '#735b31',
    bodyInk: preset.darkText ? '#f8f2e4' : '#262823',
  };
}
