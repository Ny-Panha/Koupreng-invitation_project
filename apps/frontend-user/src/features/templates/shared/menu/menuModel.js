export const MENU_CATEGORIES = [
  { id: 'welcome-drinks', km: 'ភេសជ្ជៈស្វាគមន៍', en: 'Welcome Drinks' },
  { id: 'appetizers', km: 'អាហារសម្រន់', en: 'Appetizers' },
  { id: 'cambodian', km: 'ម្ហូបប្រពៃណីខ្មែរ', en: 'Cambodian Specialties' },
  { id: 'main-courses', km: 'ម្ហូបចម្បង', en: 'Main Courses' },
  { id: 'seafood', km: 'អាហារសមុទ្រ', en: 'Seafood' },
  { id: 'desserts', km: 'បង្អែម', en: 'Desserts' },
  { id: 'fruit', km: 'ផ្លែឈើស្រស់', en: 'Fruit' },
  { id: 'tea-coffee', km: 'តែ និងកាហ្វេ', en: 'Tea & Coffee' },
  { id: 'beverages', km: 'ភេសជ្ជៈផ្សេងៗ', en: 'Beverages' },
];

export const DIETARY_LABELS = [
  { id: 'vegetarian', km: 'បួស / បន្លែ', en: 'Vegetarian' },
  { id: 'seafood', km: 'អាហារសមុទ្រ', en: 'Seafood' },
  { id: 'halal', km: 'ហាឡាល', en: 'Halal' },
  { id: 'nut-free', km: 'គ្មានសណ្ដែក', en: 'Nut-free' },
  { id: 'spicy', km: 'ហឹរស្រាល', en: 'Mild Spice' },
  { id: 'signature', km: 'ម្ហូបពិសេស', en: 'Chef Signature' },
];

export const DEFAULT_MENU_STATE = {
  enabled: false,
  titleKm: 'បញ្ជីមុខម្ហូប និងភេសជ្ជៈ',
  titleEn: 'Wedding Banquet Menu',
  subtitleKm: 'មុខម្ហូបពិសេសសម្រាប់ទទួលស្វាគមន៍ភ្ញៀវកិត្តិយស',
  subtitleEn: 'Thoughtfully curated Khmer and celebratory dishes for our guests',
  showDescriptions: true,
  showDietaryTags: true,
  allowMealPreference: false,
  items: [],
};

export function normalizeEventMenu(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_MENU_STATE, items: [] };
  }
  const items = Array.isArray(raw.items)
    ? raw.items
        .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
        .map((item, idx) => ({
          id: String(item.id || `menu-item-${idx + 1}`),
          category: String(item.category || 'main-courses'),
          iconKey: String(item.iconKey || 'fish-amok'),
          nameKm: String(item.nameKm || ''),
          nameEn: String(item.nameEn || ''),
          descriptionKm: String(item.descriptionKm || ''),
          descriptionEn: String(item.descriptionEn || ''),
          dietaryTags: Array.isArray(item.dietaryTags)
            ? item.dietaryTags.map((t) => String(t)).filter(Boolean).slice(0, 6)
            : [],
          enabled: item.enabled !== false,
          imageUrl: item.imageUrl ? String(item.imageUrl) : '',
        }))
    : [];
  return {
    ...DEFAULT_MENU_STATE,
    ...raw,
    enabled: Boolean(raw.enabled),
    showDescriptions: raw.showDescriptions !== false,
    showDietaryTags: raw.showDietaryTags !== false,
    allowMealPreference: Boolean(raw.allowMealPreference),
    items,
  };
}

export function visibleMenuItems(menu) {
  const normalized = normalizeEventMenu(menu);
  if (!normalized.enabled) return [];
  return normalized.items.filter((item) => item.enabled !== false && (item.nameKm.trim() || item.nameEn.trim()));
}

export function groupMenuByCategory(menu) {
  const items = visibleMenuItems(menu);
  if (!items.length) return [];
  const groups = new Map();
  for (const cat of MENU_CATEGORIES) {
    groups.set(cat.id, []);
  }
  for (const item of items) {
    const bucket = groups.has(item.category) ? item.category : 'main-courses';
    groups.get(bucket).push(item);
  }
  return MENU_CATEGORIES
    .map((cat) => ({ ...cat, items: groups.get(cat.id) || [] }))
    .filter((cat) => cat.items.length > 0);
}
