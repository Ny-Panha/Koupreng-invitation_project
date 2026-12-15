import { TEMPLATES, getTemplateById } from '@/features/templates/data/templatesData';
import {
  DEMO_CLOSING_CONTENT,
  DEMO_COUPLE,
  DEMO_DATES,
  DEMO_EVENT_MENU_V1,
  DEMO_FLOOR_PLAN,
  DEMO_GIFT_ACCOUNTS,
  DEMO_GUESTS,
  DEMO_MEMORIES_ALBUMS,
  DEMO_PROGRAM_DAYS,
  DEMO_PROGRAM_SCHEDULE,
  DEMO_VENUE,
  DEMO_WELCOME_HUB_DATA,
  DEMO_WISHES,
} from '@/features/templates/data/khmerWeddingDemoV10';

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export function normalizeGuestSearchText(value) {
  return String(value || '')
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .toLowerCase();
}

export function normalizeProofInput(value) {
  return String(value || '')
    .split('')
    .map((ch) => {
      const kmIdx = KHMER_DIGITS.indexOf(ch);
      return kmIdx >= 0 ? String(kmIdx) : ch;
    })
    .join('')
    .trim();
}

export function buildDemoWelcomeHub(templateId) {
  const tpl = (templateId && getTemplateById(templateId)) || TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0] || {};
  const demoContent = {
    templateCode: tpl.code || tpl.id || templateId || 'khmer-celestial',
    fontKhmer: tpl.fontKhmer || tpl.design?.fontKhmer || 'Noto Sans Khmer',
    fontLatin: tpl.fontLatin || tpl.design?.fontLatin || 'Cormorant Garamond',
    primaryColor: tpl.color || tpl.design?.primaryColor || '#9A702E',
    secondaryColor: tpl.accent || tpl.design?.secondaryColor || '#1E4635',
    backgroundColor: tpl.bg || tpl.design?.backgroundColor || '#FBF6EE',
    design: tpl.design || {},
    schedule: DEMO_PROGRAM_SCHEDULE,
    programDays: DEMO_PROGRAM_DAYS,
    eventMenuV1: DEMO_EVENT_MENU_V1,
    gift: DEMO_GIFT_ACCOUNTS,
    giftNote: 'វត្តមាន និងពរជ័យរបស់លោកអ្នក ជាអំណោយដ៏មានតម្លៃ។ ខាងក្រោមជាគំរូ QR ចងដៃ (DEMO — NOT A REAL PAYMENT QR)។',
    contact: DEMO_CLOSING_CONTENT.contact,
    thankYouTitle: DEMO_CLOSING_CONTENT.thankYouTitle,
    thankYouTitleEn: DEMO_CLOSING_CONTENT.thankYouTitleEn,
    thankYouText: DEMO_CLOSING_CONTENT.thankYouText,
    thankYouTextEn: DEMO_CLOSING_CONTENT.thankYouTextEn,
    memoriesAlbums: DEMO_MEMORIES_ALBUMS,
  };

  const totalDemoPhotos = DEMO_MEMORIES_ALBUMS.reduce((acc, a) => acc + (a.photos?.length || 0), 0);

  return {
    isDemo: true,
    templateId: demoContent.templateCode,
    templateName: tpl.name || 'Khmer Wedding Demo',
    slug: `demo-${demoContent.templateCode}`,
    title: DEMO_WELCOME_HUB_DATA.title,
    eventType: 'WEDDING',
    groomName: DEMO_COUPLE.groomKm,
    brideName: DEMO_COUPLE.brideKm,
    groomNameEn: DEMO_COUPLE.groomEn,
    brideNameEn: DEMO_COUPLE.brideEn,
    hostName: DEMO_COUPLE.groomKm,
    partnerName: DEMO_COUPLE.brideKm,
    eventDate: DEMO_DATES.day2Date,
    eventTime: DEMO_DATES.eventTime,
    venueName: DEMO_VENUE.nameKm,
    venueNameEn: DEMO_VENUE.nameEn,
    venueAddress: DEMO_VENUE.addressKm,
    venueAddressEn: DEMO_VENUE.addressEn,
    googleMapUrl: DEMO_VENUE.googleMapsUrl,
    languageMode: 'BOTH',
    portraitUrl: tpl.mainImage || tpl.image || DEMO_WELCOME_HUB_DATA.portraitUrl,
    contentJson: JSON.stringify(demoContent),
    parsedContent: demoContent,
    seatLookupMode: 'NAME_ONLY',
    memoriesEnabled: true,
    guestUploadsEnabled: false,
    approvedMemoriesCount: totalDemoPhotos,
    demoWishes: DEMO_WISHES,
    demoMemoriesAlbums: DEMO_MEMORIES_ALBUMS,
  };
}

export function searchDemoGuests(query) {
  const normalized = normalizeGuestSearchText(query);
  if (normalized.length < 2) {
    return { status: 'QUERY_TOO_SHORT', seatLookupMode: 'NAME_ONLY', candidates: [], match: null, floorPlan: null };
  }

  const matched = DEMO_GUESTS.filter((guest) => {
    const haystack = [guest.guestName, guest.guestNameEn, ...(guest.aliases || [])]
      .map(normalizeGuestSearchText)
      .join(' ');
    return haystack.includes(normalized);
  });

  if (!matched.length) {
    return { status: 'NO_MATCH', seatLookupMode: 'NAME_ONLY', candidates: [], match: null, floorPlan: null };
  }

  return {
    status: 'CANDIDATES',
    seatLookupMode: 'NAME_ONLY',
    candidates: matched.map((g) => ({
      candidateId: null,
      candidateRef: g.opaqueToken,
      displayName: `${g.guestName}${g.guestNameEn ? ` (${g.guestNameEn})` : ''}`,
      verificationMethod: 'NONE',
      hint: g.hint,
    })),
    match: null,
    floorPlan: null,
  };
}

export function resolveDemoGuestByToken(guestToken) {
  const guest = DEMO_GUESTS.find((g) => g.opaqueToken === guestToken);
  if (!guest) return null;
  const match = {
    guestDisplayName: guest.guestName,
    guestDisplayNameEn: guest.guestNameEn,
    assigned: guest.assigned,
    tableId: guest.tableId,
    tableName: guest.tableName,
    tableLabel: guest.tableLabel,
    seatLabel: guest.seatLabel,
    seatLabelEn: guest.seatLabelEn,
    seatCount: guest.seatCount,
    zoneKm: guest.zoneKm,
    zoneEn: guest.zoneEn,
    directionKm: guest.directionKm,
    directionEn: guest.directionEn,
    rsvpStatus: guest.rsvpStatus,
    guestPortalToken: guest.opaqueToken,
  };
  return {
    guestDisplayName: guest.guestName,
    rsvpStatus: guest.rsvpStatus,
    seatCount: guest.seatCount,
    match,
    floorPlan: guest.assigned ? DEMO_FLOOR_PLAN : null,
  };
}
