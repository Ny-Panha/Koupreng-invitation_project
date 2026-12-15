import { safeImageUrl } from '../invitationFeatures';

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

export const WEDDING_MENU_DAYS = [
  { id: 'day1', km: 'ថ្ងៃទី១', en: 'Day 1' },
  { id: 'day2', km: 'ថ្ងៃទី២', en: 'Day 2' },
];

const DRINK_CATEGORIES = new Set(['welcome-drinks', 'tea-coffee', 'beverages', 'drinks']);

export function weddingMenuDay(item) {
  if (item.day === 'all' || WEDDING_MENU_DAYS.some(day => day.id === item.day)) return item.day;
  const period = String(item.mealPeriod || '');
  if (period.startsWith('day1-')) return 'day1';
  if (period.startsWith('day2-')) return 'day2';
  return 'all';
}

export function groupWeddingMenu(menu, day) {
  const items = visibleMenuItems(menu).filter(item => {
    const assignedDay = weddingMenuDay(item);
    return assignedDay === day || assignedDay === 'all';
  });
  return [
    { id: 'food', km: 'មុខម្ហូប', en: 'Food', items: items.filter(item => !DRINK_CATEGORIES.has(item.category)) },
    { id: 'drinks', km: 'ភេសជ្ជៈ', en: 'Drinks', items: items.filter(item => DRINK_CATEGORIES.has(item.category)) },
  ].filter(group => group.items.length);
}

export const MENU_MEAL_PERIODS = [
  { id: 'all', km: 'ទាំងអស់', en: 'All Meals' },
  { id: 'day1-dinner', km: 'ថ្ងៃទី ១ · អាហារល្ងាច', en: 'Day 1 · Dinner' },
  { id: 'day2-breakfast', km: 'ថ្ងៃទី ២ · អាហារព្រឹក', en: 'Day 2 · Breakfast' },
  { id: 'day2-lunch', km: 'ថ្ងៃទី ២ · អាហារថ្ងៃត្រង់', en: 'Day 2 · Lunch' },
  { id: 'day2-reception', km: 'ថ្ងៃទី ២ · ពិសាភោជនាហារ', en: 'Day 2 · Reception' },
];

export const DIETARY_LABELS = [
  { id: 'vegetarian', km: 'បួស / បន្លែ', en: 'Vegetarian' },
  { id: 'seafood', km: 'អាហារសមុទ្រ (Allergen)', en: 'Seafood (Allergen)' },
  { id: 'halal', km: 'ហាឡាល', en: 'Halal' },
  { id: 'nut-free', km: 'គ្មានសណ្ដែក', en: 'Nut-free' },
  { id: 'dairy-free', km: 'គ្មានទឹកដោះគោ', en: 'Dairy-free' },
  { id: 'spicy', km: 'ហឹរស្រាល', en: 'Mild Spice' },
  { id: 'signature', km: 'ម្ហូបពិសេស', en: 'Chef Signature' },
];

export const DEFAULT_MENU_STATE = {
  enabled: false,
  titleKm: 'មុខម្ហូប និងភេសជ្ជៈ',
  titleEn: 'Food & Drinks',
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
          ...item,
          id: String(item.id || `menu-item-${idx + 1}`),
          category: String(item.category || 'main-courses'),
          mealPeriod: String(item.mealPeriod || 'all'),
          iconKey: String(item.iconKey || 'fish-amok'),
          nameKm: String(item.nameKm || ''),
          nameEn: String(item.nameEn || ''),
          descriptionKm: String(item.descriptionKm || ''),
          descriptionEn: String(item.descriptionEn || ''),
          allergens: String(item.allergens || ''),
          dietaryTags: Array.isArray(item.dietaryTags)
            ? item.dietaryTags.map((t) => String(t)).filter(Boolean).slice(0, 6)
            : [],
          enabled: item.enabled !== false,
          imageUrl: safeImageUrl(item.imageUrl || ''),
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

export function visibleMenuItems(menu, mealPeriod = 'all') {
  const normalized = normalizeEventMenu(menu);
  if (!normalized.enabled) return [];
  return normalized.items.filter((item) => {
    if (item.enabled === false) return false;
    if (!(item.nameKm.trim() || item.nameEn.trim())) return false;
    if (mealPeriod && mealPeriod !== 'all') {
      return (item.mealPeriod || 'all') === mealPeriod;
    }
    return true;
  });
}

export function availableMealPeriods(menu) {
  const items = visibleMenuItems(menu, 'all');
  const used = new Set(items.map((item) => item.mealPeriod).filter((p) => p && p !== 'all'));
  if (!used.size) return [];
  return MENU_MEAL_PERIODS.filter((p) => p.id === 'all' || used.has(p.id));
}

export function groupMenuByCategory(menu, mealPeriod = 'all') {
  const items = visibleMenuItems(menu, mealPeriod);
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
