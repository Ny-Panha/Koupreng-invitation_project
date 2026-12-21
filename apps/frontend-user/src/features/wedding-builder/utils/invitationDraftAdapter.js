import { invitationFeatureFields } from '../../templates/shared/invitationFeatures';
import { KEEP_TEMPLATE_CODE } from "@/features/templates/data/templatesData";
import { legacyProgram, normalizeProgram } from "../../templates/shared/program";
import { eventPresentationFields } from '../../templates/shared/eventPresentation';
import { preserveStudioJson } from '../../invitations/invitationPayloadUtils';
import { isMatchaPresentation, isPalacePresentation, readCreativeDocument } from '../../templates/creative/creativeDocument';
import { PALACE_OPENING_PHOTO } from '../../templates/creative/palaceOpeningPhoto';
import {
  normalizeOpeningCopy,
  normalizeOpeningDesign,
  resolveOpeningVideo,
} from "@/features/templates/experience/config/openingConfig";


export function safeJson(value, fallback = {}) {
  if (!value) return fallback;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function timeValue(value) {
  return value ? String(value).slice(0, 5) : "";
}

export function isDataUrl(value) {
  return typeof value === "string" && value.startsWith("data:");
}

export function isLocalPreviewUrl(value) {
  return typeof value === "string" && (value.startsWith("data:") || value.startsWith("blob:"));
}

function normalizeGalleryItem(item, index) {
  if (!item) return null;
  if (typeof item === "string") {
    return { id: `gallery-${index}`, preview: item, type: "image" };
  }
  const preview = item.preview || item.src || item.fileUrl || item.url || "";
  if (!preview) return null;
  return {
    ...item,
    id: item.id || `gallery-${index}`,
    name: item.name || item.originalFilename || `Gallery ${index + 1}`,
    type: item.type || (item.mimeType?.startsWith("video/") ? "video" : "image"),
    preview,
    alt: item.alt || item.description || "",
    caption: item.caption || "",
  };
}

function mediaGallery(media) {
  return (media?.galleryImages || [])
    .filter((item) => item?.fileUrl)
    .map((item, index) => normalizeGalleryItem(item, index))
    .filter(Boolean);
}

export function toTemplateLanguageMode(value) {
  const normalized = String(value || "").toLowerCase();
  if (normalized === "kh" || normalized === "km" || normalized === "khmer") return "km";
  if (normalized === "en" || normalized === "english") return "en";
  return "both";
}

export function toBackendLanguageMode(value) {
  const normalized = toTemplateLanguageMode(value);
  if (normalized === "km") return "KH";
  if (normalized === "en") return "EN";
  return "BILINGUAL";
}

function publicMediaRef(value) {
  if (!value || isLocalPreviewUrl(value.url)) return null;
  return {
    id: value.id || "",
    name: value.name || "",
    description: value.description || "",
    url: value.url || null,
  };
}

function compactObject(value) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined)
  );
}

