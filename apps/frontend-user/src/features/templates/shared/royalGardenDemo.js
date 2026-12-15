import { createMapPreset, MAP_EXAMPLE_DESCRIPTION } from './mapPresets';
import { resolveEvent } from './eventDateTime';
import { validProgramDate } from './program';
import {
  buildV10WeddingDemoFields,
  DEMO_CLOSING_CONTENT,
  DEMO_DATES,
  DEMO_EVENT_MENU_V1,
  DEMO_GIFT_ACCOUNTS,
  DEMO_MEMORIES_ALBUMS,
  DEMO_PROGRAM_DAYS,
  DEMO_PROGRAM_SCHEDULE,
  DEMO_VENUE,
  DEMO_WISHES,
} from '../data/khmerWeddingDemoV10';

const PHOTO_ROOT = '/templates/royal-garden/v4/pich-pisey';
export const ROYAL_GARDEN_DEMO_PHOTOS = [3, 8, 1, 12, 9, 2, 4, 7, 6, 10, 11, 5].map(index => ({
  id: `pich-pisey-${index}`, src: `${PHOTO_ROOT}/photo-${String(index).padStart(2, '0')}-1280.webp`,
  thumbnail: `${PHOTO_ROOT}/photo-${String(index).padStart(2, '0')}-480.webp`,
  width: 1280, height: [3, 8, 11].includes(index) ? 1920 : 853,
  alt: `Sok Dara and Keo Thida demo memory ${index}`, fullWidth: index === 11,
}));

