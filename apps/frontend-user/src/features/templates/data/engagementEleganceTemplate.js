// Existing, locally hosted demonstration photographs; never inherited by owner media.
const media = '/templates/khmer-floral-gold';
const km = {
  title: 'សិរីមង្គលពិធីភ្ជាប់ពាក្យ', subtitle: 'ការចាប់ផ្ដើមនៃដំណើររបស់យើង',
  groomName: 'សុខ ដារ៉ា', brideName: 'លី សុភា',
  messageTitle: 'ដោយក្តីស្រឡាញ់ ពីគ្រួសារទាំងសងខាង',
  messageText: 'យើងខ្ញុំ និងក្រុមគ្រួសារទាំងសងខាង មានកិត្តិយសសូមគោរពអញ្ជើញលោកអ្នក ចូលរួមក្នុងពិធីភ្ជាប់ពាក្យរបស់យើងខ្ញុំ។ វត្តមាន និងពរជ័យរបស់លោកអ្នក នឹងធ្វើឱ្យថ្ងៃដ៏ពិសេសនេះកាន់តែមានន័យ។',
  venueName: 'សួននៃក្តីស្រឡាញ់', venueAddress: 'រាជធានីភ្នំពេញ កម្ពុជា',
  thankYouTitle: 'រីករាយជាមួយយើង', thankYouText: 'ថ្ងៃដ៏ពិសេសមួយ ជាមួយមនុស្សជាទីស្រឡាញ់។ យើងខ្ញុំទន្ទឹងរង់ចាំជួបលោកអ្នក។',
};
const en = {
  title: 'Our engagement', subtitle: 'A little promise. A lifetime together.',
  groomName: 'Dara', brideName: 'Sophea',
  messageTitle: 'Together with our families',
  messageText: 'A new chapter begins, and we would love you to be part of it. Join us and our families as we celebrate our engagement, exchange rings, and make a little more room for love.',
  venueName: 'The Garden House', venueAddress: 'Phnom Penh, Cambodia',
  thankYouTitle: 'Here’s to our next chapter.', thankYouText: 'One lovely day, with our favourite people. We can’t wait to celebrate with you.',
};

export const ENGAGEMENT_ELEGANCE_TEMPLATE = {
  ...en, id: 'engagement-elegance', code: 'engagement-elegance', slug: 'engagement-elegance', presetId: 'ENGAGEMENT_ELEGANCE',
  name: 'Engagement Elegance', nameKm: 'ពិធីភ្ជាប់ពាក្យប្រណិត', style: 'Engagement Elegance', category: 'MINIMALIST',
  description: 'An airy engagement invitation with sage, interlocking rings, and a graceful paper reveal.',
  languageMode: 'EN', eventType: 'ENGAGEMENT', supportedEventTypes: ['ENGAGEMENT'], supportedLanguages: ['KH', 'EN', 'BOTH'],
  image: '/invitations/engagement-elegance/preview.svg',
  mainImage: `${media}/romantic-01.webp`, phoneCoverImage: `${media}/romantic-01.webp`,
  groom: en.groomName, bride: en.brideName, groomEn: en.groomName, brideEn: en.brideName,
  message: en.messageText, music: '',
  eventDate: '2027-02-14', eventTime: '09:00', eventTimezone: 'Asia/Phnom_Penh',
  dateText: 'Sunday, 14 February 2027', dateTextEn: 'Sunday, 14 February 2027', targetDate: '2027-02-14T09:00:00+07:00',
  googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Phnom+Penh+Cambodia',
  scheduleTitle: 'A morning to remember',
  schedule: [
    { id: 'welcome', time: '09:00', title: 'Welcome & warm wishes', titleEn: 'Welcome & warm wishes', titleKm: 'ទទួលភ្ញៀវកិត្តិយស', description: 'A little catching up before the celebration.', descriptionEn: 'A little catching up before the celebration.', descriptionKm: 'ជួបជុំក្រុមគ្រួសារ និងមិត្តភក្ដិ។', iconKey: 'gathering' },
    { id: 'rings', time: '09:30', title: 'The ring ceremony', titleEn: 'The ring ceremony', titleKm: 'ពិធីបំពាក់ចិញ្ចៀន', description: 'Two rings, one beautiful promise.', descriptionEn: 'Two rings, one beautiful promise.', descriptionKm: 'ចិញ្ចៀនពីរវង់ និងពាក្យសន្យានៃសេចក្តីស្រឡាញ់។', iconKey: 'offering' },
    { id: 'blessings', time: '10:00', title: 'Family blessings', titleEn: 'Family blessings', titleKm: 'ទទួលពរជ័យពីក្រុមគ្រួសារ', description: 'Surrounded by the people who brought us here.', descriptionEn: 'Surrounded by the people who brought us here.', descriptionKm: 'ទទួលពរជ័យពីមាតាបិតា និងក្រុមគ្រួសារទាំងសងខាង។', iconKey: 'blessing' },
    { id: 'lunch', time: '11:00', title: 'Lunch, laughter & photographs', titleEn: 'Lunch, laughter & photographs', titleKm: 'ពិសាអាហារ និងថតរូបអនុស្សាវរីយ៍', description: 'Stay a while. The best memories are made together.', descriptionEn: 'Stay a while. The best memories are made together.', descriptionKm: 'ចែករំលែកភាពរីករាយ និងអនុស្សាវរីយ៍ល្អៗជាមួយគ្នា។', iconKey: 'reception' },
  ],
  gallery: [1, 3, 4].map((number, index) => ({
    src: `${media}/romantic-${String(number).padStart(2, '0')}.webp`,
    thumbnail: `${media}/romantic-${String(number).padStart(2, '0')}-thumb.webp`,
    alt: ['A quiet moment together', 'A smile to remember', 'A day filled with love'][index],
  })),
  saveTheDate: { enabled: true, showCountdown: true, showTime: false, showCalendar: false, showAddToCalendar: true },
  localizedContentV1: { version: 1, defaultLocale: 'en', enabledLocales: ['km', 'en'], km, en },
  enabledSections: { family: true, invitation: true, couplePhoto: true, countdown: true, schedule: true, gallery: true, map: true, rsvp: true, closing: true, music: true, story: false, gift: false, faq: false, dressCode: false, party: false },
  design: { presetId: 'ENGAGEMENT_ELEGANCE', openingStyle: 'joining-rings', primaryColor: '#25463c', secondaryColor: '#96713c', backgroundColor: '#f5f7f3' },
};
