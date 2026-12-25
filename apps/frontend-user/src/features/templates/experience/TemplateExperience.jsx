import { useWeddingDemoVariant, WeddingDemoContext } from '../shared/v10/weddingDemoContext';
import { MandatoryClosingSection, TemplateMemoriesSection, TemplateWishesSection } from '../shared/v10';
import '../shared/invitation-canvas.css';
import { ceremonyVariant } from '../shared/v10/ceremonyTheme';
import InvitationMenuSection from "../shared/menu/InvitationMenuSection";
import { usePreviewFocusListener } from "../../invitations/studio/usePreviewFocusListener";
import { safeIntroMedia } from '@/features/templates/shared/cinematicIntro';
import { PageSkeleton } from '@/shared/ui/LoadingState';
import { InvitationLocaleContext } from '../shared/invitationLocaleContext';
import { invitationFeatureFields } from '../shared/invitationFeatures';
import CinematicOpeningProvider from "../shared/Openings/CinematicOpeningProvider";
import { useCinematicOpening, useCinematicPlayback } from "../shared/Openings/cinematicOpeningContext";
import { normalizeProgram } from "../shared/program";
import { createElement, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";

import { IoArrowBackOutline, IoSparkles, IoLayersOutline, IoQrCodeOutline } from "react-icons/io5";
import { buildTemplateContent } from "./config/templateExperienceContent";
import { TEMPLATES } from "../data/templatesData";
import {
    getVariantTheme,
    resolveVariant,
} from "./config/templateExperienceThemes";
import { getDedicatedTemplateComponent, resolveTemplateRenderer } from "../registry/templateRegistry";
import TemplateRenderGuard, { TemplateUnavailable } from "./TemplateRenderGuard";
const DynamicTemplateRenderer = lazy(() => import("../blocks/DynamicTemplateRenderer"));
import TemplateOpeningGate from "./components/sections/TemplateOpeningGate";
import TemplateHero from "./components/sections/TemplateHero";
import TemplateMessage from "./components/sections/TemplateMessage";
import TemplateCouple from "./components/sections/TemplateCouple";
import TemplateCountdown from "./components/sections/TemplateCountdown";
import TemplateStory from "./components/sections/TemplateStory";
import TemplateSchedule from "./components/sections/TemplateSchedule";
import TemplateVenue from "./components/sections/TemplateVenue";
import TemplateGallery from "./components/sections/TemplateGallery";
import TemplateGift from "./components/sections/TemplateGift";

import TemplateRsvp from "./components/sections/TemplateRsvp";
import TemplateDressCode from "./components/sections/TemplateDressCode";
import TemplateFaq from "./components/sections/TemplateFaq";

import TemplateFooter from "./components/sections/TemplateFooter";
import TemplateMusicControl from "./components/controls/TemplateMusicControl";
import { useTemplateMusicController } from "./hooks/useTemplateMusicController";
import TemplateQuickNav from "./components/controls/TemplateQuickNav";
import TemplateSectionHeader from "./components/shared/TemplateSectionHeader";
import { templateIcons } from "./config/templateIcons";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import { isTrustedPreviewMessage, postPreviewMessage, readEmbeddedPreviewChannel } from "@/shared/preview/previewMessaging";
import "./template-experience.css";
import "./studio-fonts.css";
import { useStudioPreviewEditing } from '@/shared/preview/useStudioPreviewEditing';
import { mediaService } from '@/features/invitations/api/mediaApi';
import { ROYAL_ASSETS, royalGardenPresentation } from '../layouts/RoyalGardenCinematic/model/royalGardenPresentation';
import { royalGardenDemoContent } from '../shared/royalGardenDemo';
import { isLocalTemplateFont } from '../shared/templateTypography';

const ensureGoogleFontLoaded = (fontFamily) => {
    if (!fontFamily || typeof document === "undefined") return;
    const cleanName = fontFamily.trim().replace(/^['"]|['"]$/g, "");
    if (isLocalTemplateFont(cleanName)) return;
    const fontId = `gfont-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
    if (document.getElementById(fontId)) return;
    const link = document.createElement("link");
    link.id = fontId;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(cleanName)}&display=swap`;
    document.head.appendChild(link);
};

function StudioPreviewQrAnchor({ english }) {
    return (
        <section
            data-preview-section="ticketsQr"
            data-section-key="qr"
            className="kp-preview-qr-target"
            aria-label={english ? "Digital Ticket & Guest QR Preview" : "មើលកាតអញ្ជើញ និង QR ជាមុន"}
            style={{
                margin: "20px auto",
                maxWidth: "min(360px, calc(100% - 24px))",
                padding: "16px 18px",
                borderRadius: "16px",
                border: "1px dashed #bfa167",
                background: "#fcf8ee",
                color: "#292117",
                textAlign: "center",
                boxShadow: "0 6px 20px rgba(41, 33, 23, 0.08)",
            }}
        >
            <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", fontWeight: 700, fontSize: "0.9rem", color: "#5e4316" }}>
                <IoQrCodeOutline aria-hidden="true" size={18} />
                <span>{english ? "Guest Digital Ticket & Check-In QR" : "សំបុត្រឌីជីថល និង QR ចូលកម្មវិធី"}</span>
            </div>
            <p style={{ margin: "6px 0 0", fontSize: "0.8rem", color: "#4e4131", lineHeight: 1.65 }}>
                {english
                    ? "Personalized invitation links, guest check-in passes, and event welcome QR codes are configured in Tickets & QR."
                    : "កាតអញ្ជើញ QR ផ្ទាល់ខ្លួនសម្រាប់ភ្ញៀវ និង QR ស្វាគមន៍ចូលរួមត្រូវបានរៀបចំនៅក្នុងផ្នែក កាតអញ្ជើញ និង QR។"}
            </p>
        </section>
    );
}

function DedicatedTemplateRenderer({ component, previewChannel, children, ...props }) {
    // A lazy layout must commit its listeners before the editor receives READY.
    useEffect(() => {
        if (previewChannel) postPreviewMessage({ type: "PREVIEW_READY" }, previewChannel);
    }, [component, previewChannel]);
    const isEn = String(props.content?.languageMode || "").toLowerCase() === "en";
    return <InvitationLocaleContext.Provider value={props.content?.languageMode}>{createElement(component, { ...props, previewChannel }, children)}{previewChannel && props.preview && <StudioPreviewQrAnchor english={isEn} />}</InvitationLocaleContext.Provider>;
}

/**
 * TemplateExperience — shared, themeable full-page wedding experience.
 *
 * The single engine behind every template detail page. All templates share the
 * same UX structure, section completeness, responsive quality and button/card
 * consistency — each gets its own visual identity driven entirely by a variant
 * CSS modifier + CSS variables.
 *
 * DEMO surface only. Reads real values from `tpl` where available, fills the
 * rest with tasteful demo content. Never writes back to a user's invitation.
 *
 * Props:
 *  - tpl              resolved template object (from getTemplateById)
 *  - useTemplateLink  route for the "use this template" CTA
 *  - variant          optional explicit variant override
 *  - content          optional pre-built content override
 *  - breadcrumbItems  optional breadcrumb override (defaults to the public
 *                     marketing trail). Pass dashboard-context items when the
 *                     experience is rendered inside the host shell.
 *  - backLink         optional "back to all templates" destination
 *  - backLabel        optional label for the back button
 *  - preview          when true, renders an embeddable preview: the marketing
 *                     chrome (breadcrumb, CTA row, sticky bar) is hidden so the
 *                     experience fits inside the wedding-builder phone frame.
 *                     The floating music control stays so the host can hear the
 *                     chosen track; it anchors to the phone frame.
 */
function WeddingTemplateExperience({
    tpl,
    useTemplateLink,
    variant,
    content: contentProp,
    backLink = "/templates",
    backLabel = "ត្រឡប់ក្រោយ",
    primaryCtaLabel = "ប្រើគំរូនេះ",
    preview = false,
    previewStartClosed = false,
    previewChannel,
    showBreadcrumb = true,
    showActions = true,
    showStickyCta = true,
    children,
}) {
    const resolvedVariant = useMemo(() => resolveVariant(tpl, variant), [tpl, variant]);
    const theme = useMemo(() => getVariantTheme(resolvedVariant), [resolvedVariant]);
    const [liveData, setLiveData] = useState(null);
    const [previewGateCommand, setPreviewGateCommand] = useState(null);
    const messageChannel = useMemo(() => previewChannel ?? readEmbeddedPreviewChannel(), [previewChannel]);
    const demoVariant = useWeddingDemoVariant();

    const baseContent = useMemo(
        () => {
            const base = contentProp || buildTemplateContent(tpl, resolvedVariant);
            if (!tpl.nativeVisibility && !demoVariant) return base;
            const disabled = Object.fromEntries(Object.keys(tpl.nativeVisibility || {})
                .filter(key => tpl.nativeVisibility[key] === false).map(key => [key, false]));
            const demoSections = demoVariant ? { gallery: false, gift: true } : {};
            return { ...base, enabledSections: { ...base.enabledSections, ...disabled, ...demoSections } };
        },
        [contentProp, tpl, resolvedVariant, demoVariant]
    );

    const content = useMemo(() => {
        if (!liveData) return baseContent;
        const liveMessage = liveData.messageText ?? liveData.blessingMessage ?? liveData.message;
        return {
            ...baseContent,
            languageMode: liveData.languageMode ?? baseContent.languageMode,
            ...invitationFeatureFields(liveData),
            isTemplateDemo: false,
            illustratedMap: liveData.illustratedMap ?? null,
            studioStyle: liveData.studioStyle || baseContent.studioStyle,
            fontKhmer: liveData.fontKhmer !== undefined ? liveData.fontKhmer : baseContent.fontKhmer,
            fontLatin: liveData.fontLatin !== undefined ? liveData.fontLatin : baseContent.fontLatin,
            elementFonts: liveData.elementFonts || baseContent.elementFonts || {},
            selectedFontElement: liveData.selectedFontElement || baseContent.selectedFontElement || "couple",
            customFonts: liveData.customFonts || baseContent.customFonts,
            primaryColor: liveData.primaryColor || baseContent.primaryColor,
            secondaryColor: liveData.secondaryColor || baseContent.secondaryColor,
            backgroundColor: liveData.backgroundColor || baseContent.backgroundColor,
            ampSymbol: liveData.ampSymbol || baseContent.ampSymbol,
            groom: liveData.groomName ?? baseContent.groom,
            bride: liveData.brideName ?? baseContent.bride,
            // The live payload is already projected into the author's chosen language.
            // Do not let a catalogue's sample English aliases override these values.
            groomEn: liveData.groomName ?? baseContent.groomEn,
            brideEn: liveData.brideName ?? baseContent.brideEn,
            venueNameEn: liveData.venueName ?? baseContent.venueNameEn,
            venueAddressEn: liveData.venueAddress ?? baseContent.venueAddressEn,
            messageEn: liveMessage ?? baseContent.messageEn,
            dateTextEn: liveData.dateText ?? baseContent.dateTextEn,
            title: liveData.invitationTitle ?? liveData.title ?? baseContent.title,
            invitationTitle: liveData.invitationTitle ?? liveData.title ?? baseContent.invitationTitle,
            subtitle: liveData.invitationSubtitle !== undefined ? liveData.invitationSubtitle : (liveData.subtitle !== undefined ? liveData.subtitle : baseContent.subtitle),
            invitationSubtitle: liveData.invitationSubtitle !== undefined ? liveData.invitationSubtitle : (liveData.subtitle !== undefined ? liveData.subtitle : baseContent.invitationSubtitle),
            messageTitle: liveData.messageTitle !== undefined ? liveData.messageTitle : baseContent.messageTitle,
            amp: liveData.ampSymbol || baseContent.amp || "♥",
            badge: liveData.badgeText || baseContent.badge,
            monogramText: liveData.monogramText ?? (liveData.groomName && liveData.brideName
                ? `${liveData.groomName[0]} & ${liveData.brideName[0]}`
                : baseContent.monogramText),
            venue: liveData.venueName !== undefined ? {
                ...baseContent.venue,
                name: liveData.venueName,
                hall: liveData.venueHall,
                address: liveData.venueAddress ?? baseContent.venue?.address,
            } : baseContent.venue,
            coverImage: liveData.coverImage !== undefined ? liveData.coverImage : baseContent.coverImage,
            invitationImage: liveData.invitationImage !== undefined ? liveData.invitationImage : baseContent.invitationImage,
            invitationImage2: liveData.invitationImage2 !== undefined ? liveData.invitationImage2 : baseContent.invitationImage2,
            messageText: liveMessage ?? baseContent.messageText ?? baseContent.message ?? "",
            message: liveMessage ?? (typeof baseContent.message === "string" ? baseContent.message : baseContent.message?.text || ""),
            blessingMessage: liveMessage ?? baseContent.blessingMessage ?? baseContent.message ?? "",
            couple: (liveData.groomFather || liveData.brideFather || liveData.groomMother || liveData.brideMother || liveData.couple) ? {
                ...baseContent.couple,
                groomParents: [liveData.groomFather, liveData.groomMother].filter(Boolean).join(" និង ") || liveData.couple?.groomParents || baseContent.couple?.groomParents,
                brideParents: [liveData.brideFather, liveData.brideMother].filter(Boolean).join(" និង ") || liveData.couple?.brideParents || baseContent.couple?.brideParents,
            } : baseContent.couple,
            family: (liveData.groomFather || liveData.brideFather || liveData.groomMother || liveData.brideMother || liveData.family) ? {
                ...baseContent.family,
                groomParents: (liveData.groomFather || liveData.groomMother)
                    ? [liveData.groomFather, liveData.groomMother].filter(Boolean)
                    : (liveData.family?.groomParents || baseContent.family?.groomParents),
                brideParents: (liveData.brideFather || liveData.brideMother)
                    ? [liveData.brideFather, liveData.brideMother].filter(Boolean)
                    : (liveData.family?.brideParents || baseContent.family?.brideParents),
            } : baseContent.family,
            thankYouTitle: liveData.thankYouTitle !== undefined ? liveData.thankYouTitle : baseContent.thankYouTitle,
            thankYouTitleEn: liveData.thankYouTitleEn !== undefined ? liveData.thankYouTitleEn : baseContent.thankYouTitleEn,
            thankYouText: liveData.thankYouText !== undefined ? liveData.thankYouText : baseContent.thankYouText,
            thankYouTextEn: liveData.thankYouTextEn !== undefined ? liveData.thankYouTextEn : baseContent.thankYouTextEn,
            apologyTitle: liveData.apologyTitle !== undefined ? liveData.apologyTitle : baseContent.apologyTitle,
            apologyText: liveData.apologyText !== undefined ? liveData.apologyText : baseContent.apologyText,
            design: {
                ...baseContent.design,
                openingStyle: liveData.gateStyle || liveData.openingStyle || baseContent.design?.openingStyle,
                primaryColor: liveData.primaryColor || baseContent.design?.primaryColor,
                secondaryColor: liveData.secondaryColor || baseContent.design?.secondaryColor,
                cardMotion: liveData.cardMotion || liveData.cardLayout || baseContent.design?.cardMotion,
                backgroundImage: liveData.backgroundImage || liveData.bgImage || baseContent.design?.backgroundImage,
                openingVideoUrl: liveData.openingVideoUrl !== undefined ? liveData.openingVideoUrl : (liveData.videoUrl !== undefined ? liveData.videoUrl : baseContent.design?.openingVideoUrl),
                showButterflies: liveData.showButterflies,
            },
            openingStyle: liveData.gateStyle || liveData.openingStyle || baseContent.openingStyle || baseContent.design?.openingStyle,
            gateStyle: liveData.gateStyle || liveData.openingStyle || baseContent.gateStyle || baseContent.design?.openingStyle,
            cardMotion: liveData.cardMotion || liveData.cardLayout || baseContent.cardMotion,
            videoUrl: liveData.videoUrl !== undefined ? liveData.videoUrl : (liveData.openingVideoUrl !== undefined ? liveData.openingVideoUrl : baseContent.videoUrl),
            openingVideo: liveData.openingVideo !== undefined ? liveData.openingVideo : (liveData.openingVideoUrl !== undefined ? liveData.openingVideoUrl : (liveData.videoUrl !== undefined ? liveData.videoUrl : baseContent.openingVideo)),
            openingVideoUrl: liveData.openingVideoUrl !== undefined ? liveData.openingVideoUrl : (liveData.videoUrl !== undefined ? liveData.videoUrl : baseContent.openingVideoUrl),
            showCoverVideo: liveData.showCoverVideo !== undefined ? liveData.showCoverVideo : (liveData.videoUrl !== undefined ? Boolean(liveData.videoUrl) : undefined),
            brandMark: liveData.showBrandMark === false || liveData.brandMark === "" ? "" : (liveData.brandMark !== undefined ? liveData.brandMark : baseContent.brandMark),
            showBrandMark: liveData.showBrandMark !== undefined ? liveData.showBrandMark : (liveData.brandMark === "" ? false : baseContent.showBrandMark),
            guestNameBanner: liveData.showGuestBanner === false || liveData.guestNameBanner === "" ? "" : (liveData.guestNameBanner !== undefined ? liveData.guestNameBanner : baseContent.guestNameBanner),
            showGuestBanner: liveData.showGuestBanner !== undefined ? liveData.showGuestBanner : (liveData.guestNameBanner === "" ? false : baseContent.showGuestBanner),
            openButtonImage: liveData.showOpenButton === false || liveData.openButtonImage === "" ? "" : (liveData.openButtonImage !== undefined ? liveData.openButtonImage : baseContent.openButtonImage),
            showOpenButton: liveData.showOpenButton !== undefined ? liveData.showOpenButton : (liveData.openButtonImage === "" ? false : baseContent.showOpenButton),
            showButterflies: liveData.showButterflies,
            googleMapUrl: liveData.googleMapUrl || baseContent.googleMapUrl,
            bankAccount: (liveData.bankAccountNumber || baseContent.bankAccount?.accountNumber || liveData.qrGiftUrl || baseContent.bankAccount?.qrUrl) ? {
                bank: liveData.bankName || baseContent.bankAccount?.bank || "",
                accountNumber: liveData.bankAccountNumber || baseContent.bankAccount?.accountNumber || "",
                accountName: liveData.bankAccountName || baseContent.bankAccount?.accountName || "",
                qrUrl: liveData.qrGiftUrl || baseContent.bankAccount?.qrUrl,
            } : null,
            gift: (liveData.khqrDollar?.qrUrl || liveData.khqrRiel?.qrUrl) ? [
                ...(liveData.khqrDollar?.qrUrl ? [{
                    id: "khqr-dollar",
                    type: "khqr",
                    currency: "USD",
                    bank: liveData.khqrDollar.bankName || "KHQR Dollar ($)",
                    account: liveData.khqrDollar.accountName || "",
                    number: liveData.khqrDollar.accountNumber || "",
                    note: "USD ($)",
                    qrImage: liveData.khqrDollar.qrUrl,
                    qrValue: liveData.khqrDollar.accountNumber || "",
                }] : []),
                ...(liveData.khqrRiel?.qrUrl ? [{
                    id: "khqr-riel",
                    type: "khqr",
                    currency: "KHR",
                    bank: liveData.khqrRiel.bankName || "KHQR Riel (៛)",
                    account: liveData.khqrRiel.accountName || "",
                    number: liveData.khqrRiel.accountNumber || "",
                    note: "KHR (៛)",
                    qrImage: liveData.khqrRiel.qrUrl,
                    qrValue: liveData.khqrRiel.accountNumber || "",
                }] : []),
            ] : ((liveData.qrGiftUrl || liveData.bankAccountNumber) ? [
                {
                    id: "gift-live",
                    bank: liveData.bankName || "",
                    account: liveData.bankAccountName || "",
                    number: liveData.bankAccountNumber || "",
                    note: liveData.bankName ? `${liveData.bankName} PAY` : "",
                    qrImage: liveData.qrGiftUrl || "",
                    qrValue: liveData.qrGiftUrl ? "" : [liveData.bankName, liveData.bankAccountName, liveData.bankAccountNumber].filter(Boolean).join(" | "),
                }
            ] : (baseContent.gift || [])),
            enableFloatingBar: liveData.enableFloatingBar !== false,
            enabledSections: liveData.enabledSections ? {
                ...baseContent.enabledSections,
                ...liveData.enabledSections,
            } : baseContent.enabledSections,
            sectionOrder: liveData.sectionOrder || baseContent.sectionOrder,
            sections: Array.isArray(liveData.sections)
                ? liveData.sections
                : (baseContent.sections || (Array.isArray(tpl?.sections) ? tpl.sections : [])),
            opening: {
                ...baseContent.opening,
                heading: liveData.invitationTitle || baseContent.opening?.heading,
                invitationText: liveData.invitationSubtitle || baseContent.opening?.invitationText,
                genericGuestText: liveData.guestName || baseContent.opening?.genericGuestText,
            },
            guestLabel: liveData.guestLabel !== undefined ? liveData.guestLabel : (baseContent.guestLabel || "ជូនចំពោះ:"),
            guestName: liveData.guestName !== undefined ? liveData.guestName : (baseContent.guestName || "លោកអ្នក និងក្រុមគ្រួសារ"),
            dressCode: {
                name: liveData.dressCodeName || baseContent.dressCode?.name || "ពណ៌សម្លៀកបំពាក់ (Dress Code)",
                style: liveData.dressCodeStyle || baseContent.dressCode?.style || "ខ្មែរប្រពៃណី / សម័យ",
                description: liveData.dressCodeDesc || baseContent.dressCode?.description || "សូមស្លៀកសម្លៀកបំពាក់ពណ៌តាមប្រធានបទ ឬពណ៌សមរម្យ",
                colors: (liveData.dressColors && liveData.dressColors.length)
                    ? liveData.dressColors
                    : (baseContent.dressCode?.colors || [
                        { hex: "#8B1E2D", name: "ក្រហមទុំ" },
                        { hex: "#D4AF37", name: "មាស" },
                        { hex: "#FFFDF7", name: "ស" },
                        { hex: "#4A151C", name: "ក្រហមចាស់" },
                    ]),
            },
            faq: (liveData.faq && liveData.faq.length)
                ? liveData.faq
                : (baseContent.faq && baseContent.faq.length ? baseContent.faq : [
                    { id: "f1", q: "តើមានចំណតរថយន្តដែរឬទេ?", a: "បាទ/ចាស មានចំណតរថយន្តធំទូលាយដោយឥតគិតថ្លៃសម្រាប់ភ្ញៀវកិត្តិយសទាំងអស់។" },
                    { id: "f2", q: "តើអាចនាំកុមារតូចៗមកបានទេ?", a: "យើងខ្ញុំស្វាគមន៍វត្តមានកុមារតូចៗទាំងអស់ក្នុងពិធីមង្គលការ។" },
                    { id: "f3", q: "តើកម្មវិធីចាប់ផ្ដើម និងបញ្ចប់នៅម៉ោងប៉ុន្មាន?", a: "កម្មវិធីទទួលភ្ញៀវចាប់ផ្ដើមពីម៉ោង ០៥:០០ ល្ងាច តទៅ។" },
                ]),
            party: (Array.isArray(liveData.party) && liveData.party.length)
                ? liveData.party
                : baseContent.party,
            gallery: (Array.isArray(liveData.photos) && liveData.photos.length)
                ? liveData.photos
                    .filter((p) => (p && (p.url || p.preview)) || typeof p === "string")
                    .map((p, i) => ({
                        src: typeof p === "string" ? p : (p.url || p.preview),
                        span: ["tall", "wide", "small", "small"][i % 4],
                    }))
                : (Array.isArray(liveData.galleryImages) && liveData.galleryImages.length
                    ? liveData.galleryImages.map((src, i) => ({ src, span: ["tall", "wide", "small", "small"][i % 4] }))
                    : baseContent.gallery),
            story: Array.isArray(liveData.storyChapters) ? liveData.storyChapters : baseContent.story,
            schedule: Array.isArray(liveData.schedule) ? normalizeProgram(liveData.schedule) : baseContent.schedule,
            programDays: liveData.programDays ?? baseContent.programDays,
            eventMenuV1: liveData.eventMenuV1 !== undefined ? liveData.eventMenuV1 : baseContent.eventMenuV1,
            saveTheDate: liveData.saveTheDate ?? baseContent.saveTheDate,
            invitationStyleV1: liveData.invitationStyleV1 ?? baseContent.invitationStyleV1,
            eventDate: liveData.eventDate ?? baseContent.eventDate,
            eventTimezone: liveData.eventTimezone ?? baseContent.eventTimezone,
            eventEndDate: liveData.eventEndDate ?? baseContent.eventEndDate,
            eventEndTime: liveData.eventEndTime ?? baseContent.eventEndTime,
            calendarUid: liveData.calendarUid ?? baseContent.calendarUid,
            scheduleDate: liveData.scheduleDate || liveData.dateText || liveData.eventDate || liveData.eventDateText || baseContent.scheduleDate,
            targetDate: liveData.targetDate || liveData.eventDate || baseContent.targetDate,
            weddingDate: liveData.weddingDate || baseContent.weddingDate,
            weddingTime: liveData.weddingTime || baseContent.weddingTime,
            dateText: liveData.dateText || liveData.eventDateText || (liveData.weddingDate && !/^\d{4}-\d{2}-\d{2}$/.test(liveData.weddingDate) ? liveData.weddingDate : "") || baseContent.dateText,
            eventTime: liveData.eventTime ?? baseContent.eventTime,
            receptionTime: liveData.weddingTime || liveData.receptionTime || baseContent.receptionTime,
            music: liveData.musicUrl || liveData.music || baseContent.music,
            backgroundImage: liveData.backgroundImage || liveData.bgImage || baseContent.backgroundImage,
            scheduleLayout: liveData.scheduleLayout || baseContent.scheduleLayout || "horizontal",
            wishes: Array.isArray(liveData.wishes) ? liveData.wishes : baseContent.wishes,
            memoriesAlbums: Array.isArray(liveData.memoriesAlbums) ? liveData.memoriesAlbums : baseContent.memoriesAlbums,
            slug: liveData.slug || baseContent.slug,
            welcomeToken: liveData.welcomeToken || baseContent.welcomeToken,
            accessToken: liveData.accessToken || baseContent.accessToken,
            inviteToken: liveData.inviteToken || liveData.guestToken || baseContent.inviteToken,
            rsvpConfig: liveData.rsvpConfig || liveData.rsvp || baseContent.rsvpConfig,
            rsvpDeadline: liveData.rsvpDeadline || liveData.rsvp?.deadline || baseContent.rsvpDeadline,
            contact: (liveData.contact || liveData.telegram || liveData.tiktok || liveData.facebook || liveData.instagram) ? {
                ...baseContent.contact,
                ...(liveData.contact || {}),
                ...(liveData.telegram !== undefined ? { telegram: liveData.telegram } : {}),
                ...(liveData.tiktok !== undefined ? { tiktok: liveData.tiktok } : {}),
                ...(liveData.facebook !== undefined ? { facebook: liveData.facebook } : {}),
                ...(liveData.instagram !== undefined ? { instagram: liveData.instagram } : {}),
            } : baseContent.contact,
        };
    }, [baseContent, liveData, tpl.sections]);
    const DedicatedComponent = getDedicatedTemplateComponent(tpl, variant);
    useStudioPreviewEditing(messageChannel);

    const reducedMotion = usePrefersReducedMotion();
    const startCinematic = useCinematicOpening();
    const cinematicPlayback = useCinematicPlayback();
    const [musicAudioRef, musicController] = useTemplateMusicController(content.music);
    const rootRef = useRef(null);
    const contentRef = useRef(null);
    const openingTimerRef = useRef(null);
    const openingInFlightRef = useRef(false);
    const [gateState, setGateState] = useState(preview && !previewStartClosed ? "opened" : "closed");
    const [heroOpened, setHeroOpened] = useState(false);
    const gateOpen = gateState === "opened";

    usePreviewFocusListener(messageChannel, useCallback((shouldOpen) => {
        setPreviewGateCommand({ open: shouldOpen });
        setGateState(shouldOpen ? "opened" : "closed");
        setHeroOpened(shouldOpen);
    }, []));

    useEffect(() => {
        if (!messageChannel) return undefined;
        const handleMessage = (event) => {
            if (!isTrustedPreviewMessage(event, messageChannel)) return;
            if (event.data?.type === "LIVE_PREVIEW_SYNC" && event.data.data) {
                setLiveData(event.data.data);
            }
            if (event.data?.type === "TOGGLE_GATE") {
                const shouldOpen = Boolean(event.data.open ?? event.data.isOpen);
                setPreviewGateCommand({ open: shouldOpen });
                setGateState(shouldOpen ? "opened" : "closed");
                setHeroOpened(shouldOpen);
            }
            if (event.data?.type === "SCROLL_TO_SECTION") {
                const { sectionKey, blockId } = event.data;
                setPreviewGateCommand({ open: true });
                setGateState("opened");
                setHeroOpened(true);

                window.setTimeout(() => {
                    let target = null;
                    if (blockId) {
                        target = document.querySelector(`[data-block-id="${blockId}"]`);
                    }
                    if (!target && sectionKey) {
                        target = document.querySelector(`[data-section-key="${sectionKey}"]`);
                    }
                    if (!target && sectionKey) {
                        const selectorMap = {
                            family: '[data-tx-section="couple"], [data-kc-section="family"], .kc-family',
                            invitation: '[data-tx-section="message"], .kc-invitation',
                            countdown: '[data-tx-section="countdown"], .kc-countdown',
                            schedule: '[data-tx-section="schedule"], .kc-schedule',
                            map: '[data-tx-section="venue"], [data-tx-section="map"], .kc-venue',
                            gallery: '[data-tx-section="gallery"], .kc-gallery',
                            story: '[data-tx-section="story"], .kc-story',
                            gift: '[data-tx-section="gift"], .kc-gift',
                            dressCode: '[data-tx-section="dress"], [data-tx-section="dressCode"], .kc-dress',
                            party: '[data-tx-section="party"], .kc-party',
                            faq: '[data-tx-section="faq"], .kc-faq',
                            menu: '[data-preview-section="menu"], [data-tx-section="menu"], .kp-menu-section',
                            rsvp: '[data-tx-section="rsvp"], .kc-rsvp',
                            hero: '[data-tx-section="hero"], .kc-hero',
                        };
                        const fallbackSelector = selectorMap[sectionKey];
                        if (fallbackSelector) {
                            target = document.querySelector(fallbackSelector);
                        }
                    }

                    if (target) {
                        target.scrollIntoView({ behavior: "smooth", block: "center" });
                        document.querySelectorAll(".studio-highlight-pulse").forEach((el) => {
                            el.classList.remove("studio-highlight-pulse");
                        });
                        target.classList.add("studio-highlight-pulse");
                        window.setTimeout(() => {
                            target.classList.remove("studio-highlight-pulse");
                        }, 2200);
                    }
                }, 120);
            }
        };
        window.addEventListener("message", handleMessage);

        if (!DedicatedComponent) postPreviewMessage({ type: "PREVIEW_READY" }, messageChannel);

        return () => window.removeEventListener("message", handleMessage);
    }, [messageChannel, DedicatedComponent]);

    useEffect(() => {
        const fontsToLoad = new Set();
        if (content.fontKhmer) fontsToLoad.add(content.fontKhmer);
        if (content.fontLatin) fontsToLoad.add(content.fontLatin);
        if (content.elementFonts) {
            Object.values(content.elementFonts).forEach((f) => {
                if (f && typeof f === "string") fontsToLoad.add(f);
            });
        }
        fontsToLoad.forEach((f) => ensureGoogleFontLoaded(f));
    }, [content.fontKhmer, content.fontLatin, content.elementFonts]);


    const setContentNode = useCallback((node) => {
        contentRef.current = node;
        if (!node || preview) return;
        window.requestAnimationFrame(() => {
            if (node.isConnected) node.focus({ preventScroll: true });
        });
    }, [preview]);

    const scrollToTarget = useCallback((node) => {
        if (!node) return;
        node.scrollIntoView({ behavior: "smooth", block: "start" });
    }, []);

    const openingStyle = content.design?.openingStyle || "khmer-royal";

    const handleOpen = useCallback(() => {
        if (openingInFlightRef.current || gateState !== "closed") return;
        openingInFlightRef.current = true;
        setGateState("opening");
        let duration = 460;
        if (openingStyle === "curtain" || openingStyle === "CURTAIN") duration = 1300;
        else if (openingStyle === "envelope-3d" || openingStyle === "WAX_ENVELOPE") duration = 1600;
        else if (openingStyle === "magical-gate") duration = 1300;
        else if (openingStyle === "ribbon-untie" || openingStyle === "RIBBON_UNTIE") duration = 300;
        else if (openingStyle === "cinematic-video" || openingStyle === "CINEMATIC_VIDEO") duration = 300;

        // Audio playback must be requested during the guest's click, before
        // the ceremony timer loses browser user activation.
        if (!startCinematic(() => void musicController.play(), reducedMotion ? 0 : duration)) {
            void musicController.play();
        }

        openingTimerRef.current = window.setTimeout(() => {
            openingTimerRef.current = null;
            setGateState("opened");
            setHeroOpened(false);
        }, reducedMotion ? 0 : duration);
    }, [gateState, musicController, reducedMotion, openingStyle, startCinematic]);

    const handleSkip = useCallback(() => {
        if (openingTimerRef.current !== null) {
            window.clearTimeout(openingTimerRef.current);
            openingTimerRef.current = null;
        }
        openingInFlightRef.current = false;
        cinematicPlayback.stop();
        setGateState("opened");
        setHeroOpened(false);
    }, [cinematicPlayback]);

    useEffect(() => {
        if (reducedMotion && gateState === "opening") handleSkip();
    }, [gateState, handleSkip, reducedMotion]);

    useEffect(() => () => {
        if (openingTimerRef.current !== null) {
            window.clearTimeout(openingTimerRef.current);
        }
    }, []);

    useEffect(() => {
        if (gateOpen) openingInFlightRef.current = false;
    }, [gateOpen]);

    useLayoutEffect(() => {
        if (!preview || !gateOpen) return;
        const scroller = rootRef.current?.closest(".pe-canvas-wrapper, .wb-phone-scroll");
        if (scroller) scroller.scrollTop = 0;
    }, [gateOpen, preview]);

    useEffect(() => {
        if (DedicatedComponent || heroOpened) return undefined;

        const handleUserScroll = () => {
            const top = window.scrollY || document.documentElement.scrollTop || 0;
            if (top > 20) {
                setHeroOpened(true);
            }
        };

        const handleWheel = (e) => {
            if (e.deltaY > 0) {
                setHeroOpened(true);
            }
        };

        const handleTouchMove = () => {
            setHeroOpened(true);
        };

        const handleKeyDown = (e) => {
            if (["ArrowDown", "PageDown", "Space"].includes(e.code)) {
                setHeroOpened(true);
            }
        };

        window.addEventListener("scroll", handleUserScroll, { passive: true });
        window.addEventListener("wheel", handleWheel, { passive: true });
        window.addEventListener("touchmove", handleTouchMove, { passive: true });
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("scroll", handleUserScroll);
            window.removeEventListener("wheel", handleWheel);
            window.removeEventListener("touchmove", handleTouchMove);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [DedicatedComponent, heroOpened]);

    const handleHeroOpen = useCallback(() => {
        setHeroOpened(true);
        if (!musicController.playing) {
            void musicController.play();
        }
        window.requestAnimationFrame(() => {
            setTimeout(() => {
                const next = rootRef.current?.querySelector('[data-tx-section="message"]');
                if (next) {
                    scrollToTarget(next);
                }
            }, 60);
        });
    }, [musicController, scrollToTarget]);

    const handleScrollTop = useCallback(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    }, []);
    const handleNavigate = useCallback(
        (section) => {
            if (section === "hero") {
                handleScrollTop();
                return;
            }
            scrollToTarget(rootRef.current?.querySelector(`[data-tx-section="${section}"]`));
        },
        [handleScrollTop, scrollToTarget]
    );
    const sectionEnabled = useCallback(
        (key) => content.enabledSections?.[key] !== false,
        [content.enabledSections]
    );
    const ornamentTheme = content.design?.ornamentTheme || "royal-floral";
    const sharedWedding = [tpl?.code, tpl?.slug, tpl?.id].includes("koupreng-demo-wedding");
    const english = String(content.languageMode).toLowerCase() === "en";
    const ending = sharedWedding ? (
        <div className="invitation-ending" data-invitation-ending>
            <TemplateMemoriesSection content={content} english={english} variant="default" />
            {sectionEnabled("gift") && <TemplateGift content={content} />}
            <TemplateWishesSection content={content} english={english} variant="default" />
            <MandatoryClosingSection content={content} english={english} variant="default" />
        </div>
    ) : <TemplateFooter content={content} />;

    const customSections = useMemo(() => {
        if (Array.isArray(liveData?.sections)) return liveData.sections;
        if (Array.isArray(content?.sections)) return content.sections;
        if (Array.isArray(tpl?.sections)) return tpl.sections;
        if (typeof tpl?.description === "string" && tpl.description.trim().startsWith("{")) {
            try {
                const parsed = JSON.parse(tpl.description);
                if (Array.isArray(parsed.sections)) return parsed.sections;
            } catch {
                // ignore
            }
        }
        return [];
    }, [liveData?.sections, content?.sections, tpl]);

    const isExplicitSectionsMode = Array.isArray(liveData?.sections) ||
        (Array.isArray(content?.sections) && content.sections.length > 0) ||
        (Array.isArray(tpl?.sections) && tpl.sections.length > 0);

    const unifiedMode = useMemo(
        () => isExplicitSectionsMode || (Array.isArray(customSections) && customSections.length > 0),
        [isExplicitSectionsMode, customSections]
    );

    const effectiveEnabledSections = useMemo(() => {
        if (!unifiedMode) return content.enabledSections;
        const map = {};
        customSections.forEach((b) => {
            if (b?.type === "LEGACY_SECTION" && b.data?.sectionKey) {
                const isEnabled = b.data.enabled !== false && content.enabledSections?.[b.data.sectionKey] !== false;
                map[b.data.sectionKey] = isEnabled;
            }
        });
        return map;
    }, [unifiedMode, customSections, content.enabledSections]);

    if (DedicatedComponent && !isExplicitSectionsMode) {
        return <Suspense fallback={<PageSkeleton layout="public" label="កំពុងផ្ទុកធៀបអញ្ជើញ… / Loading invitation…" />}><>{createElement(DedicatedTemplateRenderer, {
            component: DedicatedComponent,
            tpl: content,
            content,
            liveData,
            showBack: !preview && showBreadcrumb,
            backTo: backLink,
            backLabel,
            preview,
            previewStartClosed,
            previewChannel: messageChannel,
            previewGateCommand,
            useTemplateLink,
            primaryCtaLabel,
            showActions,
            showStickyCta,
            isHostedInvitation: Boolean(tpl?.hostContent),
        }, children)}{customSections?.length > 0 && <DynamicTemplateRenderer sections={customSections} content={content} blockProps={{ rsvpChildren: children, preview }} />}</></Suspense>;
    }

    const sharedExperience = (
        <div className={`tx-stage tx-stage--${resolvedVariant}${!heroOpened ? " tx-stage--hero-locked" : ""}${preview ? " tx-stage--preview" : ""}`}>
            <div
                className={`tx-root ${theme.className} tx-ornament--${ornamentTheme}${preview ? " tx-root--preview" : ""}`}
                data-theme="wed"
                data-variant={resolvedVariant}
                data-invitation-canvas
                style={{
                    ...(content.backgroundImage ? { "--tx-bg-custom": `url(${content.backgroundImage})` } : {}),
                    ...(content.fontKhmer ? {
                        "--font-khmer-title": `"${content.fontKhmer}", "Bayon", "Moul", serif`,
                        "--tpl-heading-font": `"${content.fontKhmer}", "Bayon", "Moul", serif`,
                        "--font-kh-title": `"${content.fontKhmer}", "Bayon", "Moul", serif`,
                    } : {}),
                    ...(content.fontLatin ? {
                        "--font-en-romantic": `"${content.fontLatin}", Georgia, serif`,
                    } : {}),
                }}
                ref={rootRef}
            >
            {!preview && showBreadcrumb && (
                <header className="tx-preview-topbar" role="banner" aria-label="របារមើលគំរូ">
                    <div className="tx-preview-topbar__inner">
                        <Link to={backLink} className="tx-preview-topbar__back" title="ត្រឡប់ទៅបញ្ជីគំរូ">
                            <IoArrowBackOutline className="tx-preview-topbar__back-icon" aria-hidden="true" />
                            <span>{backLabel}</span>
                        </Link>
                        <div className="tx-preview-topbar__meta">
                            <span className="tx-preview-topbar__name">{tpl?.name || content?.title || "គំរូធៀបអញ្ជើញ"}</span>
                            {tpl?.isPremium ? (
                                <span className="tx-preview-topbar__badge tx-preview-topbar__badge--premium">Premium</span>
                            ) : (
                                <span className="tx-preview-topbar__badge tx-preview-topbar__badge--free">Free</span>
                            )}
                        </div>
                        {showActions && useTemplateLink && (
                            <Link to={useTemplateLink} className="tx-preview-topbar__cta">
                                <IoSparkles className="tx-preview-topbar__cta-icon" aria-hidden="true" />
                                <span>{primaryCtaLabel}</span>
                            </Link>
                        )}
                    </div>
                </header>
            )}

            <AnimatePresence mode="wait">
                {gateState !== "opened" ? (
                    <TemplateOpeningGate
                        key={`opening-gate-${content.design?.openingStyle || "gate"}`}
                        content={content}
                        lockDocumentScroll={!preview}
                        onOpen={handleOpen}
                        onSkip={handleSkip}
                        state={gateState}
                    />
                ) : (
                    <motion.div
                        key={`invitation-content-${content.cardMotion || "motion"}`}
                        className={`tx-experience${content.cardMotion ? ` tx-motion--${String(content.cardMotion).toLowerCase().replace(/_/g, "-")}` : ""}`}
                        ref={setContentNode}
                        tabIndex={-1}
                        initial={reducedMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: reducedMotion ? 0 : 0.4 }}
                    >
                        {unifiedMode ? (
                            customSections.length > 0 ? (
                                <>
                                    <TemplateHero content={content} onOpen={handleHeroOpen} />
                                    <DynamicTemplateRenderer
                                        sections={sharedWedding ? customSections.filter(block => block?.data?.sectionKey !== "gift") : customSections}
                                        content={content}
                                        blockProps={{
                                            onHeroOpen: handleHeroOpen,
                                            rsvpChildren: children,
                                            useTemplateLink,
                                            preview,
                                        }}
                                    />
                                    {ending}
                                </>
                            ) : (
                                <div className="py-24 px-6 text-center space-y-4 max-w-sm mx-auto">
                                    <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shadow-sm">
                                        <IoLayersOutline className="w-8 h-8" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <h4 className="text-sm font-bold text-zinc-100">
                                            មិនទាន់មាន Sections នៅលើគំរូនេះទេ
                                        </h4>
                                        <p className="text-xs text-zinc-400 leading-relaxed">
                                            សូមចុច &quot;+ Cinematic Scroll&quot;, &quot;+ Image&quot;, &quot;+ Text&quot; ឬ &quot;+ Section&quot; ក្នុង Studio ខាងឆ្វេង ដើម្បីរៀបចំទំព័រ។
                                        </p>
                                    </div>
                                </div>
                            )
                        ) : (
                            <>
                                <TemplateHero content={content} onOpen={handleHeroOpen} />
                                <TemplateMessage content={content} />
                                <TemplateCouple content={content} />
                                {sectionEnabled("countdown") && <TemplateCountdown content={content} />}
                                {sectionEnabled("schedule") && <TemplateSchedule content={content} />}
                                {sectionEnabled("map") && <TemplateVenue content={content} />}
                                {sectionEnabled("gallery") && <TemplateGallery content={content} />}
                                {sectionEnabled("story") && content.story?.length > 0 && <TemplateStory content={content} />}
                                {!sharedWedding && sectionEnabled("gift") && <TemplateGift content={content} />}
                                {sectionEnabled("dressCode") && <TemplateDressCode content={content} />}
                                {sectionEnabled("faq") && <TemplateFaq content={content} />}
                                {sectionEnabled("rsvp") && <InvitationMenuSection content={content} english={String(content.languageMode).toLowerCase() === "en"} />}

                                {sectionEnabled("rsvp") && (
                                    children ? (
                                        <div className="tx-children" data-tx-section="rsvp">
                                            <TemplateSectionHeader
                                                id="tx-rsvp-title"
                                                icon={templateIcons.invitation}
                                                kicker="ការឆ្លើយតប"
                                                title="សូមបញ្ជាក់ការចូលរួម"
                                                subtitle="RSVP"
                                            />
                                            {children}
                                        </div>
                                    ) : (
                                        <TemplateRsvp useTemplateLink={useTemplateLink} />
                                    )
                                )}

                                {customSections?.length > 0 && (
                                    <DynamicTemplateRenderer sections={customSections} content={content} />
                                )}

                                {messageChannel && preview && <StudioPreviewQrAnchor english={String(content.languageMode || "").toLowerCase() === "en"} />}

                                {ending}
                            </>
                        )}
                    </motion.div>

                )}
            </AnimatePresence>

            {gateOpen && !preview && showActions && useTemplateLink && (
                <div className="tx-template-actions">
                    <Link to={useTemplateLink} className="tx-btn tx-btn--solid">{primaryCtaLabel}</Link>
                    <Link to={backLink} className="tx-btn tx-btn--ghost">{backLabel}</Link>
                </div>
            )}

            {content.music && <audio ref={musicAudioRef} src={safeIntroMedia(content.music) || undefined} loop preload="none" />}
            {gateOpen && <TemplateMusicControl controller={musicController} />}
            {gateOpen && showStickyCta && heroOpened && (
                <TemplateQuickNav
                    enabledSections={effectiveEnabledSections}
                    onNavigate={handleNavigate}
                    languageMode={content.languageMode}
                />
            )}
            </div>
        </div>
    );
    return <InvitationLocaleContext.Provider value={content.languageMode}>{sharedExperience}</InvitationLocaleContext.Provider>;
}

const EventEssentialLayout = lazy(() => import("../layouts/EventEssentialLayout"));
const CreativeInvitation = lazy(() => import("../creative/CreativeInvitation"));
export default function TemplateExperience(props) {
    const { tpl: source, variant } = props;
    const resolution = useMemo(() => resolveTemplateRenderer(source, variant), [source, variant]);
    const native = props.nativeDraft || resolution.native;
    const { nativeRenderer: nativeCode, nativeVisibility } = native || {};
    const nativeAudio = safeIntroMedia(native?.opening?.audioUrl || "");
    const tpl = useMemo(() => nativeCode ? {
        ...TEMPLATES.find(item => item.code === nativeCode || item.id === nativeCode),
        ...source,
        ...(nativeAudio && !source?.hostContent && !props.isHostedInvitation ? { music: { url: nativeAudio }, musicUrl: nativeAudio } : {}),
        id: nativeCode, code: nativeCode, slug: nativeCode, templateCode: nativeCode,
        creativeVersionId: undefined, creativeDocument: undefined,
        nativeVisibility,
    } : source, [nativeAudio, nativeCode, nativeVisibility, props.isHostedInvitation, source]);
    const channel = useMemo(() => props.previewChannel ?? readEmbeddedPreviewChannel(), [props.previewChannel]);
    const [previewContent, setPreviewContent] = useState(null);
    useEffect(() => {
        if (!channel) return;
        const message = event => {
            if (isTrustedPreviewMessage(event, channel) && event.data.type === 'LIVE_PREVIEW_SYNC') setPreviewContent(event.data.data);
        };
        window.addEventListener('message', message);
        return () => window.removeEventListener('message', message);
    }, [channel]);
    const ownerLoad = useCallback(signal => mediaService.ownerCinematicContent(previewContent?.previewEventId, previewContent?.preWeddingVideo?.videoMediaId, signal), [previewContent?.previewEventId, previewContent?.preWeddingVideo?.videoMediaId]);
    const previewConfiguration = previewContent?.previewVideoEntitled === true && /^[1-9]\d*$/.test(String(previewContent?.previewEventId)) ? previewContent.preWeddingVideo : null;
    const royal = [tpl?.code, tpl?.slug, tpl?.templateCode].includes('royal-garden-cinematic');
    const floral = [tpl?.code, tpl?.slug, tpl?.templateCode].includes('khmer-floral-gold');
    const royalDemo = royal && !channel && !previewContent && !tpl?.hostContent && !props.isHostedInvitation && !props.content?.hasHostContent;
    const videoPresentation = useMemo(() => royal ? { ...royalGardenPresentation(previewContent || tpl?.hostContent || props.content || (royalDemo ? { ...tpl, ...royalGardenDemoContent(tpl) } : tpl)).video, royal: true } : floral ? { alwaysMuted: true, fit: 'contain', replay: true } : undefined, [royal, floral, royalDemo, previewContent, tpl, props.content]);
    // A public catalog sample is never inherited by owner drafts or public invitations.
    const demoVideo = royalDemo
        ? { src: ROYAL_ASSETS.demoVideo, poster: ROYAL_ASSETS.poster } : undefined;
    const code = tpl?.code || tpl?.id;
    const wedding = !['housewarming-golden-residence', 'engagement-elegance', 'event-essential', 'template-boilerplate', 'birthday'].includes(code)
        && !['HOUSEWARMING', 'ENGAGEMENT', 'BIRTHDAY', 'ANNIVERSARY'].includes(String(tpl?.category || '').toUpperCase());
    const demoVariant = wedding && !channel && !props.nativeDraft && !props.isHostedInvitation && !props.content && !tpl?.hostContent
        ? ceremonyVariant(code) : null;
    const renderer = native ? resolveTemplateRenderer(tpl) : resolution;
    if (!renderer.available) return <TemplateUnavailable />;
    if (renderer.creative) {
        const content = tpl.hostContent || props.content;
        return <TemplateRenderGuard key={renderer.id} id={renderer.id}><Suspense fallback={<PageSkeleton layout="public" />}>
            <CreativeInvitation key={tpl.creativeVersionId} document={renderer.creative} content={content}
                premium={tpl.premium === true} demo={!content && !props.isHostedInvitation}
                language={String(content?.languageMode || tpl.languageMode || "EN").toLowerCase()}
                onLanguageChange={props.onTemplateLanguageChange}
                useTemplateLink={props.showActions ? props.useTemplateLink : undefined} backLink={props.backLink} backLabel={props.backLabel}
                forceOpen={props.preview && props.previewStartClosed === false} preview={props.preview} ticket={props.ticket} shareUrl={props.shareUrl}
                loadMatchaVideo={props.cinematicOpening?.enabled === true && props.cinematicOpening.videoMediaId ? props.loadCinematicVideo : undefined}
                matchaFilmPoster={props.cinematicOpening?.posterUrl}
                sessionScope={props.cinematicKey}
                loadOliveVideo={props.cinematicOpening?.enabled === true && props.cinematicOpening.videoMediaId ? props.loadCinematicVideo : undefined}
                oliveFilmPoster={props.cinematicOpening?.posterUrl}>
                {props.children}
            </CreativeInvitation>
        </Suspense></TemplateRenderGuard>;
    }
    const coverless = renderer.id === 'event-essential' || ['withjoy-modern-portal', 'bliss-editorial-wedding', 'template-boilerplate']
        .map(code => getDedicatedTemplateComponent({ code })).includes(renderer.component);
    const wrap = node => <CinematicOpeningProvider key={props.cinematicKey || renderer.id} configuration={channel ? previewConfiguration : props.cinematicOpening} loadVideo={channel ? ownerLoad : props.loadCinematicVideo}
        demoVideo={demoVideo} presentation={videoPresentation} previewChannel={channel}
        english={String(previewContent?.languageMode || props.cinematicLanguage || tpl?.languageMode || tpl?.hostContent?.languageMode || new URLSearchParams(window.location.search).get('lang')).toUpperCase() === "EN"} fallbackCover={coverless} title={tpl?.title || tpl?.hostContent?.title}>{node}</CinematicOpeningProvider>;
    if ([tpl?.code, tpl?.slug, tpl?.templateCode, tpl?.templateId].includes("event-essential")) {
        return wrap(<TemplateRenderGuard key={renderer.id} id={renderer.id}><Suspense fallback={<PageSkeleton layout="public" label="កំពុងផ្ទុក… / Loading…" />}><EventEssentialLayout {...props} /></Suspense></TemplateRenderGuard>);
    }
    return wrap(<WeddingDemoContext.Provider value={demoVariant}><TemplateRenderGuard key={renderer.id} id={renderer.id}><Suspense fallback={<PageSkeleton layout="public" label="កំពុងផ្ទុក… / Loading…" />}><WeddingTemplateExperience {...props} tpl={tpl} variant={native ? undefined : props.variant} /></Suspense></TemplateRenderGuard></WeddingDemoContext.Provider>);
}
