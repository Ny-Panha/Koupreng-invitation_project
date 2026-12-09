// Values are persisted by the existing API; translate only their visible labels.
export const EXPENSE_CATEGORIES = [
  { value: "Food & Catering", key: "catFood" },
  { value: "Decor & Flowers", key: "catDecor" },
  { value: "Attire & Makeup", key: "catClothing" },
  { value: "Venue & Transport", key: "catTransport" },
  { value: "Other", key: "catOther" },
];

const labelsKm={'Food & Catering':'ម្ហូបអាហារ និងសេវាជប់លៀង','Decor & Flowers':'ការតុបតែង និងផ្កា','Attire & Makeup':'សម្លៀកបំពាក់ និងតុបតែងមុខ','Venue & Transport':'ទីតាំង និងដឹកជញ្ជូន','Other':'ផ្សេងៗ'};
export function expenseCategoryLabel(value, t, lang='en') {
  const category = EXPENSE_CATEGORIES.find(category => category.value === value);
  if(!category) return value;
  const translated=t?.(category.key);
  return translated && translated !== category.key && translated !== `expenses.${category.key}` ? translated : lang === 'en' ? value : labelsKm[value];
}