export function publicInvitationToDraft(invitation, media) {
  const content = safeJson(invitation?.contentJson);
  const design = safeJson(invitation?.designJson);
  const enabled = safeJson(invitation?.enabledSections);
  const layout = safeJson(invitation?.layoutSettings);
  const contentCouple = content.couple || {};
  const contentEvent = content.event || {};
  const invitationGallery = invitation?.galleryImages
    || invitation?.gallery_urls
    || invitation?.gallery
    || design.gallery
    || design.photos
    || [];
  const invitationImageUrls = new Set([
    content.invitationImage,
    content.invitationImage2,
    content.sketchMapImage,
    design.sketchMapImage,
  ].filter(Boolean));
  const gallery = mediaGallery(media).filter((item) => !invitationImageUrls.has(item.preview));
  const authoredMatchaGallery = isMatchaPresentation(readCreativeDocument(invitation?.creativeDocument)) && Array.isArray(content.gallery)
    ? content.gallery.map(normalizeGalleryItem).filter(item => item && !invitationImageUrls.has(item.preview)).map(item => {
        const stored = gallery.find(entry => entry.preview === item.preview);
        return stored ? { ...stored, ...item, id: stored.id } : item;
      }) : null;
  const savedGallery = Array.isArray(invitationGallery)
    ? invitationGallery.map(normalizeGalleryItem).filter(Boolean)
    : [];
  const eventTime = timeValue(invitation?.eventTime);
  const canonicalDate = Object.hasOwn(invitation || {}, 'eventDate') ? invitation.eventDate || '' : content.eventDate || contentEvent.date || content.eventDateText || '';
  const canonicalTime = Object.hasOwn(invitation || {}, 'eventTime') ? eventTime : content.eventTime || contentEvent.receptionTime || contentEvent.ceremonyTime || '';
  const mediaCover = media?.coverImage?.fileUrl || "";
  const restoredPalacePhoto = content.coverImage === PALACE_OPENING_PHOTO &&
    isPalacePresentation(readCreativeDocument(invitation?.creativeDocument));
  const mediaMusic = media?.backgroundMusic?.fileUrl
    ? {
        id: "uploaded-music",
        name: media.backgroundMusic.originalFilename || "Background music",
        url: media.backgroundMusic.fileUrl,
      }
    : null;
  const mediaOpeningVideo = media?.video?.fileUrl
    ? {
        id: "uploaded-opening-video",
        name: media.video.originalFilename || "Opening video",
        url: media.video.fileUrl,
      }
    : null;

  const normalizedDesign = normalizeOpeningDesign({
    ...design,
    openingVideoEnabled: layout.openingVideoEnabled
      ?? design.openingVideoEnabled
      ?? Boolean(mediaOpeningVideo || design.openingVideoUrl || content.openingVideo),
  });
  const openingVideoEnabled = layout.openingVideoEnabled
    ?? normalizedDesign.openingVideoEnabled
    ?? Boolean(mediaOpeningVideo || design.openingVideoUrl || content.openingVideo);
  const reconstructedOpeningVideo = resolveOpeningVideo({
    mediaVideo: mediaOpeningVideo,
    configuredVideo: design.openingVideoUrl,
    contentVideo: content.openingVideo,
    enabled: openingVideoEnabled,
  });

  const khqrDollar = content.khqrDollar || design.khqrDollar || null;
  const khqrRiel = content.khqrRiel || design.khqrRiel || null;
  const resolvedGift = Array.isArray(content.gift) && content.gift.length
    ? content.gift
    : (Array.isArray(design.gift) && design.gift.length ? design.gift : []);
  const hasGift = Boolean(khqrDollar?.qrUrl || khqrDollar?.accountNumber || khqrRiel?.qrUrl || khqrRiel?.accountNumber || resolvedGift.length);

  const draftGroomFather = content.groomFather || design.groomFather || "";
  const draftGroomMother = content.groomMother || design.groomMother || "";
  const draftBrideFather = content.brideFather || design.brideFather || "";
  const draftBrideMother = content.brideMother || design.brideMother || "";
  const resolvedGroomParents = [draftGroomFather, draftGroomMother].filter(Boolean).length > 0
    ? [draftGroomFather, draftGroomMother].filter(Boolean)
    : (contentCouple.groomParents || null);
  const resolvedBrideParents = [draftBrideFather, draftBrideMother].filter(Boolean).length > 0
    ? [draftBrideFather, draftBrideMother].filter(Boolean)
    : (contentCouple.brideParents || null);

  return {
    id: invitation?.id || invitation?.slug || "public-invitation",
    contentJson: JSON.stringify(content),
    designJson: JSON.stringify(design),
    ...eventPresentationFields(content),
    ...invitationFeatureFields(content),
    backendInvitationId: invitation?.id || null,
    localizedContentV1: content.localizedContentV1,
    slug: invitation?.slug || "",
    templateId: invitation?.templateCode || invitation?.templateId || content.templateId || design.templateId || null,
    templateCode: invitation?.templateCode || "",
    ...(invitation?.creativeVersionId != null ? {
      creativeVersionId: invitation.creativeVersionId,
      creativeDocument: invitation.creativeDocument,
      creativePremium: invitation.creativePremium,
      backendTemplateId: invitation.templateId,
      templateName: invitation.templateName,
      creativeOverrides: content.creativeOverrides,
    } : {}),
    templateThumbnailUrl: invitation?.templateThumbnailUrl || "",
    title: content.title || invitation?.title || "",
    eventType: invitation?.eventType || "WEDDING",
    hostName: invitation?.hostName || "",
    partnerName: invitation?.partnerName || "",
    subtitle: content.subtitle !== undefined ? content.subtitle : (design.subtitle || ""),
    messageTitle: content.messageTitle || "",
    message: content.message || content.messageText || invitation?.title || "",
    messageText: content.messageText || content.message || invitation?.storyText || "",
    story: content.story || content.storyText || invitation?.storyText || "",
    storyChapters: Array.isArray(content.storyChapters) ? content.storyChapters : [],
    groomName: contentCouple.groom || invitation?.groomName || invitation?.hostName || "",
    brideName: contentCouple.bride || invitation?.brideName || invitation?.partnerName || "",
    groomFather: draftGroomFather,
    groomMother: draftGroomMother,
    brideFather: draftBrideFather,
    brideMother: draftBrideMother,
    groomParents: resolvedGroomParents,
    brideParents: resolvedBrideParents,
    family: {
      groomParents: resolvedGroomParents,
      brideParents: resolvedBrideParents,
    },
    couple: {
      ...contentCouple,
      groom: contentCouple.groom || invitation?.groomName || invitation?.hostName || "",
      bride: contentCouple.bride || invitation?.brideName || invitation?.partnerName || "",
      groomParents: resolvedGroomParents,
      brideParents: resolvedBrideParents,
    },
    event: {
      ...contentEvent,
      title: contentEvent.title || content.title || invitation?.title || "",
      date: canonicalDate,
      ceremonyTime: canonicalTime,
      receptionTime: canonicalTime,
      venueName: contentEvent.venueName || content.venueName || invitation?.venueName || "",
      venueAddress: contentEvent.venueAddress || content.venueAddress || invitation?.venueAddress || "",
      mapLink: contentEvent.mapLink || content.googleMapUrl || invitation?.googleMapUrl || "",
    },
    eventDate: canonicalDate,
    eventDateText: content.eventDateText || "",
    eventTime: canonicalTime,
    venueName: content.venueName || contentEvent.venueName || invitation?.venueName || "",
    venueAddress: content.venueAddress || contentEvent.venueAddress || invitation?.venueAddress || "",
    googleMapUrl: content.googleMapUrl || contentEvent.mapLink || invitation?.googleMapUrl || "",
    contact: content.contact || {},
    schedule: Array.isArray(content.schedule) ? normalizeProgram(content.schedule) : legacyProgram(content.agendaDays),
    party: Array.isArray(content.party) ? content.party : (Array.isArray(design.party) ? design.party : []),
    gift: resolvedGift,
    khqrDollar,
    khqrRiel,
    faq: Array.isArray(content.faq) ? content.faq : (Array.isArray(design.faq) ? design.faq : []),
    dressCode: Object.hasOwn(content, 'dressCode') ? content.dressCode : design.dressCode || (content.dressColors?.length ? { colors: content.dressColors } : null),
    dressColors: content.dressColors || design.dressColors || content.dressCode?.colors || [],
    showDressCode: content.showDressCode ?? design.showDressCode ?? enabled.dressCode,
    showParty: content.showParty ?? design.showParty ?? enabled.party,
    showFaq: content.showFaq ?? design.showFaq ?? enabled.faq,
    coverImage: restoredPalacePhoto ? PALACE_OPENING_PHOTO
      : mediaCover || invitation?.coverUrl || invitation?.media?.coverImage?.fileUrl || content.coverImage || invitation?.templateThumbnailUrl || "",
    couplePhoto: content.couplePhoto || mediaCover || invitation?.coverUrl || invitation?.media?.coverImage?.fileUrl || (content.coverImage && content.coverImage !== invitation?.templateThumbnailUrl ? content.coverImage : "") || "",
    coverFocalPoint: content.coverFocalPoint || design.coverFocalPoint || "center",
    invitationImage: content.invitationImage || design.invitationImage || "",
    invitationImage2: content.invitationImage2 || design.invitationImage2 || "",
    backgroundImage: content.backgroundImage || design.backgroundImage || "",
    sketchMapImage: content.sketchMapImage || design.sketchMapImage || null,
    showBrandMark: content.showBrandMark !== undefined ? content.showBrandMark : (design.showBrandMark !== false),
    brandMark: (content.showBrandMark === false || design.showBrandMark === false) ? "" : (content.brandMarkUrl || design.brandMarkUrl || content.brandMark || design.brandMark || ""),
    brandMarkUrl: content.brandMarkUrl || design.brandMarkUrl || "",
    hideCoupleNameOnCover: Boolean(content.hideCoupleNameOnCover),
    thankYouTitle: content.thankYouTitle || "",
    thankYouText: content.thankYouText || "",
    apologyTitle: content.apologyTitle || "",
    apologyText: content.apologyText || "",
    guestName: content.guestName || invitation?.guest?.guestName || "",
    monogramText: content.monogramText ?? design.monogramText ?? '',
    guestLabel: content.guestLabel || "",
    fontKhmer: content.fontKhmer || design.fontKhmer || "",
    studioStyle: content.studioStyle || design.studioStyle || {},
    sectionOrder: content.sectionOrder || design.sectionOrder || [],
    fontLatin: content.fontLatin || design.fontLatin || "",
    elementFonts: content.elementFonts || design.elementFonts || null,
    gallery: authoredMatchaGallery ?? (gallery.length
      ? gallery
      : (Array.isArray(content.gallery)
        ? content.gallery.map(normalizeGalleryItem).filter(Boolean)
        : savedGallery)),
    musicTrackId: content.musicTrackId ?? design.musicTrackId ?? "",
    music: mediaMusic || (content.musicUrl ?? content.music ?? design.musicUrl) || null,
    openingVideo: reconstructedOpeningVideo,
    openingVideoEnabled,
    rsvp: {
      ...(content.rsvp || {}),
      enabled: enabled.rsvp !== false,
      deadline: Object.hasOwn(invitation || {}, 'rsvpDeadline') ? invitation.rsvpDeadline || '' : content.rsvp?.deadline || '',
    },
    design: normalizedDesign,
    opening: normalizeOpeningCopy(content.opening),
    guest: invitation?.guest?.guestName
      ? {
          guestName: invitation.guest.guestName,
          guestGroup: invitation.guest.guestGroup || "",
          seatCount: invitation.guest.seatCount ?? null,
          tableName: invitation.guest.tableName || invitation.guest.tableNumber || "",
          seatLabel: invitation.guest.seatLabel || "",
        }
      : null,
    extras: {
      ...(content.extras || {}),
      languageMode: toTemplateLanguageMode(invitation?.languageMode || content.extras?.languageMode),
    },
    enabledSections: {
      ...enabled,
      gift: enabled.gift !== undefined ? enabled.gift : (hasGift ? true : undefined),
      rsvp: enabled.rsvp !== false,
    },
  };
}

