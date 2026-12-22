import { normalizeTemplateViewModel } from "../../model/templateModel";
import { safeDirections, safeImageUrl } from "../../shared/invitationFeatures";
import { visibleProgramDays } from "../../shared/program";
import {
  ANGKOR_SUNRISE_3D_CODE,
  ANGKOR_SUNRISE_3D_DEMO_GALLERY,
  ANGKOR_SUNRISE_3D_DEMO_GIFTS,
  ANGKOR_SUNRISE_3D_DEMO_SCHEDULE,
  ANGKOR_SUNRISE_3D_DEMO_STORY,
  ANGKOR_SUNRISE_3D_DEMO_WISHES,
  ANGKOR_SUNRISE_3D_EN_DEMO,
  ANGKOR_SUNRISE_3D_KM_DEMO,
  ANGKOR_SUNRISE_3D_SECTION_ORDER,
  ANGKOR_SUNRISE_3D_TEMPLATE,
} from "./angkorSunrise3dData";

const kmDemo = ANGKOR_SUNRISE_3D_KM_DEMO;
const enDemo = ANGKOR_SUNRISE_3D_EN_DEMO;

const DEMO_DEFAULT_STRINGS = new Set(
  [
    ANGKOR_SUNRISE_3D_CODE,
    ANGKOR_SUNRISE_3D_TEMPLATE.name,
    ANGKOR_SUNRISE_3D_TEMPLATE.nameKm,
    ANGKOR_SUNRISE_3D_TEMPLATE.nameEn,
    ...Object.values(kmDemo).flat(),
    ...Object.values(enDemo).flat(),
  ].filter((v) => typeof v === "string" && v.length > 0)
);

function pickAuthored(locVal, ...candidates) {
  if (typeof locVal === "string" && locVal.trim() && !DEMO_DEFAULT_STRINGS.has(locVal.trim())) {
    return locVal.trim();
  }
  for (const c of candidates) {
    if (typeof c === "string" && c.trim() && !DEMO_DEFAULT_STRINGS.has(c.trim())) {
      return c.trim();
    }
  }
  return "";
}

function normalizeParentList(raw, father, mother) {
  const fromFields = [father, mother]
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean);
  if (fromFields.length > 0) return fromFields;
  if (Array.isArray(raw)) {
    return raw.map((v) => (typeof v === "string" ? v.trim() : "")).filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    return raw
      .split(/\s*(?:និង|&|,)\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function resolveTextValue(val, en) {
  if (!val) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "object") {
    const picked = en
      ? val.en || val.labelEn || val.textEn || val.text || val.label || ""
      : val.km || val.labelKm || val.textKm || val.text || val.label || "";
    return typeof picked === "string" ? picked.trim() : "";
  }
  return "";
}

function resolveMusicUrl(val) {
  if (!val) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "object") return String(val.url || val.src || "").trim();
  return "";
}

