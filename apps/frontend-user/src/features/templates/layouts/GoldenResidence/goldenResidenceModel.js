import { GOLDEN_RESIDENCE_ASSET_MANIFEST, resolveGoldenAsset } from "./assetManifest";
import { normalizeTemplateViewModel } from "../../model/templateModel";
import { safeDirections, safeImageUrl } from "../../shared/invitationFeatures";
import { visibleProgramDays } from "../../shared/program";
import {
  GOLDEN_RESIDENCE_CODE,
  GOLDEN_RESIDENCE_DEMO_GALLERY,
  GOLDEN_RESIDENCE_DEMO_SCHEDULE,
  GOLDEN_RESIDENCE_DEMO_WISHES,
  GOLDEN_RESIDENCE_EN_DEMO,
  GOLDEN_RESIDENCE_KM_DEMO,
  GOLDEN_RESIDENCE_SECTION_ORDER,
  GOLDEN_RESIDENCE_TEMPLATE,
} from "./goldenResidenceData";

const kmDemo = GOLDEN_RESIDENCE_KM_DEMO;
const enDemo = GOLDEN_RESIDENCE_EN_DEMO;

const DEMO_DEFAULT_STRINGS = new Set(
  [
    GOLDEN_RESIDENCE_CODE,
    GOLDEN_RESIDENCE_TEMPLATE.name,
    GOLDEN_RESIDENCE_TEMPLATE.nameKm,
    GOLDEN_RESIDENCE_TEMPLATE.nameEn,
    ...Object.values(kmDemo),
    ...Object.values(enDemo),
  ].filter(Boolean)
);

function pickAuthored(locVal, ...candidates) {
  if (locVal && !DEMO_DEFAULT_STRINGS.has(locVal)) return locVal;
  for (const c of candidates) {
    if (c && !DEMO_DEFAULT_STRINGS.has(c)) {
      return c;
    }
  }
  return "";
}

