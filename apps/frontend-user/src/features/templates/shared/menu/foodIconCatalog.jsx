export const FOOD_ICON_CATEGORIES = [
  { id: 'all', km: 'ទាំងអស់', en: 'All' },
  { id: 'cambodian', km: 'ម្ហូបខ្មែរ', en: 'Cambodian' },
  { id: 'main', km: 'ម្ហូបចម្បង & ស៊ុប', en: 'Mains & Soup' },
  { id: 'seafood', km: 'អាហារសមុទ្រ', en: 'Seafood' },
  { id: 'dessert', km: 'បង្អែម & ផ្លែឈើ', en: 'Desserts & Fruit' },
  { id: 'drink', km: 'ភេសជ្ជៈ', en: 'Drinks' },
];

export const FOOD_ICON_CATALOG = [
  {
    id: 'fish-amok',
    category: 'cambodian',
    km: 'អាម៉ុកត្រី',
    en: 'Fish Amok',
    paths: (
      <>
        <path d="M5 12c0 4 3.2 7 7 7s7-3 7-7H5Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M3.5 11.5c2.2-1 4.8-1.5 8.5-1.5s6.3.5 8.5 1.5" />
        <path d="M7.5 10C8 7.5 9.8 6 12 6s4 1.5 4.5 4" />
        <path d="M12 6c.4-1.6 1.5-2.6 3-3-.2 1.5-1 2.6-2.4 3" />
        <path d="M9 19h6" />
      </>
    ),
  },
  {
    id: 'bai-sach-chrouk',
    category: 'cambodian',
    km: 'បាយសាច់ជ្រូក',
    en: 'Bai Sach Chrouk',
    paths: (
      <>
        <ellipse cx="12" cy="14" rx="8.5" ry="5" fill="currentColor" fillOpacity="0.1" />
        <path d="M7 13.5a5 4.5 0 0 1 9.8-1.2" />
        <path d="M13.5 11.5c1.8-.4 3.5.4 4.2 1.8" />
        <path d="M14.5 13l2.2-.8M15 14.5l2.3-.7" />
        <circle cx="8" cy="15.5" r="1.1" />
      </>
    ),
  },
  {
    id: 'nom-banh-chok',
    category: 'cambodian',
    km: 'នំបញ្ចុក',
    en: 'Nom Banh Chok',
    paths: (
      <>
        <path d="M4.5 13c0 4 3.4 6.5 7.5 6.5s7.5-2.5 7.5-6.5H4.5Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M7 13c0-2.4 2.2-4 5-4s5 1.6 5 4" />
        <path d="M8.5 11.5c1.5-1 5.5-1 7 0" />
        <path d="M16.5 9l3.5-4.5" />
        <path d="M6.5 9.5c-.8-1-.7-2.2 0-3" />
      </>
    ),
  },
  {
    id: 'kuy-teav',
    category: 'cambodian',
    km: 'គុយទាវ',
    en: 'Kuy Teav',
    paths: (
      <>
        <path d="M4.5 12h15c0 4.2-3.3 7.5-7.5 7.5S4.5 16.2 4.5 12Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M14 5l4.5 7M17 4.5l2.5 7.5" />
        <path d="M7.5 14.5c1.5 1 3.5 1 5 0s3 1 4 0" />
        <circle cx="9.5" cy="11" r="1.2" />
        <path d="M9 19.5h6" />
      </>
    ),
  },
  {
    id: 'lok-lak',
    category: 'cambodian',
    km: 'ឡុកឡាក់សាច់គោ',
    en: 'Lok Lak',
    paths: (
      <>
        <ellipse cx="12" cy="14" rx="8.5" ry="5.2" fill="currentColor" fillOpacity="0.1" />
        <rect x="8.5" y="10" width="3.5" height="3.2" rx="0.8" />
        <rect x="12.5" y="11" width="3.5" height="3.2" rx="0.8" />
        <rect x="10" y="13.8" width="3.5" height="3" rx="0.8" />
        <path d="M5.5 13.5c-.5-1.5.5-3 2-3" />
        <path d="M16.5 15.5a2.2 2.2 0 0 0 2-2.2h-2.5Z" />
      </>
    ),
  },
  {
    id: 'samlor-korko',
    category: 'cambodian',
    km: 'សម្លកកូរ',
    en: 'Samlor Korko',
    paths: (
      <>
        <path d="M5.5 10.5h13v2.8a6.5 6.5 0 0 1-13 0v-2.8Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M4 11.5h1.5M18.5 11.5H20" />
        <path d="M8.5 10.5c0-1.5 1.2-2.8 2.5-2.8s2 1.2 2 2.8" />
        <circle cx="15" cy="9" r="1.3" />
        <path d="M9 5c0 1 .8 1.5.8 2.5M13 4.5c0 1 .8 1.5.8 2.5" />
      </>
    ),
  },
  {
    id: 'samlor-machu',
    category: 'cambodian',
    km: 'សម្លម្ជូរ',
    en: 'Samlor Machu',
    paths: (
      <>
        <path d="M5 11.5h14a7 7 0 0 1-14 0Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M8.5 11.5c.4-2.2 1.8-4 3.5-4.8 1.8.8 3.1 2.6 3.5 4.8" />
        <path d="M12 6.7V4.2" />
        <path d="M7.5 19.5h9" />
      </>
    ),
  },
  {
    id: 'prahok-ktis',
    category: 'cambodian',
    km: 'ប្រហុកខ្ទិះ',
    en: 'Prahok Ktis',
    paths: (
      <>
        <path d="M6.5 13h11c0 3.2-2.4 5.5-5.5 5.5S6.5 16.2 6.5 13Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M4 17l3-9.5M20 17l-3-9.5" />
        <path d="M9.5 13a2.5 1.5 0 0 1 5 0" />
        <path d="M8 19.5h8" />
      </>
    ),
  },
  {
    id: 'khmer-red-curry',
    category: 'cambodian',
    km: 'ការីសាច់មាន់ខ្មែរ',
    en: 'Khmer Red Curry',
    paths: (
      <>
        <path d="M4.5 12.5h12.5a6.2 6.2 0 0 1-12.5 0Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M17.5 8.5c2 0 3 1.5 2.5 4.2l-1.5 5.3c-.4 1.2-2 1.2-2.2 0" />
        <path d="M8 8.5c0-1.1.8-1.8 1.5-2.5M12 8.5c0-1.1.8-1.8 1.5-2.5" />
        <circle cx="10.8" cy="14.5" r="1.2" />
      </>
    ),
  },
  {
    id: 'grilled-beef',
    category: 'main',
    km: 'សាច់គោអាំង',
    en: 'Grilled Beef',
    paths: (
      <>
        <path d="M5.5 11.5c0-3 2.8-5.5 6.8-5.5 3.6 0 6.2 2 6.2 4.8 0 1.8-1.4 3-2.5 4.2-1 1.1-2 2.8-4.5 2.8-3.4 0-6-2.4-6-6.3Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M8.5 9.5l4.5 4.5M11.5 8.5l4 4" />
        <circle cx="9.2" cy="13.8" r="1" />
      </>
    ),
  },
  {
    id: 'grilled-chicken',
    category: 'main',
    km: 'មាន់អាំងទឹកឃ្មុំ',
    en: 'Grilled Chicken',
    paths: (
      <>
        <path d="M10.5 6.2c3.2-1.8 7 .3 7.5 3.8.4 3-2 5.6-5.2 5.2-1.7-.2-3-.9-3.8-2.1L6 16.2a1.4 1.4 0 1 1-2-2l3.1-3c-.6-1.9.5-3.4 3.4-5Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M12.5 8.8c1.2.4 2.1 1.3 2.3 2.5" />
        <path d="M4.5 18.5h14" />
      </>
    ),
  },
  {
    id: 'grilled-fish',
    category: 'seafood',
    km: 'ត្រីអាំងអំបិលម្ទេស',
    en: 'Grilled Fish',
    paths: (
      <>
        <path d="M4 12c2.5-3.4 6.5-4.5 10.5-3.2 2.2.7 4 2.1 5.5 3.2-1.5 1.1-3.3 2.5-5.5 3.2C10.5 16.5 6.5 15.4 4 12Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M4 12l-2-2.2v4.4L4 12Z" />
        <circle cx="15.8" cy="11.2" r="0.8" fill="currentColor" />
        <path d="M9 9.5l2 5M12 9.2l1.8 5.6" />
      </>
    ),
  },
  {
    id: 'fried-rice',
    category: 'main',
    km: 'បាយឆាពិសេស',
    en: 'Special Fried Rice',
    paths: (
      <>
        <path d="M5 13h14c0 3.8-3.1 6.5-7 6.5S5 16.8 5 13Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M6.5 13a5.5 4.8 0 0 1 11 0" />
        <circle cx="10" cy="10.5" r="0.7" fill="currentColor" />
        <circle cx="13.5" cy="11" r="0.7" fill="currentColor" />
        <path d="M19 13l3-1.5" />
      </>
    ),
  },
  {
    id: 'fried-noodles',
    category: 'main',
    km: 'មីឆា / គុយទាវឆា',
    en: 'Fried Noodles',
    paths: (
      <>
        <ellipse cx="12" cy="14.5" rx="8.5" ry="4.5" fill="currentColor" fillOpacity="0.1" />
        <path d="M6.5 14c1.5-2.5 9.5-2.5 11 0" />
        <path d="M8 12.2c2-1.8 6-1.8 8 0" />
        <path d="M12 5v5.5M10 5.5v3.5M14 5.5v3.5" />
      </>
    ),
  },
  {
    id: 'fresh-spring-rolls',
    category: 'cambodian',
    km: 'ណែមស្រស់',
    en: 'Fresh Spring Rolls',
    paths: (
      <>
        <rect x="5" y="7" width="5.5" height="11" rx="2.7" transform="rotate(-12 7.7 12.5)" fill="currentColor" fillOpacity="0.12" />
        <rect x="12.5" y="6.5" width="5.5" height="11" rx="2.7" transform="rotate(10 15.2 12)" fill="currentColor" fillOpacity="0.12" />
        <path d="M6.5 11.5h3.2M13.8 11.2h3.2" />
        <path d="M5 19.5h14" />
      </>
    ),
  },
  {
    id: 'fried-spring-rolls',
    category: 'cambodian',
    km: 'ចៃយ៉ / ណែមបំពង',
    en: 'Fried Spring Rolls',
    paths: (
      <>
        <path d="M5 15.5l6.5-8.5 3 2.3-6.5 8.5A2.1 2.1 0 0 1 5 15.5Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M11 16.5l6-7.8 2.8 2.2-6 7.8a2 2 0 0 1-2.8-2.2Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M15.5 19h5" />
      </>
    ),
  },
  {
    id: 'seafood-platter',
    category: 'seafood',
    km: 'ឈុតអាហារសមុទ្រ',
    en: 'Seafood Platter',
    paths: (
      <>
        <ellipse cx="12" cy="15.5" rx="9" ry="4" fill="currentColor" fillOpacity="0.12" />
        <path d="M7.5 13.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" />
        <path d="M6 12c-1.2-1-1.5-2.5-.5-3.5M18 12c1.2-1 1.5-2.5.5-3.5" />
        <path d="M10 11.5l1.5 1.5M14 11.5l-1.5 1.5" />
      </>
    ),
  },
  {
    id: 'grilled-prawns',
    category: 'seafood',
    km: 'បង្គាអាំង',
    en: 'Grilled Prawns',
    paths: (
      <>
        <path d="M16.5 7.5c-4-2-9 .5-9.5 5.2-.3 3.2 2 5.8 5.2 5.8 1.5 0 2.6-.7 3-1.8" fill="currentColor" fillOpacity="0.12" />
        <path d="M16.5 7.5c1.5.5 2.5 1.8 2.5 3.3 0 1.4-1 2.4-2.5 2.7" />
        <path d="M8.5 10.5l3 1.5M7.5 13.5l3.2.4" />
        <path d="M4 19L19 4" />
      </>
    ),
  },
  {
    id: 'pork-skewers',
    category: 'main',
    km: 'សាច់អាំងចង្កាក់',
    en: 'Pork Skewers',
    paths: (
      <>
        <path d="M4.5 19.5l15-15" />
        <rect x="9" y="9" width="3.5" height="3.5" rx="1" transform="rotate(45 10.7 10.7)" fill="currentColor" fillOpacity="0.18" />
        <rect x="12.5" y="5.5" width="3.5" height="3.5" rx="1" transform="rotate(45 14.2 7.2)" fill="currentColor" fillOpacity="0.18" />
        <rect x="5.5" y="12.5" width="3.5" height="3.5" rx="1" transform="rotate(45 7.2 14.2)" fill="currentColor" fillOpacity="0.18" />
      </>
    ),
  },
  {
    id: 'rice-bowl',
    category: 'cambodian',
    km: 'បាយសម្លិះ',
    en: 'Steamed Jasmine Rice',
    paths: (
      <>
        <path d="M4.5 12.5h15c0 4-3.3 7-7.5 7s-7.5-3-7.5-7Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M6 12.5a6 5 0 0 1 12 0" />
        <path d="M9 19.5h6" />
        <path d="M10.5 9.5l.8-.8M13.5 9.8l-.8-.8" />
      </>
    ),
  },
  {
    id: 'num-ansom',
    category: 'dessert',
    km: 'នំអន្សម',
    en: 'Num Ansom',
    paths: (
      <>
        <rect x="4" y="8.5" width="16" height="7" rx="3.2" fill="currentColor" fillOpacity="0.14" />
        <path d="M8.5 8.5v7M12 8.5v7M15.5 8.5v7" />
        <path d="M2.5 12h1.5M20 12h1.5" />
      </>
    ),
  },
  {
    id: 'num-krok',
    category: 'dessert',
    km: 'នំគ្រក់',
    en: 'Num Krok',
    paths: (
      <>
        <circle cx="12" cy="12" r="8" fill="currentColor" fillOpacity="0.08" />
        <circle cx="9.2" cy="9.5" r="1.8" fill="currentColor" fillOpacity="0.2" />
        <circle cx="14.8" cy="9.5" r="1.8" fill="currentColor" fillOpacity="0.2" />
        <circle cx="9.2" cy="14.5" r="1.8" fill="currentColor" fillOpacity="0.2" />
        <circle cx="14.8" cy="14.5" r="1.8" fill="currentColor" fillOpacity="0.2" />
      </>
    ),
  },
  {
    id: 'kralan',
    category: 'dessert',
    km: 'ក្រឡាន',
    en: 'Kralan Bamboo Rice',
    paths: (
      <>
        <path d="M5.5 17.5l10-12 3.5 2.8-10 12-3.5-2.8Z" fill="currentColor" fillOpacity="0.14" />
        <ellipse cx="17.2" cy="6.9" rx="2.2" ry="1.2" transform="rotate(38 17.2 6.9)" />
        <path d="M9.5 12.7l3.5 2.8" />
      </>
    ),
  },
  {
    id: 'coconut-dessert',
    category: 'dessert',
    km: 'បង្អែមខ្ទិះដូង',
    en: 'Coconut Dessert',
    paths: (
      <>
        <path d="M5 12.5h14c0 4-3.1 7-7 7s-7-3-7-7Z" fill="currentColor" fillOpacity="0.14" />
        <circle cx="9.5" cy="11.5" r="1.2" />
        <circle cx="12.5" cy="10.8" r="1.2" />
        <circle cx="15" cy="11.8" r="1.1" />
        <path d="M12 6c1.5 0 2.5 1 2.5 2.5-1.5 0-2.5-1-2.5-2.5Z" />
      </>
    ),
  },
  {
    id: 'tropical-fruit-platter',
    category: 'dessert',
    km: 'ផ្លែឈើស្រស់ចម្រុះ',
    en: 'Tropical Fruit Platter',
    paths: (
      <>
        <ellipse cx="12" cy="16.5" rx="8.5" ry="3" fill="currentColor" fillOpacity="0.1" />
        <path d="M6.5 15c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5" />
        <path d="M12 9.5c0-2.5 1.8-4.2 3.8-4.5" />
        <circle cx="9.5" cy="13.5" r="1.1" />
        <circle cx="14.5" cy="13.5" r="1.1" />
      </>
    ),
  },
  {
    id: 'mango-sticky-rice',
    category: 'dessert',
    km: 'បាយដំណើបស្វាយទុំ',
    en: 'Mango Sticky Rice',
    paths: (
      <>
        <ellipse cx="12" cy="15.5" rx="8.5" ry="3.8" fill="currentColor" fillOpacity="0.1" />
        <path d="M6.5 14.8c0-2.2 1.8-3.8 4-3.8 1.5 0 2.5.8 3 2" />
        <path d="M12.5 14.8c.4-3.2 2.4-5.8 5-6 .6 2.8-.6 5.5-3.2 6" fill="currentColor" fillOpacity="0.18" />
        <path d="M12 8.5l1.2-2.2" />
      </>
    ),
  },
  {
    id: 'wedding-cake',
    category: 'dessert',
    km: 'នំខេកមង្គលការ',
    en: 'Celebration Cake',
    paths: (
      <>
        <rect x="4.5" y="13.5" width="15" height="6" rx="1.5" fill="currentColor" fillOpacity="0.14" />
        <rect x="7" y="8" width="10" height="5.5" rx="1.5" fill="currentColor" fillOpacity="0.1" />
        <path d="M12 5v3" />
        <path d="M12 4.5c.8-.8 1.8 0 1 1-.8.8-1 1-1 1s-.2-.2-1-1c-.8-1 .2-1.8 1-1Z" />
        <path d="M4.5 16.5c2 1 3.5-1 5 0s3-1 5 0 3-1 5 0" />
      </>
    ),
  },
  {
    id: 'ice-cream',
    category: 'dessert',
    km: 'ការ៉េម / ទឹកកកឈូស',
    en: 'Ice Cream & Sorbet',
    paths: (
      <>
        <path d="M7.5 12h9l-1.5 5.2a3 3 0 0 1-6 0L7.5 12Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M8 12a3.5 3.5 0 0 1 7-.2" />
        <path d="M10.5 8.5a2.8 2.8 0 0 1 4.8.5" />
        <path d="M12 19v2M9 21h6" />
      </>
    ),
  },
  {
    id: 'fresh-coconut',
    category: 'drink',
    km: 'ដូងខ្ចីស្រស់',
    en: 'Fresh Coconut',
    paths: (
      <>
        <path d="M6.5 10.5a5.5 5.5 0 0 1 11 0v3.2a5.5 5.5 0 0 1-11 0v-3.2Z" fill="currentColor" fillOpacity="0.14" />
        <ellipse cx="12" cy="10.2" rx="4.2" ry="1.6" />
        <path d="M13 10.2l2.5-5.7 2.5.5" />
      </>
    ),
  },
  {
    id: 'sugarcane-juice',
    category: 'drink',
    km: 'ទឹកអំពៅស្រស់',
    en: 'Sugarcane Juice',
    paths: (
      <>
        <path d="M7.5 8.5h8l-1 11.5h-6l-1-11.5Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M15.5 17l3.5-12" />
        <path d="M17.5 10.5l1.2.4M18.3 7.5l1.2.4" />
        <rect x="9.8" y="10.8" width="2.4" height="2.4" rx="0.5" />
      </>
    ),
  },
  {
    id: 'iced-coffee',
    category: 'drink',
    km: 'កាហ្វេទឹកដោះគោទឹកកក',
    en: 'Khmer Iced Coffee',
    paths: (
      <>
        <path d="M7.5 7.5h9l-1.2 12.5H8.7L7.5 7.5Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M12 7.5l2-4h2.5" />
        <rect x="9.5" y="10.2" width="2.3" height="2.3" rx="0.4" />
        <rect x="12.2" y="12.5" width="2.3" height="2.3" rx="0.4" />
        <path d="M8.5 16.5h7" />
      </>
    ),
  },
  {
    id: 'khmer-tea',
    category: 'drink',
    km: 'តែខ្មែរក្ដៅ',
    en: 'Khmer Hot Tea',
    paths: (
      <>
        <path d="M6.5 11.5h8.5v2.5a4.2 4.2 0 0 1-8.5 0v-2.5Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M15 12h2a1.8 1.8 0 0 1 0 3.6h-2" />
        <path d="M6.5 13.5l-2.5-1.5" />
        <path d="M9 11.5a2 2 0 0 1 3.5 0" />
        <path d="M6 19.5h10" />
      </>
    ),
  },
  {
    id: 'green-tea',
    category: 'drink',
    km: 'តែបៃតង',
    en: 'Green Tea',
    paths: (
      <>
        <path d="M6 12h12c0 3.8-2.7 6.8-6 6.8S6 15.8 6 12Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M10.5 9c0-2.2 1.8-4 4-4 0 2.2-1.8 4-4 4Z" />
        <path d="M9.5 9c-.5-1.5-1.8-2.5-3.2-2.6.2 1.5 1.3 2.6 3.2 2.6Z" />
        <path d="M8.5 19.8h7" />
      </>
    ),
  },
  {
    id: 'fresh-fruit-juice',
    category: 'drink',
    km: 'ទឹកផ្លែឈើស្រស់',
    en: 'Fresh Fruit Juice',
    paths: (
      <>
        <path d="M7 9.5h8.5l-1 10.5H8L7 9.5Z" fill="currentColor" fillOpacity="0.14" />
        <circle cx="15.5" cy="9.5" r="3" />
        <path d="M15.5 6.5v6M12.5 9.5h6" />
        <path d="M10.5 9.5l-1.5-5" />
      </>
    ),
  },
  {
    id: 'sparkling-water',
    category: 'drink',
    km: 'ទឹករ៉ែមានហ្គាស',
    en: 'Sparkling Water',
    paths: (
      <>
        <path d="M9 5.5h6l-.8 8a2.2 2.2 0 0 1-4.4 0l-.8-8Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M12 15.5v4.5M9 20h6" />
        <circle cx="11" cy="9" r="0.7" fill="currentColor" />
        <circle cx="13" cy="11" r="0.7" fill="currentColor" />
        <circle cx="11.8" cy="12.6" r="0.6" fill="currentColor" />
      </>
    ),
  },
  {
    id: 'soft-drink',
    category: 'drink',
    km: 'ភេសជ្ជៈកំប៉ុង / សូដា',
    en: 'Soft Drink',
    paths: (
      <>
        <rect x="7.5" y="7" width="9" height="13" rx="2" fill="currentColor" fillOpacity="0.14" />
        <path d="M7.5 10.5h9M7.5 16.5h9" />
        <path d="M11 4.5l1.5 2.5" />
      </>
    ),
  },
  {
    id: 'mocktail',
    category: 'drink',
    km: 'ភេសជ្ជៈក្រឡុកពិសេស',
    en: 'Signature Mocktail',
    paths: (
      <>
        <path d="M5.5 7h13L12 14.2 5.5 7Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M12 14.2V20M8.5 20h7" />
        <path d="M15 7l2.5-3" />
        <circle cx="10" cy="9.5" r="0.9" />
      </>
    ),
  },
  {
    id: 'drinking-water',
    category: 'drink',
    km: 'ទឹកសុទ្ធ',
    en: 'Drinking Water',
    paths: (
      <>
        <path d="M9.5 4.5h5v2l1.8 2.2V19a1.5 1.5 0 0 1-1.5 1.5H9.2A1.5 1.5 0 0 1 7.7 19V8.7L9.5 6.5v-2Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M7.7 12h8.6M7.7 16h8.6" />
        <path d="M12 12.8c.9 1.2 1.4 2 1.4 2.6a1.4 1.4 0 1 1-2.8 0c0-.6.5-1.4 1.4-2.6Z" />
      </>
    ),
  },
  {
    id: 'milk-drink',
    category: 'drink',
    km: 'ទឹកដោះគោស្រស់',
    en: 'Milk / Dairy Drink',
    paths: (
      <>
        <path d="M9.5 4.5h5v2.2l1.5 2.5V19a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19V9.2l1.5-2.5V4.5Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M8.5 13h7" />
        <path d="M9 4.5h6" />
      </>
    ),
  },
  {
    id: 'hot-coffee',
    category: 'drink',
    km: 'កាហ្វេក្ដៅ',
    en: 'Hot Coffee',
    paths: (
      <>
        <path d="M5.5 10.5h10.5v3.2a5.2 5.2 0 0 1-10.5 0v-3.2Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M16 11h1.8a1.8 1.8 0 0 1 0 3.6H16" />
        <path d="M4.5 19.5h12.5" />
        <path d="M8.8 5.2c0 1.1.8 1.6.8 2.6M12.2 5.2c0 1.1.8 1.6.8 2.6" />
      </>
    ),
  },
  {
    id: 'herbal-salad',
    category: 'cambodian',
    km: 'ញាំ / ឡាបខ្មែរ',
    en: 'Khmer Herb Salad',
    paths: (
      <>
        <path d="M4.5 13h15a7.5 7.5 0 0 1-15 0Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M7.5 13c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" />
        <path d="M12 8.5c.8-2 2.4-3 4-3-.2 1.6-1.2 2.8-2.8 3" />
        <path d="M8.5 10.5c-1.2-.8-2-2-1.8-3.2" />
      </>
    ),
  },
  {
    id: 'clear-soup',
    category: 'main',
    km: 'ស៊ុបថ្លា / ស្ងោរ',
    en: 'Clear Celebration Soup',
    paths: (
      <>
        <path d="M4.5 12.5h15c0 4-3.3 7-7.5 7s-7.5-3-7.5-7Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M15.5 12.5l3-6.5" />
        <path d="M9 7.5c0-1 .8-1.5.8-2.3M12 7c0-1 .8-1.5.8-2.3" />
        <circle cx="10.5" cy="14.5" r="1" />
      </>
    ),
  },
  {
    id: 'vegetarian-dish',
    category: 'main',
    km: 'ម្ហូបបួស / បន្លែ',
    en: 'Vegetarian Dish',
    paths: (
      <>
        <path d="M5 13.5h14a7 7 0 0 1-14 0Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M12 13.5V7.5" />
        <path d="M12 10.5c-2.5 0-4-1.5-4-3.8 2.2 0 4 1.3 4 3.8Z" />
        <path d="M12 9c2.2 0 3.8-1.3 3.8-3.5-2 0-3.8 1.2-3.8 3.5Z" />
      </>
    ),
  },
  {
    id: 'champagne-toast',
    category: 'drink',
    km: 'ភេសជ្ជៈអបអរសាទរ',
    en: 'Celebration Toast',
    paths: (
      <>
        <path d="M7 5h4l-.6 6a2 2 0 0 1-4 0L7 5Z" transform="rotate(-10 9 8.5)" fill="currentColor" fillOpacity="0.12" />
        <path d="M13 5h4l-.6 6a2 2 0 0 1-4 0L13 5Z" transform="rotate(10 15 8.5)" fill="currentColor" fillOpacity="0.12" />
        <path d="M8.5 13.5L7.5 19.5M6 19.5h3.5" />
        <path d="M15.5 13.5l1 6M14.5 19.5H18" />
        <path d="M12 3v1.5" />
      </>
    ),
  },
];

export function getFoodIconMeta(iconKey) {
  return FOOD_ICON_CATALOG.find((item) => item.id === iconKey) || FOOD_ICON_CATALOG[0];
}