export function normalizeAngkorSunriseContent(content = {}, liveData = null, locale = "km") {
  const mergedInput = {
    ...content,
    ...(liveData || {}),
    design: {
      ...(content.design || {}),
      ...(liveData?.design || {}),
    },
    enabledSections: {
      ...ANGKOR_SUNRISE_3D_TEMPLATE.enabledSections,
      ...(content.enabledSections || {}),
      ...(liveData?.enabledSections || {}),
    },
  };

  const vm = normalizeTemplateViewModel(ANGKOR_SUNRISE_3D_TEMPLATE, mergedInput);
  const en = locale === "en";

  const hasCustomGroom =
    Boolean(mergedInput.groomName || mergedInput.groom) &&
    !DEMO_DEFAULT_STRINGS.has(mergedInput.groomName || mergedInput.groom);
  const hasCustomBride =
    Boolean(mergedInput.brideName || mergedInput.bride) &&
    !DEMO_DEFAULT_STRINGS.has(mergedInput.brideName || mergedInput.bride);
  const hasCustomVenue =
    Boolean(mergedInput.venueName) && !DEMO_DEFAULT_STRINGS.has(mergedInput.venueName);

  const isHosted = Boolean(
    mergedInput.hasHostContent ||
      mergedInput.hostContent ||
      mergedInput.backendInvitationId ||
      liveData ||
      hasCustomGroom ||
      hasCustomBride ||
      hasCustomVenue
  );

  const isStaticDemoLocale =
    !mergedInput.localizedContentV1 ||
    mergedInput.localizedContentV1 === ANGKOR_SUNRISE_3D_TEMPLATE.localizedContentV1 ||
    (mergedInput.localizedContentV1?.km?.venueName === kmDemo.venueName &&
      mergedInput.localizedContentV1?.km?.groomName === kmDemo.groomName);

  const loc =
    !isStaticDemoLocale && mergedInput.localizedContentV1?.[en ? "en" : "km"]
      ? mergedInput.localizedContentV1[en ? "en" : "km"]
      : {};
  const fallbackLoc = en ? enDemo : kmDemo;
  const design = mergedInput.design || {};

  const groomName =
    pickAuthored(loc.groomName, mergedInput.groomName, mergedInput.groom, mergedInput.couple?.groom) ||
    (!isHosted
      ? fallbackLoc.groomName
      : mergedInput.groomName || mergedInput.groom || fallbackLoc.groomName);

  const brideName =
    pickAuthored(loc.brideName, mergedInput.brideName, mergedInput.bride, mergedInput.couple?.bride) ||
    (!isHosted
      ? fallbackLoc.brideName
      : mergedInput.brideName || mergedInput.bride || fallbackLoc.brideName);

  const groomParentsAuthored = normalizeParentList(
    mergedInput.family?.groomParents ?? mergedInput.groomParents ?? mergedInput.couple?.groomParents,
    mergedInput.groomFather ?? mergedInput.couple?.groomFather,
    mergedInput.groomMother ?? mergedInput.couple?.groomMother
  );
  const brideParentsAuthored = normalizeParentList(
    mergedInput.family?.brideParents ?? mergedInput.brideParents ?? mergedInput.couple?.brideParents,
    mergedInput.brideFather ?? mergedInput.couple?.brideFather,
    mergedInput.brideMother ?? mergedInput.couple?.brideMother
  );

  const groomParents =
    groomParentsAuthored.length > 0 &&
    (!isHosted || !groomParentsAuthored.every((p) => DEMO_DEFAULT_STRINGS.has(p)))
      ? isHosted
        ? groomParentsAuthored.filter((p) => !DEMO_DEFAULT_STRINGS.has(p))
        : en
          ? enDemo.groomParents
          : groomParentsAuthored
      : isHosted
        ? []
        : fallbackLoc.groomParents;

  const brideParents =
    brideParentsAuthored.length > 0 &&
    (!isHosted || !brideParentsAuthored.every((p) => DEMO_DEFAULT_STRINGS.has(p)))
      ? isHosted
        ? brideParentsAuthored.filter((p) => !DEMO_DEFAULT_STRINGS.has(p))
        : en
          ? enDemo.brideParents
          : brideParentsAuthored
      : isHosted
        ? []
        : fallbackLoc.brideParents;

  // Gallery: hosted invitations with empty gallery hide cleanly
  const hasExplicitGallery =
    (Array.isArray(mergedInput.photos) && mergedInput.photos.length > 0) ||
    (Array.isArray(mergedInput.gallery) && mergedInput.gallery !== ANGKOR_SUNRISE_3D_TEMPLATE.gallery);

  const rawGallery =
    Array.isArray(mergedInput.photos) && mergedInput.photos.length > 0
      ? mergedInput.photos
      : hasExplicitGallery
        ? mergedInput.gallery
        : isHosted
          ? []
          : ANGKOR_SUNRISE_3D_DEMO_GALLERY;

  const gallery = (Array.isArray(rawGallery) ? rawGallery : [])
    .map((item, idx) => {
      const src = safeImageUrl(
        typeof item === "string" ? item : item?.src || item?.url || item?.preview || ""
      );
      if (!src) return null;
      const thumb = safeImageUrl(typeof item === "object" ? item?.thumbnail || "" : "");
      return {
        src,
        thumbnail: thumb || src,
        alt:
          (typeof item === "object" && item?.alt) ||
          (en ? `Wedding photo ${idx + 1}` : `រូបភាពមង្គលការ ${idx + 1}`),
        caption:
          (typeof item === "object" &&
            (en ? item?.captionEn || item?.caption : item?.captionKm || item?.caption)) ||
          "",
      };
    })
    .filter(Boolean);

  // Schedule: hosted invitations with empty schedule hide cleanly
  const hasExplicitSchedule =
    Array.isArray(mergedInput.schedule) &&
    mergedInput.schedule !== ANGKOR_SUNRISE_3D_TEMPLATE.schedule;

  const scheduleSource = hasExplicitSchedule
    ? mergedInput.schedule
    : isHosted
      ? []
      : ANGKOR_SUNRISE_3D_DEMO_SCHEDULE;

  const scheduleDays = visibleProgramDays({
    ...vm,
    programDays: mergedInput.programDays ?? vm.programDays,
    schedule: scheduleSource,
  });

  const flatScheduleItems = scheduleDays
    .flatMap((d) => (Array.isArray(d.items) ? d.items : []))
    .filter((it) => it && it.enabled !== false);

  // Love story: hosted invitations with no story hide cleanly
  const rawStory =
    Array.isArray(mergedInput.storyChapters) &&
    mergedInput.storyChapters !== ANGKOR_SUNRISE_3D_TEMPLATE.storyChapters
      ? mergedInput.storyChapters
      : Array.isArray(mergedInput.story) && mergedInput.story.length > 0
        ? mergedInput.story
        : isHosted
          ? mergedInput.storyText && !DEMO_DEFAULT_STRINGS.has(mergedInput.storyText)
            ? [
                {
                  id: "story-authored",
                  year: "",
                  title: en ? "Our Story" : "រឿងរ៉ាវស្នេហារបស់យើង",
                  description: mergedInput.storyText,
                },
              ]
            : []
          : ANGKOR_SUNRISE_3D_DEMO_STORY;

  const storyChapters = (Array.isArray(rawStory) ? rawStory : [])
    .map((ch, idx) => {
      if (!ch || typeof ch !== "object") return null;
      const title = (en ? ch.titleEn || ch.title : ch.titleKm || ch.title) || "";
      const description =
        (en
          ? ch.descriptionEn || ch.description || ch.text
          : ch.descriptionKm || ch.description || ch.text) || "";
      const year = (en ? ch.yearEn || ch.year || ch.date : ch.year || ch.date) || "";
      if (!title && !description) return null;
      return { id: ch.id || `asr-story-${idx}`, year, title, description };
    })
    .filter(Boolean);

  // KHQR Gifts: hosted invitations with no bank/QR hide cleanly
  const coupleDisplay = [groomName, brideName].filter(Boolean).join(" & ");
  const giftAccounts = (() => {
    const accounts = [];
    if (mergedInput.khqrDollar && (mergedInput.khqrDollar.qrUrl || mergedInput.khqrDollar.accountNumber)) {
      accounts.push({
        id: "asr-khqr-usd",
        currency: "USD",
        bank: mergedInput.khqrDollar.bankName || "ABA Bank · KHQR",
        account: mergedInput.khqrDollar.accountName || coupleDisplay,
        number: mergedInput.khqrDollar.accountNumber || "",
        qrImage: safeImageUrl(mergedInput.khqrDollar.qrUrl || ""),
        qrValue: mergedInput.khqrDollar.accountNumber || "",
        note: "USD ($)",
      });
    }
    if (mergedInput.khqrRiel && (mergedInput.khqrRiel.qrUrl || mergedInput.khqrRiel.accountNumber)) {
      accounts.push({
        id: "asr-khqr-riel",
        currency: "KHR",
        bank: mergedInput.khqrRiel.bankName || "Bakong · KHQR",
        account: mergedInput.khqrRiel.accountName || coupleDisplay,
        number: mergedInput.khqrRiel.accountNumber || "",
        qrImage: safeImageUrl(mergedInput.khqrRiel.qrUrl || ""),
        qrValue: mergedInput.khqrRiel.accountNumber || "",
        note: "KHR (៛)",
      });
    }
    if (accounts.length > 0) return accounts;

    const hasExplicitGift =
      Array.isArray(mergedInput.gift) && mergedInput.gift !== ANGKOR_SUNRISE_3D_TEMPLATE.gift;
    if (hasExplicitGift) {
      return mergedInput.gift.filter(
        (g) => g && (g.qrImage || g.qrUrl || g.number || g.accountNumber || g.qrValue)
      );
    }
    if (mergedInput.bankAccount && (mergedInput.bankAccount.qrUrl || mergedInput.bankAccount.accountNumber)) {
      return [
        {
          id: "asr-bank-primary",
          currency: "USD",
          bank: mergedInput.bankAccount.bank || "KHQR",
          account: mergedInput.bankAccount.accountName || coupleDisplay,
          number: mergedInput.bankAccount.accountNumber || "",
          qrImage: safeImageUrl(mergedInput.bankAccount.qrUrl || ""),
          qrValue: mergedInput.bankAccount.qrValue || mergedInput.bankAccount.accountNumber || "",
          note: "",
        },
      ];
    }
    return isHosted ? [] : ANGKOR_SUNRISE_3D_DEMO_GIFTS;
  })();

  const venueName =
    pickAuthored(
      loc.venueName,
      mergedInput.venueName,
      mergedInput.venue?.name,
      mergedInput.hostContent?.venueName,
      vm.venueName
    ) || (!isHosted ? fallbackLoc.venueName : "");

  const venueAddress =
    pickAuthored(
      loc.venueAddress,
      mergedInput.venueAddress,
      mergedInput.venue?.address,
      mergedInput.hostContent?.venueAddress,
      vm.venueAddress
    ) || (!isHosted ? fallbackLoc.venueAddress : "");

  const rawDirections =
    mergedInput.googleMapsUrl || mergedInput.googleMapUrl || mergedInput.mapQuery || vm.googleMapsUrl || "";
  const directionsUrl =
    safeDirections(rawDirections) ||
    (venueName || venueAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          [venueName, venueAddress].filter(Boolean).join(" ")
        )}`
      : "");

  const sectionOrder =
    Array.isArray(mergedInput.sectionOrder) && mergedInput.sectionOrder.length > 0
      ? mergedInput.sectionOrder.filter((key) => ANGKOR_SUNRISE_3D_SECTION_ORDER.includes(key))
      : [...ANGKOR_SUNRISE_3D_SECTION_ORDER];
  for (const key of ANGKOR_SUNRISE_3D_SECTION_ORDER) {
    if (!sectionOrder.includes(key)) sectionOrder.push(key);
  }

  const primaryToken =
    mergedInput.frontColor || mergedInput.primaryColor || design.frontColor || design.primaryColor || "";
  const secondaryToken =
    mergedInput.bottomColor || mergedInput.secondaryColor || design.bottomColor || design.secondaryColor || "";
  const backgroundToken = mergedInput.backgroundColor || design.backgroundColor || "";

  const musicDisabled =
    mergedInput.enabledSections?.music === false || mergedInput.musicTrackId === "none";
  const authoredMusic = resolveMusicUrl(mergedInput.musicUrl || mergedInput.music);
  const musicSource = musicDisabled
    ? ""
    : authoredMusic || (isHosted ? "" : ANGKOR_SUNRISE_3D_TEMPLATE.musicUrl);

  const guestName =
    mergedInput.guest?.guestName ||
    mergedInput.guest?.name ||
    (mergedInput.guestName &&
    mergedInput.guestName !== ANGKOR_SUNRISE_3D_TEMPLATE.guestName &&
    mergedInput.guestName !== ANGKOR_SUNRISE_3D_TEMPLATE.guestNameEn
      ? mergedInput.guestName
      : isHosted
        ? ""
        : en
          ? ANGKOR_SUNRISE_3D_TEMPLATE.guestNameEn
          : ANGKOR_SUNRISE_3D_TEMPLATE.guestName);

  const dressCode =
    pickAuthored(
      resolveTextValue(loc.dressCode, en),
      resolveTextValue(loc.dressCodeText, en),
      resolveTextValue(mergedInput.dressCode, en),
      resolveTextValue(mergedInput.dressCodeText, en),
      resolveTextValue(mergedInput.attire, en),
      resolveTextValue(mergedInput.venue?.dressCode, en)
    ) || (!isHosted ? fallbackLoc.dressCode : "");

  const apologyText =
    pickAuthored(loc.apologyText, mergedInput.apologyText) ||
    (!isHosted ? fallbackLoc.apologyText : "");

  return {
    ...vm,
    isHosted,
    eventType: "WEDDING",
    title: pickAuthored(loc.title, mergedInput.title) || fallbackLoc.title,
    subtitle: pickAuthored(loc.subtitle, mergedInput.subtitle) || fallbackLoc.subtitle,
    messageTitle: pickAuthored(loc.messageTitle, mergedInput.messageTitle) || fallbackLoc.messageTitle,
    messageText:
      pickAuthored(loc.messageText, mergedInput.messageText, mergedInput.message) ||
      fallbackLoc.messageText,
    groomName,
    brideName,
    groom: groomName,
    bride: brideName,
    groomParents,
    brideParents,
    family: {
      ...(mergedInput.family || {}),
      groomParents,
      brideParents,
    },
    familyGroupsV1: mergedInput.familyGroupsV1 || null,
    coupleLayout: mergedInput.coupleLayout || null,
    coupleMonogram: mergedInput.coupleMonogram || null,
    illustratedMap: mergedInput.illustratedMap || null,
    invitationStyleV1: mergedInput.invitationStyleV1 || null,
    languageMode: en ? "EN" : "KH",
    guestName,
    eventDate:
      mergedInput.eventDate !== undefined
        ? mergedInput.eventDate
        : !isHosted
          ? ANGKOR_SUNRISE_3D_TEMPLATE.eventDate
          : "",
    eventTime:
      mergedInput.eventTime !== undefined
        ? mergedInput.eventTime
        : !isHosted
          ? ANGKOR_SUNRISE_3D_TEMPLATE.eventTime
          : "",
    eventTimezone: mergedInput.eventTimezone || "Asia/Phnom_Penh",
    targetDate:
      mergedInput.targetDate !== undefined
        ? mergedInput.targetDate
        : !isHosted
          ? ANGKOR_SUNRISE_3D_TEMPLATE.targetDate
          : "",
    saveTheDate: mergedInput.saveTheDate || ANGKOR_SUNRISE_3D_TEMPLATE.saveTheDate,
    dateText:
      mergedInput.dateText ||
      (en ? ANGKOR_SUNRISE_3D_TEMPLATE.dateTextEn : ANGKOR_SUNRISE_3D_TEMPLATE.dateText),
    dateTextEn: mergedInput.dateTextEn || ANGKOR_SUNRISE_3D_TEMPLATE.dateTextEn,
    venueName,
    venueAddress,
    dressCode,
    directionsUrl,
    sketchMapImage: safeImageUrl(mergedInput.sketchMapImage || mergedInput.venue?.sketchMapImage || ""),
    contact: {
      phone: mergedInput.contact?.phone || (!isHosted ? ANGKOR_SUNRISE_3D_TEMPLATE.contact.phone : ""),
      secondaryPhone:
        mergedInput.contact?.secondaryPhone ||
        (!isHosted ? ANGKOR_SUNRISE_3D_TEMPLATE.contact.secondaryPhone : ""),
    },
    thankYouTitle:
      pickAuthored(loc.thankYouTitle, mergedInput.thankYouTitle) || fallbackLoc.thankYouTitle,
    thankYouText:
      pickAuthored(loc.thankYouText, mergedInput.thankYouText) || fallbackLoc.thankYouText,
    apologyText,
    gallery,
    scheduleDays,
    flatScheduleItems,
    storyChapters,
    giftAccounts,
    wishes:
      Array.isArray(mergedInput.wishes) && mergedInput.wishes !== ANGKOR_SUNRISE_3D_TEMPLATE.wishes
        ? mergedInput.wishes
        : isHosted
          ? []
          : ANGKOR_SUNRISE_3D_DEMO_WISHES,
    enabledSections: mergedInput.enabledSections,
    sectionOrder,
    coverContent: mergedInput,
    tokens: {
      primary: primaryToken,
      secondary: secondaryToken,
      background: backgroundToken,
      fontKhmer: mergedInput.fontKhmer || design.fontKhmer || "Moul",
      fontKhmerBody: design.fontKhmerBody || "Kantumruy Pro",
      fontLatin: mergedInput.fontLatin || design.fontLatin || "Cinzel",
    },
    musicSource,
  };
}