export function normalizeGoldenResidenceContent(content = {}, liveData = null, locale = "km") {
  const mergedInput = {
    ...content,
    ...(liveData || {}),
    design: {
      ...(content.design || {}),
      ...(liveData?.design || {}),
    },
    enabledSections: {
      ...GOLDEN_RESIDENCE_TEMPLATE.enabledSections,
      ...(content.enabledSections || {}),
      ...(liveData?.enabledSections || {}),
    },
  };

  const vm = normalizeTemplateViewModel(GOLDEN_RESIDENCE_TEMPLATE, mergedInput);
  const en = locale === "en";
  const hasCustomTitle = Boolean(mergedInput.title && !DEMO_DEFAULT_STRINGS.has(mergedInput.title));
  const hasCustomVenue = Boolean(mergedInput.venueName && !DEMO_DEFAULT_STRINGS.has(mergedInput.venueName));
  const hasCustomGroom = Boolean(mergedInput.groom && !DEMO_DEFAULT_STRINGS.has(mergedInput.groom));
  const isHosted = Boolean(
    mergedInput.hasHostContent ||
      mergedInput.hostContent ||
      mergedInput.backendInvitationId ||
      liveData ||
      hasCustomTitle ||
      hasCustomVenue ||
      hasCustomGroom
  );
  const isStaticDemoLocale =
    !mergedInput.localizedContentV1 ||
    mergedInput.localizedContentV1 === GOLDEN_RESIDENCE_TEMPLATE.localizedContentV1 ||
    (mergedInput.localizedContentV1?.km?.venueName === kmDemo.venueName &&
      mergedInput.localizedContentV1?.km?.title === kmDemo.title);
  const loc =
    !isStaticDemoLocale && mergedInput.localizedContentV1?.[en ? "en" : "km"]
      ? mergedInput.localizedContentV1[en ? "en" : "km"]
      : {};
  const fallbackLoc = en ? enDemo : kmDemo;
  const design = mergedInput.design || {};

  const hostPrimary =
    pickAuthored(loc.hostName, mergedInput.hostName, mergedInput.groomName, mergedInput.groom, mergedInput.couple?.groom) ||
    (!isHosted ? fallbackLoc.hostName : "");
  const hostSecondary =
    pickAuthored(loc.partnerName, mergedInput.partnerName, mergedInput.brideName, mergedInput.bride, mergedInput.couple?.bride) ||
    (!isHosted ? fallbackLoc.partnerName : "");
  const hostDisplay = [hostPrimary, hostSecondary].filter(Boolean).join(en ? " & " : " និង ");

  const rawGallery = Array.isArray(mergedInput.photos) && mergedInput.photos.length
    ? mergedInput.photos
    : Array.isArray(mergedInput.gallery) && mergedInput.gallery.length
      ? mergedInput.gallery
      : isHosted
        ? []
        : GOLDEN_RESIDENCE_DEMO_GALLERY;

  const gallery = rawGallery
    .map((item, index) => {
      const src = safeImageUrl(typeof item === "string" ? item : item?.src || item?.url || item?.preview || "");
      if (!src) return null;
      return {
        src,
        alt: (typeof item === "object" && item?.alt) || (en ? `Residence photo ${index + 1}` : `រូបភាពគេហដ្ឋាន ${index + 1}`),
        caption:
          (typeof item === "object" && (en ? item?.captionEn || item?.caption : item?.captionKm || item?.caption)) ||
          "",
        category: (typeof item === "object" && item?.category) || ["exterior", "living", "dining", "garden"][index % 4],
        span: (typeof item === "object" && item?.span) || ["wide", "tall", "small", "small"][index % 4],
      };
    })
    .filter(Boolean);

  const hasExplicitSchedule = Array.isArray(mergedInput.schedule) && mergedInput.schedule !== GOLDEN_RESIDENCE_TEMPLATE.schedule;
  const scheduleDays = visibleProgramDays({
    ...vm,
    programDays: mergedInput.programDays ?? vm.programDays,
    schedule: hasExplicitSchedule
      ? mergedInput.schedule
      : isHosted
        ? vm.schedule
        : GOLDEN_RESIDENCE_DEMO_SCHEDULE,
  });

  const giftAccounts = (() => {
    const accounts = [];
    if (mergedInput.khqrDollar && (mergedInput.khqrDollar.qrUrl || mergedInput.khqrDollar.accountNumber)) {
      accounts.push({
        id: "khqr-usd",
        currency: "USD",
        bank: mergedInput.khqrDollar.bankName || "ABA Bank · KHQR",
        account: mergedInput.khqrDollar.accountName || hostDisplay,
        number: mergedInput.khqrDollar.accountNumber || "",
        qrImage: safeImageUrl(mergedInput.khqrDollar.qrUrl || ""),
        note: "USD ($)",
      });
    }
    if (mergedInput.khqrRiel && (mergedInput.khqrRiel.qrUrl || mergedInput.khqrRiel.accountNumber)) {
      accounts.push({
        id: "khqr-riel",
        currency: "KHR",
        bank: mergedInput.khqrRiel.bankName || "Bakong · KHQR",
        account: mergedInput.khqrRiel.accountName || hostDisplay,
        number: mergedInput.khqrRiel.accountNumber || "",
        qrImage: safeImageUrl(mergedInput.khqrRiel.qrUrl || ""),
        note: "KHR (៛)",
      });
    }
    if (accounts.length > 0) return accounts;
    if (Array.isArray(mergedInput.gift) && mergedInput.gift.length > 0) return mergedInput.gift;
    return isHosted ? [] : GOLDEN_RESIDENCE_TEMPLATE.gift;
  })();

  const sectionOrder = Array.isArray(mergedInput.sectionOrder) && mergedInput.sectionOrder.length
    ? mergedInput.sectionOrder.filter((key) => GOLDEN_RESIDENCE_SECTION_ORDER.includes(key))
    : GOLDEN_RESIDENCE_SECTION_ORDER;
  for (const key of GOLDEN_RESIDENCE_SECTION_ORDER) {
    if (!sectionOrder.includes(key)) sectionOrder.push(key);
  }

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

  const assets = {
    background: resolveGoldenAsset("background", mergedInput.coverBackgroundImage || design.coverBackgroundImage || mergedInput.backgroundAsset || design.backgroundAsset),
    house: resolveGoldenAsset("house", mergedInput.houseImage || design.houseImage || mergedInput.heroPhoto || design.heroPhoto),
    doorFrame: resolveGoldenAsset("doorFrame", mergedInput.doorFrameImage || design.doorFrameImage),
    doorLeft: resolveGoldenAsset("doorLeft", mergedInput.doorLeftImage || design.doorLeftImage),
    doorRight: resolveGoldenAsset("doorRight", mergedInput.doorRightImage || design.doorRightImage),
    goldenKey: resolveGoldenAsset("goldenKey", mergedInput.keyImage || design.keyImage),
    flowers: resolveGoldenAsset("flowers", mergedInput.flowersImage || design.flowersImage),
    lantern: resolveGoldenAsset("lantern", mergedInput.lanternImage || design.lanternImage),
    invitationFrame: resolveGoldenAsset("invitationFrame", mergedInput.invitationFrameImage || design.invitationFrameImage),
    goldenEffects: resolveGoldenAsset("goldenEffects", mergedInput.effectsImage || design.effectsImage),
    khmerOrnament: resolveGoldenAsset("khmerOrnament", mergedInput.ornamentImage || design.ornamentImage),
    paperTexture: resolveGoldenAsset("paperTexture", mergedInput.paperTextureImage || design.paperTextureImage),
    houseNight: resolveGoldenAsset("houseNight", mergedInput.nightHouseImage || design.nightHouseImage),
    coverPreview: GOLDEN_RESIDENCE_ASSET_MANIFEST.coverPreview.src,
    hostPhoto: resolveGoldenAsset("hostFamily", mergedInput.hostPhoto || design.hostPhoto || mergedInput.invitationImage),
    roomFacade: GOLDEN_RESIDENCE_ASSET_MANIFEST.galleryFacade.src,
    roomLiving: GOLDEN_RESIDENCE_ASSET_MANIFEST.galleryLiving.src,
    roomDining: GOLDEN_RESIDENCE_ASSET_MANIFEST.galleryDining.src,
    roomGarden: GOLDEN_RESIDENCE_ASSET_MANIFEST.galleryGarden.src,
    unlockSound: resolveGoldenAsset("unlockSound", mergedInput.unlockSoundUrl || design.unlockSoundUrl),
    doorOpenSound: resolveGoldenAsset("doorOpenSound", mergedInput.doorOpenSoundUrl || design.doorOpenSoundUrl),
  };

  return {
    ...vm,
    isHosted,
    eventType: "HOUSEWARMING",
    title: pickAuthored(loc.title, mergedInput.title) || fallbackLoc.title,
    subtitle: pickAuthored(loc.subtitle, mergedInput.subtitle) || fallbackLoc.subtitle,
    messageTitle: pickAuthored(loc.messageTitle, mergedInput.messageTitle) || fallbackLoc.messageTitle,
    messageText: pickAuthored(loc.messageText, mergedInput.messageText, mergedInput.message) || fallbackLoc.messageText,
    hostPrimary,
    hostSecondary,
    hostDisplay: hostDisplay || fallbackLoc.hostName,
    hostWelcome: pickAuthored(loc.hostWelcome, mergedInput.hostWelcome, mergedInput.storyText) || fallbackLoc.hostWelcome,
    guestName:
      mergedInput.guest?.guestName ||
      (mergedInput.guestName &&
      mergedInput.guestName !== GOLDEN_RESIDENCE_TEMPLATE.guestName &&
      mergedInput.guestName !== GOLDEN_RESIDENCE_TEMPLATE.guestNameEn
        ? mergedInput.guestName
        : en
          ? GOLDEN_RESIDENCE_TEMPLATE.guestNameEn
          : GOLDEN_RESIDENCE_TEMPLATE.guestName),
    guest: mergedInput.guest || null,
    isPersonalizedGuest: Boolean(
      mergedInput.guest?.guestName ||
        (mergedInput.guestName &&
          mergedInput.guestName !== GOLDEN_RESIDENCE_TEMPLATE.guestName &&
          mergedInput.guestName !== GOLDEN_RESIDENCE_TEMPLATE.guestNameEn)
    ),
    venueName,
    venueAddress,
    directionsUrl,
    locationPhoto: resolveGoldenAsset("galleryFacade", mergedInput.locationPhoto || design.locationPhoto || mergedInput.sketchMapImage),
    contact: {
      phone: mergedInput.contact?.phone || (!isHosted ? GOLDEN_RESIDENCE_TEMPLATE.contact.phone : ""),
      secondaryPhone: mergedInput.contact?.secondaryPhone || (!isHosted ? GOLDEN_RESIDENCE_TEMPLATE.contact.secondaryPhone : ""),
      email: mergedInput.contact?.email || (!isHosted ? GOLDEN_RESIDENCE_TEMPLATE.contact.email : ""),
      telegram: mergedInput.contact?.telegram || (!isHosted ? GOLDEN_RESIDENCE_TEMPLATE.contact.telegram : ""),
    },
    thankYouTitle: pickAuthored(loc.thankYouTitle, mergedInput.thankYouTitle) || fallbackLoc.thankYouTitle,
    thankYouText: pickAuthored(loc.thankYouText, mergedInput.thankYouText) || fallbackLoc.thankYouText,
    gallery,
    scheduleDays,
    giftAccounts,
    wishes: Array.isArray(mergedInput.wishes)
      ? mergedInput.wishes
      : isHosted
        ? []
        : GOLDEN_RESIDENCE_DEMO_WISHES,
    enabledSections: mergedInput.enabledSections,
    sectionOrder,
    assets,
    tokens: {
      primary: mergedInput.primaryColor || design.primaryColor || "#D4AF37",
      secondary: mergedInput.secondaryColor || design.secondaryColor || "#F7F1E3",
      emerald: mergedInput.backgroundColor || design.backgroundColor || "#12382C",
      wood: design.woodColor || "#52331F",
      dark: design.darkColor || "#202820",
      fontKhmer: mergedInput.fontKhmer || design.fontKhmer || "Moul",
      fontKhmerBody: design.fontKhmerBody || "Battambang",
      fontLatin: mergedInput.fontLatin || design.fontLatin || "Cormorant Garamond",
    },
    animation: {
      durationMs: Math.min(9000, Math.max(1800, Number(design.animationDurationMs) || 6200)),
      easing: design.animationEasing || "cubic-bezier(0.22, 1, 0.36, 1)",
    },
    musicSource:
      mergedInput.enabledSections?.music === false
        ? ""
        : resolveGoldenAsset("backgroundMusic", mergedInput.musicUrl || mergedInput.music),
  };
}
