import StudioUploadField from "./studio/StudioUploadField";
import StudioEventFields from "./studio/StudioEventFields";
import { StudioValidationSummary, StudioTextEditor } from "./studio/StudioFields";
import { feedback } from "@/shared/feedback/feedback";
import FeatureAccessCard from "@/shared/access/FeatureAccessCard";
import { useFeatureAccess } from '@/shared/access/useFeatureAccess';
const TemplateChooser = lazy(() => import("./studio/TemplateChooser"));
import { templateService } from "../templates/api/templateService";
import { isPublicCatalogTemplate, requiresTemplateAccess } from "../templates/model/catalogPolicy";
import { WORDING_PRESETS, WORDING_PRESET_LABELS, getWordingPresetLabel, wordingPresetId, interpolateWording } from './studio/wordingPresets';
import { FamilyDesignEditor, MonogramEditor } from './studio/FamilyDesignEditor';
import IllustratedMapEditor from './studio/IllustratedMapEditor';
import { invitationFeatureFields } from '../templates/shared/invitationFeatures';
import { editLocalizedField, localeContent, projectLocale, translationReadiness } from '../templates/shared/localizedContent';
import LocaleChecklist from './studio/LocaleChecklist';
import { translationSection } from './studio/localeNavigation';
import { templateCapabilities } from "../templates/registry/templateCapabilities";
import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { useEventWorkspace } from "../events/workspace/EventContext";
import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import WeddingProgramEditor from "./studio/WeddingProgramEditor";
import SaveTheDateEditor from "./studio/SaveTheDateEditor";
import { eventPresentationFields } from '../templates/shared/eventPresentation';
import { resolveEvent, validTimezone, wallTimeToInstant } from '../templates/shared/eventDateTime';
import { safeJson } from '../wedding-builder/utils/invitationDraftAdapter';
import { generateSecureUuid } from '@/shared/utils/uuid';
import { legacyProgram, normalizeProgram } from "../templates/shared/program";
import StudioSections from "./studio/StudioSections";
import { useStudioSplit } from './studio/useStudioSplit';
import { STUDIO_SECTION_LABELS, studioTabForSection, resolveStudioSection } from "./studio/studioNavigation";
import StudioToolbar from "./studio/StudioToolbar";
import StudioSharing from "./studio/StudioSharing";
import PublishReview from "./studio/PublishReview";
import { findRemainingSampleFields, publishReadiness } from "./studio/publishReadiness";
import RsvpSettingsEditor from "./studio/RsvpSettingsEditor";
import WishesSettingsEditor from "./studio/WishesSettingsEditor";
import SeatingStudioCard from "./studio/SeatingStudioCard";
import MemoriesStudioCard from "./studio/MemoriesStudioCard";
import { validateGiftQrFile } from "./studio/qrImageValidator";
import { createPortal } from "react-dom";
import StudioAppearance from "./studio/StudioAppearance";
import { useStudioPersistence } from "./studio/useStudioPersistence";
import { recoveryDownloadValue, studioRecoveryAuthority } from './studio/studioRecovery';
import { useStudioAuthority } from "./studio/useStudioAuthority";
import { normalizeStudioImage, replaceMediaReferences, uploadInlineReferences } from "./studio/studioMedia";
import "./studio/InvitationStudio.css";
import "./studio/StudioChrome.css";
import './studio/StudioContext.css';
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
    Music,
    Sparkles,
    Heart,
    Mail,
    MapPin,
    Images,
    Image as ImageIcon,
    Gift,
    QrCode,
    Globe,
    UploadCloud,
    Trash2,
    Plus,
    FileText,
    User,
    Users,
    Map,
    ExternalLink,
    Zap,
    X,
    RotateCcw,
    Lock,
} from "lucide-react";


import { toast } from "../../shared/ui/toast";
import Modal from "@/shared/ui/Modal";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { mediaService } from "@/features/invitations/api/mediaApi";
import { saveDraft } from "@/shared/storage/weddingStorage";
import { dataUrlToFile, stripInlineMedia, preserveStudioJson, studioGallery, acknowledgeStudioMedia } from "./invitationPayloadUtils";
import {
    getTemplateById,
    getTemplatePreset,
    registerDynamicTemplates,
    getCatalogVersion,
    getAllTemplates,
    resolveNumericTemplateId,
} from "../templates/data/templatesData";
import { templateCatalogService } from "../templates/api/templateCatalogApi";
import { useBackendMessages } from "@/shared/i18n/useBackendMessages";
import { useAuth } from "@/features/auth/hooks/useAuth";
import LivePhoneSimulator from "./LivePhoneSimulator";
const SpotifyMusicPicker = lazy(() => import("./components/SpotifyMusicPicker"));
import { getStudioTemplateProfile, studioEnabledSections, switchStudioTemplate } from "./studio/studioTemplateProfile";
import { BOTANICAL_MUSIC_TRACK_ID, PALACE_MUSIC_TRACK_ID } from "@/shared/data/musicTracks";
import { resolveTemplateRenderer } from "../templates/registry/templateRegistry";
import { creativeTemplateFromInvitation, isPalacePresentation, readCreativeDocument } from "../templates/creative/creativeDocument";
import { PALACE_OPENING_PHOTO, palaceOpeningPhoto } from "../templates/creative/palaceOpeningPhoto";
import { paymentService } from "../payments/paymentService";
import "./InvitationPlanEssentialEditor.css";

const PreWeddingVideoEditor = lazy(() => import('./studio/PreWeddingVideoEditor'));
const EventMenuEditor = lazy(() => import('./studio/EventMenuEditor'));
const InvitationStyleEditor = lazy(() => import('./studio/InvitationStyleEditor'));
const CinematicIntroEditor = lazy(() => import('./studio/CinematicIntroEditor'));
const CreativeAppearance = lazy(() => import('./studio/CreativeAppearance'));