function titleForDraft(draft) {
  const groom = draft?.couple?.groom || "";
  const bride = draft?.couple?.bride || "";
  return (
    draft?.event?.title ||
    [groom, bride].filter(Boolean).join(" & ") ||
    draft?.message ||
    "Koupreng Wedding Invitation"
  );
}

function normalizeTime(value) {
  const normalized = String(value || "")
    .replace(/[០-៩]/g, (digit) => String(digit.charCodeAt(0) - 0x17E0))
    .trim();
  const match = normalized.match(/^(\d{1,2}):(\d{2})/);
  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : normalized || null;
}

function serializableGallery(gallery = []) {
  return gallery
    .map(normalizeGalleryItem)
    .filter((item) => item?.preview && !isLocalPreviewUrl(item.preview));
}

export function draftToInvitationPayload(draft, backendTemplateId) {
  const event = draft?.event || {};
  const couple = draft?.couple || {};
  const extras = draft?.extras || {};
  const hasDraftGift = Boolean(draft?.khqrDollar?.qrUrl || draft?.khqrDollar?.accountNumber || draft?.khqrRiel?.qrUrl || draft?.khqrRiel?.accountNumber || draft?.gift?.length);
  const enabledSections = {
    ...(draft?.enabledSections || {}),
    gift: draft?.enabledSections?.gift !== undefined ? draft.enabledSections.gift : hasDraftGift,
    rsvp: draft?.rsvp?.enabled !== false && draft?.enabledSections?.rsvp !== false,
  };
  const languageMode = extras.languageMode || "both";
  const coverImage = draft?.coverImage && !isLocalPreviewUrl(draft.coverImage) ? draft.coverImage : "";
  const content = preserveStudioJson(safeJson(draft?.contentJson), compactObject({
    localizedContentV1: draft?.localizedContentV1,
    ...invitationFeatureFields(draft),
    ...eventPresentationFields(draft),
    sectionOrder: draft?.sectionOrder,
    templateId: draft?.templateId || KEEP_TEMPLATE_CODE,
    couple,
    event,
    contact: draft?.contact || {},
    message: draft?.message || "",
    story: draft?.story || "",
    storyText: draft?.story || "",
    storyChapters: draft?.storyChapters || [],
    schedule: Array.isArray(draft?.schedule) ? normalizeProgram(draft.schedule) : legacyProgram(draft?.agendaDays),
    party: draft?.party || [],
    gift: draft?.gift || [],
    khqrDollar: draft?.khqrDollar || null,
    khqrRiel: draft?.khqrRiel || null,
    faq: draft?.faq || [],
    dressCode: draft?.dressCode || null,
    dressColors: draft?.dressColors || draft?.dressCode?.colors || [],
    showDressCode: draft?.showDressCode,
    showParty: draft?.showParty,
    showFaq: draft?.showFaq,
    gallery: serializableGallery(draft?.gallery || []),
    coverImage,
    musicTrackId: draft?.musicTrackId,
    music: publicMediaRef(draft?.music),
    openingVideo: draft?.openingVideoEnabled === false ? null : publicMediaRef(draft?.openingVideo),
    opening: normalizeOpeningCopy(draft?.opening),
    rsvp: draft?.rsvp || { enabled: true },
    extras: {
      ...extras,
      languageMode,
    },
  }));
  const design = preserveStudioJson(safeJson(draft?.designJson), normalizeOpeningDesign({
    templateId: draft?.templateId || KEEP_TEMPLATE_CODE,
    ...(draft?.design || {}),
    khqrDollar: draft?.khqrDollar || null,
    khqrRiel: draft?.khqrRiel || null,
    openingVideoEnabled:
      draft?.openingVideoEnabled !== false && Boolean(draft?.openingVideo || draft?.design?.openingVideoUrl),
  }));
  const layout = {
    openingVideoEnabled:
      draft?.openingVideoEnabled !== false && Boolean(draft?.openingVideo || draft?.design?.openingVideoUrl),
  };

  return {
    templateId: backendTemplateId || null,
    title: titleForDraft(draft),
    eventType: "WEDDING",
    eventDate: (draft?.eventDate ?? event.date) || null,
    eventTime: normalizeTime(draft?.eventTime ?? event.ceremonyTime ?? event.receptionTime),
    venueName: (draft?.venueName ?? event.venueName) || null,
    venueAddress: (draft?.venueAddress ?? event.venueAddress) || null,
    googleMapUrl: (draft?.googleMapUrl ?? event.mapLink) || null,
    hostName: couple.groom || null,
    partnerName: couple.bride || null,
    groomName: couple.groom || null,
    brideName: couple.bride || null,
    storyText: draft?.story || draft?.message || null,
    languageMode: toBackendLanguageMode(languageMode),
    designJson: JSON.stringify(design),
    contentJson: JSON.stringify(content),
    enabledSections: JSON.stringify(enabledSections),
    layoutSettings: JSON.stringify(layout),
    visibility: "PUBLIC",
    accessPassword: null,
    rsvpDeadline: draft?.rsvp?.deadline || null,
  };
}

function mediaValueSignature(value) {
  if (!value) return "";
  const source = typeof value === "string" ? value : value.preview || value.url || "";
  if (!source) return "";
  if (isDataUrl(source)) {
    return `${source.slice(0, 48)}:${source.length}:${source.slice(-24)}`;
  }
  return source;
}

export function draftMediaSignature(draft) {
  return JSON.stringify({
    cover: mediaValueSignature(draft?.coverImage),
    gallery: (draft?.gallery || []).map(mediaValueSignature),
    music: mediaValueSignature(draft?.music),
    openingVideo: draft?.openingVideoEnabled === false ? "" : mediaValueSignature(draft?.openingVideo),
  });
}
