import { invitationFeatureFields } from '../../templates/shared/invitationFeatures';
import { eventPresentationFields } from '../../templates/shared/eventPresentation';
import { formatEventDate, resolveEvent } from '../../templates/shared/eventDateTime';
import { legacyProgram, normalizeProgram } from "../../templates/shared/program";
import { getTemplateById, TEMPLATES } from "@/features/templates/data/templatesData";
import { getDedicatedTemplateComponent } from "@/features/templates/registry/templateRegistry";
import { resolveVariant } from "@/features/templates/experience/config/templateExperienceThemes";
import { creativeTemplateFromInvitation, readCreativeDocument } from "@/features/templates/creative/creativeDocument";


function displayDate(date, languageMode) {
    if (!date) return "";
    const isEn = String(languageMode).toLowerCase() === "en";
    return formatEventDate(date, isEn, isEn ? "latin" : "khmer", { weekday: "long" }) || date;
}

function initials(couple = {}) {
    const groom = couple.groomNickname || couple.groom || "";
    const bride = couple.brideNickname || couple.bride || "";
    if (!groom && !bride) return "";
    const g = groom.trim().charAt(0).toUpperCase();
    const b = bride.trim().charAt(0).toUpperCase();
    return [g, b].filter(Boolean).join(" & ");
}

function giftAccounts(draft) {
    return [
        ...(draft.gift || []),
        ...[[draft.khqrDollar, "dollar", "USD", "$"], [draft.khqrRiel, "riel", "KHR", "៛"]].flatMap(([account, id, currency, symbol]) =>
            account && (account.qrUrl || account.accountNumber) ? [{
                id: `khqr-${id}`,
                type: "khqr",
                currency,
                bank: account.bankName || `KHQR ${id === "dollar" ? "Dollar" : "Riel"} (${symbol})`,
                account: account.accountName || "",
                number: account.accountNumber || "",
                note: `${currency} (${symbol})`,
                qrImage: account.qrUrl || "",
                qrValue: account.accountNumber || "",
            }] : []),
    ];
}

/**
 * draftToTemplate — merge a host's wedding draft (+ uploaded gallery) onto the
 * chosen base template, producing the `tpl` object the shared
 * TemplateExperience engine reads.
 *
 * This is the single source of truth for the draft → preview mapping so every
 * surface that previews a draft (builder phone frame, dashboard "មើលជាមុន",
 * full-page preview) renders identically through TemplateExperience.
 *
 * @param {object} draft   wedding draft (see services/weddingStorage shape)
 * @param {Array}  gallery uploaded gallery items ({ preview, type, ... })
 * @returns {{ tpl: object, variant: string } | null} null when draft/template missing
 */