function createSectionStore(initial) {
    let value = initial;
    const listeners = new Set();
    return {
        get: () => value,
        set: (next) => {
            const resolved = typeof next === "function" ? next(value) : next;
            if (resolved === value) return;
            value = resolved;
            listeners.forEach((listener) => listener());
        },
        subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
}

function StudioSectionRail({ store, sections, scrollBodyRef, onChange, english, readiness }) {
    const selected = useSyncExternalStore(store.subscribe, store.get, store.get);
    const active = resolveStudioSection(selected, sections);
    useEffect(() => {
        const container = scrollBodyRef.current;
        if (!container) return;
        for (const node of container.querySelectorAll("[data-studio-section]")) {
            node.classList.toggle("is-active-section", node.dataset.studioSection === active);
        }
    }, [active, sections, scrollBodyRef]);
    return <StudioSections sections={sections} active={active} onChange={onChange} english={english} readiness={readiness} />;
}

function StudioMobilePreviewSheet({ previewStore, englishUI, eventId, previewData, catalogVersion, followStore, onClose }) {
    const isOpen = useSyncExternalStore(previewStore.subscribe, previewStore.get, previewStore.get);
    if (!isOpen) return null;
    return (
        <Modal isOpen onClose={onClose} size="full" className="studio-preview-sheet" title={englishUI ? "Invitation preview" : "មើលសំបុត្រអញ្ជើញជាមុន"} closeLabel={englishUI ? "Return to editing" : "ត្រឡប់ទៅកែសម្រួល"}>
            <div className="pe-mobile-preview-drawer">
                <div className="pe-mobile-preview-drawer-body">
                    <LivePhoneSimulator
                        eventId={eventId}
                        data={previewData}
                        catalogVersion={catalogVersion}
                        followStore={followStore}
                        deferIframe
                    />
                </div>
            </div>
        </Modal>
    );
}

function StudioInlinePreview({ previewStore, ...previewProps }) {
    const isOpen = useSyncExternalStore(previewStore.subscribe, previewStore.get, previewStore.get);
    return isOpen ? null : <LivePhoneSimulator {...previewProps} />;
}

function CleanGalleryItem({ idx, photo, onUpload, onRemove, onDeleteSlot, canDeleteSlot }) {
  const uiCopy = useUiCopy();
    const inputRef = useRef(null);

    return (
        <div className="pe-gallery-item-card">
            <div className="pe-gallery-item-badge">
                <span className="pe-gallery-item-title">
                    <ImageIcon size={14} /> {uiCopy("រូបភាពទី", "Image")} {idx + 1}
                </span>
                {canDeleteSlot && (
                    <button
                        type="button"
                        className="studio-icon-btn"
                        onClick={onDeleteSlot}
                        title={uiCopy("លុបប្រអប់រូបភាពនេះ", "Remove image slot")}
                    >
                        <Trash2 size={13} />
                    </button>
                )}
            </div>
            {photo?.url ? (
                <>
                    <div className="pe-gallery-thumb-box">
                        <img src={photo.url} alt={`Gallery ${idx + 1}`} loading="lazy" decoding="async" fetchPriority="low" />
                    </div>
                    <div className="pe-clean-actions-bar">
                        <button
                            type="button"
                            className="pe-btn-upload-action pe-btn-sm"
                            onClick={() => inputRef.current?.click()}
                        >
                            <UploadCloud size={13} /> {uiCopy("ប្តូរ", "Change")}
                        </button>
                        <button
                            type="button"
                            className="pe-btn-delete-action pe-btn-sm"
                            onClick={onRemove}
                            title={uiCopy("ដករូបភាពនេះចេញ", "Remove this image")}
                        >
                            <Trash2 size={13} />
                        </button>
                    </div>
                </>
            ) : (
                <div
                    className="pe-clean-dropzone pe-clean-dropzone--compact"
                    onClick={() => inputRef.current?.click()}
                >
                    <UploadCloud size={24} className="studio-muted-icon" />
                    <span className="studio-dropzone-label">{uiCopy("ដាក់រូបទី", "Add image")} {idx + 1}</span>
                </div>
            )}
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={onUpload}
            />
        </div>
    );
}

function CleanStoryItem({ idx, item, onChange, onUpload, onRemoveImage, onDelete, canDelete }) {
  const uiCopy = useUiCopy();
    const fileInputRef = useRef(null);

    return (
        <div className="pe-story-item-card studio-story-card">
            <div className="studio-story-head">
                <span className="studio-story-title">
                    <Heart size={14} className="studio-heart-icon" /> {uiCopy("រឿងរ៉ាវ / ដំណាក់កាលទី", "Story / chapter")} {idx + 1}
                </span>
                {canDelete && (
                    <button
                        type="button"
                        onClick={onDelete}
                        className="pe-btn-delete-action pe-btn-sm"
                        title={uiCopy("លុបដំណាក់កាលនេះ", "Remove this chapter")}
                    >
                        <Trash2 size={13} /> {uiCopy("លុប", "Delete")}
                    </button>
                )}
            </div>

            <div className="studio-story-body">
                {/* Image upload box */}
                <div>
                    {item.image ? (
                        <div className="studio-story-media">
                            <div className="studio-story-thumb">
                                <img src={item.image} alt={item.title || `Story ${idx + 1}`} loading="lazy" decoding="async" fetchPriority="low" />
                            </div>
                            <div className="studio-story-media-actions">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="pe-btn-upload-action pe-btn-sm"
                                >
                                    <UploadCloud size={12} /> {uiCopy("ប្តូរ", "Change")}
                                </button>
                                <button
                                    type="button"
                                    onClick={onRemoveImage}
                                    className="pe-btn-delete-action pe-btn-sm"
                                    title={uiCopy("ដករូបភាពចេញ", "Remove image")}
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div
                            className="pe-clean-dropzone pe-clean-dropzone--compact"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UploadCloud size={20} className="studio-muted-icon" />
                            <span className="studio-dropzone-label">{uiCopy("ដាក់រូបភាព", "Add image")}</span>
                        </div>
                    )}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={onUpload}
                    />
                </div>

                {/* Form fields: Kicker, Title, Date, Description */}
                <div className="studio-story-fields">
                    <div className="studio-story-grid">
                        <div>
                            <label className="studio-field-label">
                                {uiCopy("ក្បាលរឿង", "Story kicker")}
                            </label>
                            <input
                                type="text"
                                className="pe-input studio-input-compact"
                                value={item.kicker || ""}
                                onChange={(e) => onChange("kicker", e.target.value)}
                                placeholder={uiCopy("រឿងរ៉ាវស្នេហា", "Love story")}
                            />
                        </div>
                        <div>
                            <label className="studio-field-label">
                                {uiCopy("កាលបរិច្ឆេទ", "Date")}
                            </label>
                            <input
                                type="text"
                                className="pe-input studio-input-compact"
                                value={item.date || ""}
                                onChange={(e) => onChange("date", e.target.value)}
                                placeholder={uiCopy("28 មករា 2026", "28 January 2026")}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="studio-field-label">
                            {uiCopy("ចំណងជើងរឿងរ៉ាវ", "Story title")}
                        </label>
                        <input
                            type="text"
                            className="pe-input studio-input-compact"
                            value={item.title || ""}
                            onChange={(e) => onChange("title", e.target.value)}
                            placeholder={uiCopy("ដំណើររបស់យើង", "Our journey")}
                        />
                    </div>

                    <div>
                        <label className="studio-field-label">
                            {uiCopy("អត្ថបទរៀបរាប់", "Description")}
                        </label>
                        <textarea
                            className="pe-textarea studio-textarea-compact"
                            rows="2"
                            value={item.text || ""}
                            onChange={(e) => onChange("text", e.target.value)}
                            placeholder={uiCopy("រៀបរាប់ដំណើរនៃក្ដីស្រឡាញ់របស់អ្នកទាំងពីរ...", "Describe your love story...")}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

const DEFAULT_INVITATION_TEXT = `សម្តេច ទ្រង់ ឯកឧត្តម លោកជំទាវ លោកអ្នកឧកញ៉ា 
អ្នកឧកញ៉ា ឧកញ៉ា លោក លោកស្រី អ្នកនាង កញា 
ព្រមទាំងប្រិយមិត្តអញ្ជើញចូលរួមជាអធិបតី និងជាភ្ញៀវកិត្តិយស ដើម្បីប្រសិទ្ធិពរជ័យសិរីសួស្តី ជ័យមង្គល ក្នុងពិធីអាពាហ៍ពិពាហ៍
កូនប្រុសស្រី របស់យើងខ្ញុំទាំងពីរ។`;

function toStandardTime(val) {
    if (!val || typeof val !== "string") return "17:00";
    const khmerDigits = ["០", "១", "២", "៣", "៤", "៥", "៦", "៧", "៨", "៩"];
    let standard = val;
    khmerDigits.forEach((kd, idx) => {
        standard = standard.replaceAll(kd, String(idx));
    });
    const match = standard.match(/(\d{1,2}):(\d{2})/);
    if (match) {
        const hh = match[1].padStart(2, "0");
        const mm = match[2];
        return `${hh}:${mm}`;
    }
    return "17:00";
}

function toStandardDate(val) {
    if (!val || typeof val !== "string") return "";
    const khmerDigits = ["០", "១", "២", "៣", "៤", "៥", "៦", "៧", "៨", "៩"];
    let standard = val;
    khmerDigits.forEach((kd, idx) => {
        standard = standard.replaceAll(kd, String(idx));
    });
    const match = standard.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (match) return match[0];
    return "";
}

function isGoogleMapsUrl(value) {
    if (!value || !/^https?:\/\//i.test(value.trim())) return false;
    try {
        const url = new URL(value.trim());
        const hostname = url.hostname.toLowerCase();
        return hostname === "maps.google.com"
            || (hostname === "www.google.com" && url.pathname.toLowerCase().startsWith("/maps"))
            || hostname === "maps.app.goo.gl"
            || (hostname === "goo.gl" && url.pathname.toLowerCase().startsWith("/maps"));
    } catch {
        return false;
    }
}

function previewMapUrl(value, venueName = "") {
    const trimmed = String(value || "").trim();
    if (!trimmed) return "";
    if (isGoogleMapsUrl(trimmed)) return trimmed;
    if (/^https?:\/\//i.test(trimmed)) return "";
    const query = [trimmed, venueName].filter(Boolean).join(" ");
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

const DEFAULT_STATE = {
    templateId: "silk-heritage",
    language: "KH",
    title: "",
    subtitle: "",
    hideCoupleNameOnCover: false,
    eventDateText: "",
    eventDate: "",
    eventTime: "",
    venueName: "",
    venueAddress: "",
    googleMapUrl: "",
    hostName: "",
    partnerName: "",
    groomName: "",
    brideName: "",
    guestName: "",
    monogramText: "",
    messageTitle: "",
    messageText: "",
    schedule: [],
    showSchedule: true,
    eventTimezone: 'Asia/Phnom_Penh',
    // Styling
    openingStyle: "khmer-royal",
    frontColor: "#f9af59",
    bottomColor: "#B08E4F",
    backgroundColor: "#ffffff",
    coverImage: null,
    coverBackgroundImage: null,
    coverFocalPoint: "center",
    couplePhoto: null,
    invitationImage: null,
    invitationImage2: null,
    backgroundImage: null,
    showBrandMark: true,
    brandMarkUrl: "",
    sketchMapImage: null,
    // Gallery (5-10 photos)
    photos: Array.from({ length: 5 }, (_, index) => ({ id: `p${index + 1}`, url: null })),
    // Countdown
    showCountdown: true,
    // Love Story (ដំណើរនៃក្ដីស្រឡាញ់ - no limit)
    showStory: true,
    storyChapters: [],
    // Dress Code (សម្លៀកបំពាក់)
    showDressCode: true,
    dressCode: null,
    dressColors: [],
    // Family & Wedding Party (គ្រួសារ និង ក្រុមអម)
    groomFather: "",
    groomMother: "",
    brideFather: "",
    brideMother: "",
    showParty: true,
    party: [],
    // Guest Notes & FAQ (សំណួរញឹកញាប់)
    showFaq: true,
    faq: [],
    // Thank you & Apology
    thankYouTitle: "",
    thankYouText: "",
    apologyTitle: "",
    apologyText: "",
    // KHQR
    khqrDollar: { qrUrl: null, bankName: "KHQR Dollar ($)", accountNumber: "" },
    khqrRiel: { qrUrl: null, bankName: "KHQR Riel (៛)", accountNumber: "" },
    // Music
    musicTrackId: "",
    musicUrl: "",
    // Extra
    languageMode: "KH",
    visibility: "PUBLIC",
    accessPassword: "",
};

export default function InvitationForm({ invitation }) {
    const workspace = useEventWorkspace();
  const uiCopy = useUiCopy();
    const { text: t, lang: uiLanguage } = useBackendMessages("invitations");
    const englishUI = uiLanguage === "en";
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const params = useParams();
    const [searchParams] = useSearchParams();
    const invitationId = invitation?.id || params.id;
    const isEdit = Boolean(invitationId);

    // Initial state parser
    const [form, setForm] = useState(() => {
        let customParsed = {};
        if (invitation) {
            try {
                if (invitation.designJson) {
                    const parsed = typeof invitation.designJson === "string" ? JSON.parse(invitation.designJson) : invitation.designJson;
                    customParsed = { ...customParsed, ...parsed };
                }
                if (invitation.contentJson) {
                    const parsed = typeof invitation.contentJson === "string" ? JSON.parse(invitation.contentJson) : invitation.contentJson;
                    customParsed = { ...customParsed, ...parsed };
                }
            } catch {
                // ignore JSON error
            }
        }

        const invitationSections = safeJson(invitation?.enabledSections) || {};
        const activeTplId = invitation?.templateCode || invitation?.templateId || customParsed.templateId || searchParams.get("templateId") || DEFAULT_STATE.templateId;
        const canonicalEvent = /^[1-9]\d*$/.test(String(invitation?.id || ""));
        const tpl = creativeTemplateFromInvitation(invitation) || getTemplateById(activeTplId);
        const preset = getTemplatePreset(tpl) || {};
        const floral = tpl?.code === 'khmer-floral-gold';
        const floralCopy = floral ? tpl.localizedContentV1?.[invitation?.languageMode === 'EN' ? 'en' : 'km'] || {} : {};

        const isDefaultGold = (customParsed.frontColor === "#f9af59" && customParsed.bottomColor === "#B08E4F") ||
            (invitation?.frontColor === "#f9af59" && invitation?.bottomColor === "#B08E4F");
        const isDefaultOpening = (customParsed.openingStyle === "khmer-royal" || invitation?.openingStyle === "khmer-royal");
        const isDefaultCover = !customParsed.coverImage || customParsed.coverImage.includes("/facebook/all/03-card/cover-card.jpg");
        const isDefaultTitle = !customParsed.title || customParsed.title === "សួនរាជហង្សខ្មែរ" || customParsed.title === "Garden Royal Khmer Wedding" || customParsed.title.includes("W01");
        const isDefaultCouple = !customParsed.groomName && !customParsed.brideName;
        const palace = isPalacePresentation(readCreativeDocument(tpl?.creativeDocument));
        const palaceDefault = palace && customParsed.coverImage === PALACE_OPENING_PHOTO;
        const uploadedCover = palaceDefault ? "" : invitation?.coverUrl || invitation?.media?.coverImage?.fileUrl || "";
        const templateDefaultCover = palace ? PALACE_OPENING_PHOTO : preset.coverImage || DEFAULT_STATE.coverImage;
        const templateDefaultCoverBg = preset.coverBackgroundImage || tpl?.coverBackgroundImage || DEFAULT_STATE.coverBackgroundImage;
        const templateDefaultBackground = floral ? '' : preset.backgroundImage || tpl?.backgroundImage || (String(activeTplId).includes("celestial") ? "/invitations/khmer-celestial/botanical-frame.jpg" : "");
        const uploadedCoverFromDraft = uploadedCover || ((!isDefaultCover && !palaceDefault && customParsed.coverImage) ? customParsed.coverImage : "");

        const tplCode = tpl?.code || tpl?.slug || String(activeTplId);
        const isDecorativeTemplate = ['silk-heritage', 'cover-khmer-golden-wedding'].includes(tplCode);
        const coverImage = isDecorativeTemplate
            ? ((!isDefaultCover && customParsed.coverImage) ? customParsed.coverImage : templateDefaultCover)
            : (uploadedCoverFromDraft || templateDefaultCover);

        const couplePhotoTemplates = ['the-digital-yes-wedding', 'emerald-luxe', 'emerald-canva-luxe-wedding', 'bliss-editorial-wedding', 'withjoy-modern-portal'];
        const couplePhoto = customParsed.couplePhoto || invitation?.couplePhoto || (couplePhotoTemplates.includes(tplCode) && uploadedCover ? uploadedCover : (preset.couplePhoto || ""));

        const cinematicTemplates = ['royal-garden-cinematic', 'khmer-floral-gold'];
        const invitationImage = customParsed.invitationImage || invitation?.invitationImage || (cinematicTemplates.includes(tplCode) && uploadedCover ? uploadedCover : (preset.invitationImage || ""));
        const coverFocalPoint = customParsed.coverFocalPoint || invitation?.coverFocalPoint || "center";

        const coverBackgroundImage = customParsed.coverBackgroundImage
            || invitation?.coverBackgroundImage
            || invitation?.design?.coverBackgroundImage
            || invitation?.content?.coverBackgroundImage
            || (String(activeTplId).includes("celestial") && uploadedCover ? uploadedCover : '')
            || preset.coverBackgroundImage
            || tpl?.coverBackgroundImage
            || templateDefaultCoverBg
            || "";

        const frontColor = (!isDefaultGold && (customParsed.frontColor || invitation?.frontColor)) || tpl?.primaryColor || preset.frontColor || DEFAULT_STATE.frontColor;
        const bottomColor = (!isDefaultGold && (customParsed.bottomColor || invitation?.bottomColor)) || tpl?.secondaryColor || preset.bottomColor || DEFAULT_STATE.bottomColor;
        const backgroundColor = customParsed.backgroundColor || invitation?.backgroundColor || tpl?.backgroundColor || preset.backgroundColor || DEFAULT_STATE.backgroundColor;
        const openingStyle = (!isDefaultOpening && (customParsed.openingStyle || invitation?.openingStyle)) || preset.openingStyle || DEFAULT_STATE.openingStyle;
        const title = canonicalEvent ? (invitation.title || customParsed.title || "") : ((!isDefaultTitle && (invitation?.title || customParsed.title)) ? (invitation?.title || customParsed.title) : (preset.title || DEFAULT_STATE.title));
        const groomName = canonicalEvent ? (invitation.groomName || invitation.hostName || customParsed.groomName || "") : ((!isDefaultCouple && (invitation?.groomName || customParsed.groomName)) ? (invitation?.groomName || customParsed.groomName) : "");
        const brideName = canonicalEvent ? (invitation.brideName || invitation.partnerName || customParsed.brideName || "") : ((!isDefaultCouple && (invitation?.brideName || customParsed.brideName)) ? (invitation?.brideName || customParsed.brideName) : "");
        const venueName = canonicalEvent ? (invitation.venueName || customParsed.venueName || "") : (invitation?.venueName || customParsed.venueName) && (invitation?.venueName !== "The Premier Center Sen Sok" && customParsed.venueName !== "The Premier Center Sen Sok")
            ? (invitation?.venueName || customParsed.venueName)
            : "";
        const contentAddress = customParsed.venueAddress || customParsed.event?.venueAddress || customParsed.venue?.address;
        const venueAddress = canonicalEvent ? (invitation.venueAddress || contentAddress || "") : (invitation?.venueAddress || contentAddress) && (invitation?.venueAddress !== "អគារ A, សែនសុខ, ភ្នំពេញ" && contentAddress !== "អគារ A, សែនសុខ, ភ្នំពេញ")
            ? (invitation?.venueAddress || contentAddress)
            : "";
        const isEmptyDraft = Boolean(
            invitation
            && String(invitation.status || "").toUpperCase() === "DRAFT"
            && !invitation.title
            && !invitation.groomName
            && !invitation.brideName
            && !invitation.eventDate
            && !invitation.storyText
            && !customParsed.title
            && !customParsed.groomName
            && !customParsed.brideName
            && !customParsed.eventDate
        );

        const rawDate = invitation?.eventDate || customParsed.eventDate || DEFAULT_STATE.eventDate;
        const rawTime = invitation?.eventTime ? invitation.eventTime.slice(0, 5) : (customParsed.eventTime || tpl?.receptionTime || DEFAULT_STATE.eventTime);

        return {
            ...DEFAULT_STATE,
            ...customParsed,
            ...(floral ? Object.fromEntries(['subtitle', 'messageTitle', 'thankYouTitle', 'thankYouText', 'apologyTitle', 'apologyText'].map(key => [key, customParsed[key] ?? floralCopy[key] ?? ''])) : {}),
            templateId: activeTplId,
            templateCode: tpl?.code || tpl?.slug || "",
            ...(tpl?.creativeVersionId != null ? {
                creativeVersionId: tpl.creativeVersionId, creativeDocument: tpl.creativeDocument,
                creativePremium: tpl.premium === true, backendTemplateId: tpl.backendId,
            } : {}),
            presetId: preset.presetId || tpl?.presetId || invitation?.presetId || "",
            openingStyle,
            frontColor,
            bottomColor,
            backgroundColor,
            title,
            groomName,
            brideName,
            hostName: groomName,
            partnerName: brideName,
            groomFather: customParsed.groomFather ?? "",
            groomMother: customParsed.groomMother ?? "",
            brideFather: customParsed.brideFather ?? "",
            brideMother: customParsed.brideMother ?? "",
            eventDate: toStandardDate(rawDate),
            eventDateText: customParsed.eventDateText || (floral ? '' : tpl?.dateText) || DEFAULT_STATE.eventDateText,
            eventTime: toStandardTime(rawTime),
            venueName,
            venueAddress,
            googleMapUrl: invitation?.googleMapUrl || invitation?.event?.mapLink || customParsed.googleMapUrl || preset.mapQuery || "",
            sketchMapImage: invitation?.sketchMapImage || customParsed.sketchMapImage || DEFAULT_STATE.sketchMapImage || null,
            coverImage,
            uploadedCoverUrl: uploadedCoverFromDraft,
            templateDefaultCover,
            coverBackgroundImage,
            coverFocalPoint,
            couplePhoto,
            invitationImage,
            templateDefaultCoverBg,
            templateDefaultBackground,
            backgroundImage: customParsed.backgroundImage || invitation?.backgroundImage || (floral && uploadedCover ? uploadedCover : "") || templateDefaultBackground || "",
            messageText: (invitation?.storyText && invitation.storyText !== DEFAULT_INVITATION_TEXT)
                ? invitation.storyText
                : ((customParsed.messageText && customParsed.messageText !== DEFAULT_INVITATION_TEXT)
                    ? customParsed.messageText
                    : (floral ? floralCopy.messageText || '' : preset.messageText || DEFAULT_STATE.messageText)),
            schedule: Array.isArray(customParsed.schedule)
                ? normalizeProgram(customParsed.schedule)
                : (Array.isArray(customParsed.agendaDays) ? legacyProgram(customParsed.agendaDays) : []),
            dressCode: Object.hasOwn(customParsed, 'dressCode') ? customParsed.dressCode : templateCapabilities(tpl || {}).cinematicIntro ? null : preset.dressCode || tpl?.dressCode || {
                name: "ខ្មែរប្រពៃណី / សម័យ",
                description: "សូមជ្រើសរើសសម្លៀកបំពាក់តាមពណ៌ដែលបានកំណត់ ដើម្បីបង្កើនភាពស្រស់ស្អាតនៃពិធី។",
                colors: preset.dressColors?.length ? preset.dressColors : (tpl?.dressColors || []),
            },
            dressColors: Array.isArray(customParsed.dressColors)
                ? customParsed.dressColors
                : (customParsed.dressCode?.colors?.length
                    ? customParsed.dressCode.colors
                    : (preset.dressColors?.length ? preset.dressColors : (tpl?.dressColors || tpl?.dressCode?.colors || []))),
            showDressCode: customParsed.showDressCode ?? invitationSections.dressCode ?? (tpl?.enabledSections?.dressCode !== false),
            showCountdown: customParsed.showCountdown ?? invitationSections.countdown ?? (tpl?.enabledSections?.countdown !== false),
            showSchedule: customParsed.showSchedule ?? invitationSections.schedule ?? true,
            studioSectionVisibility: customParsed.studioSectionVisibility ?? invitationSections,
            studioTemplateLooks: customParsed.studioTemplateLooks ?? {},
            calendarUid: customParsed.calendarUid || generateSecureUuid(),
            languageMode: invitation?.languageMode || customParsed.languageMode || "KH",
            visibility: invitation?.visibility || "PUBLIC",
            accessPassword: "",
            photos: (() => {
                let list = Array.isArray(customParsed.photos)
                    ? [...customParsed.photos]
                    : Array.isArray(customParsed.gallery)
                        ? customParsed.gallery.map((photo, i) => ({ ...(typeof photo === 'object' ? photo : {}), id: photo?.id || `p${i + 1}`, url: typeof photo === 'string' ? photo : photo?.url || photo?.src || photo?.preview || '' }))
                    : (preset.photos && preset.photos.length > 0
                        ? preset.photos
                        : (tpl?.galleryImages && tpl.galleryImages.length > 0
                            ? tpl.galleryImages.map((url, i) => ({ id: `p${i + 1}`, url: typeof url === "string" ? url : (url.src || url.url) }))
                            : (tpl?.slideshowImages && tpl.slideshowImages.length > 0
                                ? tpl.slideshowImages.map((url, i) => ({ id: `p${i + 1}`, url: typeof url === "string" ? url : (url.src || url.url) }))
                                : [...DEFAULT_STATE.photos])));
                while (list.length < 5) {
                    list.push({ id: `p${list.length + 1}`, url: "" });
                }
                return list;
            })(),
            showStory: customParsed.showStory ?? invitationSections.story ?? (tpl?.enabledSections?.story !== false),
            storyChapters: Array.isArray(customParsed.storyChapters)
                ? customParsed.storyChapters
                : (preset.storyChapters?.length
                    ? preset.storyChapters
                    : (tpl?.storyChapters?.length
                        ? tpl.storyChapters
                        : (tpl?.storyText ? [{ id: "story-1", kicker: "រឿងរ៉ាវស្នេហា", title: "ដំណើររបស់យើង", date: tpl.dateText || "", text: tpl.storyText, image: tpl.phoneCoverImage || tpl.mainImage || "" }] : []))),
            showParty: customParsed.showParty ?? invitationSections.party ?? (tpl?.enabledSections?.party !== false),
            party: Array.isArray(customParsed.party)
                ? customParsed.party
                : (invitation?.party && invitation.party.length > 0
                    ? invitation.party
                    : (preset.party?.length ? preset.party : (tpl?.party || []))),
            showFaq: customParsed.showFaq ?? invitationSections.faq ?? (tpl?.enabledSections?.faq !== false),
            faq: Array.isArray(customParsed.faq)
                ? customParsed.faq
                : (preset.faq?.length ? preset.faq : (tpl?.faq || [])),
            ...(isEmptyDraft ? {
                title: "",
                subtitle: "",
                eventDateText: "",
                eventDate: "",
                eventTime: "",
                venueName: "",
                venueAddress: "",
                hostName: "",
                partnerName: "",
                groomName: "",
                brideName: "",
                guestName: "",
                messageTitle: "",
                messageText: "",
                coverImage: "",
                coverBackgroundImage: "",
                backgroundImage: "",
                photos: Array.from({ length: 5 }, (_, index) => ({ id: `p${index + 1}`, url: "" })),
                storyChapters: [],
                party: [],
            } : {}),
        };
    });

    const initialSection = searchParams.get("section") || searchParams.get("tab") || window.location.hash.slice(1) || (location.state?.createdEvent ? 'invitation' : "eventInfo");
    const sectionStoreRef = useRef(null);
    if (!sectionStoreRef.current) sectionStoreRef.current = createSectionStore(initialSection);
    const setSelectedSectionValue = useCallback(next => {
        sectionStoreRef.current.set(next);
    }, []);
    const setSelectedSection = useCallback(key => {
        sectionStoreRef.current.set(key);
    }, []);
    const [shareOpen, setShareOpen] = useState(false);
    const [attemptedPublish, setAttemptedPublish] = useState(false);
    useEffect(() => {
        if (!searchParams.has("mode")) return;
        const query = new URLSearchParams(searchParams);
        query.delete("mode");
        navigate({ pathname: location.pathname, search: query.toString(), hash: location.hash }, { replace: true, state: location.state });
    }, [location.hash, location.pathname, location.state, navigate, searchParams]);
    const [publishReviewOpen, setPublishReviewOpen] = useState(false);
    const [publishError, setPublishError] = useState("");
    const [publishedUrl, setPublishedUrl] = useState(invitation?.status === "PUBLISHED" && invitation?.slug ? new URL(`/i/${encodeURIComponent(invitation.slug)}`, window.location.origin).href : "");
    const fieldId = useId();
    const [compactPreview, setCompactPreview] = useState(() => !window.matchMedia("(min-width: 960px)").matches);
    const editorRoot = useRef(null), lastEditorField = useRef(null), previewReturn = useRef(null);
    const scrollBodyRef = useRef(null);
    const programmaticScrollUntil = useRef(0);
    const editFollowTimer = useRef(null);
    const followSeq = useRef(0);
    const followStoreRef = useRef(null);
    if (!followStoreRef.current) followStoreRef.current = createSectionStore(null);
    const reducedMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const mediaGeneration = useRef(0);
    useEffect(() => {
        const media = window.matchMedia("(min-width: 960px)");
        const change = event => setCompactPreview(!event.matches);
        media.addEventListener("change", change); return () => media.removeEventListener("change", change);
    }, []);

    // Mirrors the module-level catalog counter so the live preview recomputes
    // once the async catalog fetch registers the Admin-created templates.
    const [catalogVersion, setCatalogVersion] = useState(getCatalogVersion());
    const [creativeAccessKey, setCreativeAccessKey] = useState("");
    const { templateId: studioCode, creativeVersionId, creativeDocument, creativePremium, backendTemplateId } = form;
    const authorityEventId = workspace?.eventId || invitation?.backendInvitationId || invitationId;
    const grantKey = `${authorityEventId || "new"}:${backendTemplateId}`;
    useEffect(() => {
        if (!creativePremium || creativeVersionId == null || !backendTemplateId) return;
        let active = true;
        const request = /^[1-9]\d*$/.test(String(authorityEventId || ""))
            ? invitationService.templateAccess(authorityEventId, backendTemplateId)
            : paymentService.templateAccess(backendTemplateId);
        request.then(access => {
            if (active) setCreativeAccessKey(access?.hasAccess ? grantKey : "");
        }).catch(() => { if (active) setCreativeAccessKey(""); });
        return () => { active = false; };
    }, [authorityEventId, backendTemplateId, creativePremium, creativeVersionId, grantKey]);
    const flowConfig = useMemo(() => {
        void catalogVersion;
        const pinned = creativeTemplateFromInvitation({ templateId: studioCode, creativeVersionId, creativeDocument, creativePremium, backendTemplateId });
        return getStudioTemplateProfile(pinned || getTemplateById(studioCode) || { code: String(studioCode) }, {
            eventType: invitation?.eventType,
            language: uiLanguage,
            premiumAllowed: creativeAccessKey === grantKey,
        });
    }, [studioCode, creativeVersionId, creativeDocument, creativePremium, backendTemplateId, catalogVersion,
        invitation?.eventType, uiLanguage, creativeAccessKey, grantKey]);
    const floralTemplate = getTemplateById(form.templateId)?.code === 'khmer-floral-gold';

    const schedulePreviewFollow = useCallback((section, itemId = null, deliberate = false, immediate = false, fieldKey = null) => {
        if (!section) return;
        if (editFollowTimer.current) clearTimeout(editFollowTimer.current);
        const dispatch = () => {
            followSeq.current += 1;
            followStoreRef.current.set({ section, itemId: itemId || null, fieldKey: fieldKey || null, deliberate, seq: followSeq.current });
        };
        if (immediate || deliberate) {
            dispatch();
        } else {
            editFollowTimer.current = setTimeout(dispatch, 240);
        }
    }, []);

    useEffect(() => () => {
        if (editFollowTimer.current) clearTimeout(editFollowTimer.current);
    }, []);

    const scrollToStudioSection = useCallback((section, { deliberate = true, focusControl = false } = {}) => {
        setSelectedSection(section);
        programmaticScrollUntil.current = Date.now() + (reducedMotion ? 120 : 800);
        requestAnimationFrame(() => {
            const scope = editorRoot.current?.querySelector(`[data-studio-section="${CSS.escape(section)}"]`);
            if (scope) {
                scope.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
                if (focusControl) {
                    const control = scope.querySelector('input:not([type=hidden]):not([type=checkbox]), textarea, select, button');
                    if (control) {
                        window.focus();
                        requestAnimationFrame(() => { if (control.isConnected) control.focus({ preventScroll: true }); });
                    }
                }
            }
        });
        schedulePreviewFollow(section, null, deliberate, true);
    }, [reducedMotion, schedulePreviewFollow, setSelectedSection]);

    // Continuous-scroll IntersectionObserver + scroll fallback scrollspy
    useEffect(() => {
        const container = scrollBodyRef.current;
        if (!container) return undefined;
        const nodes = [...container.querySelectorAll("[data-studio-section]")];
        if (!nodes.length) return undefined;
        const navigation = editorRoot.current?.querySelector('.studio-sections');

        let scrollDebounce = null;
        const pickVisibleSection = () => {
            if (Date.now() < programmaticScrollUntil.current) return;
            const cRect = container.getBoundingClientRect();
            const navRect = navigation?.getBoundingClientRect();
            const overlapsEditor = navRect && navRect.right > cRect.left && navRect.left < cRect.right;
            const viewTop = Math.max(0, cRect.top, overlapsEditor ? navRect.bottom : 0);
            const viewBottom = Math.min(window.innerHeight, cRect.bottom);
            if (viewBottom <= viewTop) return;
            const probeY = viewTop + Math.min(180, (viewBottom - viewTop) * 0.25);
            let bestKey = nodes[0]?.dataset.studioSection;
            let bestDist = Infinity;
            for (const node of nodes) {
                const rect = node.getBoundingClientRect();
                if (rect.height === 0 && rect.width === 0) continue;
                const dist = rect.top <= probeY && rect.bottom >= probeY
                    ? 0
                    : Math.min(Math.abs(rect.top - probeY), Math.abs(rect.bottom - probeY));
                if (dist < bestDist) {
                    bestDist = dist;
                    bestKey = node.dataset.studioSection;
                }
            }
            if (bestKey) {
                setSelectedSectionValue((prev) => (prev === bestKey ? prev : bestKey));
            }
        };

        let observer;
        if (typeof IntersectionObserver === "function") {
            observer = new IntersectionObserver(
                () => pickVisibleSection(),
                { root: compactPreview ? null : container, threshold: [0, 0.2, 0.5] }
            );
            nodes.forEach((node) => observer.observe(node));
        }

        const handleScroll = () => {
            if (Date.now() < programmaticScrollUntil.current) return;
            if (scrollDebounce) clearTimeout(scrollDebounce);
            scrollDebounce = setTimeout(pickVisibleSection, 50);
        };
        container.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            if (scrollDebounce) clearTimeout(scrollDebounce);
            observer?.disconnect();
            container.removeEventListener("scroll", handleScroll);
            window.removeEventListener("scroll", handleScroll);
        };
    }, [flowConfig.sectionOrder, compactPreview, setSelectedSectionValue]);

    const handleEditorActivity = useCallback((event, immediate = false) => {
        const targetEl = event.target;
        if (!(targetEl instanceof Element)) return;
        const sectionEl = targetEl.closest("[data-studio-section]");
        if (!sectionEl) return;
        const sectionKey = sectionEl.dataset.studioSection;
        const itemEl = targetEl.closest("[data-studio-item-id]");
        const itemId = itemEl?.dataset.studioItemId || null;
        const fieldEl = targetEl.closest("[data-studio-field]");
        const fieldKey = fieldEl?.dataset.studioField || targetEl.getAttribute("name") || null;
        schedulePreviewFollow(sectionKey, itemId, false, immediate, fieldKey);
    }, [schedulePreviewFollow]);

    const downloadRecoveryDraft = useCallback(() => {
        const payload = recoveryDownloadValue(form);
        const blob = new Blob([payload], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `koupreng-recovery-${invitation?.slug || invitationId || "draft"}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }, [form, invitation?.slug, invitationId]);

    const editPreviewSection = useCallback((section) => {
        if (!flowConfig.sectionOrder.includes(section) && section !== "ticketsQr") return;
        scrollToStudioSection(section, { deliberate: true, focusControl: true });
    }, [flowConfig.sectionOrder, scrollToStudioSection]);
    const handleSectionSelect = useCallback((section) => {
        lastEditorField.current = null;
        scrollToStudioSection(section, { deliberate: true });
    }, [scrollToStudioSection]);
    const [catalogTemplates, setCatalogTemplates] = useState([]);
    const [catalogStatus, setCatalogStatus] = useState("loading");
    const [catalogRetry, setCatalogRetry] = useState(0);
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
    useEffect(() => {
        let active = true;
        setCatalogStatus("loading");
        templateCatalogService.list({ force: isTemplateModalOpen || catalogRetry > 0 })
            .then((items) => {
                if (!active) return;
                registerDynamicTemplates(items);
                setCatalogTemplates(getAllTemplates());
                setCatalogVersion(getCatalogVersion());
                setCatalogStatus("ready");
            }).catch(() => {
                if (!active) return;
                setCatalogTemplates([]);
                setCatalogStatus("error");
            });
        return () => { active = false; };
    }, [isTemplateModalOpen, catalogRetry]);

    const canEdit = workspace ? workspace.can?.("MANAGE_INVITATION") === true : true;
    const authority = useStudioAuthority(canEdit);
    const editAccess = useRef(canEdit);
    useEffect(() => { editAccess.current = canEdit; }, [canEdit]);
    const brandingAccess = useFeatureAccess({ feature: 'CUSTOM_BRANDING', permission: 'MANAGE_INVITATION' });
    const [workspaceGrid, workspaceSplit] = useStudioSplit(`${compactPreview}`);
    const [validationIssues, setValidationIssues] = useState([]);
    const [wordingPreset, setWordingPreset] = useState("formal");
    const [wordingError, setWordingError] = useState("");
    const [qrValidation, setQrValidation] = useState({});
    const [activeLangTab, setActiveLangTab] = useState(() => form.languageMode === "EN" ? "EN" : "KH");
    const authoredForm = useMemo(() => projectLocale(form, activeLangTab === "EN" ? "en" : "km"), [form, activeLangTab]);
    const englishReadiness = translationReadiness({ ...form, translationCapabilities: flowConfig.features, eventType: invitation?.eventType || "WEDDING" });
    const [isSaving, setIsSaving] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [isUnpublishing, setIsUnpublishing] = useState(false);
    const [published, setPublished] = useState(invitation?.status === "PUBLISHED");
    const [hasSavedPassword, setHasSavedPassword] = useState(() => Boolean(
        invitation?.visibility === "PASSWORD_PROTECTED" &&
        (invitation?.accessPasswordRequired || invitation?.hasAccessPassword || Boolean(invitation?.id))
    ));

    const previewOpenStoreRef = useRef(null);
    if (!previewOpenStoreRef.current) previewOpenStoreRef.current = createSectionStore(false);
    const inlinePreview = !compactPreview;
    const enabledSections = useMemo(() => studioEnabledSections(form, flowConfig), [form, flowConfig]);
    const resolvedPreviewMapUrl = previewMapUrl(form.googleMapUrl, authoredForm.venueName);
    const previewData = useMemo(() => ({
        ...authoredForm,
        enabledSections,
        googleMapUrl: resolvedPreviewMapUrl,
    }), [authoredForm, enabledSections, resolvedPreviewMapUrl]);
    const openPreview = useCallback(() => {
        if (!editorRoot.current || previewOpenStoreRef.current.get()) return;
        performance.mark('koupreng:preview-open');
        previewReturn.current = { field: lastEditorField.current, x: window.scrollX, y: window.scrollY,
            containers: [...editorRoot.current.querySelectorAll(".pe-editor-column,.pe-editor-scroll-body")].map(node => ({ node, top: node.scrollTop })) };
        previewOpenStoreRef.current.set(true);
    }, []);
    const closePreview = useCallback(() => {
        const position = previewReturn.current;
        previewReturn.current = null;
        previewOpenStoreRef.current.set(false);
        requestAnimationFrame(() => {
            if (!position || previewOpenStoreRef.current.get() || !editorRoot.current) return;
            if (position.field?.isConnected) position.field.focus({ preventScroll: true });
            for (const { node, top } of position.containers) if (node.isConnected) node.scrollTo({ top, behavior: 'instant' });
            window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
        });
    }, []);
    const [pendingCoverFile, setPendingCoverFile] = useState(null);
    const [pendingCoverBgFile, setPendingCoverBgFile] = useState(null);
    const [pendingBackgroundFile, setPendingBackgroundFile] = useState(null);
    const [pendingInvitationFile, setPendingInvitationFile] = useState(null);
    const [pendingInvitation2File, setPendingInvitation2File] = useState(null);
    const [locationError, setLocationError] = useState("");
    const [venueAddressError, setVenueAddressError] = useState("");
    const venueAddressInput = useRef(null);
    useEffect(() => {
        const currentActive = resolveStudioSection(sectionStoreRef.current.get(), flowConfig.sectionOrder);
        if (venueAddressError && currentActive === "venue") venueAddressInput.current?.focus();
    }, [venueAddressError, flowConfig.sectionOrder]);
    const [isLocating, setIsLocating] = useState(false);
    const serverRevision = useRef(invitation?.updatedAt || null);
    const savedBackendId = useRef(invitation?.backendInvitationId || (/^[1-9]\d*$/.test(String(invitationId)) ? invitationId : null));
    const [clientRequestId] = useState(() => invitation?.clientRequestId || generateSecureUuid());
    const createAttempt = useRef(invitation?.createAttempt || null);

    const handleChangeTemplate = async (candidate) => {
        const request = authority.begin();
        if (!candidate || !request.isCurrent()) return;
        let template;
        try {
            const fresh = await templateService.getPublicBySlug(candidate.code || candidate.slug);
            if (!request.isCurrent()) return;
            if (!isPublicCatalogTemplate(fresh)) throw new Error("Template is unavailable");
            const nextCatalog = catalogTemplates.map(item => String(item.backendId) === String(fresh.id) ? fresh : item);
            registerDynamicTemplates(nextCatalog);
            template = getTemplateById(fresh.code);
            if (!template || Number(template.backendId) !== Number(fresh.id)) throw new Error("Template identity changed");
        } catch {
            if (!request.isCurrent()) return;
            setCatalogRetry(value => value + 1);
            return { message: uiCopy("គំរូនេះមិនអាចប្រើបានទេ។ សូមព្យាយាមម្ដងទៀតក្រោយពេលបញ្ជីផ្ទុករួច។", "This design is unavailable. Try again after the collection reloads.") };
        }
        if (!resolveTemplateRenderer(template).available) {
            return { message: uiCopy("គំរូនេះមិនអាចបើកបានទេ។ គំរូបច្ចុប្បន្នត្រូវបានរក្សាទុក។", "This design cannot open in Studio. Your current design is still selected.") };
        }
        if (template.supportedEventTypes?.length && !template.supportedEventTypes.includes(invitation?.eventType || "WEDDING")) {
            return { message: uiCopy("គំរូនេះមិនគាំទ្រប្រភេទកម្មវិធីនេះទេ។", "This design does not support your event type.") };
        }
        if (template.supportedLanguages?.length && !template.supportedLanguages.includes(form.languageMode || "KH")) {
            return { message: uiCopy("គំរូនេះមិនគាំទ្រភាសាដែលបានជ្រើសរើសទេ។", "This design does not support the selected language.") };
        }
        if (requiresTemplateAccess(template)) {
            try {
                const access = workspace?.isOwner === false
                    ? await invitationService.templateAccess(workspace.eventId, template.backendId)
                    : await paymentService.templateAccess(resolveNumericTemplateId(template.code || template.id));
                if (!request.isCurrent()) return;
                if (!access?.hasAccess) {
                    void feedback.upgrade({ feature: "PREMIUM_TEMPLATES", template, event: workspace, permission: "MANAGE_INVITATION" });
                    return;
                }
            } catch (error) {
                if (!request.isCurrent()) return;
                if (!feedback.explain(error, { event: workspace, permission: "MANAGE_INVITATION", feature: "PREMIUM_TEMPLATES" })) {
                    return { message: uiCopy("មិនអាចផ្ទៀងផ្ទាត់សិទ្ធិគំរូបានទេ។ សូមសាកម្ដងទៀត។", "Could not verify template access. Try again.") };
                }
                return;
            }
        }
        if (!await feedback.confirm({ title: uiCopy("បញ្ជាក់ការប្តូរគំរូ", "Confirm template change"), message: englishUI
            ? "Change invitation template? Your event details and uploaded images will stay. Template-specific appearance and optional sections may change; unsupported customizations remain saved for recovery."
            : "ប្ដូរគំរូសំបុត្រអញ្ជើញ? ព័ត៌មានកម្មវិធី និងរូបភាពផ្ទាល់ខ្លួនត្រូវបានរក្សា។ រចនាបថ និងផ្នែកពិសេសមួយចំនួនអាចផ្លាស់ប្ដូរ។"})) return;
        if (!request.isCurrent() || !editAccess.current) { return; }
        const preset = getTemplatePreset(template) || {};
        setForm(previous => switchStudioTemplate(previous, template, preset));
        setCatalogVersion(getCatalogVersion());

        // The studio writer persists the full template selection with the other changes.
        setIsTemplateModalOpen(false);
    };

    // File input refs
    const coverInputRef = useRef(null);
    const coverBgInputRef = useRef(null);
    const bgFrameInputRef = useRef(null);
    const bgInputRef = useRef(null);
    const sketchInputRef = useRef(null);
    const qrDollarInputRef = useRef(null);
    const qrRielInputRef = useRef(null);

    const update = (field, value) => {
        if (!canEdit) return;
        if (field === 'brandMarkUrl' && value && value !== form.brandMarkUrl && !brandingAccess.allowed) {
            brandingAccess.explain(); return;
        }
        setValidationIssues(current => current.some(issue => issue.field === field) ? current.filter(issue => issue.field !== field) : current);
        if (field === "venueAddress" && String(value).trim()) setVenueAddressError("");
        setForm(prev => editLocalizedField(prev, activeLangTab === "EN" ? "en" : "km", field, value));
    };
    const moveItem = (field, index, direction) => {
        const items = [...(form[field] || [])];
        const target = index + direction;
        if (target < 0 || target >= items.length) return;
        [items[index], items[target]] = [items[target], items[index]];
        update(field, items);
    };

    const handleFileUpload = async (e, callback) => {
        const generation = mediaGeneration.current;
        const request = authority.begin();
        const current = () => generation === mediaGeneration.current && request.isCurrent();
        let file = e.target.files?.[0];
        if (!file) return;
        let invalid = false;
        try { file = await normalizeStudioImage(file); } catch { invalid = true; }
        if (!current()) return;
        if (invalid || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
            toast(uiCopy("សូមជ្រើសរូប JPEG, PNG ឬ WebP ក្រោម 5 MB។", "Choose JPEG, PNG or WebP images under 5 MB."), "warning");
            return;
        }

        if (file.type?.startsWith("image/")) {
            const reader = new FileReader();
            reader.onload = (event) => {
                if (!current()) return;
                const img = new Image();
                img.onload = () => {
                    if (!current()) return;
                    const maxDim = 1200;
                    let { width, height } = img;
                    if (width > maxDim || height > maxDim) {
                        if (width > height) {
                            height = Math.round((height * maxDim) / width);
                            width = maxDim;
                        } else {
                            width = Math.round((width * maxDim) / height);
                            height = maxDim;
                        }
                    }
                    const canvas = document.createElement("canvas");
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0, width, height);
                    const isPng = file.type === "image/png";
                    const format = isPng ? "image/png" : "image/jpeg";
                    const quality = isPng ? undefined : 0.88;
                    const compressedDataUrl = canvas.toDataURL(format, quality);
                    callback(compressedDataUrl, file);
                };
                img.onerror = () => { if (current()) callback(event.target.result, file); };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        } else {
            const reader = new FileReader();
            reader.onload = (event) => {
                callback(event.target.result, file);
            };
            reader.readAsDataURL(file);
        }
        e.target.value = "";
    };

    const updatePhoto = (index, url) => {
        const nextPhotos = [...(form.photos || [])];
        if (!nextPhotos[index]) {
            nextPhotos[index] = { id: `p${index + 1}`, url: "" };
        }
        nextPhotos[index] = { ...nextPhotos[index], url };
        update("photos", nextPhotos);
    };

    const addPhotoSlot = () => {
        const current = form.photos || [];
        if (current.length >= 10) {
            toast(uiCopy("អាចបន្ថែមបានអតិបរមាត្រឹម 10 រូបប៉ុណ្ណោះ", "You can add up to 10 photos."), 'warning');
            return;
        }
        const nextPhotos = [
            ...current,
            { id: `p${current.length + 1}`, url: "" },
        ];
        update("photos", nextPhotos);
    };

    const removePhotoSlot = (index) => {
        const current = form.photos || [];
        if (current.length <= 5) {
            updatePhoto(index, "");
            return;
        }
        const nextPhotos = current.filter((_, i) => i !== index);
        update("photos", nextPhotos);
    };

    const handleBatchGalleryUpload = async (e) => {
        const generation = mediaGeneration.current;
        const request = authority.begin();
        let files = Array.from(e.target.files || []);
        if (!files.length) return;
        let invalid = false;
        try { files = await Promise.all(files.map(normalizeStudioImage)); } catch { invalid = true; }
        if (generation !== mediaGeneration.current || !request.isCurrent()) return;
        if (invalid || files.some(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
            toast(uiCopy("សូមជ្រើសរូប JPEG, PNG ឬ WebP ក្រោម 5 MB។", "Choose JPEG, PNG or WebP images under 5 MB."), "warning"); return;
        }

        const selectedFiles = files.slice(0, 10);
        const readers = selectedFiles.map((file) => {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (event) => resolve(event.target.result);
                reader.readAsDataURL(file);
            });
        });

        Promise.all(readers).then((dataUrls) => {
            if (generation !== mediaGeneration.current || !request.isCurrent()) return;
            const current = form.photos || [];
            let nextPhotos = dataUrls.map((url, i) => ({
                id: current[i]?.id || `p${i + 1}`,
                url,
            }));
            while (nextPhotos.length < 5) {
                nextPhotos.push({ id: `p${nextPhotos.length + 1}`, url: "" });
            }
            update("photos", nextPhotos);
            feedback.info(uiCopy(`រូប ${dataUrls.length} ត្រៀមរួច។ ចុចរក្សាទុក ដើម្បីបញ្ចូលទៅម៉ាស៊ីនមេ។`, `${dataUrls.length} photos ready. Save to upload them to the server.`));
        });
        e.target.value = "";
    };

    // Story Chapters modifiers (No limit)
    const handleStoryChange = (index, key, value) => {
        const nextStories = [...(form.storyChapters || [])];
        nextStories[index] = { ...nextStories[index], [key]: value };
        update("storyChapters", nextStories);
    };

    const handleStoryImageUpload = (index, e) => {
        handleFileUpload(e, (url) => {
            handleStoryChange(index, "image", url);
        });
    };

    const addStoryItem = () => {
        update("showStory", true);
        const nextStories = [
            ...(form.storyChapters || []),
            {
                id: String(Date.now()),
                image: "",
                kicker: "រឿងរ៉ាវស្នេហា",
                title: "ដំណើររបស់យើង",
                date: form.eventDateText || "",
                text: "",
            },
        ];
        update("storyChapters", nextStories);
    };

    const removeStoryItem = (index) => {
        const nextStories = (form.storyChapters || []).filter((_, i) => i !== index);
        update("storyChapters", nextStories);
    };

    // Dress Code modifiers
    const handleDressCodeFieldChange = (key, value) => {
        const nextDressCode = { ...(authoredForm.dressCode || {}), [key]: value };
        update("dressCode", nextDressCode);
    };

    const handleDressColorChange = (index, key, value) => {
        const nextColors = [...(form.dressColors || [])];
        const currentItem = nextColors[index];
        const normalized = typeof currentItem === "string" ? { hex: currentItem, name: "" } : { ...(currentItem || {}) };
        nextColors[index] = { ...normalized, [key]: value };
        update("dressColors", nextColors);
        update("dressCode", { ...(form.dressCode || {}), colors: nextColors });
    };

    const addDressColor = () => {
        const nextColors = [
            ...(form.dressColors || []),
            { hex: "#B88A3A", name: "មាស" },
        ];
        update("dressColors", nextColors);
        update("dressCode", { ...(form.dressCode || {}), colors: nextColors });
    };

    const removeDressColor = (index) => {
        const nextColors = (form.dressColors || []).filter((_, i) => i !== index);
        update("dressColors", nextColors);
        update("dressCode", { ...(form.dressCode || {}), colors: nextColors });
    };

    // Wedding Party modifiers
    const handlePartyChange = (index, key, value) => {
        const nextParty = [...(form.party || [])];
        nextParty[index] = { ...nextParty[index], [key]: value };
        update("party", nextParty);
    };

    const handlePartyImageUpload = (index, e) => {
        handleFileUpload(e, (url) => {
            handlePartyChange(index, "image", url);
        });
    };

    const addPartyMember = () => {
        const nextParty = [
            ...(form.party || []),
            {
                id: String(Date.now()),
                role: "កូនកំលោះកិត្តិយស",
                roleEn: "Best Man",
                name: "ឈ្មោះសមាជិក",
                image: "",
            },
        ];
        update("party", nextParty);
    };

    const removePartyMember = (index) => {
        const nextParty = (form.party || []).filter((_, i) => i !== index);
        update("party", nextParty);
    };

    // FAQ modifiers
    const handleFaqChange = (index, key, value) => {
        const nextFaq = [...(form.faq || [])];
        nextFaq[index] = { ...nextFaq[index], [key]: value };
        update("faq", nextFaq);
    };

    const addFaqItem = () => {
        const nextFaq = [
            ...(form.faq || []),
            {
                id: `faq-${Date.now()}`,
                q: "សំណួរថ្មី?",
                a: "ចម្លើយសម្រាប់ភ្ញៀវ...",
            },
        ];
        update("faq", nextFaq);
    };

    const removeFaqItem = (index) => {
        const nextFaq = (form.faq || []).filter((_, i) => i !== index);
        update("faq", nextFaq);
    };

    const handleGenerateMapLink = () => {
        const query = (form.googleMapUrl || form.venueName || "").trim();
        if (!query) {
            toast(t("enterVenueFirst") || "សូមបញ្ចូលឈ្មោះទីតាំងជាមុនសិន!");
            return;
        }
        const generatedUrl = /^https?:\/\//i.test(query)
            ? query
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
        update("googleMapUrl", generatedUrl);
        setLocationError("");
        toast(t("mapLinkGenerated") || "បានបង្កើតតំណ Google Maps រួចរាល់");
    };

    const handleGetCurrentLocation = () => {
        if (!navigator.geolocation) {
            setLocationError(uiCopy("ឧបករណ៍នេះមិនគាំទ្រការកំណត់ទីតាំងទេ។ សូមបិទភ្ជាប់តំណផែនទី។", "This device does not support geolocation. Paste a Google Maps link."));
            return;
        }
        setIsLocating(true);
        setLocationError("");
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                update("googleMapUrl", `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`);
                setIsLocating(false);
                toast(uiCopy("បានយកទីតាំងបច្ចុប្បន្នរួចរាល់!", "Current location found."));
            },
            (error) => {
                setIsLocating(false);
                setLocationError(error.code === error.PERMISSION_DENIED
                    ? uiCopy("សូមអនុញ្ញាតការកំណត់ទីតាំងក្នុងកម្មវិធីរុករក ដើម្បីប្រើមុខងារនេះ។", "Allow location access in your browser to use this feature.")
                    : uiCopy("មិនអាចយកទីតាំងបានទេ។ សូមពិនិត្យការកំណត់ទីតាំង ឬបិទភ្ជាប់តំណផែនទី។", "Could not find your location. Check location services or paste a Google Maps link."));
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
        );
    };

    const handleSearchMap = () => {
        const query = (form.googleMapUrl || form.venueName || "").trim();
        const searchUrl = query
            ? (/^https?:\/\//i.test(query)
                ? query
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`)
            : "https://www.google.com/maps";
        window.open(searchUrl, "_blank", "noopener,noreferrer");
    };
    // Save action
    const focusValidationIssue = issue => {
        scrollToStudioSection(issue.section, { deliberate: true });
        requestAnimationFrame(() => {
            const section = editorRoot.current?.querySelector(`[data-studio-section="${issue.section}"]`);
            const control = [...(section?.querySelectorAll('[name]') || [])].find(node => node.name === issue.field) || section?.querySelector('input,select,textarea');
            control?.scrollIntoView({ block: 'center' }); control?.focus({ preventScroll: true });
        });
    };
    const handleSave = async ({ redirectToPreview = false, stayInStudio = false, quiet = false, deliberate = false } = {}) => {
        const request = authority.begin();
        const stopped = () => ({ synced: false, status: 403, error: uiCopy('សិទ្ធិ ឬវគ្គចូលប្រើបានផ្លាស់ប្ដូរ។ បើកកម្មវិធីម្ដងទៀត។', 'Access or session changed. Reopen the event before saving.') });
        if (!request.isCurrent()) return stopped();
        const requestOptions = { suppressAuthRedirect: true, signal: request.signal };
        const event = resolveEvent(form);
        const end = form.eventEndTime ? wallTimeToInstant(form.eventEndDate || event.date, form.eventEndTime, event.timezone) : null;
        if (!validTimezone(event.timezone) || (event.validDate && event.time && event.instant === null) || (form.eventEndTime && (end === null || event.instant === null || end <= event.instant))) {
            const field = !validTimezone(event.timezone) ? 'eventTimezone' : event.validDate && event.time && event.instant === null ? 'eventTime' : 'eventEndTime';
            const issue = { field, section: field === 'eventEndTime' ? 'countdown' : 'eventInfo', message: uiCopy('សូមពិនិត្យតំបន់ម៉ោង និងម៉ោងបញ្ចប់កម្មវិធី។', 'Check the event timezone and end time before saving.') };
            if (!quiet || deliberate) setValidationIssues([issue]);
            return stayInStudio ? { synced: false, status: 400, error: issue.message } : null;
        }
        if (!redirectToPreview && /^https?:\/\//i.test(form.googleMapUrl || "") && !isGoogleMapsUrl(form.googleMapUrl)) {
            setLocationError(uiCopy("សូមបញ្ចូលតំណ Google Maps ត្រឹមត្រូវ។", "Enter a valid Google Maps link."));
            if (!quiet || deliberate) setValidationIssues([{ field: 'googleMapUrl', section: 'venue', message: englishUI ? 'Enter a valid Google Maps link.' : 'សូមបញ្ចូលតំណ Google Maps ត្រឹមត្រូវ។' }]);
            if (!quiet || deliberate) setSelectedSection("venue");
            return stayInStudio ? { synced: false, status: 400, error: uiCopy('សូមបញ្ចូលតំណ Google Maps ត្រឹមត្រូវ។', 'Enter a valid Google Maps link.') } : null;
        }

        const activeTpl = getTemplateById(form.templateId);
        const activePreset = getTemplatePreset(activeTpl) || {};
        const finalGroom = String(form.groomName || "").trim();
        const finalBride = String(form.brideName || "").trim();
        const finalDate = String(form.eventDate || "").trim();
        const finalTitle = String(form.title || "").trim() || activePreset.title || activeTpl?.name || "សិរីមង្គលអាពាហ៍ពិពាហ៍";
        const finalTime = String(form.eventTime || "").trim();
        const finalVenueName = String(form.venueName || "").trim();
        const finalVenueAddress = String(form.venueAddress || "").trim();

        if (finalTitle && !form.title) {
            setForm((prev) => ({
                ...prev,
                title: finalTitle,
            }));
        }

        setIsSaving(true);
        try {
            let savedPhotos = form.photos || [];
            const designPayload = preserveStudioJson(safeJson(invitation?.designJson), {
                ...safeJson(invitation?.designJson),
                studioStyle: form.studioStyle,
                fontKhmer: form.fontKhmer,
                fontLatin: form.fontLatin,
                elementFonts: form.elementFonts,
                backgroundColor: form.backgroundColor,
                sectionOrder: form.sectionOrder,
                monogramText: form.monogramText || '',
                templateId: form.templateId,
                presetId: form.presetId || "",
                theme: form.theme || "",
                fontFamily: form.fontFamily || "",
                layoutStyles: form.layoutStyles || {},
                studioTemplateLooks: form.studioTemplateLooks,
                studioSectionVisibility: form.studioSectionVisibility,
                openingStyle: form.openingStyle || activePreset.openingStyle || "khmer-royal",
                frontColor: form.frontColor || activePreset.frontColor || "#f9af59",
                bottomColor: form.bottomColor || activePreset.bottomColor || "#B08E4F",
                coverImage: form.uploadedCoverUrl || form.coverImage || null,
                coverBackgroundImage: form.coverBackgroundImage || null,
                invitationImage: form.uploadedInvitationUrl || form.invitationImage || null,
                invitationImage2: form.invitationImage2 || null,
                backgroundImage: form.backgroundImage,
                sketchMapImage: form.sketchMapImage,
                photos: form.photos,
                groomFather: form.groomFather || "",
                groomMother: form.groomMother || "",
                brideFather: form.brideFather || "",
                brideMother: form.brideMother || "",
                showCountdown: form.showCountdown !== false,
                showSchedule: form.showSchedule !== false,
                showStory: form.showStory !== false,
                storyChapters: form.storyChapters || [],
                showDressCode: form.showDressCode !== false,
                dressCode: form.dressCode || (form.dressColors?.length ? { colors: form.dressColors } : null),
                dressColors: form.dressColors || [],
                showParty: form.showParty !== false,
                party: form.party || [],
                showFaq: form.showFaq !== false,
                faq: form.faq || [],
                khqrDollar: form.khqrDollar,
                khqrRiel: form.khqrRiel,
                musicTrackId: form.musicTrackId,
                musicUrl: form.musicUrl,
                showBrandMark: form.showBrandMark !== false,
                brandMarkUrl: form.brandMarkUrl || "",
            });

            const contentPayload = preserveStudioJson(safeJson(invitation?.contentJson), {
                ...safeJson(invitation?.contentJson),
                ...(form.creativeVersionId != null || invitation?.creativeVersionId != null ? { creativeOverrides: form.creativeOverrides ?? null } : {}),
                ...invitationFeatureFields(form),
                ...(form.localizedContentV1 ? { localizedContentV1: localeContent(form) } : {}),
                ...eventPresentationFields(form),
                ...(form.preWeddingVideo ? { preWeddingVideo: form.preWeddingVideo } : {}),
                musicTrackId: form.musicTrackId,
                musicUrl: form.musicUrl,
                eventDate: finalDate,
                eventTime: finalTime,
                monogramText: form.monogramText || '',
                sketchMapImage: form.sketchMapImage || null,
                studioStyle: form.studioStyle,
                fontKhmer: form.fontKhmer,
                fontLatin: form.fontLatin,
                elementFonts: form.elementFonts,
                backgroundColor: form.backgroundColor,
                sectionOrder: form.sectionOrder,
                templateId: form.templateId,
                presetId: form.presetId || "",
                theme: form.theme || "",
                fontFamily: form.fontFamily || "",
                layoutStyles: form.layoutStyles || {},
                title: finalTitle,
                subtitle: form.subtitle || (floralTemplate ? '' : "សូមគោរពអញ្ជើញ"),
                coverImage: form.uploadedCoverUrl || form.coverImage || null,
                coverBackgroundImage: form.coverBackgroundImage || null,
                backgroundImage: form.backgroundImage || null,
                invitationImage: form.uploadedInvitationUrl || form.invitationImage || null,
                invitationImage2: form.invitationImage2 || null,
                hideCoupleNameOnCover: form.hideCoupleNameOnCover,
                showBrandMark: form.showBrandMark !== false,
                brandMarkUrl: form.brandMarkUrl || "",
                eventDateText: form.eventDateText || finalDate,
                guestName: form.guestName,
                groomName: finalGroom,
                brideName: finalBride,
                groomFather: form.groomFather || "",
                groomMother: form.groomMother || "",
                brideFather: form.brideFather || "",
                brideMother: form.brideMother || "",
                venueName: finalVenueName,
                venueAddress: finalVenueAddress,
                messageTitle: form.messageTitle,
                messageText: form.messageText,
                schedule: form.schedule,
                programDays: form.programDays || [],
                showCountdown: form.showCountdown !== false,
                showStory: form.showStory !== false,
                storyChapters: form.storyChapters || [],
                showDressCode: form.showDressCode !== false,
                dressCode: form.dressCode || (form.dressColors?.length ? { colors: form.dressColors } : null),
                dressColors: form.dressColors || [],
                showParty: form.showParty !== false,
                party: form.party || [],
                showFaq: form.showFaq !== false,
                faq: form.faq || [],
                gallery: studioGallery(savedPhotos, safeJson(invitation?.contentJson).gallery),
                khqrDollar: form.khqrDollar,
                khqrRiel: form.khqrRiel,
                thankYouTitle: form.thankYouTitle,
                thankYouText: form.thankYouText,
                apologyTitle: form.apologyTitle,
                apologyText: form.apologyText,
            });

            const submittedPassword = (form.visibility || "PUBLIC") === "PASSWORD_PROTECTED"
                ? String(form.accessPassword || "").trim()
                : "";
            const payload = {
                expectedUpdatedAt: serverRevision.current,
                title: finalTitle,
                eventType: invitation?.eventType || "WEDDING",
                eventDate: finalDate || null,
                eventTime: finalTime || null,
                venueName: finalVenueName || "",
                venueAddress: finalVenueAddress || "",
                googleMapUrl: form.googleMapUrl || "",
                hostName: finalGroom || "",
                partnerName: finalBride || "",
                groomName: finalGroom || "",
                brideName: finalBride || "",
                storyText: form.messageText || "",
                languageMode: form.languageMode || "KH",
                visibility: form.visibility || "PUBLIC",
                ...(submittedPassword ? { accessPassword: submittedPassword } : {}),
                rsvpDeadline: invitation?.rsvpDeadline || null,
                templateId: form.creativeVersionId != null ? Number(form.backendTemplateId) : resolveNumericTemplateId(form.templateId),
                designJson: JSON.stringify(stripInlineMedia(designPayload)),
                contentJson: JSON.stringify(stripInlineMedia(contentPayload)),
                enabledSections: JSON.stringify(studioEnabledSections(form, flowConfig)),
                customColors: JSON.stringify({ front: form.frontColor || activePreset.frontColor, bottom: form.bottomColor || activePreset.bottomColor }),
            };

            let saved;
            let apiSyncFailed = false;
            let apiSyncError = "";
            let apiFailure;
            let apiSyncStatus;
            const effectiveBackendId = savedBackendId.current;
            try {
                if (!payload.templateId) throw new Error(uiCopy("គំរូដែលបានជ្រើសមិនមានក្នុងបណ្ណាល័យទេ។ សូមជ្រើសគំរូដែលអាចប្រើបាន មុនពេលរក្សាទុកលើម៉ាស៊ីនមេ។", "The selected template is unavailable in the catalog. Choose an available template before saving online."));
                if (effectiveBackendId) {
                    saved = await invitationService.update(effectiveBackendId, payload, requestOptions);
                } else {
                    // An ambiguous create retry repeats the first immutable request.
                    createAttempt.current ||= { ...payload, clientRequestId };
                    saved = await invitationService.create(createAttempt.current, requestOptions);
                    if (!request.isCurrent()) return stopped();
                    if (saved?.id) savedBackendId.current = saved.id;
                    if (saved?.updatedAt) serverRevision.current = saved.updatedAt;
                    const { clientRequestId: attemptId, ...firstPayload } = createAttempt.current;
                    if (attemptId && saved?.id && JSON.stringify(firstPayload) !== JSON.stringify(payload)) {
                        saved = await invitationService.update(saved.id, { ...payload, expectedUpdatedAt: serverRevision.current }, requestOptions);
                    }
                }
                if (!request.isCurrent()) return stopped();
                if (saved?.id) savedBackendId.current = saved.id;
                if (saved?.updatedAt) serverRevision.current = saved.updatedAt;
                const nextSavedVisibility = saved?.visibility || form.visibility || "PUBLIC";
                if (nextSavedVisibility === "PASSWORD_PROTECTED" && submittedPassword) {
                    setHasSavedPassword(true);
                } else if (nextSavedVisibility !== "PASSWORD_PROTECTED") {
                    setHasSavedPassword(false);
                }
                if (submittedPassword) {
                    setForm(previous =>
                        String(previous.accessPassword || "").trim() === submittedPassword
                            ? { ...previous, accessPassword: "" }
                            : previous
                    );
                }
                if (saved?.slug && published) {
                    setPublishedUrl(new URL(`/i/${encodeURIComponent(saved.slug)}`, window.location.origin).href);
                }
            } catch (apiErr) {
                if (!request.isCurrent()) return stopped();
                apiFailure = apiErr;
                if (!quiet || deliberate) feedback.explain(apiErr, { event: workspace, permission: "MANAGE_INVITATION" });
                apiSyncFailed = true;
                apiSyncError = apiErr?.message || "The server could not save these changes. Retry saving.";
                apiSyncStatus = apiErr?.status || apiErr?.response?.status;
                if ([401, 409].includes(apiSyncStatus)) return { synced: false, status: apiSyncStatus, error: apiSyncError, failure: apiErr };
            }

            let savedCoverUrl = form.uploadedCoverUrl || "";
            let savedInvitationUrl = form.uploadedInvitationUrl || "";
            let savedInvitationUrl2 = "";
            let savedSketchMapUrl = form.sketchMapImage || '';
            let mediaSyncError = "";
            const backendId = saved?.id || (isEdit && !isNaN(Number(invitationId)) ? invitationId : (invitation?.backendInvitationId || null));
            const coverFile = pendingCoverFile || dataUrlToFile(form.coverImage, "cover.jpg");
            if (coverFile && backendId && !apiSyncFailed) {
                try {
                    const uploaded = await mediaService.uploadCover(backendId, coverFile, undefined, requestOptions);
                    if (!request.isCurrent()) return stopped();
                    savedCoverUrl = uploaded?.fileUrl || uploaded?.data?.fileUrl || savedCoverUrl;
                    setPendingCoverFile(current => current === pendingCoverFile ? null : current);
                    setForm(previous => acknowledgeStudioMedia(previous, form, "coverImage", savedCoverUrl));
                } catch (uploadError) {
                    if (!request.isCurrent()) return stopped();
                    mediaSyncError = uploadError?.message || "Cover image upload failed";
                }
            }
            if (backendId && !apiSyncFailed) {
                const photoUploads = savedPhotos
                    .map((photo, index) => ({ index, file: dataUrlToFile(photo?.url, `gallery-${index + 1}.jpg`) }))
                    .filter((item) => item.file);
                const invitationImageUpload = pendingInvitationFile || dataUrlToFile(form.invitationImage, "invitation.jpg");
                const invitationImage2Upload = pendingInvitation2File || dataUrlToFile(form.invitationImage2, "invitation-2.jpg");
                const sketchMapUpload = dataUrlToFile(form.sketchMapImage, 'venue-map.jpg');
                const galleryUploads = [
                    ...photoUploads.map((item) => ({ ...item, purpose: "photo" })),
                    ...(invitationImageUpload ? [{ file: invitationImageUpload, purpose: "invitation" }] : []),
                    ...(invitationImage2Upload ? [{ file: invitationImage2Upload, purpose: "invitation2" }] : []),
                    ...(sketchMapUpload ? [{ file: sketchMapUpload, purpose: 'map' }] : []),
                ];
                if (galleryUploads.length) {
                    try {
                      // Portraits and venue diagrams share this endpoint with gallery photos.
                      // Keep mixed saves within the server's five-file request limit.
                      for (let offset = 0; offset < galleryUploads.length; offset += 5) {
                        const batch = galleryUploads.slice(offset, offset + 5);
                        const uploadedGallery = await mediaService.uploadGallery(backendId, batch.map((item) => item.file), undefined, undefined, requestOptions);
                        if (!request.isCurrent()) return stopped();
                        const uploadedItems = Array.isArray(uploadedGallery) ? uploadedGallery : uploadedGallery?.items || uploadedGallery?.data || [];
                        for (const [uploadIndex, upload] of batch.entries()) {
                            const fileUrl = uploadedItems[uploadIndex]?.fileUrl;
                            if (!fileUrl) continue;
                            if (upload.purpose === "photo") {
                                savedPhotos = savedPhotos.map((photo, index) => index === upload.index ? { ...photo, url: fileUrl } : photo);
                            } else if (upload.purpose === "invitation") {
                                savedInvitationUrl = fileUrl;
                                setPendingInvitationFile(current => current === pendingInvitationFile ? null : current);
                    setForm(previous => acknowledgeStudioMedia(previous, form, "invitationImage", fileUrl));
                            } else if (upload.purpose === "invitation2") {
                                savedInvitationUrl2 = fileUrl;
                                setPendingInvitation2File(current => current === pendingInvitation2File ? null : current);
                    setForm(previous => acknowledgeStudioMedia(previous, form, "invitationImage2", fileUrl));
                            } else if (upload.purpose === 'map') {
                                savedSketchMapUrl = fileUrl;
                                setForm(previous => acknowledgeStudioMedia(previous, form, 'sketchMapImage', fileUrl));
                            }
                        }
                      }
                    } catch (uploadError) {
                        if (!request.isCurrent()) return stopped();
                        mediaSyncError ||= uploadError?.message || "Gallery upload failed";
                    }
                }
            }

            let savedCoverBgUrl = form.coverBackgroundImage || "";
            const coverBgFile = pendingCoverBgFile || dataUrlToFile(form.coverBackgroundImage, "cover-bg.jpg");
            if (coverBgFile && backendId && !apiSyncFailed) {
                try {
                    const items = await mediaService.uploadGallery(backendId, [coverBgFile], undefined, undefined, requestOptions);
                    if (!request.isCurrent()) return stopped();
                    const uploadedCoverBg = (Array.isArray(items) ? items : items?.items || items?.data || [])[0];
                    savedCoverBgUrl = uploadedCoverBg?.fileUrl || uploadedCoverBg?.data?.fileUrl || form.coverBackgroundImage;
                    setPendingCoverBgFile(current => current === pendingCoverBgFile ? null : current);
                    setForm(previous => acknowledgeStudioMedia(previous, form, "coverBackgroundImage", savedCoverBgUrl));
                } catch (uploadError) {
                    if (!request.isCurrent()) return stopped();
                    mediaSyncError ||= uploadError?.message || "Cover background upload failed";
                }
            }

            let savedBgUrl = form.backgroundImage || "";
            const bgFile = pendingBackgroundFile || dataUrlToFile(form.backgroundImage, "background.jpg");
            if (bgFile && backendId && !apiSyncFailed) {
                try {
                    const items = await mediaService.uploadGallery(backendId, [bgFile], undefined, undefined, requestOptions);
                    if (!request.isCurrent()) return stopped();
                    const uploadedBg = (Array.isArray(items) ? items : items?.items || items?.data || [])[0];
                    savedBgUrl = uploadedBg?.fileUrl || uploadedBg?.data?.fileUrl || form.backgroundImage;
                    setPendingBackgroundFile(current => current === pendingBackgroundFile ? null : current);
                    setForm(previous => acknowledgeStudioMedia(previous, form, "backgroundImage", savedBgUrl));
                } catch (uploadError) {
                    if (!request.isCurrent()) return stopped();
                    mediaSyncError ||= uploadError?.message || "Background upload failed";
                }
            }

            const finalDesign = { ...designPayload, coverImage: savedCoverUrl || designPayload.coverImage,
                coverFocalPoint: form.coverFocalPoint || "center",
                couplePhoto: form.couplePhoto || savedCoverUrl || designPayload.coverImage || null,
                photos: savedPhotos, coverBackgroundImage: savedCoverBgUrl || null, backgroundImage: savedBgUrl || null,
                invitationImage: savedInvitationUrl || designPayload.invitationImage, invitationImage2: savedInvitationUrl2 || designPayload.invitationImage2, sketchMapImage: savedSketchMapUrl };
            const finalContent = { ...contentPayload, ...Object.fromEntries(["coverImage", "coverBackgroundImage", "backgroundImage", "invitationImage", "invitationImage2", 'sketchMapImage', 'coverFocalPoint', 'couplePhoto'].map(key => [key, finalDesign[key]])),
                gallery: studioGallery(savedPhotos, contentPayload.gallery) };
            let extraMedia = new globalThis.Map();
            if (backendId && !apiSyncFailed) {
                try {
                    extraMedia = await uploadInlineReferences([finalDesign, finalContent], files => {
                        if (!request.isCurrent()) throw new Error('Studio request is no longer current');
                        return mediaService.uploadGallery(backendId, files, undefined, undefined, requestOptions);
                    });
                    if (!request.isCurrent()) return stopped();
                    if (extraMedia.size) setForm(previous => replaceMediaReferences(previous, extraMedia));
                } catch (error) { if (!request.isCurrent()) return stopped(); mediaSyncError ||= error.message; }
            }
            const hasMediaUpdates = backendId && (
                extraMedia.size ||
                savedCoverUrl ||
                savedPhotos.some((photo, index) => photo?.url !== form.photos?.[index]?.url) ||
                savedInvitationUrl ||
                savedInvitationUrl2 ||
                (savedSketchMapUrl && savedSketchMapUrl !== form.sketchMapImage) ||
                (savedCoverBgUrl && savedCoverBgUrl !== form.coverBackgroundImage) ||
                (savedBgUrl && savedBgUrl !== form.backgroundImage)
            );

            if (savedPhotos.some((photo, index) => photo?.url !== form.photos?.[index]?.url)) {
                setForm(previous => ({ ...previous, photos: previous.photos.map((photo, index) => photo?.url === form.photos?.[index]?.url ? savedPhotos[index] : photo) }));
            }

            if (hasMediaUpdates) {
                try {
                    saved = await invitationService.update(backendId, {
                        ...payload,
                        expectedUpdatedAt: serverRevision.current,
                        designJson: JSON.stringify(stripInlineMedia(replaceMediaReferences({
                            ...designPayload,
                            coverImage: savedCoverUrl || designPayload.coverImage,
                            photos: savedPhotos,
                            coverBackgroundImage: savedCoverBgUrl || form.coverBackgroundImage || null,
                            backgroundImage: savedBgUrl || form.backgroundImage || null,
                            invitationImage: savedInvitationUrl || form.invitationImage || null,
                            invitationImage2: savedInvitationUrl2 || form.invitationImage2 || null,
                            sketchMapImage: savedSketchMapUrl || null,
                        }, extraMedia))),
                        contentJson: JSON.stringify(stripInlineMedia(replaceMediaReferences({
                            ...contentPayload,
                            coverImage: savedCoverUrl || contentPayload.coverImage,
                            gallery: studioGallery(savedPhotos, contentPayload.gallery),
                            coverBackgroundImage: savedCoverBgUrl || form.coverBackgroundImage || null,
                            backgroundImage: savedBgUrl || form.backgroundImage || null,
                            invitationImage: savedInvitationUrl || form.invitationImage || null,
                            invitationImage2: savedInvitationUrl2 || form.invitationImage2 || null,
                            sketchMapImage: savedSketchMapUrl || null,
                        }, extraMedia))),
                    }, requestOptions);
                    if (!request.isCurrent()) return stopped();
                } catch (updateError) {
                    if (!request.isCurrent()) return stopped();
                    mediaSyncError ||= updateError?.message || "Invitation photo references could not be saved";
                    apiSyncStatus = updateError?.status || updateError?.response?.status;
                }
            }

            if (saved?.updatedAt) serverRevision.current = saved.updatedAt;
            const targetDraftId = invitationId || saved?.id || `wed-${Date.now().toString(36)}`;

            // Always persist to local wedding draft storage
            if (!request.isCurrent()) return stopped();
            saveDraft(stripInlineMedia(replaceMediaReferences({
                ownerUserId: user?.id || user?.userId,
                id: targetDraftId,
                clientRequestId,
                createAttempt: createAttempt.current,
                rsvpDeadline: invitation?.rsvpDeadline || null,
                slug: saved?.slug || invitation?.slug || form.slug || "wedding",
                backendInvitationId: saved?.id || invitation?.backendInvitationId || (!isNaN(Number(invitationId)) ? Number(invitationId) : null),
                syncStatus: apiSyncFailed || mediaSyncError ? (effectiveBackendId || saved?.id ? "SYNC_FAILED" : "LOCAL_ONLY") : "SYNCED",
                syncError: apiSyncFailed ? "មិនអាចភ្ជាប់ទៅ server បានទេ។" : (mediaSyncError || ""),
                templateId: form.templateId || "silk-heritage",
                ...(form.creativeVersionId != null ? {
                    creativeVersionId: saved?.creativeVersionId ?? form.creativeVersionId,
                    creativeDocument: saved?.creativeDocument ?? form.creativeDocument, creativePremium: form.creativePremium,
                    backendTemplateId: form.backendTemplateId, creativeOverrides: form.creativeOverrides,
                } : {}),
                presetId: form.presetId || "",
                couple: {
                    groom: finalGroom,
                    bride: finalBride,
                    groomParents: [form.groomFather, form.groomMother].filter(Boolean),
                    brideParents: [form.brideFather, form.brideMother].filter(Boolean),
                },
                groomName: finalGroom,
                brideName: finalBride,
                groomFather: form.groomFather || "",
                groomMother: form.groomMother || "",
                brideFather: form.brideFather || "",
                brideMother: form.brideMother || "",
                family: {
                    groomParents: [form.groomFather, form.groomMother].filter(Boolean),
                    brideParents: [form.brideFather, form.brideMother].filter(Boolean),
                },
                event: {
                    title: finalTitle,
                    date: finalDate,
                    receptionTime: finalTime,
                    venueName: finalVenueName,
                    venueAddress: finalVenueAddress,
                    mapLink: form.googleMapUrl,
                },
                title: finalTitle,
                eventDate: finalDate,
                eventTime: finalTime,
                venueName: finalVenueName,
                venueAddress: finalVenueAddress,
                googleMapUrl: form.googleMapUrl,
                sketchMapImage: savedSketchMapUrl,
                coverImage: savedCoverUrl || form.coverImage,
                coverUrl: savedCoverUrl || form.coverImage,
                uploadedCoverUrl: savedCoverUrl,
                coverBackgroundImage: savedCoverBgUrl || form.coverBackgroundImage || "",
                templateDefaultCoverBg: form.templateDefaultCoverBg || "",
                invitationImage: savedInvitationUrl || form.invitationImage || null,
                invitationImage2: savedInvitationUrl2 || form.invitationImage2 || null,
                backgroundImage: savedBgUrl || form.backgroundImage || "",
                templateDefaultCover: form.templateDefaultCover,
                openingStyle: form.openingStyle || activePreset.openingStyle || "khmer-royal",
                gateEnabled: form.gateEnabled,
                hasGate: form.hasGate,
                openingVideo: form.openingVideo || null,
                frontColor: form.frontColor || activePreset.frontColor,
                bottomColor: form.bottomColor || activePreset.bottomColor,
                subtitle: form.subtitle || "",
                guestName: form.guestName || "",
                isPersonalizedGuest: form.isPersonalizedGuest || false,
                messageTitle: form.messageTitle || "",
                message: form.messageText,
                messageText: form.messageText || "",
                schedule: form.schedule,
                programDays: form.programDays || [],
                ...eventPresentationFields(form),
                ...invitationFeatureFields(form),
                ...(form.preWeddingVideo ? { preWeddingVideo: form.preWeddingVideo } : {}),
                photos: savedPhotos,
                gallery: (form.photos || [])
                    .filter((photo) => photo?.url)
                    .map(({ id }, index) => ({ id, preview: savedPhotos[index]?.url || form.photos[index]?.url, type: "image" })),
                musicUrl: form.musicUrl,
                storyChapters: form.storyChapters,
                party: form.party,
                faq: form.faq || [],
                dressCode: form.dressCode || null,
                dressColors: form.dressColors || [],
                showDressCode: form.showDressCode,
                showCountdown: form.showCountdown,
                showStory: form.showStory,
                showParty: form.showParty,
                showFaq: form.showFaq,
                khqrDollar: form.khqrDollar,
                khqrRiel: form.khqrRiel,
                gift: form.gift || [],
                showBrandMark: form.showBrandMark !== false,
                brandMarkUrl: form.brandMarkUrl || "",
                brandMark: form.brandMarkUrl || "",
                thankYouTitle: form.thankYouTitle || "",
                thankYouText: form.thankYouText || "",
                apologyTitle: form.apologyTitle ?? "",
                apologyText: form.apologyText ?? "",
                designJson: JSON.stringify(stripInlineMedia(replaceMediaReferences(finalDesign, extraMedia))),
                contentJson: JSON.stringify(stripInlineMedia(replaceMediaReferences(finalContent, extraMedia))),
                languageMode: form.languageMode || "KH",
                enabledSections: studioEnabledSections(form, flowConfig),
            }, extraMedia)));

            const successMsg = apiSyncFailed
                ? effectiveBackendId
                    ? uiCopy("បានរក្សាទុកការកែប្រែក្នុងឧបករណ៍ប៉ុណ្ណោះ។ មិនទាន់រក្សាទុកលើម៉ាស៊ីនមេទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយរក្សាទុកម្ដងទៀត។", "Changes were saved on this device only. Check your connection and save again to sync them.")
                    : uiCopy("បានរក្សាទុកក្នុងឧបករណ៍ប៉ុណ្ណោះ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយរក្សាទុកម្ដងទៀត។", "Saved on this device only. Check your connection and save again to sync the invitation.")
                : mediaSyncError
                    ? uiCopy("កម្មវិធីត្រូវបានរក្សាទុកហើយ ប៉ុន្តែរូបភាពខ្លះមិនទាន់បានផ្ទុកឡើងទេ។", "Your event was saved, but some images have not finished uploading.")
                : t("savedSuccess") || "បានរក្សាទុកការកែប្រែរួចរាល់";

            const finalSavedId = saved?.id || targetDraftId;
            if (stayInStudio) {
                const synced = !apiSyncFailed && !mediaSyncError;
                if (!quiet) toast(successMsg, synced ? "success" : "warning");
                return {
                    id: finalSavedId,
                    synced,
                    recoverySource: studioRecoveryAuthority({ ...invitation, ...saved }),
                    status: apiSyncStatus,
                    failure: apiFailure,
                    error: mediaSyncError || (apiSyncFailed ? (apiSyncError || uiCopy("ម៉ាស៊ីនមេមិនអាចរក្សាទុកការកែប្រែបានទេ។ សូមរក្សាទុកម្ដងទៀត។", "The server could not save these changes. Retry saving.")) : ""),
                    ...(synced && submittedPassword ? { acknowledge: snap => ({ ...snap, accessPassword: "" }) } : {}),
                };
            }
            if (redirectToPreview && finalSavedId) {
                toast(successMsg, apiSyncFailed || mediaSyncError ? "warning" : "success");
                navigate(`/dashboard/invitations/${finalSavedId}/preview`);
            } else {
                toast(successMsg, apiSyncFailed || mediaSyncError ? "warning" : "success");
                navigate(finalSavedId ? `/dashboard?id=${finalSavedId}` : "/dashboard/events", {
                    state: { savedSuccess: true, syncFailed: apiSyncFailed || Boolean(mediaSyncError), message: successMsg },
                });
            }
            return finalSavedId;
        } catch (err) {
            if (!request.isCurrent()) return stopped();
            toast.error(err.message || (t("savedError") || "មិនអាចរក្សាទុកបានទេ (Save error)"));
            return null;
        } finally {
            setIsSaving(false);
        }
    };

    const studio = useStudioPersistence({ value: form, recoverySource: studioRecoveryAuthority(invitation || {}), recoveryKey: invitationId && user?.id ? `koupreng.studio-recovery.${user.id}.${invitationId}` : undefined, initialSaved: /^[1-9]\d*$/.test(String(invitationId || "")), onRestore: value => {
        setPendingCoverFile(null); setPendingCoverBgFile(null); setPendingBackgroundFile(null);
        setPendingInvitationFile(null); setPendingInvitation2File(null); setForm(value);
    }, persist: ({ deliberate = false } = {}) => handleSave({ stayInStudio: true, quiet: true, deliberate }),
        english: englishUI, enabled: canEdit && Boolean(invitationId && /^[1-9]\d*$/.test(String(invitationId))) && !pendingCoverFile && !pendingCoverBgFile && !pendingBackgroundFile && !pendingInvitationFile && !pendingInvitation2File && !JSON.stringify(form).includes("data:") });

    const readiness = publishReadiness({ ...form, hasSavedPassword }, invitation?.eventType || form.eventType || "WEDDING");
    const publishFieldErrors = attemptedPublish ? Object.fromEntries(readiness
        .filter(check => !check.complete && check.key !== "accessPassword")
        .map(check => [check.field, check[englishUI ? "errorEn" : "errorKm"]])) : {};
    function validatePublicationFields() {
        setAttemptedPublish(true);
        const missing = readiness.find(check => !check.complete && check.key !== "accessPassword");
        if (!missing) return true;
        setActiveLangTab("KH");
        completePublishField(missing);
        return false;
    }
    const canPublish = canEdit && (workspace ? workspace.isOwner : true) && Boolean(invitation?.backendInvitationId || /^[1-9]\d*$/.test(String(invitationId || "")));
    function completePublishField(check) {
        setPublishReviewOpen(false);
        setSelectedSection(check.section);
        requestAnimationFrame(() => document.getElementById(`${fieldId}-${check.field}`)?.focus());
    }
    function reviewPublication() {
        setPublishError("");
        if (!published && !validatePublicationFields()) return;
        setShareOpen(false);
        setPublishReviewOpen(true);
    }
    async function openEventTool(tool) {
        if (await studio.flush()) navigate(`/app/events/${savedBackendId.current}/${tool}`);
    }
    function confirmPublished(result) {
        if (result.updatedAt) serverRevision.current = result.updatedAt;
        setPublishedUrl(result.slug ? new URL(`/i/${encodeURIComponent(result.slug)}`, window.location.origin).href : "");
        setPublished(true);
        setPublishReviewOpen(false);
        setAttemptedPublish(false);
        setShareOpen(true);
        toast(uiCopy("បានផ្សព្វផ្សាយសំបុត្រអញ្ជើញ", "Invitation published"), "success");
    }
    async function checkPublication() {
        const request = authority.begin();
        if (!request.isCurrent()) return;
        setIsPublishing(true);
        try {
            const result = await invitationService.get(savedBackendId.current, { signal: request.signal, suppressAuthRedirect: true });
            if (!request.isCurrent()) return;
            if (result?.status === "PUBLISHED") confirmPublished(result);
            else setPublishError(uiCopy("ម៉ាស៊ីនមេបង្ហាញថានៅជាពង្រាង។ អ្នកអាចព្យាយាមផ្សព្វផ្សាយម្ដងទៀត។", "The server still reports a draft. You can retry publication."));
        } catch { if (request.isCurrent()) setPublishError(uiCopy("មិនអាចពិនិត្យស្ថានភាពបាន។ ពិនិត្យការតភ្ជាប់ រួចព្យាយាមម្ដងទៀត។", "Could not check publication. Reconnect and check again before sharing.")); }
        finally { setIsPublishing(false); }
    }

    async function publishInvitation() {
        const request = authority.begin();
        if (isPublishing || !canPublish || !request.isCurrent()) return;
        if (!validatePublicationFields()) return;
        if (form.visibility === "PASSWORD_PROTECTED" && !hasSavedPassword && !String(form.accessPassword || "").trim()) {
            setPublishError(uiCopy("សូមកំណត់ពាក្យសម្ងាត់មុនពេលផ្សព្វផ្សាយក្នុងរបៀបការពារដោយពាក្យសម្ងាត់។", "Set an access password before publishing in Password Protected mode."));
            return;
        }
        setIsPublishing(true);
        try {
            if (!await studio.flush()) {
                if (!request.isCurrent()) return;
                setPublishError(uiCopy("ពង្រាងមិនទាន់បានរក្សាទុក។ ត្រឡប់ទៅកែសម្រួល ដើម្បីពិនិត្យស្ថានភាពរក្សាទុក។", "The draft has not been saved. Keep editing to review the save status before publishing."));
                return;
            }
            if (!request.isCurrent()) return;
            const result = await invitationService.publish(savedBackendId.current, { signal: request.signal, suppressAuthRedirect: true });
            if (!request.isCurrent()) return;
            if (result?.status !== "PUBLISHED") throw new Error(uiCopy("ម៉ាស៊ីនមេមិនទាន់បានបញ្ជាក់ការផ្សព្វផ្សាយទេ។ សូមព្យាយាមម្ដងទៀត។", "The server has not confirmed publication. Please retry."));
            confirmPublished(result);
        } catch (error) {
            if (!request.isCurrent()) return;
            if (/Publish requirements missing:.*\bvenueAddress\b/.test(error.message || "")) {
                setVenueAddressError(englishUI ? "The server has not saved this venue address. Save it again before publishing." : "ម៉ាស៊ីនមេមិនទាន់រក្សាទុកអាសយដ្ឋាននេះទេ។ សូមរក្សាទុកម្ដងទៀតមុនផ្សព្វផ្សាយ។");
                completePublishField({ section: "venue", field: "venueAddress" });
            } else if (/Publish requirements missing:.*\baccessPassword\b/.test(error.message || "")) {
                setHasSavedPassword(false);
                setPublishReviewOpen(true);
                setPublishError(uiCopy("ម៉ាស៊ីនមេមិនទាន់មានពាក្យសម្ងាត់ការពារទេ។ សូមបញ្ចូលពាក្យសម្ងាត់មុនពេលផ្សព្វផ្សាយ។", "No access password is saved on the server yet. Enter a password before publishing."));
                requestAnimationFrame(() => document.getElementById("publish-review-password")?.focus());
            } else setPublishError(error.message || uiCopy("មិនទាន់អាចបញ្ជាក់ការផ្សព្វផ្សាយបានទេ។ ពិនិត្យស្ថានភាពម្ដងទៀត។", "Publication is not confirmed. Check the server status before sharing."));
        }
        finally { setIsPublishing(false); }
    }

    async function updatePublishedAccess() {
        const request = authority.begin();
        if (isPublishing || !canPublish || !request.isCurrent()) return;
        if (form.visibility === "PASSWORD_PROTECTED" && !hasSavedPassword && !String(form.accessPassword || "").trim()) {
            setPublishError(uiCopy("សូមបញ្ចូលពាក្យសម្ងាត់ការពារសំបុត្រអញ្ជើញ។", "Enter an access password for password-protected invitations."));
            requestAnimationFrame(() => document.getElementById("publish-review-password")?.focus());
            return;
        }
        setPublishError("");
        setIsPublishing(true);
        try {
            const ok = await studio.flush({ deliberate: true });
            if (!request.isCurrent()) return;
            if (!ok) {
                setPublishError(uiCopy("មិនទាន់អាចរក្សាទុកការកំណត់សិទ្ធិបានទេ។ ពិនិត្យស្ថានភាពម្ដងទៀត។", "Could not save visibility settings. Check the save status and try again."));
                return;
            }
            if (form.visibility !== "PASSWORD_PROTECTED") {
                setForm(prev => (prev.accessPassword ? { ...prev, accessPassword: "" } : prev));
            }
            setPublishReviewOpen(false);
            feedback.success({
                id: "studio-access-updated",
                title: uiCopy("បានធ្វើបច្ចុប្បន្នភាពការកំណត់សិទ្ធិ", "Visibility & access updated"),
                description: uiCopy("ការកំណត់ភាពមើលឃើញត្រូវបានរក្សាទុក។", "Your published invitation access rules are saved.")
            });
        } catch (error) {
            if (!request.isCurrent()) return;
            setPublishError(error.message || uiCopy("មិនទាន់អាចរក្សាទុកការកំណត់សិទ្ធិបានទេ។", "Could not save visibility settings."));
        } finally {
            setIsPublishing(false);
        }
    }

    async function unpublishInvitation() {
        const backendId = savedBackendId.current;
        if (!backendId || isUnpublishing || !canPublish) return;
        const confirmed = await feedback.confirm({
            title: uiCopy("ផ្អាកការផ្សព្វផ្សាយសំបុត្រអញ្ជើញ", "Unpublish invitation"),
            message: uiCopy(
                "ភ្ញៀវនឹងមិនអាចបើកតំណសាធារណៈបានទេ រហូតដល់អ្នកផ្សព្វផ្សាយម្ដងទៀត។ ទិន្នន័យ និងបញ្ជីភ្ញៀវត្រូវបានរក្សាទុកដដែល។",
                "Guests will not be able to open the public link until you publish again. Your draft and guest records stay intact."
            ),
        });
        if (!confirmed) return;
        setIsUnpublishing(true);
        setPublishError("");
        try {
            const result = await invitationService.unpublish(backendId);
            if (result?.updatedAt) serverRevision.current = result.updatedAt;
            setPublished(false);
            setPublishedUrl("");
            setShareOpen(false);
            toast(uiCopy("បានផ្អាកការផ្សព្វផ្សាយសំបុត្រអញ្ជើញ", "Invitation unpublished"), "success");
        } catch (error) {
            toast(error?.message || uiCopy("មិនអាចផ្អាកការផ្សព្វផ្សាយបានទេ។ សូមព្យាយាមម្ដងទៀត។", "Could not unpublish invitation. Please try again."), "error");
        } finally {
            setIsUnpublishing(false);
        }
    }

    // --- Dynamic Section Renderers (Driven by templateFormFlowConfig) ---

    const renderEventInfoSection = () => <StudioEventFields form={form} authoredForm={authoredForm} fieldId={fieldId}
        update={update} english={englishUI} t={t} copy={uiCopy} errors={{ ...Object.fromEntries(validationIssues.map(issue => [issue.field, issue.message])), ...(activeLangTab === "KH" ? publishFieldErrors : {}) }} />;
    const renderMusicSection = () => <section className="pe-section-card" aria-label={uiCopy("តន្ត្រី", "Music")}>
        <h2 className="pe-section-heading">{englishUI ? uiCopy("តន្ត្រី", "Music") : "តន្ត្រី"}</h2>
            {/* Spotify-style Music Selector & Player */}
            <div className="pe-form-group">
                <label className="pe-label">
                    <span className="pe-label-icon"><Music size={15} /></span>
                    {t("labelMusic") || uiCopy("ជ្រើសរើសបទភ្លេង", "Music track")}
                </label>
                <Suspense fallback={null}>
                  <SpotifyMusicPicker
                      value={form.musicTrackId || (flowConfig.botanicalMusic ? BOTANICAL_MUSIC_TRACK_ID : flowConfig.palaceMusic ? PALACE_MUSIC_TRACK_ID : "waiting-day")}
                      musicUrl={form.musicUrl}
                      onChange={(trackId, trackUrl) => {
                          update("musicTrackId", trackId);
                          update("musicUrl", trackUrl || "");
                      }}
                  />
                </Suspense>
            </div>
    </section>;

    const openingPhoto = flowConfig.palaceOpeningPhoto ? palaceOpeningPhoto(form.coverImage, form.templateDefaultCover) : "";
    const renderCoverSection = () => (
        <div className="pe-section-card" key="cover">
            {floralTemplate && <div className="pe-form-group"><label className="pe-label" htmlFor={`${fieldId}-floral-initials`}>{uiCopy('អក្សរកាត់គូស្នេហ៍', 'Couple initials')}</label><input id={`${fieldId}-floral-initials`} name="monogramText" className="pe-input" value={form.monogramText || ''} maxLength={24} onChange={event => update('monogramText', event.target.value)} /><p className="workspace-muted">{uiCopy('ទុកទំនេរ ដើម្បីប្រើអក្សរដំបូងនៃឈ្មោះ។', 'Leave blank to use the first letters of your names.')}</p></div>}
            <h4 className="pe-section-heading">
                <span className="pe-sec-icon-badge">
                    <Sparkles size={17} />
                </span>
                <span>{openingPhoto ? uiCopy("ផ្ទៃខាងក្រោយពេលបើក", "Opening background") : flowConfig.labels.coverSection || t("secCover") || "ក្របខាងមុខ (Front Cover)"}</span>
            </h4>

            {/* Clean Cover Image Upload (Image 1) */}
            {flowConfig.hasCoverImage !== false && (
                <StudioUploadField
                    label={openingPhoto ? uiCopy("រូបភាពផ្ទៃខាងក្រោយពេលបើក", "Opening background photo") : flowConfig.labels.coverImage || (englishUI ? (flowConfig.labels.coverImageEn || "Front Cover Image") : (t("coverImage") || uiCopy("រូបភាពក្របខាងមុខ", "Front cover image")))}
                    icon={ImageIcon}
                    image={openingPhoto || form.coverImage}
                    onUpload={(e) => handleFileUpload(e, (url, file) => {
                        update("uploadedCoverUrl", url);
                        update("coverImage", url);
                        setPendingCoverFile(openingPhoto ? dataUrlToFile(url, "opening-background.jpg") || file : file);
                    })}
                    onRemove={openingPhoto ? undefined : () => {
                        update("uploadedCoverUrl", "");
                        update("coverImage", "");
                        setPendingCoverFile(null);
                    }}
                    onRestoreDefault={openingPhoto || form.templateDefaultCover ? () => {
                        update("uploadedCoverUrl", "");
                        update("coverImage", openingPhoto ? PALACE_OPENING_PHOTO : form.templateDefaultCover);
                        setPendingCoverFile(null);
                    } : undefined}
                    hasDefault={openingPhoto ? openingPhoto !== PALACE_OPENING_PHOTO : Boolean(form.templateDefaultCover && form.coverImage !== form.templateDefaultCover)}
                    inputRef={coverInputRef}
                    hint={flowConfig.hints.coverImage || (englishUI ? (flowConfig.hints.coverImageEn || "Shown on front cover / hero") : "បង្ហាញលើក្របទំព័រដើម (Front Cover / Hero)")}
                />
            )}
            {openingPhoto && <p className="workspace-muted">{uiCopy("បង្ហាញក្រោយពេលទ្វារបើក។ JPEG, PNG ឬ WebP ក្រោម 5 MB។", "Appears after the doors open. JPEG, PNG or WebP under 5 MB.")}</p>}

            {/* Cover Focal Point Alignment */}
            {flowConfig.hasCoverImage !== false && form.coverImage && (
                <div className="studio-focal-point-control">
                    <div className="studio-focal-point-row">
                        <span className="studio-focal-point-label">
                            {englishUI ? "Focal alignment:" : "ចំណុចតម្រង់រូបភាពក្រប៖"}
                        </span>
                        <div className="studio-focal-point-actions">
                            {["top", "center", "bottom"].map((pt) => (
                                <button
                                    key={pt}
                                    type="button"
                                    className={`pe-btn-upload-action studio-focal-btn ${form.coverFocalPoint === pt ? "is-active" : ""}`}
                                    onClick={() => update("coverFocalPoint", pt)}
                                >
                                    {pt === "top" ? (englishUI ? "Top" : "លើ") : pt === "bottom" ? (englishUI ? "Bottom" : "ក្រោម") : (englishUI ? "Center" : "កណ្ដាល")}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Cover Background (Closed State) Image Upload (Field 1 for Celestial / Royal Khmer) */}
            {Boolean(flowConfig.hasCoverBackgroundImage) && (
                <div style={{ marginTop: 12 }}>
                    <StudioUploadField
                        label={englishUI ? (flowConfig.labels.coverBackgroundImageEn || "Cover background (closed state)") : (flowConfig.labels.coverBackgroundImage || uiCopy("ផ្ទៃខាងក្រោយគ្របមុខ (ពេលមិនទាន់បើក)", "Cover background (closed state)"))}
                        icon={ImageIcon}
                        image={form.coverBackgroundImage}
                        onUpload={(e) => handleFileUpload(e, (url, file) => {
                            update("coverBackgroundImage", url);
                            setPendingCoverBgFile(file);
                        })}
                        onRemove={() => {
                            update("coverBackgroundImage", "");
                            setPendingCoverBgFile(null);
                        }}
                        onRestoreDefault={form.templateDefaultCoverBg ? () => {
                            update("coverBackgroundImage", form.templateDefaultCoverBg);
                            setPendingCoverBgFile(null);
                        } : undefined}
                        hasDefault={Boolean(form.templateDefaultCoverBg && form.coverBackgroundImage !== form.templateDefaultCoverBg)}
                        inputRef={coverBgInputRef}
                        hint={englishUI ? (flowConfig.hints.coverBackgroundImageEn || "Shown on the cover before the invitation is opened") : (flowConfig.hints.coverBackgroundImage || "បង្ហាញលើគ្របមុខពេលមិនទាន់បើកសំបុត្រអញ្ជើញ")}
                    />
                </div>
            )}

            {/* Background Frame / Botanical Image Upload (Opened State) (Field 2 for Full / Botanical Frame) */}
            {Boolean(flowConfig.hasBackgroundImage) && (
                <div style={{ marginTop: 12 }}>
                    <StudioUploadField
                        label={englishUI ? (flowConfig.labels.backgroundImageEn || "Botanical frame (opened state)") : (flowConfig.labels.backgroundImage || uiCopy("ស៊ុមផ្កា ឬរូបភាពផ្ទៃខាងក្រោយ", "Botanical frame / background image"))}
                        icon={Sparkles}
                        image={form.backgroundImage || form.templateDefaultBackground || (String(form.templateId).includes("celestial") ? "/invitations/khmer-celestial/botanical-frame.jpg" : "")}
                        onUpload={(e) => handleFileUpload(e, (url, file) => {
                            update("backgroundImage", url);
                            setPendingBackgroundFile(file);
                        })}
                        onRemove={() => {
                            update("backgroundImage", "");
                            setPendingBackgroundFile(null);
                        }}
                        onRestoreDefault={form.templateDefaultBackground || String(form.templateId).includes("celestial") ? () => {
                            const def = form.templateDefaultBackground || "/invitations/khmer-celestial/botanical-frame.jpg";
                            update("backgroundImage", def);
                            setPendingBackgroundFile(null);
                        } : undefined}
                        hasDefault={Boolean(
                            (form.templateDefaultBackground || String(form.templateId).includes("celestial")) &&
                            form.backgroundImage &&
                            form.backgroundImage !== (form.templateDefaultBackground || "/invitations/khmer-celestial/botanical-frame.jpg")
                        )}
                        inputRef={bgFrameInputRef}
                        hint={englishUI ? (flowConfig.hints.backgroundImageEn || "Shown as background or frame once invitation is opened (Full)") : (flowConfig.hints.backgroundImage || "ស៊ុមផ្កា ឬរូបភាពផ្ទៃខាងក្រោយពេលបើកសំបុត្រអញ្ជើញពេញ (Full)")}
                    />
                </div>
            )}

            {flowConfig.features.coverDecoration !== false && <>
            {/* Wedding Logo / Calligraphy Mark Controls (Turn On / Turn Off / Custom Upload) */}
            <div className="studio-brand-mark-card">
                <div className={`pe-switch-row studio-brand-mark-header${form.showBrandMark !== false ? " is-expanded" : ""}`}>
                    <div className="studio-brand-mark-copy">
                        <span className="pe-switch-label studio-brand-mark-title">
                            <Sparkles size={16} aria-hidden="true" />
                            {uiCopy("បង្ហាញស្លាកឈ្មោះមាស ឬឡូហ្គោ", "Show gold mark / logo")}
                        </span>
                        <small className="studio-brand-mark-sub">
                            {form.showBrandMark !== false ? uiCopy("កំពុងបើកបង្ហាញលើក្របទំព័រ", "Visible on the cover") : uiCopy("បានបិទ (បង្ហាញតែឈ្មោះគូស្នេហ៍ជាអក្សរមាស)", "Hidden (couple names appear in gold text)")}
                        </small>
                    </div>
                    <label className="pe-toggle">
                        <input
                            type="checkbox"
                            aria-label={uiCopy("បង្ហាញស្លាកឈ្មោះមាស ឬឡូហ្គោ", "Show gold mark / logo")}
                            checked={form.showBrandMark !== false}
                            onChange={(e) => update("showBrandMark", e.target.checked)}
                        />
                        <span className="pe-toggle-slider" />
                    </label>
                </div>

                {form.showBrandMark !== false && (
                    <div className="studio-brand-mark-body">
                        {form.brandMarkUrl ? (
                            <div className="studio-brand-mark-row">
                                <img
                                    src={form.brandMarkUrl}
                                    alt="Custom Logo"
                                    loading="lazy"
                                    decoding="async"
                                    fetchPriority="low"
                                    className="studio-brand-mark-thumb studio-brand-mark-thumb--custom"
                                />
                                <div className="studio-brand-mark-info">
                                    <div className="studio-brand-mark-name">{uiCopy("ឡូហ្គោផ្ទាល់ខ្លួន", "Custom logo")}</div>
                                    <div className="studio-brand-mark-meta">{uiCopy("បានបញ្ចូលរូបភាពផ្ទាល់ខ្លួន", "Custom image uploaded")}</div>
                                </div>
                                <div className="studio-brand-mark-actions">
                                    <label className="pe-btn-upload-cover studio-brand-mark-btn">
                                        {uiCopy("ប្តូរ", "Change")}
                                        <input
                                            type="file"
                                            accept="image/png,image/webp,image/jpeg"
                                            style={{ display: "none" }}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    try {
                                                        const url = URL.createObjectURL(file);
                                                        update("brandMarkUrl", url);
                                                    } catch (err) {
                                                        console.error(err);
                                                    }
                                                }
                                            }}
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        className="pe-btn-del-item studio-brand-mark-btn"
                                        onClick={() => update("brandMarkUrl", "")}
                                        title={uiCopy("ប្រើឡូហ្គោគំរូដើម", "Use the template’s original logo")}
                                    >
                                        <RotateCcw size={13} aria-hidden="true" /> {uiCopy("គំរូដើម", "Template default")}
                                    </button>
                                    <button
                                        type="button"
                                        className="studio-brand-mark-hide-btn"
                                        onClick={() => update("showBrandMark", false)}
                                        title={uiCopy("បិទមិនបង្ហាញឡូហ្គោលើក្រប", "Hide logo on cover")}
                                    >
                                        <X size={13} aria-hidden="true" /> {uiCopy("បិទឡូហ្គោ", "Hide logo")}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="studio-brand-mark-row">
                                <img
                                    src="/images/studio/celestial-gold-mark-thumbnail.webp"
                                    alt={uiCopy("ឡូហ្គោគំរូដើម", "Template logo")}
                                    loading="lazy"
                                    decoding="async"
                                    fetchPriority="low"
                                    className="studio-brand-mark-thumb"
                                />
                                <div className="studio-brand-mark-info">
                                    <div className="studio-brand-mark-name">{uiCopy("ឡូហ្គោគំរូដើម", "Template logo")}</div>
                                    <div className="studio-brand-mark-meta">{uiCopy("ស្លាកឈ្មោះមាសរបស់គំរូ", "Template gold name mark")}</div>
                                </div>
                                <div className="studio-brand-mark-actions">
                                    <label className="pe-btn-upload-cover studio-brand-mark-btn">
                                        <UploadCloud size={14} aria-hidden="true" />
                                        <span>{uiCopy("ប្តូរជារូបផ្ទាល់ខ្លួន", "Use your own image")}</span>
                                        <input
                                            type="file"
                                            accept="image/png,image/webp,image/jpeg"
                                            style={{ display: "none" }}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    try {
                                                        const url = URL.createObjectURL(file);
                                                        update("brandMarkUrl", url);
                                                    } catch (err) {
                                                        console.error(err);
                                                    }
                                                }
                                            }}
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        className="studio-brand-mark-hide-btn"
                                        onClick={() => update("showBrandMark", false)}
                                        title={uiCopy("បិទមិនបង្ហាញឡូហ្គោលើក្រប", "Hide logo on cover")}
                                    >
                                        <X size={14} aria-hidden="true" />
                                        <span>{uiCopy("បិទឡូហ្គោ", "Hide logo")}</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="pe-switch-row studio-brand-mark-switch">
                            <div className="studio-brand-mark-copy">
                                <span className="pe-switch-label">{t("hideCoupleCover") || uiCopy("បិទឈ្មោះកូនកំលោះ/កូនក្រមុំ (ក្របខាងលើ)", "Hide couple names on the cover")}</span>
                                <small className="studio-brand-mark-sub">{uiCopy("ប្រើពេលឡូហ្គោរបស់អ្នកមានឈ្មោះស្រាប់ ដើម្បីកុំឱ្យជាន់ឈ្មោះគ្នា", "Use when your logo already includes names to avoid duplicates")}</small>
                            </div>
                            <label className="pe-toggle">
                                <input
                                    type="checkbox"
                                    aria-label={t("hideCoupleCover") || uiCopy("បិទឈ្មោះកូនកំលោះ/កូនក្រមុំ (ក្របខាងលើ)", "Hide couple names on the cover")}
                                    checked={form.hideCoupleNameOnCover}
                                    onChange={(e) => update("hideCoupleNameOnCover", e.target.checked)}
                                />
                                <span className="pe-toggle-slider" />
                            </label>
                        </div>
                    </div>
                )}

                {form.showBrandMark === false && (
                    <div className="studio-brand-mark-hidden-banner">
                        <span>
                            {uiCopy("បានបិទឡូហ្គោ (បង្ហាញតែឈ្មោះគូស្នេហ៍ជាអក្សរមាស)", "Logo hidden (couple names appear in gold text)")}
                        </span>
                        <button
                            type="button"
                            className="pe-btn-outline"
                            onClick={() => update("showBrandMark", true)}
                        >
                            {uiCopy("បើកបង្ហាញឡើងវិញ", "Show again")}
                        </button>
                    </div>
                )}
            </div>

            {/* Subtitle / Invitation Line on Cover */}
            <div className="pe-form-group">
                <label className="pe-label">
                    <span className="pe-label-icon"><Sparkles size={15} /></span>
                    {t("subTitle") || uiCopy("ចំណងជើងរងលើក្រប", "Cover subtitle / kicker")}
                </label>
                <input
                    type="text"
                    className="pe-input"
                    name="subtitle" value={authoredForm.subtitle}
                    onChange={(e) => update("subtitle", e.target.value)}
                    placeholder={uiCopy("សូមគោរពអញ្ជើញ", "You are cordially invited")}
                />
            </div>
            </>}

        </div>
    );

    const renderFamilySection = () => (
        <div className="pe-section-card" key="family">
            <h4 className="pe-section-heading">
                <span className="pe-sec-icon-badge">
                    <Users size={17} />
                </span>
                <span>{flowConfig.labels.familySection || uiCopy("មាតាបិតាទាំងសងខាង", "Together with our families")}</span>
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
                {/* Groom's Family */}
                <div className="studio-family-card" style={{ background: "var(--ui-theme-subtle, #fdfbf7)", border: "1px solid var(--ui-theme-border, #ebdcc5)", borderRadius: "10px", padding: "12px" }}>
                    <h3 style={{ margin: "0 0 10px 0", fontSize: "0.85rem", fontWeight: 700, color: "var(--ui-theme-link, #78551f)", display: "flex", alignItems: "center", gap: "6px" }}>
                        <User size={15} /> {uiCopy("ខាងកូនកំលោះ", "Groom’s side")}
                    </h3>
                    <div className="pe-form-group" style={{ marginBottom: "8px" }}>
                        <label className="pe-label" style={{ fontSize: "0.78rem" }}>{uiCopy("លោកឪពុក", "Father")}</label>
                        <input
                            type="text"
                            className="pe-input"
                            value={authoredForm.groomFather || ""}
                            onChange={(e) => update("groomFather", e.target.value)}
                            placeholder={uiCopy("លោក ឃុន ស៊ីវខេង", "Mr. Khun Sivkheng")}
                        />
                    </div>
                    <div className="pe-form-group" style={{ marginBottom: 0 }}>
                        <label className="pe-label" style={{ fontSize: "0.78rem" }}>{uiCopy("អ្នកម្តាយ", "Mother")}</label>
                        <input
                            type="text"
                            className="pe-input"
                            value={authoredForm.groomMother || ""}
                            onChange={(e) => update("groomMother", e.target.value)}
                            placeholder={uiCopy("លោកស្រី គុយ ដាលី", "Mrs. Kuy Daly")}
                        />
                    </div>
                </div>

                {/* Bride's Family */}
                <div className="studio-family-card" style={{ background: "var(--ui-theme-subtle, #fdfbf7)", border: "1px solid var(--ui-theme-border, #ebdcc5)", borderRadius: "10px", padding: "12px" }}>
                    <h3 style={{ margin: "0 0 10px 0", fontSize: "0.85rem", fontWeight: 700, color: "var(--ui-theme-link, #78551f)", display: "flex", alignItems: "center", gap: "6px" }}>
                        <Heart size={15} /> {uiCopy("ខាងកូនក្រមុំ", "Bride’s side")}
                    </h3>
                    <div className="pe-form-group" style={{ marginBottom: "8px" }}>
                        <label className="pe-label" style={{ fontSize: "0.78rem" }}>{uiCopy("លោកឪពុក", "Father")}</label>
                        <input
                            type="text"
                            className="pe-input"
                            value={authoredForm.brideFather || ""}
                            onChange={(e) => update("brideFather", e.target.value)}
                            placeholder={uiCopy("លោក ឡាំ គីមឡុង", "Mr. Lam Kimlong")}
                        />
                    </div>
                    <div className="pe-form-group" style={{ marginBottom: 0 }}>
                        <label className="pe-label" style={{ fontSize: "0.78rem" }}>{uiCopy("អ្នកម្តាយ", "Mother")}</label>
                        <input
                            type="text"
                            className="pe-input"
                            value={authoredForm.brideMother || ""}
                            onChange={(e) => update("brideMother", e.target.value)}
                            placeholder={uiCopy("លោកស្រី ឡេង​ យ៉ុងស៊ី", "Mrs. Leng Yongsy")}
                        />
                    </div>
                </div>
            </div>
        </div>
    );

    const renderInvitationSection = () => (
        <div className="pe-section-card" key="invitation">
            <h4 className="pe-section-heading">
                <span className="pe-sec-icon-badge">
                    <Mail size={17} />
                </span>
                <span>{flowConfig.labels.invitationSection || t("secMessage") || uiCopy("សារលិខិតអញ្ជើញ", "The invitation")}</span>
            </h4>

            {flowConfig.features.messageTitle !== false && <div className="pe-form-group">
                <label className="pe-label">
                    <span className="pe-label-icon"><FileText size={15} /></span>
                    {t("messageTitle") || uiCopy("ចំណងជើងសារ", "Message kicker")}
                </label>
                <input
                    type="text"
                    className="pe-input"
                    name="messageTitle" value={authoredForm.messageTitle}
                    onChange={(e) => update("messageTitle", e.target.value)}
                    placeholder={uiCopy("ដំណឹងអាពាហ៍ពិពាហ៍", "Wedding announcement")}
                />
            </div>}

            <div className="pe-form-group">
                <label className="pe-label">
                    <span className="pe-label-icon"><Mail size={15} /></span>
                    {t("messageText") || uiCopy("អត្ថបទសារអញ្ជើញ", "Invitation message")}
                </label>
                <StudioTextEditor english={englishUI}
                    className="pe-textarea"
                    rows="6"
                    name="messageText" value={authoredForm.messageText}
                    onChange={(e) => update("messageText", e.target.value)}
                    placeholder={uiCopy("ឧ. យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ ឯកឧត្តម លោកជំទាវ លោក លោកស្រី...", "e.g. We have the honor to cordially invite you and your family...")}
                />
            </div>
        </div>
    );

    const renderCouplePhotoSection = () => (
        <div className="pe-section-card" key="couplePhoto">
            {floralTemplate && <><StudioUploadField label={uiCopy('រូបកូនកំលោះ', 'Groom portrait')} icon={ImageIcon} image={form.invitationImage} onUpload={event => handleFileUpload(event, (url, file) => { update('invitationImage', url); setPendingInvitationFile(file); })} onRemove={() => { update('invitationImage', ''); setPendingInvitationFile(null); }} /><StudioUploadField label={uiCopy('រូបកូនក្រមុំ', 'Bride portrait')} icon={ImageIcon} image={form.invitationImage2} onUpload={event => handleFileUpload(event, (url, file) => { update('invitationImage2', url); setPendingInvitation2File(file); })} onRemove={() => { update('invitationImage2', ''); setPendingInvitation2File(null); }} /></>}
            <h4 className="pe-section-heading">
                <span className="pe-sec-icon-badge">
                    <Heart size={17} />
                </span>
                <span>{t("secCouple") || uiCopy("រូបថតគូស្នេហ៍", "Couple photo")}</span>
            </h4>

            <StudioUploadField
                label={floralTemplate ? uiCopy("រូបថតគូស្នេហ៍ខាងក្នុង", "Main couple photograph") : t("backgroundImage") || uiCopy("រូបថតគូស្នេហ៍ខាងក្នុង", "Couple / inner photo")}
                icon={ImageIcon}
                image={form.backgroundImage}
                onUpload={(e) => handleFileUpload(e, (url, file) => {
                    update("backgroundImage", url);
                    setPendingBackgroundFile(file);
                })}
                onRemove={() => {
                    update("backgroundImage", "");
                    setPendingBackgroundFile(null);
                }}
                inputRef={bgInputRef}
                hint={uiCopy("រូបគូស្នេហ៍នៅខាងក្នុងសំបុត្រ", "Shown inside the invitation")}
            />
        </div>
    );

    const renderCountdownSection = () => <SaveTheDateEditor form={authoredForm} english={englishUI}
        matcha={flowConfig.matcha} olive={flowConfig.olive}
        supportsOrdering={flowConfig.features.sectionOrdering}
        onChange={patch => setForm(previous => Object.entries(patch).reduce((next, [key, value]) => editLocalizedField(next, activeLangTab === "EN" ? "en" : "km", key, value), previous))} />;

    const renderScheduleSection = () => <WeddingProgramEditor value={form.schedule} programDays={form.programDays} masterDate={form.eventDate} matcha={flowConfig.matcha}
        enabled={form.showSchedule !== false} onEnabled={value => update("showSchedule", value)}
        onChange={(schedule, programDays) => setForm(previous => ({ ...previous, schedule, programDays }))} english={englishUI} />;

    const visibleVenueAddressError = venueAddressError || (activeLangTab === "KH" && publishFieldErrors.venueAddress);
    const renderVenueSection = () => (
        <div className="pe-section-card" key="venue">
            {templateCapabilities(getTemplateById(form.templateId) || {}).cinematicIntro && <label className="pe-label">{uiCopy('ការបង្ហាញផែនទី', 'Map presentation')}<select className="pe-input" value={form.venueMapMode || 'auto'} onChange={e => update('venueMapMode', e.target.value)}>
                <option value="auto">{uiCopy('ប្រើផែនទីដែលបានបន្ថែម', 'Use available map artwork')}</option>
                <option value="illustrated">{uiCopy('ផែនទីគំនូរទីតាំង', 'Illustrated venue map')}</option>
                <option value="sketch">{uiCopy('រូបភាពផែនទី', 'Uploaded sketch map')}</option>
                <option value="embed">{uiCopy('ផែនទីអន្តរកម្ម', 'Interactive Google map')}</option>
                <option value="details">{uiCopy('ព័ត៌មានទីតាំងតែប៉ុណ្ណោះ', 'Venue details only')}</option>
            </select></label>}
            <div className="pe-form-group">
                <label className="pe-label" htmlFor={`${fieldId}-venueName`}>
                    <span className="pe-label-icon"><MapPin size={15} /></span>
                    {t("venue") || uiCopy("ទីតាំងប្រារព្ធពិធី", "Venue name")}
                </label>
                <input
                    type="text"
                    className="pe-input"
                    name="venueName" value={authoredForm.venueName}
                    id={`${fieldId}-venueName`}
                    aria-required="true" aria-invalid={Boolean(activeLangTab === "KH" && publishFieldErrors.venueName) || undefined}
                    aria-describedby={activeLangTab === "KH" && publishFieldErrors.venueName ? `${fieldId}-venueName-error` : undefined}
                    onChange={(e) => update("venueName", e.target.value)}
                    placeholder={uiCopy("ឧ. សណ្ឋាគារ សុខា ភ្នំពេញ", "e.g. Sokha Hotel Phnom Penh")}
                />
                {activeLangTab === "KH" && publishFieldErrors.venueName && <p id={`${fieldId}-venueName-error`} className="workspace-field-error" role="alert">{publishFieldErrors.venueName}</p>}
            </div>

            <div className="pe-form-group">
                <label className="pe-label" htmlFor={`${fieldId}-venueAddress`}>
                    {englishUI ? "Venue address" : "អាសយដ្ឋានទីកន្លែង"}
                </label>
                <input ref={venueAddressInput} id={`${fieldId}-venueAddress`} name="venueAddress" type="text"
                    className="pe-input" value={authoredForm.venueAddress} maxLength={1000} autoComplete="street-address"
                    placeholder={uiCopy("ឧ. ផ្លូវសុធារស សង្កាត់ទន្លេបាសាក់ រាជធានីភ្នំពេញ", "e.g. Sothearos Blvd, Sangkat Tonle Bassac, Phnom Penh")}
                    aria-required="true" aria-invalid={Boolean(visibleVenueAddressError) || undefined}
                    aria-describedby={visibleVenueAddressError ? `${fieldId}-venueAddress-error` : undefined}
                    onChange={e => update("venueAddress", e.target.value)} />
                {visibleVenueAddressError && <p id={`${fieldId}-venueAddress-error`} className="workspace-field-error" role="alert">{visibleVenueAddressError}</p>}
            </div>

            <div className="pe-form-group">
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "8px" }}>
                    <label className="pe-label" style={{ margin: 0 }}>
                        <span className="pe-label-icon"><MapPin size={15} /></span>
                        {t("mapsUrl") || uiCopy("តំណផែនទី Google Maps", "Google Maps link (URL)")}
                    </label>
                    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
                        <button
                            type="button"
                            className="studio-quick-chip studio-quick-chip--info"
                            onClick={handleGetCurrentLocation}
                            disabled={isLocating}
                            title={uiCopy("យកទីតាំងបច្ចុប្បន្នរបស់អ្នក", "Use your current location")}
                        >
                            <MapPin size={13} />
                            {isLocating ? uiCopy("កំពុងស្វែងរក...", "Finding location...") : uiCopy("យកទីតាំងបច្ចុប្បន្ន", "Use current location")}
                        </button>
                        <button
                            type="button"
                            className="studio-quick-chip studio-quick-chip--gold"
                            onClick={handleGenerateMapLink}
                            title={uiCopy("បំលែងឈ្មោះទីតាំងទៅជាតំណផែនទីដោយស្វ័យប្រវត្តិ", "Generate a Google Maps link from the venue name")}
                        >
                            <Zap size={13} />
                            {uiCopy("បង្កើតតំណដោយស្វ័យប្រវត្តិ", "Generate link")}
                        </button>
                        <button
                            type="button"
                            className="studio-quick-chip"
                            onClick={handleSearchMap}
                            title={uiCopy("បើកស្វែងរកលើ Google Maps", "Search on Google Maps")}
                        >
                            <ExternalLink size={13} />
                            {uiCopy("ស្វែងរក / សាកល្បងមើល", "Search / test")}
                        </button>
                    </div>
                </div>
                <input
                    type="text"
                    className="pe-input"
                    name="googleMapUrl" value={form.googleMapUrl}
                    onChange={(e) => {
                        const value = e.target.value;
                        update("googleMapUrl", value);
                        setLocationError(/^https?:\/\//i.test(value) && !isGoogleMapsUrl(value)
                            ? "Link នេះមិនមែនជា Google Maps URL ត្រឹមត្រូវទេ។"
                            : "");
                    }}
                    placeholder={uiCopy("តំណផែនទី ឬឈ្មោះទីតាំង", "Google Maps link or venue name")}
                />
                {locationError && (
                    <div role="alert" className="studio-field-error">
                        {locationError}
                    </div>
                )}
                <div className="studio-field-hint">
                    <span className="pe-location-help-mobile">{uiCopy("ចុចប៊ូតុង 📍 ដើម្បីយកទីតាំងបច្ចុប្បន្ន ឬបិទភ្ជាប់តំណផែនទី", "Tap 📍 to use your current location or paste a Google Maps link")}</span>
                    <span className="pe-location-help-desktop">{uiCopy("បញ្ចូលតំណផែនទី ឬស្វែងរកឈ្មោះទីតាំងរោងការ", "Paste a Google Maps link or search for your venue")}</span>
                </div>
            </div>

            {flowConfig.features.sketchMap !== false && <StudioUploadField
                label={t("sketchMap") || uiCopy("រូបគំនូសប្លង់ទីតាំង", "Venue sketch map")}
                icon={Map}
                image={form.sketchMapImage}
                onUpload={(e) => handleFileUpload(e, (url) => update("sketchMapImage", url))}
                onRemove={() => update("sketchMapImage", null)}
                inputRef={sketchInputRef}
            />}
        </div>
    );

    const renderGallerySection = () => (
        <div className="pe-section-card" key="gallery">
            <div className="studio-section-bar">
                <h4 className="pe-section-heading" style={{ margin: 0 }}>
                    <span className="pe-sec-icon-badge">
                        <Images size={17} />
                    </span>
                    <span>{flowConfig.labels.gallerySection || t("secGallery") || uiCopy("វិចិត្រសាលរូបថត (5–10 រូប)", "Photo gallery (5–10 images)")}</span>
                    <span className="studio-pill-badge studio-pill-badge--accent">
                        {form.photos.filter((p) => Boolean(p?.url)).length} / {form.photos.length} {uiCopy("រូប", "images")}
                    </span>
                </h4>

                <div className="studio-focal-point-actions">
                    {/* Batch upload */}
                    <label
                        className="pe-btn-upload-action studio-quick-chip"
                        title={uiCopy("ជ្រើសរើសរូបថតច្រើនសន្លឹកក្នុងពេលតែមួយ", "Upload multiple photos")}
                    >
                        <UploadCloud size={14} />
                        {uiCopy("ជ្រើសរើសរូបច្រើនសន្លឹក", "Choose multiple photos")}
                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            style={{ display: "none" }}
                            onChange={handleBatchGalleryUpload}
                        />
                    </label>

                    {/* Add slot button up to 10 */}
                    {form.photos.length < 10 && (
                        <button
                            type="button"
                            onClick={addPhotoSlot}
                            className="pe-btn-upload-action studio-quick-chip studio-quick-chip--success"
                            title={uiCopy("បន្ថែមប្រអប់រូបថតថ្មី (អតិបរមា 10 រូប)", "Add image slot (up to 10 images)")}
                        >
                            <Plus size={14} /> {uiCopy("បន្ថែមរូប (", "Add image (")}{form.photos.length}/10)
                        </button>
                    )}
                </div>
            </div>

            <label className="studio-inline-check">
                <input type="checkbox" checked={form.studioSectionVisibility?.gallery !== false} onChange={event => {
                    const gallery = event.target.checked;
                    setForm(previous => ({ ...previous, studioSectionVisibility: { ...previous.studioSectionVisibility, gallery } }));
                }} />
                {uiCopy("បង្ហាញកម្រងរូបថតដល់ភ្ញៀវ", "Show gallery to guests")}
            </label>

            <div className="pe-gallery-grid-clean">
                {form.photos.map((photo, idx) => (
                    <div key={photo.id || idx}>
                    <CleanGalleryItem
                        key={photo.id || `photo-${idx}`}
                        idx={idx}
                        photo={photo}
                        onUpload={(e) => handleFileUpload(e, (url) => updatePhoto(idx, url))}
                        onRemove={() => updatePhoto(idx, "")}
                        canDeleteSlot={form.photos.length > 5}
                        onDeleteSlot={() => removePhotoSlot(idx)}
                    />
                    <div className="studio-reorder"><button type="button" disabled={idx === 0} onClick={() => moveItem("photos", idx, -1)} aria-label={`Move photo ${idx + 1} up`}>↑</button><button type="button" disabled={idx === form.photos.length - 1} onClick={() => moveItem("photos", idx, 1)} aria-label={`Move photo ${idx + 1} down`}>↓</button></div>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderStorySection = () => (
        <div className="pe-section-card" key="story">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                <h4 className="pe-section-heading" style={{ margin: 0, border: "none", paddingBottom: 0, flex: 1, minWidth: 0 }}>
                    <span className="pe-sec-icon-badge">
                        <Heart size={17} />
                    </span>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {uiCopy("ដំណើរនៃក្ដីស្រឡាញ់", "Our love story")}
                    </span>
                </h4>
                <label className="pe-toggle" title={uiCopy("បើក/បិទ ដំណើររឿង", "Toggle love story")} style={{ flexShrink: 0 }}>
                    <input
                        type="checkbox"
                        aria-label={uiCopy("បង្ហាញដំណើរនៃក្ដីស្រឡាញ់", "Show our love story")}
                        checked={form.showStory !== false}
                        onChange={(e) => update("showStory", e.target.checked)}
                    />
                    <span className="pe-toggle-slider" />
                </label>
            </div>

            <div className="studio-section-subrow">
                <span className="studio-pill-badge studio-pill-badge--gold">
                    {authoredForm.storyChapters?.length || 0} {uiCopy("ដំណាក់កាល", "chapters")}
                </span>
                <button
                    type="button"
                    onClick={addStoryItem}
                    className="pe-btn-upload-action studio-quick-chip studio-quick-chip--gold"
                >
                    <Plus size={14} /> {uiCopy("បន្ថែមដំណាក់កាល", "Add chapter")}
                </button>
            </div>

            {form.showStory !== false && (
                <div className="pe-story-list">
                    {(authoredForm.storyChapters || []).map((item, idx) => (
                        <CleanStoryItem
                            key={item.id || `story-${idx}`}
                            idx={idx}
                            item={item}
                            onChange={(key, val) => handleStoryChange(idx, key, val)}
                            onUpload={(e) => handleStoryImageUpload(idx, e)}
                            onRemoveImage={() => handleStoryChange(idx, "image", "")}
                            onDelete={() => removeStoryItem(idx)}
                            canDelete={(authoredForm.storyChapters || []).length > 1}
                        />
                    ))}
                </div>
            )}
        </div>
    );

    const renderDressCodeSection = () => (
        <div className="pe-section-card" key="dressCode">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                <h4 className="pe-section-heading" style={{ margin: 0, border: "none", paddingBottom: 0, flex: 1, minWidth: 0 }}>
                    <span className="pe-sec-icon-badge">
                        <Sparkles size={17} />
                    </span>
                    <span>{flowConfig.labels.dressCodeSection || uiCopy("សម្លៀកបំពាក់", "Dress code")}</span>
                </h4>
                <label className="pe-toggle pe-dress-toggle" title={uiCopy("បើក/បិទ សម្លៀកបំពាក់", "Toggle dress code")} style={{ flexShrink: 0 }}>
                    <input
                        type="checkbox"
                        checked={form.showDressCode !== false}
                        aria-label={uiCopy("បង្ហាញសម្លៀកបំពាក់", "Show dress code")}
                        onChange={(e) => update("showDressCode", e.target.checked)}
                    />
                    <span className="pe-toggle-slider" />
                </label>
            </div>

            {form.showDressCode !== false && (
                <>
                    <div className="pe-grid-2">
                        <div className="pe-form-group">
                            <label className="pe-label" htmlFor={`${fieldId}-dress-name`}>
                                <span className="pe-label-icon"><FileText size={15} /></span>
                                {uiCopy("ឈ្មោះកូដសម្លៀកបំពាក់", "Dress code name")}
                            </label>
                            <input
                                type="text"
                                id={`${fieldId}-dress-name`}
                                className="pe-input"
                                value={authoredForm.dressCode?.name || ""}
                                onChange={(e) => handleDressCodeFieldChange("name", e.target.value)}
                                placeholder={uiCopy("ខ្មែរប្រពៃណី", "Formal Khmer")}
                            />
                        </div>
                        <div className="pe-form-group">
                            <label className="pe-label" htmlFor={`${fieldId}-dress-style`}>
                                <span className="pe-label-icon"><Sparkles size={15} /></span>
                                {uiCopy("រចនាបថ", "Style")}
                            </label>
                            <input
                                type="text"
                                className="pe-input"
                                value={authoredForm.dressCode?.style || ""}
                                id={`${fieldId}-dress-style`}
                                onChange={(e) => handleDressCodeFieldChange("style", e.target.value)}
                                placeholder={uiCopy("ប្រពៃណីដ៏ប្រណិត", "Traditional elegance")}
                            />
                        </div>
                    </div>

                    <div className="pe-form-group">
                        <label className="pe-label" htmlFor={`${fieldId}-dress-description`}>
                            <span className="pe-label-icon"><FileText size={15} /></span>
                            {uiCopy("ការណែនាំសម្លៀកបំពាក់", "Dress code description")}
                        </label>
                        <textarea
                            className="pe-textarea"
                            rows="2"
                            value={authoredForm.dressCode?.description || ""}
                            id={`${fieldId}-dress-description`}
                            onChange={(e) => handleDressCodeFieldChange("description", e.target.value)}
                            placeholder={uiCopy("សូមជ្រើសរើសសម្លៀកបំពាក់តាមពណ៌ដែលបានកំណត់ ដើម្បីបង្កើនភាពស្រស់ស្អាតនៃពិធី...", "Please choose clothing in the suggested colors for our celebration...")}
                        />
                    </div>

                    <div className="pe-form-group">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                            <label className="pe-label" style={{ margin: 0 }}>
                                <span className="pe-label-icon"><Sparkles size={15} /></span>
                                {uiCopy("ក្ដារពណ៌សម្លៀកបំពាក់", "Dress code color palette")}
                            </label>
                            <button
                                type="button"
                                onClick={addDressColor}
                                className="pe-btn-upload-action"
                                style={{ padding: "4px 10px", fontSize: "0.78rem" }}
                            >
                                <Plus size={13} /> {uiCopy("បន្ថែមពណ៌", "Add color")}
                            </button>
                        </div>

                        <div className="studio-dress-color-grid">
                            {(form.dressColors || []).map((color, cIdx) => {
                                const hex = typeof color === "string" ? color : color?.hex || "#D4AF37";
                                const name = typeof color === "string" ? "" : color?.name || "";
                                return (
                                    <div
                                        key={`color-${cIdx}`}
                                        className="studio-color-card"
                                    >
                                        <input
                                            type="color"
                                            className="studio-color-swatch"
                                            value={hex}
                                            onChange={(e) => handleDressColorChange(cIdx, "hex", e.target.value)}
                                            title={uiCopy("ជ្រើសពណ៌", "Choose color")}
                                        />
                                        <div className="studio-color-meta">
                                            <input
                                                type="text"
                                                className="pe-input studio-input-compact"
                                                value={name}
                                                aria-label={uiCopy("ឈ្មោះពណ៌", "Color name") + ` ${cIdx + 1}`}
                                                onChange={(e) => handleDressColorChange(cIdx, "name", e.target.value)}
                                                placeholder={uiCopy("ឈ្មោះពណ៌ (ឧ. មាស)", "Color name (e.g. gold)")}
                                            />
                                            <span className="studio-color-hex">
                                                {hex}
                                            </span>
                                        </div>
                                        {(form.dressColors || []).length > 1 && (
                                            <button
                                                type="button"
                                                className="studio-icon-btn"
                                                onClick={() => removeDressColor(cIdx)}
                                                title={uiCopy("លុបពណ៌នេះ", "Remove color")}
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}
        </div>
    );

    const renderPartySection = () => (
        <div className="pe-section-card" key="party">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                <h4 className="pe-section-heading" style={{ margin: 0, border: "none", paddingBottom: 0, flex: 1, minWidth: 0 }}>
                    <span className="pe-sec-icon-badge">
                        <User size={17} />
                    </span>
                    <span>{flowConfig.labels.partySection || uiCopy("មនុស្សជាទីស្រឡាញ់ ឬក្រុមអម", "Wedding party")}</span>
                </h4>
                <label className="pe-toggle" title={uiCopy("បើក/បិទ ក្រុមអម", "Toggle wedding party")} style={{ flexShrink: 0 }}>
                    <input
                        type="checkbox"
                        aria-label={flowConfig.labels.partySection || uiCopy("បង្ហាញក្រុមអម", "Show wedding party")}
                        checked={form.showParty !== false}
                        onChange={(e) => update("showParty", e.target.checked)}
                    />
                    <span className="pe-toggle-slider" />
                </label>
            </div>

            <div className="studio-section-subrow">
                <span className="studio-pill-badge studio-pill-badge--info">
                    {authoredForm.party?.length || 0} {uiCopy("នាក់", "people")}
                </span>
                <button
                    type="button"
                    onClick={addPartyMember}
                    className="pe-btn-upload-action studio-quick-chip studio-quick-chip--info"
                >
                    <Plus size={14} /> {uiCopy("បន្ថែមសមាជិក", "Add member")}
                </button>
            </div>

            {form.showParty !== false && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {(authoredForm.party || []).map((member, mIdx) => (
                        <div
                            key={member.id || `party-${mIdx}`}
                            className="studio-party-card"
                        >
                            <div className="studio-party-avatar">
                                {member.image ? (
                                    <img src={member.image} alt={member.name} loading="lazy" decoding="async" fetchPriority="low" />
                                ) : (
                                    <div className="studio-party-avatar-empty">
                                        <User size={24} />
                                    </div>
                                )}
                                <label
                                    className={`studio-party-avatar-upload${member.image ? "" : " is-empty"}`}
                                    title={uiCopy("បញ្ចូលរូបថតសមាជិក", "Upload member photo")}
                                >
                                    <UploadCloud size={16} />
                                    <input
                                        type="file"
                                        accept="image/*"
                                        style={{ display: "none" }}
                                        onChange={(e) => handlePartyImageUpload(mIdx, e)}
                                    />
                                </label>
                            </div>

                            <div className="studio-party-fields">
                                <div>
                                    <label className="studio-field-label">{uiCopy("តួនាទី", "Role")}</label>
                                    <input
                                        type="text"
                                        className="pe-input studio-input-compact"
                                        value={member.role || ""}
                                        onChange={(e) => handlePartyChange(mIdx, "role", e.target.value)}
                                        placeholder={uiCopy("កូនកំលោះកិត្តិយស", "Best man")}
                                    />
                                </div>
                                <div>
                                    <label className="studio-field-label">{uiCopy("ឈ្មោះ", "Name")}</label>
                                    <input
                                        type="text"
                                        className="pe-input studio-input-compact"
                                        value={member.name || ""}
                                        onChange={(e) => handlePartyChange(mIdx, "name", e.target.value)}
                                        placeholder={uiCopy("ឈ្មោះសមាជិក", "Member name")}
                                    />
                                </div>
                            </div>

                            <button
                                type="button"
                                className="studio-icon-btn"
                                onClick={() => removePartyMember(mIdx)}
                                title={uiCopy("លុបសមាជិកនេះ", "Remove member")}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    const renderFaqSection = () => (
        <div className="pe-section-card" key="faq">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                <h4 className="pe-section-heading" style={{ margin: 0, border: "none", paddingBottom: 0, flex: 1, minWidth: 0 }}>
                    <span className="pe-sec-icon-badge">
                        <FileText size={17} />
                    </span>
                    <span>{flowConfig.labels.faqSection || uiCopy("សំណួរញឹកញាប់ និងចំណាំសម្រាប់ភ្ញៀវ", "Guest notes & FAQ")}</span>
                </h4>
                <label className="pe-toggle" title={uiCopy("បើក/បិទ សំណួរញឹកញាប់", "Toggle frequently asked questions")} style={{ flexShrink: 0 }}>
                    <input
                        type="checkbox"
                        aria-label={flowConfig.labels.faqSection || uiCopy("បង្ហាញសំណួរញឹកញាប់", "Show guest notes & FAQ")}
                        checked={form.showFaq !== false}
                        onChange={(e) => update("showFaq", e.target.checked)}
                    />
                    <span className="pe-toggle-slider" />
                </label>
            </div>

            <div className="studio-section-subrow">
                <span className="studio-pill-badge studio-pill-badge--accent">
                    {authoredForm.faq?.length || 0} {uiCopy("សំណួរ", "questions")}
                </span>
                <button
                    type="button"
                    onClick={addFaqItem}
                    className="pe-btn-upload-action studio-quick-chip studio-quick-chip--accent"
                >
                    <Plus size={14} /> {uiCopy("បន្ថែមសំណួរ", "Add question")}
                </button>
            </div>

            {form.showFaq !== false && (
                <div className="studio-faq-list">
                    {(authoredForm.faq || []).map((faqItem, fIdx) => (
                        <div
                            key={faqItem.id || `faq-${fIdx}`}
                            className="studio-faq-card"
                        >
                            <div className="studio-faq-head">
                                <span className="studio-faq-title">
                                    {uiCopy("សំណួរទី", "Question")} {fIdx + 1}
                                </span>
                                <button
                                    type="button"
                                    className="studio-icon-btn"
                                    onClick={() => removeFaqItem(fIdx)}
                                    title={uiCopy("លុបសំណួរនេះ", "Remove question")}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                            <input
                                type="text"
                                className="pe-input studio-input-compact"
                                value={faqItem.q || ""}
                                onChange={(e) => handleFaqChange(fIdx, "q", e.target.value)}
                                placeholder={uiCopy("តើមានចំណតរថយន្ត និងម៉ូតូដែរឬទេ?", "Is there parking for cars and motorbikes?")}
                            />
                            <textarea
                                className="pe-textarea studio-textarea-compact"
                                rows="2"
                                value={faqItem.a || ""}
                                onChange={(e) => handleFaqChange(fIdx, "a", e.target.value)}
                                placeholder={uiCopy("បាទ/ចាស មានចំណតធំទូលាយដោយឥតគិតថ្លៃ...", "Yes, free parking is available...")}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    const renderKhqrSection = () => (
        <div className="pe-section-card" key="khqr">
            <h4 className="pe-section-heading">
                <span className="pe-sec-icon-badge">
                    <QrCode size={17} />
                </span>
                <span>{flowConfig.labels.khqrSection || t("secKhqr") || uiCopy("កូដសម្រាប់ផ្ញើចងដៃ", "Gift payment QR")}</span>
            </h4>

            <div className="pe-grid-2">
                {/* Dollar QR */}
                <div>
                    <StudioUploadField
                        label={t("qrDollar") || uiCopy("កូដចងដៃជាប្រាក់ដុល្លារ ($)", "USD gift QR ($)")}
                        icon={QrCode}
                        image={form.khqrDollar?.qrUrl}
                        onUpload={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                                validateGiftQrFile(file).then((res) => {
                                    if (res && !res.skipped) setQrValidation((prev) => ({ ...prev, usd: res }));
                                });
                            }
                            handleFileUpload(e, (url) =>
                                update("khqrDollar", { ...form.khqrDollar, qrUrl: url, isDemo: false })
                            );
                        }}
                        onRemove={() => {
                            setQrValidation((prev) => ({ ...prev, usd: null }));
                            update("khqrDollar", { ...form.khqrDollar, qrUrl: "", isDemo: false });
                        }}
                        inputRef={qrDollarInputRef}
                        hint="រូបភាព QR កូដប្រាក់ដុល្លារ ($)"
                    />
                    {qrValidation.usd && !qrValidation.usd.skipped && (
                        <p className={`studio-qr-validation ${qrValidation.usd.ok ? 'is-ok' : 'is-warn'}`} role="status">
                            {qrValidation.usd.ok ? uiCopy(qrValidation.usd.infoKm, qrValidation.usd.infoEn) : uiCopy(qrValidation.usd.warningKm, qrValidation.usd.warningEn)}
                        </p>
                    )}
                    <div className="pe-form-group" style={{ marginTop: 8 }}>
                        <label className="pe-label">
                            {uiCopy("ឈ្មោះធនាគារ និងឈ្មោះគណនី ($)", "Bank & Account Holder (USD)")}
                            <input
                                type="text"
                                className="pe-input"
                                value={form.khqrDollar?.bankName || ""}
                                placeholder="e.g. ABA Bank · SOK DARA"
                                onChange={(e) => update("khqrDollar", { ...form.khqrDollar, bankName: e.target.value, isDemo: false })}
                            />
                        </label>
                    </div>
                </div>

                {/* Riel QR */}
                <div>
                    <StudioUploadField
                        label={t("qrRiel") || uiCopy("កូដចងដៃជាប្រាក់រៀល (៛)", "KHR gift QR")}
                        icon={QrCode}
                        image={form.khqrRiel?.qrUrl}
                        onUpload={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                                validateGiftQrFile(file).then((res) => {
                                    if (res && !res.skipped) setQrValidation((prev) => ({ ...prev, khr: res }));
                                });
                            }
                            handleFileUpload(e, (url) =>
                                update("khqrRiel", { ...form.khqrRiel, qrUrl: url, isDemo: false })
                            );
                        }}
                        onRemove={() => {
                            setQrValidation((prev) => ({ ...prev, khr: null }));
                            update("khqrRiel", { ...form.khqrRiel, qrUrl: "", isDemo: false });
                        }}
                        inputRef={qrRielInputRef}
                        hint="រូបភាព QR កូដប្រាក់រៀល (៛)"
                    />
                    {qrValidation.khr && !qrValidation.khr.skipped && (
                        <p className={`studio-qr-validation ${qrValidation.khr.ok ? 'is-ok' : 'is-warn'}`} role="status">
                            {qrValidation.khr.ok ? uiCopy(qrValidation.khr.infoKm, qrValidation.khr.infoEn) : uiCopy(qrValidation.khr.warningKm, qrValidation.khr.warningEn)}
                        </p>
                    )}
                    <div className="pe-form-group" style={{ marginTop: 8 }}>
                        <label className="pe-label">
                            {uiCopy("ឈ្មោះធនាគារ និងឈ្មោះគណនី (៛)", "Bank & Account Holder (KHR)")}
                            <input
                                type="text"
                                className="pe-input"
                                value={form.khqrRiel?.bankName || ""}
                                placeholder="e.g. ACLEDA Bank · SOK DARA"
                                onChange={(e) => update("khqrRiel", { ...form.khqrRiel, bankName: e.target.value, isDemo: false })}
                            />
                        </label>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderClosingSection = () => (
        <div className="pe-section-card" key="closing">
            <div className="studio-flat-group-head" style={{ marginBottom: 10 }}>
                <h4 className="pe-section-heading" style={{ margin: 0 }}>
                    <span className="pe-sec-icon-badge">
                        <Gift size={17} />
                    </span>
                    <span>{flowConfig.labels.closingSection || t("secThankYou") || uiCopy("សារថ្លែងអំណរគុណ", "Thank-you message")}</span>
                </h4>
                <span className="studio-locked-badge">
                    <Lock size={12} aria-hidden="true" />
                    <span>{uiCopy("ផ្នែកបញ្ចប់ — មិនអាចលុបបាន", "Final Closing Section — Required")}</span>
                </span>
            </div>

            <div className="pe-form-group">
                <label className="pe-label">
                    <span className="pe-label-icon"><FileText size={15} /></span>
                    {t("thankYouTitle") || uiCopy("ចំណងជើងសារអរគុណ", "Thank-you title")}
                </label>
                <input
                    type="text"
                    className="pe-input"
                    name="thankYouTitle" value={authoredForm.thankYouTitle}
                    onChange={(e) => update("thankYouTitle", e.target.value)}
                    placeholder={uiCopy("សារថ្លែងអំណរគុណ", "Thank-you message")}
                />
            </div>

            <div className="pe-form-group">
                <label className="pe-label">
                    <span className="pe-label-icon"><Gift size={15} /></span>
                    {t("thankYouText") || uiCopy("អត្ថបទសារអរគុណ", "Thank-you message")}
                </label>
                <textarea
                    className="pe-textarea"
                    rows="4"
                    name="thankYouText" value={authoredForm.thankYouText}
                    onChange={(e) => update("thankYouText", e.target.value)}
                    placeholder={uiCopy("វត្តមាន និងពរជ័យរបស់លោកអ្នក គឺជាអំណោយដ៏មានតម្លៃសម្រាប់យើងខ្ញុំ...", "Your presence and blessings are a precious gift to us...")}
                />
            </div>

            <div className="studio-divider-dashed" />

            <div className="pe-form-group">
                <label className="pe-label">
                    <span className="pe-label-icon"><FileText size={15} /></span>
                    {t("apologyTitle") || uiCopy("ចំណងជើងលិខិតសូមអភ័យទោស", "Apology title")}
                </label>
                <input
                    type="text"
                    className="pe-input"
                    name="apologyTitle" value={authoredForm.apologyTitle}
                    onChange={(e) => update("apologyTitle", e.target.value)}
                    placeholder={uiCopy("លិខិតសូមអភ័យទោស", "Apology message")}
                />
            </div>

            <div className="pe-form-group">
                <label className="pe-label">
                    <span className="pe-label-icon"><Heart size={15} /></span>
                    {t("apologyText") || uiCopy("អត្ថបទសូមអភ័យទោស", "Apology message")}
                </label>
                <textarea
                    className="pe-textarea"
                    rows="4"
                    name="apologyText" value={authoredForm.apologyText}
                    onChange={(e) => update("apologyText", e.target.value)}
                    placeholder={uiCopy("យើងខ្ញុំសូមអភ័យទោសក្នុងករណីពុំបានជូនសំបុត្រអញ្ជើញដោយផ្ទាល់...", "Please accept our apologies if we could not deliver your invitation in person...")}
                />
            </div>

            <div className="studio-divider-dashed" />

            <div className="pe-grid-2">
                <label className="pe-label">
                    Telegram URL
                    <input
                        type="url"
                        className="pe-input"
                        placeholder="https://t.me/..."
                        value={form.contact?.telegram || ""}
                        onChange={(e) => update("contact", { ...(form.contact || {}), telegram: e.target.value })}
                    />
                </label>
                <label className="pe-label">
                    TikTok URL
                    <input
                        type="url"
                        className="pe-input"
                        placeholder="https://tiktok.com/@..."
                        value={form.contact?.tiktok || ""}
                        onChange={(e) => update("contact", { ...(form.contact || {}), tiktok: e.target.value })}
                    />
                </label>
                <label className="pe-label">
                    Facebook URL
                    <input
                        type="url"
                        className="pe-input"
                        placeholder="https://facebook.com/..."
                        value={form.contact?.facebook || ""}
                        onChange={(e) => update("contact", { ...(form.contact || {}), facebook: e.target.value })}
                    />
                </label>
                <label className="pe-label">
                    Instagram URL
                    <input
                        type="url"
                        className="pe-input"
                        placeholder="https://instagram.com/..."
                        value={form.contact?.instagram || ""}
                        onChange={(e) => update("contact", { ...(form.contact || {}), instagram: e.target.value })}
                    />
                </label>
            </div>
        </div>
    );

    const renderLanguageModeSection = () => (
        <div className="pe-section-card" key="languageMode">
            <h4 className="pe-section-heading">
                <span className="pe-sec-icon-badge">
                    <Globe size={17} />
                </span>
                <span>{t("secLangMode") || uiCopy("ភាសាសំបុត្រអញ្ជើញ", "Invitation language")}</span>
            </h4>
            <div className="pe-form-group">
                <label className="pe-label" htmlFor={`${fieldId}-languageMode`}>
                    <span className="pe-label-icon"><Globe size={15} /></span>
                    {uiCopy("ភាសាបង្ហាញក្នុងសំបុត្រ", "Invitation language")}
                </label>
                <select
                    id={`${fieldId}-languageMode`}
                    className="pe-select"
                    value={form.languageMode}
                    onChange={(e) => update("languageMode", e.target.value)}
                >
                    <option value="KH">{uiCopy("ភាសាខ្មែរ", "Khmer")}</option>
                    <option value="EN">{uiCopy("ភាសាអង់គ្លេស", "English")}</option>
                    <option value="BILINGUAL">{uiCopy("ភាសាខ្មែរ និងអង់គ្លេស", "Khmer and English")}</option>
                </select>
            </div>
        </div>
    );

    const renderWordingPresets = wordingSection => (
        <div className="studio-message-presets">
            <label>
                {uiCopy("ជម្រើសឃ្លាគំរូ", "Editable wording preset")}
                <select value={wordingPresetId(wordingPreset)} onChange={e => setWordingPreset(e.target.value)}>
                    {Object.keys(WORDING_PRESET_LABELS).map(id => (
                        <option key={id} value={id}>
                            {getWordingPresetLabel(id, englishUI ? 'en' : 'km')}
                        </option>
                    ))}
                </select>
            </label>
            <p>{WORDING_PRESETS[wordingPresetId(wordingPreset)][activeLangTab === 'EN' ? 'en' : 'km'][wordingSection === 'invitation' ? 'messageText' : 'thankYouText']}</p>
            {wordingError && <p role="alert">{wordingError}</p>}
            <button type="button" onClick={async () => {
                if (!await feedback.confirm({ title: uiCopy('ប្ដូរឃ្លាសំបុត្រអញ្ជើញ', 'Replace invitation wording'), message: uiCopy("ជំនួសឃ្លានៅក្នុងផ្នែកនេះដោយឃ្លាគំរូដែលបានជ្រើសរើស?", "Replace the wording in this section with the selected preset?") })) return;
                const locale = activeLangTab === 'EN' ? 'en' : 'km';
                const selected = WORDING_PRESETS[wordingPresetId(wordingPreset)][locale];
                const keys = wordingSection === 'invitation'
                    ? (flowConfig.features.messageTitle === false ? ['messageText'] : ['messageTitle', 'messageText'])
                    : ['thankYouTitle', 'thankYouText', 'apologyTitle', 'apologyText'];
                const values = { guest_honorific: '', guest_name: authoredForm.guestName || '', groom_name: authoredForm.groomName, bride_name: authoredForm.brideName, event_date: authoredForm.eventDateText || form.eventDate, event_time: form.eventTime, venue_name: authoredForm.venueName, venue_address: authoredForm.venueAddress };
                const resolved = keys.map(key => [key, interpolateWording(selected[key], values)]);
                const missing = resolved.flatMap(([, result]) => result.missing);
                if (missing.length) {
                    const tokenLabels = {
                        groom_name: { km: 'ឈ្មោះកូនកំលោះ', en: 'groom name' },
                        bride_name: { km: 'ឈ្មោះកូនក្រមុំ', en: 'bride name' },
                        venue_name: { km: 'ទីតាំងកម្មវិធី', en: 'venue name' },
                        venue_address: { km: 'អាសយដ្ឋានទីតាំង', en: 'venue address' },
                        event_date: { km: 'កាលបរិច្ឆេទកម្មវិធី', en: 'event date' },
                        event_time: { km: 'ពេលវេលាកម្មវិធី', en: 'event time' },
                        guest_name: { km: 'ឈ្មោះភ្ញៀវ', en: 'guest name' },
                        guest_honorific: { km: 'ងារកិត្តិយសភ្ញៀវ', en: 'guest honorific' },
                    };
                    const missingLabels = missing.map(m => (englishUI ? (tokenLabels[m]?.en || m) : (tokenLabels[m]?.km || m)));
                    setWordingError((englishUI ? 'Complete these values before applying: ' : 'សូមបំពេញព័ត៌មានទាំងនេះមុននឹងប្រើប្រាស់៖ ') + [...new Set(missingLabels)].join(', '));
                    return;
                }
                setWordingError('');
                setForm(previous => {
                    let next = previous;
                    for (const [key, result] of resolved) next = editLocalizedField(next, locale, key, result.text);
                    // Legacy English-only rows keep their existing publish contract until
                    // the author deliberately starts a separate Khmer version.
                    if (!next.localizedContentV1) return next;
                    return { ...next, localizedContentV1: { ...localeContent(next), [locale]: { ...localeContent(next)[locale], presetId: wordingPreset } } };
                });
            }}>{uiCopy("ប្រើឃ្លាសុភាព", "Apply formal wording")}</button>
        </div>
    );

    const renderOptionalTool = (tool) => (
        <Suspense fallback={<p role="status">{uiCopy('កំពុងផ្ទុកឧបករណ៍កែសម្រួល…', 'Loading editing tools…')}</p>}>
            {tool}
        </Suspense>
    );

    const sectionRenderers = {
        palaceNames: () => <fieldset className="pe-section-card">
            <legend>{uiCopy("ឈ្មោះខ្លីសម្រាប់ផ្ទាំងបើក", "Short names for the opening")}</legend>
            {[
                ["groomShortName", "ឈ្មោះកូនកំលោះ (ខ្មែរ)", "Groom (Khmer)"],
                ["brideShortName", "ឈ្មោះកូនក្រមុំ (ខ្មែរ)", "Bride (Khmer)"],
                ["groomShortNameEn", "ឈ្មោះកូនកំលោះ (អង់គ្លេស)", "Groom (English)"],
                ["brideShortNameEn", "ឈ្មោះកូនក្រមុំ (អង់គ្លេស)", "Bride (English)"],
            ].map(([key, km, en]) => <label className="pe-label" key={key}>{uiCopy(km, en)}
                <input className="pe-input" maxLength={40} value={form.invitationStyleV1?.[key] || ""}
                    onChange={event => update("invitationStyleV1", { ...form.invitationStyleV1, version: 1, [key]: event.target.value })} />
            </label>)}
        </fieldset>,
        invitationStyles: () => renderOptionalTool(<InvitationStyleEditor form={form} update={update} capabilities={flowConfig.features} english={englishUI} eventId={invitation?.backendInvitationId || invitationId} />),
        cinematicIntro: () => renderOptionalTool(<CinematicIntroEditor royalGarden={(form.templateCode || form.templateId) === 'royal-garden-cinematic'} value={form.cinematicIntro} photos={form.photos} english={englishUI} onChange={change => setForm(previous => ({ ...previous, cinematicIntro: change(previous.cinematicIntro) }))} />),
        eventInfo: renderEventInfoSection,
        music: renderMusicSection,
        preWeddingVideo: () => renderOptionalTool(<PreWeddingVideoEditor eventId={invitation?.backendInvitationId || invitationId} value={form.preWeddingVideo} onChange={value => update("preWeddingVideo", value)} english={englishUI}
            presentation={templateCapabilities(getTemplateById(form.templateId) || {}).cinematicIntro ? form.informationScene?.video || {} : undefined}
            onPresentationChange={video => update('informationScene', { ...form.informationScene, video })} />),
        appearance: () => flowConfig.creativeDocument
            ? renderOptionalTool(<CreativeAppearance document={flowConfig.creativeDocument} value={form.creativeOverrides ?? {}}
                onChange={value => update("creativeOverrides", value)} english={englishUI} />)
            : <StudioAppearance form={form} update={update}
            supportsPalette={templateCapabilities(getTemplateById(form.templateId) || { id: form.templateId }).appearance} />,
        cover: renderCoverSection,
        family: renderFamilySection,
        invitation: renderInvitationSection,
        couplePhoto: renderCouplePhotoSection,
        countdown: renderCountdownSection,
        schedule: renderScheduleSection,
        venue: renderVenueSection,
        gallery: renderGallerySection,
        story: renderStorySection,
        dressCode: renderDressCodeSection,
        party: renderPartySection,
        faq: renderFaqSection,
        khqr: renderKhqrSection,
        menu: () => renderOptionalTool(<EventMenuEditor invitationId={invitation?.backendInvitationId || invitationId} wedding={(invitation?.eventType || form.eventType || "WEDDING") === "WEDDING"} value={form.eventMenuV1} onChange={v => update("eventMenuV1", v)} english={englishUI} />),
        rsvpSettings: () => renderOptionalTool(
            <RsvpSettingsEditor
                value={form.rsvpConfig}
                onChange={v => update("rsvpConfig", v)}
                enabled={form.studioSectionVisibility?.rsvp !== false}
                onEnabled={checked => update("studioSectionVisibility", { ...(form.studioSectionVisibility || {}), rsvp: checked })}
                english={englishUI}
            />
        ),
        wishes: () => renderOptionalTool(
            <WishesSettingsEditor
                value={form.wishesConfig}
                onChange={v => update("wishesConfig", v)}
                enabled={form.studioSectionVisibility?.wishes !== false}
                onEnabled={checked => update("studioSectionVisibility", { ...(form.studioSectionVisibility || {}), wishes: checked })}
                eventId={invitation?.backendInvitationId || invitationId}
                english={englishUI}
            />
        ),
        seating: () => renderOptionalTool(
            <>
            {(flowConfig.matcha || flowConfig.olive) && <label className="pe-label">
                <input type="checkbox" checked={form.studioSectionVisibility?.ticket !== false}
                    onChange={event => update("studioSectionVisibility", { ...form.studioSectionVisibility, ticket: event.target.checked })} />
                {uiCopy("បង្ហាញកាតឌីជីថលសម្រាប់ភ្ញៀវដែលមានសិទ្ធិ", "Show the digital ticket to eligible guests")}
            </label>}
            <SeatingStudioCard
                eventId={invitation?.backendInvitationId || invitationId}
                slug={invitation?.slug}
                welcomeToken={invitation?.welcomeToken}
                templateCode={form.templateCode || form.templateId}
                english={englishUI}
            />
            </>
        ),
        memories: () => renderOptionalTool(
            <MemoriesStudioCard
                eventId={invitation?.backendInvitationId || invitationId}
                enabled={form.studioSectionVisibility?.memories === true}
                onEnabled={checked => update("studioSectionVisibility", { ...(form.studioSectionVisibility || {}), memories: checked })}
                english={englishUI}
            />
        ),
        closing: renderClosingSection,
        languageMode: renderLanguageModeSection,
    };

    const renderSectionContent = sectionKey => (
        <div>{["invitation", "closing"].includes(sectionKey) && renderWordingPresets(sectionKey)}{sectionRenderers[sectionKey]?.()}
                                    {sectionKey === 'family' && <FamilyDesignEditor form={form} locale={activeLangTab === 'EN' ? 'en' : 'km'} onChange={update} supported={flowConfig.features.familyLayout} english={englishUI} eventType={invitation?.eventType || form.eventType || 'WEDDING'} />}
                                    {sectionKey === 'cover' && !floralTemplate && <MonogramEditor value={form.coupleMonogram} onChange={value => update('coupleMonogram', value)} entitled={workspace?.access?.ownerFeatures?.includes('COUPLE_MONOGRAM') === true} supported={flowConfig.features.monogram} english={englishUI} />}
                                    {sectionKey === 'venue' && flowConfig.features.illustratedMap && <IllustratedMapEditor value={form.illustratedMap} onChange={value => update('illustratedMap', value)} locale={activeLangTab === 'EN' ? 'en' : 'km'} onUndo={studio.undo} onRedo={studio.redo} canUndo={studio.canUndo} canRedo={studio.canRedo} onSave={() => studio.flush({ deliberate: true })} savedValue={studio.savedValue?.illustratedMap ?? null} savePhase={studio.phase} saveError={studio.error} />}</div>
    );

    return (
        <div ref={editorRoot} className="pe-editor-root invitation-studio" role="main" onFocusCapture={event => {
            if (event.target.closest(".pe-editor-column") && event.target.matches("input,textarea,select,button")) lastEditorField.current = event.target;
        }}>

            {(() => {
                const selectedName = getTemplateById(form.templateId)?.name || invitation?.templateName || form.templateId;
                const modeLabel = flowConfig.mode === "advanced" ? uiCopy("របៀបកម្រិតខ្ពស់", "Advanced Mode") : uiCopy("របៀបសាមញ្ញ", "Simple Mode");
                const toolbar = <StudioToolbar canEdit={canEdit} title={authoredForm.title} templateName={flowConfig.mode ? `${selectedName} · ${modeLabel}` : selectedName}
                    english={englishUI} studio={studio} saving={isSaving} publishing={isPublishing} published={published}
                    canPublish={canPublish}
                    onTemplate={() => setIsTemplateModalOpen(true)} onPreview={openPreview} previewStore={previewOpenStoreRef.current} onPublish={reviewPublication} onShare={() => setShareOpen(true)}
                    onBack={() => navigate(params.eventId ? `/app/events/${params.eventId}` : invitationId ? `/app/events/${invitationId}` : "/app/events")} />;
                const mount = params.eventId && document.getElementById("invitation-studio-toolbar");
                return mount ? createPortal(toolbar, mount) : toolbar;
            })()}
            {location.state?.createdEvent && studio.version === 0 && <p className="workspace-notice" role="status">{uiCopy("បានបង្កើតកម្មវិធី។ រក្សាទុកជាពង្រាងឯកជន។", "Event created. Private draft saved.")}</p>}
            {studio.error && <div className="studio-save-error" role="alert"><span>{studio.error}</span>{studio.failure?.status === 403 && <button type="button" onClick={() => feedback.explain(studio.failure, { event: workspace, permission: "MANAGE_INVITATION" })}>{uiCopy('\u1796\u17b7\u1793\u17b7\u178f\u17d2\u1799\u179f\u17b7\u1791\u17d2\u1792\u17b7', 'Review access')}</button>}{!["conflict", "expired", "denied"].includes(studio.phase) && <button type="button" onClick={() => studio.save({ deliberate: true })} disabled={isSaving || !canEdit}>{uiCopy("រក្សាទុកម្ដងទៀត", "Retry save")}</button>}{["conflict", "expired"].includes(studio.phase) && <button type="button" onClick={() => window.location.reload()}>{uiCopy("ផ្ទុកទំព័រឡើងវិញ", "Reload page")}</button>}{["conflict", "expired", "denied"].includes(studio.phase) && <button type="button" onClick={downloadRecoveryDraft}>{uiCopy("ទាញយកពង្រាងមិនទាន់រក្សាទុក", "Download unsaved draft")}</button>}</div>}
            {shareOpen && published && <StudioSharing open onClose={() => setShareOpen(false)} english={englishUI}
                visibility={studio.savedValue?.visibility || invitation?.visibility} publishedUrl={publishedUrl} canPublish={canPublish}
                saving={isSaving || isPublishing} unpublishing={isUnpublishing}
                onPublish={reviewPublication} onUnpublish={unpublishInvitation} />}
            <PublishReview open={publishReviewOpen} onClose={() => setPublishReviewOpen(false)} onConfirm={published ? updatePublishedAccess : publishInvitation} onCheck={checkPublication} english={englishUI} publishing={isPublishing} error={publishError} visibility={form.visibility} onVisibilityChange={nextVis => { setPublishError(""); setForm(prev => ({ ...prev, visibility: nextVis, accessPassword: nextVis === "PASSWORD_PROTECTED" ? prev.accessPassword : "" })); }} accessPassword={form.accessPassword} onPasswordChange={nextPass => { setPublishError(""); setForm(prev => ({ ...prev, accessPassword: nextPass })); }} hasSavedPassword={hasSavedPassword} previewUrl={publishedUrl || (invitation?.slug ? new URL(`/i/${encodeURIComponent(invitation.slug)}`, window.location.origin).href : "")} published={published} demoWarnings={findRemainingSampleFields(form, invitation?.eventType || "WEDDING")} />
            {studio.recovery && <aside className="studio-recovery-banner" role="status">
                <div><strong>{uiCopy('មានពង្រាងដែលអាចស្ដារឡើងវិញ', 'An unfinished draft is available')}</strong><p>{studio.recovery.compatible ? uiCopy('ពង្រាងក្នុងផ្ទាំងនេះមិនទាន់បានរក្សាទុកលើម៉ាស៊ីនមេទេ។ រូបថតបណ្ដោះអាសន្ន និងពាក្យសម្ងាត់មិនត្រូវបានរក្សាទុកទេ។', 'This tab has changes that have not reached the server. Temporary images and passwords are excluded.') : uiCopy('កំណែម៉ាស៊ីនមេបានផ្លាស់ប្ដូរ។ សូមពិនិត្យកំណែថ្មីមុនកែប្រែ។', 'The server version has changed. Review the latest saved version before editing.')}</p></div>
                {studio.recovery.compatible && <button type="button" className="workspace-button primary" disabled={!canEdit || isSaving} onClick={studio.restoreRecovery}>{uiCopy('ស្ដារពង្រាង', 'Restore draft')}</button>}
                <button type="button" className="workspace-button" onClick={studio.discardRecovery}>{uiCopy('បោះបង់ពង្រាង', 'Dismiss draft')}</button>
            </aside>}
            {/* The controls and preview continue to use the original template engine. */}
            <div className="pe-workspace-grid" ref={workspaceGrid} data-has-preview={inlinePreview}>
                <StudioSectionRail store={sectionStoreRef.current} sections={flowConfig.sectionOrder}
                    scrollBodyRef={scrollBodyRef} onChange={handleSectionSelect} english={englishUI} readiness={readiness} />
                {/* CENTER COLUMN: Existing template controls */}
                <div className="pe-editor-column">


                    {/* Neutral Language Sub-Banner */}
                    <div className="pe-lang-sub-banner">
                        <div className="pe-lang-switch-pills">
                            <button
                                type="button"
                                className={`pe-lang-pill-btn ${activeLangTab === "KH" ? "is-active" : ""}`}
                                aria-pressed={activeLangTab === "KH"} onClick={() => { setActiveLangTab("KH"); setWordingPreset(localeContent(form).km.presetId || "formal"); }}
                            >
                                <Globe size={13} /> {t("langKh") || uiCopy("ភាសាខ្មែរ", "Khmer")}
                            </button>
                            <button
                                type="button"
                                className={`pe-lang-pill-btn ${activeLangTab === "EN" ? "is-active" : ""}`}
                                aria-pressed={activeLangTab === "EN"} onClick={() => { setActiveLangTab("EN"); setWordingPreset(localeContent(form).en.presetId || "formal"); }}
                            >
                                <Globe size={13} /> {t("langEn") || uiCopy("អង់គ្លេស", "English")}
                            </button>
                        </div>
                        <details className="studio-authoring-options"><summary>{uiCopy('ភាសា និងការផ្សព្វផ្សាយ', 'Language & publishing')}</summary><fieldset className="studio-authoring-options-body" disabled={!canEdit}>
                        <label>{uiCopy('ភាពមើលឃើញ និងសិទ្ធិមើល', 'Visibility & guest access')}
                          <select value={form.visibility || 'PUBLIC'} onChange={e => {
                            const nextVis = e.target.value;
                            setPublishError('');
                            setForm(previous => ({ ...previous, visibility: nextVis, accessPassword: nextVis === 'PASSWORD_PROTECTED' ? previous.accessPassword : '' }));
                          }}>
                            <option value="PUBLIC">{uiCopy('សាធារណៈ (បើកតាមតំណ)', 'Public link')}</option>
                            <option value="PRIVATE">{uiCopy('ឯកជន (សម្រាប់តែតំណភ្ញៀវផ្ទាល់ខ្លួន)', 'Private (personal guest links only)')}</option>
                            <option value="PASSWORD_PROTECTED">{uiCopy('ការពារដោយពាក្យសម្ងាត់', 'Password protected')}</option>
                          </select>
                        </label>
                        {form.visibility === 'PASSWORD_PROTECTED' && (
                          <label>{uiCopy('ពាក្យសម្ងាត់សំបុត្រអញ្ជើញ', 'Invitation access password')}
                            <input type="password" value={form.accessPassword || ''} autoComplete="new-password"
                              placeholder={hasSavedPassword ? uiCopy('ទុកទទេដើម្បីរក្សាពាក្យសម្ងាត់ចាស់', 'Leave blank to keep saved password') : uiCopy('បញ្ចូលពាក្យសម្ងាត់ថ្មី', 'Enter new password')}
                              onChange={e => setForm(previous => ({ ...previous, accessPassword: e.target.value }))} />
                          </label>
                        )}
                        <small>{activeLangTab}: {JSON.stringify(localeContent(form)[activeLangTab === 'EN' ? 'en' : 'km']) !== JSON.stringify(studio.savedValue ? localeContent(studio.savedValue)[activeLangTab === 'EN' ? 'en' : 'km'] : null) ? uiCopy('មិនទាន់រក្សាទុក', 'Unsaved') : uiCopy('បានរក្សាទុក', 'Saved')} · {uiCopy('អង់គ្លេស៖ ', 'English: ')}{englishReadiness.complete}/{englishReadiness.total}</small>
                        <label className="studio-inline-check"><input type="checkbox" checked={localeContent(form).enabledLocales.includes('en')}
                          disabled={!(workspace ? workspace.isOwner : true) || (!englishReadiness.ready && !localeContent(form).enabledLocales.includes('en'))}
                          onChange={e => setForm(previous => ({ ...previous, localizedContentV1: { ...localeContent(previous), enabledLocales: e.target.checked ? ['km', 'en'] : ['km'], defaultLocale: e.target.checked ? localeContent(previous).defaultLocale : 'km' } }))} />{uiCopy('ផ្សព្វផ្សាយជាភាសាអង់គ្លេស', 'Publish English version')}</label>
                        {form.localizedContentV1 && <label>{uiCopy('ភាសាលំនាំដើមសម្រាប់ភ្ញៀវ', 'Default guest language')}<select value={localeContent(form).defaultLocale} onChange={e => setForm(previous => ({ ...previous, localizedContentV1: { ...localeContent(previous), defaultLocale: e.target.value } }))}><option value="km">{uiCopy('ភាសាខ្មែរ', 'Khmer')}</option>{localeContent(form).enabledLocales.includes('en') && <option value="en">{uiCopy('ភាសាអង់គ្លេស', 'English')}</option>}</select></label>}
                        {activeLangTab === 'EN' && <button type="button" onClick={() => setForm(previous => { let next = previous; for (const key of ['groomName', 'brideName', 'hostName', 'partnerName']) next = editLocalizedField(next, 'en', key, localeContent(previous).km[key] || ''); return next; })}>{uiCopy('ចម្លងឈ្មោះពីភាសាខ្មែរ', 'Copy names from Khmer')}</button>}
                        <LocaleChecklist form={{ ...form, eventType: invitation?.eventType || 'WEDDING', translationCapabilities: flowConfig.features }} locale={activeLangTab === 'EN' ? 'en' : 'km'} english={englishUI}
                          onCopy={key => setForm(previous => editLocalizedField(previous, 'en', key, localeContent(previous).km[key] || ''))}
                          onField={key => { const section = translationSection(key); scrollToStudioSection(section, { deliberate: true }); requestAnimationFrame(() => {
                            const scope = editorRoot.current?.querySelector(`[data-studio-section="${section}"]`);
                            scope?.querySelectorAll('details').forEach(node => { node.open = true; });
                            if (key.startsWith('map.') && key.endsWith('.label')) scope?.querySelector(`[data-map-layer="${CSS.escape(key.slice(4, -6))}"]`)?.click();
                            const escaped = CSS.escape(key);
                            requestAnimationFrame(() => { const node = scope?.querySelector(`[data-translation-key="${escaped}"], [name="${escaped}"]`) || scope?.querySelector('input:not([type=checkbox]), textarea'); node?.focus(); });
                          }); }} />
                        </fieldset></details>
                    </div>

                    <div
                        className="pe-editor-scroll-body"
                        ref={scrollBodyRef}
                        onFocusCapture={e => handleEditorActivity(e, true)}
                        onInputCapture={e => handleEditorActivity(e, false)}
                        onChangeCapture={e => handleEditorActivity(e, false)}
                    >
                        {!canEdit && <div className="workspace-notice" role="alert"><p>{uiCopy('សិទ្ធិបានផ្លាស់ប្ដូរ ឬមិនអាចផ្ទៀងផ្ទាត់បាន។ ការកែប្រែនៅទីនេះ ប៉ុន្តែមិនអាចរក្សាទុក ឬផ្សព្វផ្សាយបានទេ។','Access changed or could not be verified. Your edits remain here; saving and publishing are disabled.')}</p><div className="workspace-actions"><button type="button" className="workspace-button" onClick={() => window.dispatchEvent(new Event('koupreng:access-refresh'))}>{uiCopy('ពិនិត្យសិទ្ធិម្ដងទៀត','Recheck access')}</button><button type="button" className="workspace-button" onClick={downloadRecoveryDraft}>{uiCopy('ទាញយកពង្រាងសង្គ្រោះ','Download recovery draft')}</button></div></div>}
                        <fieldset className="studio-editable-fields" aria-label={uiCopy('វាលសំបុត្រអញ្ជើញ','Invitation fields')} disabled={!canEdit}>
                        <StudioValidationSummary issues={validationIssues} onField={focusValidationIssue} english={englishUI} />
                        {flowConfig.sectionOrder.map((sectionKey) => {
                            if (!sectionRenderers[sectionKey]) return null;
                            const sectionLabel = STUDIO_SECTION_LABELS[sectionKey]?.[englishUI ? 1 : 0] || sectionKey;
                            const isHiddenFromGuests = ["story", "party", "faq", "dressCode", "countdown", "schedule", "gallery"].includes(sectionKey) && previewData.enabledSections[sectionKey] === false;
                            return <section key={sectionKey} data-studio-section={sectionKey} data-studio-group-tab={studioTabForSection(sectionKey).id} className="studio-flat-group" aria-label={sectionLabel}>
                                <header className="studio-flat-group-head">
                                    <h2 className="studio-flat-group-title">{sectionLabel}</h2>
                                    {isHiddenFromGuests && <span className="studio-status">{uiCopy("លាក់ពីភ្ញៀវ", "Hidden from guests")}</span>}
                                </header>
                                <div className="studio-flat-group-body">
                                    {renderSectionContent(sectionKey)}
                                </div>
                            </section>;
                        })}
                        <section data-studio-section="ticketsQr" data-studio-group-tab="ticketsQr" className="studio-flat-group studio-ticket-entry" aria-label={uiCopy("កាតអញ្ជើញ និង QR", "Tickets & QR")}>
                            <header className="studio-flat-group-head">
                                <h2 className="studio-flat-group-title">{uiCopy("កាតអញ្ជើញ និង QR", "Tickets & QR")}</h2>
                            </header>
                            <div className="studio-flat-group-body">
                                <FeatureAccessCard feature="QR_INVITATIONS" permission="MANAGE_INVITATION" ownerOnly />
                                <h3>{uiCopy("រចនាកាត និង QR ភ្ញៀវ", "Ticket design & guest QR")}</h3>
                                <button type="button" className="workspace-button primary" disabled={!workspace?.isOwner || isSaving} onClick={() => openEventTool("tickets/design")}>{uiCopy("រក្សាទុក និងរចនាកាត", "Save & open ticket designer")}</button>
                                <button type="button" className="workspace-button" disabled={!workspace?.can?.("MANAGE_GUESTS") || isSaving} onClick={() => openEventTool("guests")}>{uiCopy("រក្សាទុក និងបើកកាតភ្ញៀវ", "Save & open guest tickets")}</button>
                                <button type="button" className="workspace-button" disabled={!(workspace ? workspace.can?.("MANAGE_GUESTS") : true) || isSaving} onClick={() => openEventTool("rsvp")}>{uiCopy("រក្សាទុក និងបើក RSVP", "Save & open RSVP")}</button>
                                {!workspace?.isOwner && <p>{uiCopy("ម្ចាស់កម្មវិធីគ្រប់គ្រងរចនាកាត។", "The event owner manages ticket appearance.")}</p>}
                            </div>
                        </section>
                        </fieldset>
                    </div>
                </div>

                {inlinePreview && <>
                    <div className="studio-splitter" role="separator" tabIndex={0} aria-orientation="vertical"
                        aria-label={englishUI ? 'Editor and preview size' : 'ទំហំកន្លែងកែសម្រួល និងមើលជាមុន'}
                        aria-valuemin={workspaceSplit.min} aria-valuemax={workspaceSplit.max} aria-valuenow={workspaceSplit.value}
                        aria-valuetext={englishUI ? `${workspaceSplit.value}% editor` : `${workspaceSplit.value}% កន្លែងកែសម្រួល`}
                        {...workspaceSplit.separator}><span /></div>
                    <StudioInlinePreview previewStore={previewOpenStoreRef.current} data={previewData} eventId={invitation?.backendInvitationId || invitationId} catalogVersion={catalogVersion} followStore={followStoreRef.current} onEditSection={editPreviewSection} />
                </>}
            </div>

            {/* Mobile Live Phone Simulator Overlay */}
            <StudioMobilePreviewSheet
                previewStore={previewOpenStoreRef.current}
                englishUI={englishUI}
                eventId={invitation?.backendInvitationId || invitationId}
                previewData={previewData}
                catalogVersion={catalogVersion}
                followStore={followStoreRef.current}
                onClose={closePreview}
            />

            {isTemplateModalOpen && <Suspense fallback={null}><TemplateChooser selectionAllowed={canEdit} templates={catalogTemplates} status={catalogStatus}
                onRetry={() => setCatalogRetry(value => value + 1)} currentId={form.templateId}
                eventType={invitation?.eventType || "WEDDING"} language={form.languageMode || "KH"}
                english={englishUI} onSelect={handleChangeTemplate} onClose={() => setIsTemplateModalOpen(false)} /></Suspense>}


        </div>
    );
}
