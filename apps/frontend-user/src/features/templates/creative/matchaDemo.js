export const MATCHA_MEDIA = "/templates/angkor-matcha-silk";
export const MATCHA_CEREMONIES = {
  offerings: MATCHA_MEDIA + "/cinematic-ritual-offering.webp",
  offering: MATCHA_MEDIA + "/cinematic-ritual-offering.webp",
  gathering: MATCHA_MEDIA + "/cinematic-ritual-procession.webp",
  blessing: MATCHA_MEDIA + "/cinematic-ritual-blessing.webp",
  calendar: MATCHA_MEDIA + "/cinematic-crest.webp",
  areca: MATCHA_MEDIA + "/cinematic-ritual-areca.webp",
  procession: MATCHA_MEDIA + "/cinematic-ritual-procession.webp",
  rings: MATCHA_MEDIA + "/cinematic-ritual-rings.webp",
  hair: MATCHA_MEDIA + "/cinematic-ritual-hair.webp",
  union: MATCHA_MEDIA + "/cinematic-ritual-union.webp",
  meal: MATCHA_MEDIA + "/cinematic-ritual-meal.webp",
  reception: MATCHA_MEDIA + "/cinematic-ritual-reception.webp",
};

const couples = {
  en: { title: "Dara & Maly", groomName: "Dara", brideName: "Maly", guestName: "Dear Guest",
    groomFather: "Mr. Sok Vannak", groomMother: "Mrs. Meas Lina", brideFather: "Mr. Chea Samnang", brideMother: "Mrs. Chan Sopheak",
    venueName: "Angkor Botanical Garden", venueAddress: "Siem Reap, Cambodia" },
  km: { title: "ដារ៉ា និង មាលី", groomName: "ដារ៉ា", brideName: "មាលី", guestName: "ភ្ញៀវកិត្តិយស",
    groomFather: "លោក សុខ វណ្ណៈ", groomMother: "លោកស្រី មាស លីណា", brideFather: "លោក ជា សំណាង", brideMother: "លោកស្រី ចាន់ សុភ័ក្រ",
    venueName: "សួនរុក្ខជាតិអង្គរ", venueAddress: "សៀមរាប ប្រទេសកម្ពុជា" },
};

const entry = (id, time, iconKey, titleKm, titleEn) => ({ id, time, iconKey, titleKm, titleEn, enabled: true });

export function matchaDemo(english, localWedding) {
  if (localWedding?.common && localWedding.locales?.[english ? "en" : "km"]) {
    return { ...localWedding.common, ...localWedding.locales[english ? "en" : "km"], languageMode: english ? "EN" : "KH" };
  }
  return {
    ...couples[english ? "en" : "km"],
    languageMode: english ? "EN" : "KH",
    eventDate: "2027-02-12",
    eventTime: "16:00",
    eventTimezone: "Asia/Phnom_Penh",
    coverImage: "",
    storyText: english ? "The couple brought their families together for a weekend of blessings, music and shared meals."
      : "គូស្វាមីភរិយាបានអញ្ជើញក្រុមគ្រួសារទាំងពីរមកជួបជុំគ្នាសម្រាប់ពិធីជូនពរ តន្ត្រី និងការពិសាអាហាររួមគ្នា។",
    googleMapUrl: "https://www.google.com/maps/search/?api=1&query=Angkor%20Botanical%20Garden%20Siem%20Reap",
    gallery: [],
    programDays: [
      { id: "first", day: 1, date: "2027-02-11", titleKm: "ពិធីសូត្រមន្ត", titleEn: "The blessing",
        items: [entry("offering", "15:00", "offerings", "ពិធីសែនក្រុងពាលី", "Krong Pali offering ceremony"),
          entry("blessing", "16:00", "blessing", "ពិធីសូត្រមន្តចម្រើនព្រះបរិត្ថ", "Monks’ blessing and protective chanting"),
          entry("areca", "17:00", "areca", "ពិធីជុំពេលា និងជាវខាន់ស្លា", "Ceremonial timing and areca rite"),
          entry("family", "18:30", "meal", "អញ្ជើញភ្ញៀវកិត្តិយសពិសាអាហារពេលល្ងាច", "Dinner for honoured guests")] },
      { id: "second", day: 2, date: "2027-02-12", titleKm: "ថ្ងៃអាពាហ៍ពិពាហ៍", titleEn: "The wedding",
        items: [entry("gather", "06:30", "gathering", "ជួបជុំភ្ញៀវកិត្តិយសដើម្បីរៀបចំហែជំនូន", "Guests gather for the gift procession"),
          entry("procession", "07:00", "procession", "ពិធីហែជំនូនកំណត់ចូលរោងជ័យ", "Procession of wedding offerings"),
          entry("ancestral", "07:30", "offerings", "ពិធីចៅមហានិយាយជើងការ សែនព្រេន រៀបរាប់ផ្លែឈើនិងពិសាភោជនាអាហារពេលព្រឹក", "Ceremonial introductions, ancestral offerings, fruit and breakfast"),
          entry("rings", "08:00", "rings", "ពិធីបំពាក់ចិញ្ចៀន", "Ring ceremony"),
          entry("hair", "09:00", "hair", "ពិធីកាត់សក់បង្កក់សិរី កូនប្រុស-កូនស្រី", "Symbolic hair-cutting ceremony"),
          entry("union", "11:00", "union", "ពិធីសំពះផ្ទឹមចងដៃ បង្វិលពពិល និងព្រះថោងតោងស្បៃ", "Wedding blessing, wrist tying, candle blessing and the scarf ceremony"),
          entry("lunch", "12:00", "meal", "អញ្ជើញភ្ញៀវកិត្តិយសពិសាអាហារថ្ងៃត្រង់ បញ្ចប់កិច្ចអាពាហ៍ពិពាហ៍", "Lunch and conclusion of ceremonies"),
          entry("reception", "16:00", "reception", "ពិធីទទួលភ្ញៀវ", "Wedding reception")] },
    ],
  };
}