// Marketing-only examples. Never merge this into host-authored Studio data.
export function royalGardenDemoContent(existing = {}) {
  const v10 = buildV10WeddingDemoFields();
  const explicitEvent = existing && (existing.eventDate || existing.targetDate || existing.machineEventDate) ? resolveEvent(existing) : null;
  const date = explicitEvent && validProgramDate(explicitEvent.date) ? explicitEvent.date : DEMO_DATES.day2Date;
  const prevObj = new Date(`${date}T00:00:00Z`);
  prevObj.setUTCDate(prevObj.getUTCDate() - 1);
  const previousDate = explicitEvent && validProgramDate(explicitEvent.date) ? prevObj.toISOString().slice(0, 10) : DEMO_DATES.day1Date;
  const time = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(explicitEvent?.time || '') ? explicitEvent.time.slice(0, 5) : DEMO_DATES.eventTime;
  const targetDateIso = `${date}T${time}:00+07:00`;
  const programDays = DEMO_PROGRAM_DAYS.map((day, idx) => ({
    ...day,
    date: idx === 0 ? previousDate : date,
  }));
  const schedule = DEMO_PROGRAM_SCHEDULE.map((row, idx, arr) => ({
    ...row,
    date: row.day === 1 ? previousDate : date,
    time: idx === arr.length - 1 ? time : row.time,
  }));
  return {
    ...v10,
    isTemplateDemo: true,
    couplePhoto: `${PHOTO_ROOT}/photo-03-1280.webp`,
    coverBackgroundImage: `${PHOTO_ROOT}/photo-03-1280.webp`,
    photos: ROYAL_GARDEN_DEMO_PHOTOS,
    sectionOrder: ['family', 'invitation', 'countdown', 'venue', 'schedule', 'menu', 'gallery', 'gift', 'rsvp', 'wishes', 'memories', 'guestQr', 'closing'],
    cinematicIntro: { ...(existing.cinematicIntro || {}), style: 'royal-arch', heading: 'សិរីមង្គលអាពាហ៍ពិពាហ៍', titleMode: 'artwork', artworkSrc: '/templates/royal-garden/golden-calligraphy.webp', artworkAlt: 'សិរីមង្គលអាពាហ៍ពិពាហ៍ · Save the Date', buttonStyle: 'circle', curtainEnabled: true, curtainSpeed: 'standard' },
    informationScene: { ...(existing.informationScene || {}), colorPreset: 'burgundy-heritage', galleryPresentation: 'collage', motionPreset: 'cinematic', effects: { sparkles: true, petals: true, butterfly: true, goldDust: true, ...existing.informationScene?.effects } },
    title: 'សិរីសួស្តីអាពាហ៍ពិពាហ៍',
    groom: v10.groom,
    bride: v10.bride,
    groomName: v10.groomName,
    brideName: v10.brideName,
    groomEn: v10.groomEn,
    brideEn: v10.brideEn,
    groomFather: v10.groomFather,
    groomMother: v10.groomMother,
    groomFatherEn: v10.groomFatherEn,
    groomMotherEn: v10.groomMotherEn,
    brideFather: v10.brideFather,
    brideMother: v10.brideMother,
    brideFatherEn: v10.brideFatherEn,
    brideMotherEn: v10.brideMotherEn,
    familyHeading: v10.familyHeading,
    familyHeadingEn: v10.familyHeadingEn,
    family: { ...(existing.family || {}), ...v10.family },
    messageTitleEn: v10.messageTitleEn,
    scheduleEndingEn: v10.scheduleEndingEn,
    thankYouTitle: DEMO_CLOSING_CONTENT.thankYouTitle,
    thankYouTitleEn: DEMO_CLOSING_CONTENT.thankYouTitleEn,
    thankYouText: DEMO_CLOSING_CONTENT.thankYouText,
    thankYouTextEn: DEMO_CLOSING_CONTENT.thankYouTextEn,
    apologyTitle: DEMO_CLOSING_CONTENT.apologyTitle,
    apologyTitleEn: DEMO_CLOSING_CONTENT.apologyTitleEn,
    apologyText: DEMO_CLOSING_CONTENT.apologyText,
    apologyTextEn: DEMO_CLOSING_CONTENT.apologyTextEn,
    contact: DEMO_CLOSING_CONTENT.contact,
    eventDate: date,
    machineEventDate: targetDateIso,
    targetDate: targetDateIso,
    eventTime: time,
    dateText: DEMO_DATES.day2DateTextKm,
    dateTextEn: DEMO_DATES.day2DateTextEn,
    eventTimezone: existing.eventTimezone || 'Asia/Phnom_Penh',
    event: { date, receptionTime: time, timezone: existing.eventTimezone || 'Asia/Phnom_Penh' },
    saveTheDate: { version: 1, enabled: true, showCalendar: true, showCountdown: true, countdownStyle: 'theme', showAddToCalendar: true, calendarNavigation: true },
    venueName: DEMO_VENUE.nameKm,
    venueNameEn: DEMO_VENUE.nameEn,
    venueAddress: DEMO_VENUE.addressKm,
    venueAddressEn: DEMO_VENUE.addressEn,
    venue: { name: DEMO_VENUE.nameKm, address: DEMO_VENUE.addressKm, mapLink: DEMO_VENUE.googleMapsUrl },
    googleMapUrl: DEMO_VENUE.googleMapsUrl,
    googleMapsUrl: DEMO_VENUE.googleMapsUrl,
    venueMapMode: 'illustrated',
    illustratedMap: { version: 2, enabled: true, aspectRatio: 'landscape', theme: 'royal-blue', description: { ...MAP_EXAMPLE_DESCRIPTION }, nodes: createMapPreset('royal-blue', { idPrefix: 'royal-demo-map' }).map(node => ({ ...node, label: { ...node.label, en: node.label?.en?.replace(/^Example\s+/i, ''), km: node.label?.km?.replace(/គំរូ/g, '').trim() } })), settings: { showLegend: false, showDirectionsButton: true } },
    programDays,
    schedule,
    eventMenuV1: DEMO_EVENT_MENU_V1,
    gift: DEMO_GIFT_ACCOUNTS,
    giftNote: v10.giftNote,
    wishes: DEMO_WISHES,
    memoriesAlbums: DEMO_MEMORIES_ALBUMS,
  };
}