export function draftToTemplate(draft, gallery = []) {
    if (!draft) return null;

    const giftList = giftAccounts(draft);
    const templateId = draft.templateCode || draft.templateId;
    const creativeTemplate = creativeTemplateFromInvitation(draft) || getTemplateById(templateId);
    const nativeCode = creativeTemplate?.creativeVersionId != null
        ? readCreativeDocument(creativeTemplate.creativeDocument)?.nativeRenderer : null;
    if (creativeTemplate?.creativeVersionId != null && !nativeCode) {
        const photos = gallery.map(photo => ({
            src: typeof photo === "string" ? photo : photo?.url || photo?.preview || photo?.src,
            alt: photo?.alt || "",
        })).filter(photo => photo.src);
        return { tpl: { ...creativeTemplate, hostContent: { ...draft, hasHostContent: true,
            guestName: draft.guest?.guestName || (draft.backendInvitationId ? "" : draft.guestName),
            gallery: photos.length ? photos : draft.gallery || [],
            gift: giftList,
        } } };
    }
    const isSharedTemplate = ["event-essential", "koupreng-demo-wedding"].includes(templateId);
    const dedicatedFallback = templateId && getDedicatedTemplateComponent({ code: templateId, slug: templateId, templateCode: templateId })
        ? { id: templateId, code: templateId, slug: templateId, enabledSections: {} }
        : null;
    const baseTpl = isSharedTemplate
        ? { id: templateId, code: templateId, slug: templateId, enabledSections: {} }
        : (nativeCode ? TEMPLATES.find(item => item.code === nativeCode || item.id === nativeCode)
            : getTemplateById(templateId) || dedicatedFallback);
    if (!baseTpl) return null;

    const sectionEnabled = (legacyValue, key, defaultValue = true) => {
        if (typeof legacyValue === "boolean") return legacyValue;
        if (typeof draft.enabledSections?.[key] === "boolean") return draft.enabledSections[key];
        if (typeof baseTpl.enabledSections?.[key] === "boolean") return baseTpl.enabledSections[key];
        return defaultValue;
    };

    // Hosted invitations must never inherit the template demo gallery. The
    // built-in catalog still owns its sample photography on /templates/*.
    const uploadedImages = (gallery || [])
        .filter((item) => (item?.preview || item?.url) && item.type !== "video")
        .map((item) => item.alt || item.caption
            ? { src: item.preview || item.url, alt: item.alt || "", caption: item.caption || "" }
            : item.preview || item.url);

    const draftPhotos = (draft.photos || [])
        .filter((p) => p && (p.url || p.preview))
        .map((p) => p.alt || p.caption
            ? { src: p.url || p.preview, alt: p.alt || "", caption: p.caption || "" }
            : p.url || p.preview);

    const effectiveGallery = uploadedImages.length > 0
        ? uploadedImages
        : draftPhotos;

    const eventDate = draft.eventDate ?? draft.event?.date ?? "";
    const eventTime = draft.eventTime ?? draft.event?.ceremonyTime ?? draft.event?.receptionTime ?? "";
    const event = resolveEvent({ ...draft, eventDate, eventTime });
    const targetDate = event.instant === null ? '' : new Date(event.instant).toISOString();

    const groomName = draft.couple?.groom || draft.groomName || draft.hostName || "";
    const brideName = draft.couple?.bride || draft.brideName || draft.partnerName || "";

    const draftGroomParents = [draft.groomFather, draft.groomMother].filter(Boolean);
    const resolvedGroomParents = draftGroomParents.length > 0 ? draftGroomParents : (draft.groomParents || draft.family?.groomParents || null);
    const draftBrideParents = [draft.brideFather, draft.brideMother].filter(Boolean);
    const resolvedBrideParents = draftBrideParents.length > 0 ? draftBrideParents : (draft.brideParents || draft.family?.brideParents || null);

    const initialsCouple = initials(draft.couple || { groom: groomName, bride: brideName });

    const hasGiftData = giftList.length > 0;
    const isGiftSectionEnabled = typeof draft.enabledSections?.gift === "boolean"
        ? draft.enabledSections.gift
        : (typeof draft.showGift === "boolean"
            ? draft.showGift
            : (hasGiftData ? true : (baseTpl.enabledSections?.gift ?? true)));

    // Schedules
    const finalSchedule = Array.isArray(draft.schedule) ? normalizeProgram(draft.schedule) : legacyProgram(draft.agendaDays);

    const rawMapInput = draft.googleMapUrl || draft.event?.mapLink || draft.mapQuery || "";
    const normalizedGoogleMapsUrl = (() => {
        if (rawMapInput && typeof rawMapInput === "string" && rawMapInput.trim()) {
            const value = rawMapInput.trim();
            return /^https?:\/\//i.test(value)
                ? value
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value)}`;
        }
        const vName = draft.venueName || draft.event?.venueName || "";
        const vAddr = draft.venueAddress || draft.event?.venueAddress || "";
        const q = [vName, vAddr].filter(Boolean).join(" ");
        return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : "";
    })();

    const tpl = {
        ...baseTpl,
        ...eventPresentationFields(draft),
        ...invitationFeatureFields(draft),
        eventType: draft.eventType || "WEDDING",
        languageMode: draft.languageMode || draft.extras?.languageMode || "KH",
        hostName: draft.hostName || groomName,
        partnerName: draft.partnerName || brideName,
        eventDate: draft.eventDate || draft.event?.date || "",
        title: draft.title || draft.event?.title || baseTpl.title || "",
        subtitle: draft.subtitle || "",
        messageTitle: draft.messageTitle || "",
        hideCoupleNameOnCover: Boolean(draft.hideCoupleNameOnCover),
        showBrandMark: draft.showBrandMark !== false,
        brandMark: draft.showBrandMark === false ? null : (draft.brandMarkUrl || draft.brandMark || draft.design?.brandMark || null),
        thankYouTitle: draft.thankYouTitle || "",
        thankYouText: draft.thankYouText || "",
        apologyTitle: draft.apologyTitle ?? baseTpl.apologyTitle ?? "",
        apologyText: draft.apologyText ?? baseTpl.apologyText ?? "",
        gift: giftList.length > 0 ? giftList : (baseTpl.gift || []),
        groom: groomName || baseTpl.groom,
        bride: brideName || baseTpl.bride,
        groomParents: resolvedGroomParents || [],
        brideParents: resolvedBrideParents || [],
        family: {
            ...(baseTpl.family || {}),
            ...(draft.family || {}),
            groomParents: resolvedGroomParents || [],
            brideParents: resolvedBrideParents || [],
        },
        monogramText: draft.design?.monogramText || draft.monogramText || initialsCouple || (groomName && brideName ? `${groomName.trim().charAt(0).toUpperCase()} & ${brideName.trim().charAt(0).toUpperCase()}` : ""),
        shortName: draft.design?.monogramText || draft.monogramText || initialsCouple || (groomName && brideName ? `${groomName.trim().charAt(0).toUpperCase()} & ${brideName.trim().charAt(0).toUpperCase()}` : ""),
        dateText: eventDate ? displayDate(eventDate, draft.languageMode) : (draft.eventDateText || baseTpl.dateText),
        targetDate,
        eventTime,
        ceremonyTime: draft.event?.ceremonyTime || draft.eventTime || baseTpl.ceremonyTime || "០៧:០០",
        receptionTime: draft.event?.receptionTime || draft.eventTime || baseTpl.receptionTime || "១៧:០០",
        venueName: draft.event?.venueName || draft.venueName || baseTpl.venueName || "",
        venueAddress: draft.event?.venueAddress || draft.venueAddress || baseTpl.venueAddress || "",
        mapQuery: normalizedGoogleMapsUrl || baseTpl.mapQuery,
        googleMapsUrl: normalizedGoogleMapsUrl,
        googleMapUrl: normalizedGoogleMapsUrl,
        sketchMapImage: draft.sketchMapImage || null,
        venue: {
            ...(baseTpl.venue || {}),
            name: draft.event?.venueName || draft.venueName || baseTpl.venueName || "",
            address: draft.event?.venueAddress || draft.venueAddress || baseTpl.venueAddress || "",
            mapLink: normalizedGoogleMapsUrl,
            sketchMapImage: draft.sketchMapImage || null,
        },
        customMainImage: draft.coverImage || "",
        coverImage: draft.coverImage || "",
        couplePhoto: draft.couplePhoto || draft.coverImage || "",
        coverFocalPoint: draft.coverFocalPoint || draft.design?.coverFocalPoint || "center",
        invitationImage: draft.invitationImage || "",
        invitationImage2: draft.invitationImage2 || "",
        coverBackgroundImage: draft.coverBackgroundImage || draft.design?.coverBackgroundImage || "",
        backgroundImage: draft.backgroundImage || draft.design?.backgroundImage || "",
        message: draft.message || draft.messageText || "",
        storyText: (draft.storyChapters?.length || (draft.story && draft.story !== draft.messageText)) ? (draft.story || draft.storyText || "") : "",
        dressCode: draft.dressCode || (draft.dressColors?.length ? { colors: draft.dressColors } : undefined),
        dressColors: draft.dressColors || draft.design?.dressColors || [],
        eventMenuV1: draft.eventMenuV1 || baseTpl.eventMenuV1 || null,
        enabledSections: {
            ...(baseTpl.enabledSections || {}),
            ...(draft.enabledSections || {}),
            countdown: sectionEnabled(draft.showCountdown, "countdown"),
                schedule: sectionEnabled(draft.showSchedule, "schedule"),
            story: sectionEnabled(draft.showStory, "story"),
            party: sectionEnabled(draft.showParty, "party"),
            dressCode: sectionEnabled(draft.showDressCode, "dressCode"),
            gift: isGiftSectionEnabled,
            faq: sectionEnabled(draft.showFaq, "faq"),
            rsvp: sectionEnabled(draft.rsvp?.enabled, "rsvp"),
        },
        presetId: baseTpl.presetId || baseTpl.design?.presetId || draft.presetId || "",
        design: {
            // Level 2 precedence — inherit the base template's design config
            // (ornamentTheme, palettes, accentColor, …) before the host's edits.
            ...(baseTpl.design || {}),
            ...(draft.design || {}),
            presetId: baseTpl.presetId || baseTpl.design?.presetId || draft.presetId || draft.design?.presetId || "",
            // Respect the base template's declared gateStyle/openingStyle before
            // falling back to a generic default. This prevents templates that
            // explicitly declare gateStyle:"none" (e.g. Khmer Celestial) from
            // being overridden by a hardcoded "khmer-royal" fallback.
            openingStyle: draft.openingStyle || draft.gateStyle || draft.design?.openingStyle || draft.design?.gateStyle || baseTpl.openingStyle || baseTpl.gateStyle || baseTpl.design?.openingStyle || baseTpl.design?.gateStyle || "khmer-royal",
            gateStyle: draft.gateStyle || draft.openingStyle || draft.design?.gateStyle || draft.design?.openingStyle || baseTpl.gateStyle || baseTpl.openingStyle || baseTpl.design?.gateStyle || baseTpl.design?.openingStyle || "khmer-royal",
            coverImage: draft.coverImage || draft.design?.coverImage || baseTpl.phoneCoverImage || baseTpl.mainImage || "/facebook/all/03-card/cover-card.jpg",
            couplePhoto: draft.couplePhoto || draft.coverImage || "",
            coverFocalPoint: draft.coverFocalPoint || draft.design?.coverFocalPoint || "center",
            coverBackgroundImage: draft.coverBackgroundImage || draft.design?.coverBackgroundImage || "",
            frontColor: draft.frontColor || draft.primaryColor || draft.design?.frontColor || draft.design?.primaryColor || baseTpl.frontColor || baseTpl.primaryColor || baseTpl.design?.frontColor || baseTpl.design?.primaryColor || baseTpl.color || "#f9af59",
            bottomColor: draft.bottomColor || draft.secondaryColor || draft.design?.bottomColor || draft.design?.secondaryColor || baseTpl.bottomColor || baseTpl.secondaryColor || baseTpl.design?.bottomColor || baseTpl.design?.secondaryColor || baseTpl.accent || "#B08E4F",
            openingVideoEnabled:
                draft.openingVideoEnabled !== false && Boolean(draft.openingVideo || draft.design?.openingVideoUrl || baseTpl.openingVideo || baseTpl.design?.openingVideoUrl),
        },
        music: draft.musicUrl ? { url: draft.musicUrl } : (draft.music || null),
        // Royal's catalog song is a new-invitation default, never an owner fallback.
        ...(baseTpl.code === 'royal-garden-cinematic' ? { musicUrl: typeof draft.musicUrl === 'string' ? draft.musicUrl : (typeof draft.music === 'string' ? draft.music : draft.music?.url || '') } : {}),
        openingVideo: draft.openingVideoEnabled === false ? null : (draft.openingVideo || baseTpl.openingVideo),
        opening: draft.opening || {},
        // Host-authored rich sections. Passed straight through so the content
        // builder can prefer them over its demo fallbacks (see hostContent).
        hostContent: {
            ...(baseTpl.code === 'khmer-floral-gold' ? {
                monogramText: draft.monogramText ?? draft.design?.monogramText ?? '',
                musicTrackId: draft.musicTrackId,
                musicUrl: draft.musicTrackId === 'none' ? '' : (draft.musicUrl ?? (typeof draft.music === 'string' ? draft.music : draft.music?.url) ?? ''),
            } : {}),
            ...(baseTpl.code === 'khmer-grand-hall-3d' ? {
                musicTrackId: draft.musicTrackId,
                musicUrl: draft.musicTrackId === 'none' ? '' : (draft.musicUrl ?? (typeof draft.music === 'string' ? draft.music : draft.music?.url) ?? ''),
            } : {}),
            ...(baseTpl.code === 'angkor-sunrise-3d' ? {
                musicTrackId: draft.musicTrackId,
                musicUrl: draft.musicTrackId === 'none' ? '' : (draft.musicUrl ?? (typeof draft.music === 'string' ? draft.music : draft.music?.url) ?? ''),
            } : {}),
            ...(baseTpl.code === 'housewarming-golden-residence' ? {
                hostName: draft.hostName || groomName || '',
                partnerName: draft.partnerName || brideName || '',
                hostPhoto: draft.hostPhoto || draft.invitationImage || draft.design?.hostPhoto || '',
                hostWelcome: draft.hostWelcome || draft.storyText || '',
                musicUrl: draft.musicTrackId === 'none' ? '' : (draft.musicUrl ?? (typeof draft.music === 'string' ? draft.music : draft.music?.url) ?? ''),
            } : {}),
            localizedContentV1: draft.localizedContentV1,
            studioStyle: draft.studioStyle || draft.design?.studioStyle || {},
            ...eventPresentationFields(draft),
        ...invitationFeatureFields(draft),
            sectionOrder: draft.sectionOrder || [],
            fontKhmer: draft.fontKhmer || draft.design?.fontKhmer || "",
            fontLatin: draft.fontLatin || draft.design?.fontLatin || "",
            elementFonts: draft.elementFonts || draft.design?.elementFonts || {},
            backgroundColor: draft.backgroundColor || draft.design?.backgroundColor || "",
            title: draft.title || draft.event?.title || "",
            subtitle: draft.subtitle || "",
            message: draft.message || draft.messageText || "",
            messageTitle: draft.messageTitle || "",
            hideCoupleNameOnCover: Boolean(draft.hideCoupleNameOnCover),
            showBrandMark: draft.showBrandMark !== false,
            brandMark: draft.showBrandMark === false ? null : (draft.brandMarkUrl || draft.brandMark || draft.design?.brandMark || null),
            thankYouTitle: draft.thankYouTitle || "",
            thankYouText: draft.thankYouText || "",
            apologyTitle: draft.apologyTitle || "",
            apologyText: draft.apologyText || "",
            dateText: eventDate ? displayDate(eventDate, draft.languageMode) : (draft.eventDateText || ""),
            dateTextEn: draft.extras?.dateTextEn || "",
            targetDate: targetDate || "",
            eventDate,
            eventTime,
            couple: {
                groom: groomName,
                bride: brideName,
                ...(draft.couple || {}),
                groomParents: resolvedGroomParents || [],
                brideParents: resolvedBrideParents || [],
            },
            family: {
                ...(draft.family || {}),
                groomParents: resolvedGroomParents || [],
                brideParents: resolvedBrideParents || [],
            },
            contact: draft.contact || {},
            coverImage: draft.coverImage || "",
            couplePhoto: draft.couplePhoto || draft.coverImage || "",
            coverFocalPoint: draft.coverFocalPoint || draft.design?.coverFocalPoint || "center",
            coverBackgroundImage: draft.coverBackgroundImage || "",
            invitationImage: draft.invitationImage || "",
            invitationImage2: draft.invitationImage2 || "",
            backgroundImage: draft.backgroundImage || "",
            dressCode: draft.dressCode || null,
            dressColors: draft.dressColors || draft.design?.dressColors || [],
            storyText: (draft.storyChapters?.length || (draft.story && draft.story !== draft.messageText)) ? (draft.story || draft.storyText || "") : "",
            storyTextEn: draft.extras?.storyTextEn || "",
            languageMode: draft.languageMode || draft.extras?.languageMode || "both",
            storyChapters: draft.storyChapters || [],
            schedule: finalSchedule,
            party: (draft.party && draft.party.length > 0) ? draft.party : [],
            gift: giftList.length > 0 ? giftList : (draft.gift || []),
            gallery: effectiveGallery,
            wishMessage: draft.thankYouText || draft.extras?.guestNote || "",
            faq: draft.faq || [],
            enabledSections: {
                ...(draft.enabledSections || {}),
                countdown: sectionEnabled(draft.showCountdown, "countdown"),
                schedule: sectionEnabled(draft.showSchedule, "schedule"),
                story: sectionEnabled(draft.showStory, "story"),
                party: sectionEnabled(draft.showParty, "party"),
                dressCode: sectionEnabled(draft.showDressCode, "dressCode"),
                gift: isGiftSectionEnabled,
                faq: sectionEnabled(draft.showFaq, "faq"),
                rsvp: sectionEnabled(draft.rsvp?.enabled, "rsvp"),
            },
            eventTitle: draft.event?.title || draft.title || "",
            venueName: draft.event?.venueName || draft.venueName || "",
            venueAddress: draft.event?.venueAddress || draft.venueAddress || "",
            googleMapsUrl: normalizedGoogleMapsUrl,
            googleMapUrl: normalizedGoogleMapsUrl,
            sketchMapImage: draft.sketchMapImage || null,
            rsvp: draft.rsvp || {},
            rsvpConfig: draft.rsvpConfig || null,
            wishesConfig: draft.wishesConfig || null,
            opening: draft.opening || {},
            guest: draft.guestName ? { name: draft.guestName } : (draft.guest || null),
        },
        // When the host has uploaded photos, drive gallery + story from them.
        storyImages: effectiveGallery,
        storyCards: effectiveGallery.length
            ? [{ id: `${draft.id || "draft"}-uploads`, title: "Our Photos", images: effectiveGallery }]
            : [],
    };

    return { tpl: nativeCode ? { ...tpl, creativeVersionId: creativeTemplate.creativeVersionId,
        creativeDocument: creativeTemplate.creativeDocument } : tpl, variant: resolveVariant(baseTpl) };
}
