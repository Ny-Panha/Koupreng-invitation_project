import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { resolveTemplateRenderer } from "../templates/registry/templateRegistry";
import { isMatchaPresentation } from "../templates/creative/creativeDocument";
import { lazy, memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback, useSyncExternalStore } from "react";
import { Eye, Layers, Signal, Wifi, BatteryFull, Minus, Plus, Smartphone, Monitor, Maximize2, RotateCcw, MousePointerClick, Navigation, Play } from "lucide-react";
import "./LivePhoneSimulator.css";
import { STUDIO_SECTION_LABELS } from "./studio/studioNavigation";
import { getPreviewFollowMeta } from "./studio/previewFollowRegistry";
import { useBackendMessages } from "@/shared/i18n/useBackendMessages";
import { formatTime24toKhmer } from "@/shared/ui/TimePicker";
import { draftToTemplate } from "../wedding-builder/utils/draftToTemplate";
import { buildPreviewUrl, createPreviewSession, iframePreviewChannel, isTrustedPreviewMessage, postPreviewMessage } from "@/shared/preview/previewMessaging";
import { PHONE_PREVIEW } from "@/shared/preview/previewDevices";
import { useEventWorkspace } from '@/features/events/workspace/EventContext';

const LazyTemplateExperience = lazy(() => import("@/features/templates/experience/TemplateExperience"));

function displayKhmerDate(dateStr, languageMode) {
    if (!dateStr) return "";
    try {
        const clean = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
        const d = new Date(`${clean}T00:00:00`);
        if (isNaN(d.getTime())) return dateStr;
        return new Intl.DateTimeFormat(String(languageMode).toLowerCase() === "en" ? "en-US" : "km-KH", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
        }).format(d);
    } catch {
        return dateStr;
    }
}

function LivePhoneSimulator({ data = {}, eventId, catalogVersion = 0, deviceName, followTarget: followTargetProp = null, followStore = null, onEditSection, deferIframe = false }) {
  const uiCopy = useUiCopy();
    const { text: t, lang } = useBackendMessages("invitations");
    const en = lang === "en";
    const workspace = useEventWorkspace();
    const subscribeFollow = useCallback((listener) => (followStore ? followStore.subscribe(listener) : () => {}), [followStore]);
    const getFollowSnapshot = useCallback(() => (followStore ? followStore.get() : null), [followStore]);
    const storeFollowTarget = useSyncExternalStore(subscribeFollow, getFollowSnapshot, getFollowSnapshot);
    const followTarget = followStore ? storeFollowTarget : followTargetProp;
    const followedSection = STUDIO_SECTION_LABELS[followTarget?.section];
    const videoEntitled = workspace?.access?.ownerFeatures?.includes('PRE_WEDDING_VIDEO') === true;
    const [scene, setScene] = useState('entrance');
    const [followEdits, setFollowEdits] = useState(true);
    const [followPaused, setFollowPaused] = useState(false);
    const iframeRef = useRef(null);
    const previewRef = useRef(null);
    const viewportRef = useRef(null);
    const [device, setDevice] = useState("mobile");
    const [zoom, setZoom] = useState("fit");
    const [clickEditing, setClickEditing] = useState(false);
    const [showTools, setShowTools] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
    const [availableSpace, setAvailableSpace] = useState({ width: 480, height: 720 });
    const [iframeReadyToMount, setIframeReadyToMount] = useState(!deferIframe);
    useEffect(() => {
        if (!deferIframe) { setIframeReadyToMount(true); return undefined; }
        let inner = 0;
        const outer = requestAnimationFrame(() => {
            inner = requestAnimationFrame(() => setIframeReadyToMount(true));
        });
        return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
    }, [deferIframe]);
    // Keep the 440 × 860 CSS content viewport stable, including during zoom.
    // The frame is a visual simulation; it does not emulate Safari/iOS hardware.
    const deviceSize = device === "mobile" ? PHONE_PREVIEW : { width: 1216, height: 816 };
    const fitScale = Math.max(.2, Math.min(1, (availableSpace.width - 24) / deviceSize.width, (availableSpace.height - 24) / deviceSize.height));
    const scale = zoom === "fit" ? fitScale : Number(zoom) / 100;

    useLayoutEffect(() => {
        const el = viewportRef.current;
        if (!el) return undefined;
        const measure = (width, height) => {
            if (!width || !height) return;
            setAvailableSpace(prev => (Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1 ? prev : { width, height }));
        };
        // The sheet can paint before its deferred iframe loads. Let the observer
        // measure it without forcing layout during the open interaction.
        if (!deferIframe || typeof ResizeObserver === "undefined") measure(el.clientWidth, el.clientHeight);
        if (typeof ResizeObserver === "undefined") return undefined;
        const observer = new ResizeObserver(([entry]) => {
            measure(entry.contentRect.width, entry.contentRect.height);
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, [deferIframe]);
    const [previewSession] = useState(createPreviewSession);
    const [previewAttempt, setPreviewAttempt] = useState(0);
    const [readyPreview, setReadyPreview] = useState("");
    const handshakenPreview = useRef('');
    const [slowPreview, setSlowPreview] = useState("");
    const attachFrame = useCallback(node => {
        iframeRef.current = node;
        if (!node) return;
        handshakenPreview.current = '';
        setReadyPreview('');
        setSlowPreview('');
    }, []);
    const sendPreview = useCallback((message) => postPreviewMessage(message,
        iframePreviewChannel(iframeRef.current, previewSession)), [previewSession]);

    // `catalogVersion` is a dependency because the first render runs while the
    // template catalog is still fetching — without it the memo keeps the stale
    // KEPT_TEMPLATE (Garden Royal) resolution forever.
    const merged = useMemo(() => {
        void catalogVersion;
        return draftToTemplate(data, data.photos?.map((p) => ({ preview: p.url || p, type: "image" })));
    }, [data, catalogVersion]);

    const templateName = merged?.tpl?.name || merged?.tpl?.style || t("previewTopInfo") || "មើលគំរូធៀបអញ្ជើញ (Live Preview)";
    const templateSlug = merged?.tpl?.code || merged?.tpl?.slug || "";
    const frameTemplate = merged?.tpl?.creativeVersionId != null ? 'creative-canvas' : templateSlug;
    const previewKey = `${frameTemplate}:${templateSlug}:${previewAttempt}`;
    useEffect(() => {
        const timer = setTimeout(() => setSlowPreview(previewKey), 12000);
        return () => clearTimeout(timer);
    }, [previewKey]);

    // Start closed on Cover if template supports gate opening, identical to Admin
    const [isGateOpen, setIsGateOpen] = useState(false);

    const broadcastSync = useCallback(() => {
        if (!iframeRef.current?.contentWindow) return;
        if (merged?.tpl?.creativeVersionId != null) {
            const view = merged.tpl.hostContent;
            const renderer = resolveTemplateRenderer(merged.tpl);
            const isNative = Boolean(renderer.native);
            const matcha = isMatchaPresentation(renderer.creative);
            sendPreview({ type: "LIVE_PREVIEW_SYNC", data: {
                ...(isNative ? { ...view, creativeVersionId: merged.tpl.creativeVersionId } : {}),
                ...(matcha ? {
                    brideFather: view.brideFather, brideMother: view.brideMother, groomFather: view.groomFather, groomMother: view.groomMother,
                    eventTimezone: view.eventTimezone, coverFocalPoint: view.coverFocalPoint, coupleMonogram: view.coupleMonogram,
                    message: view.message, thankYouTitle: view.thankYouTitle, thankYouText: view.thankYouText,
                    invitationStyleV1: view.invitationStyleV1, enabledSections: view.enabledSections, sectionOrder: view.sectionOrder,
                    previewEventId: eventId, previewVideoEntitled: videoEntitled, preWeddingVideo: data.preWeddingVideo,
                } : {}),
                creativeDocument: merged.tpl.creativeDocument, creativeHostPreview: true, creativePremium: merged.tpl.premium,
                creativePreviewKey: previewKey, creativeOverrides: view.creativeOverrides, languageMode: view.languageMode,
                title: view.title, guestName: view.guestName, hostName: view.hostName, groomName: view.groomName, brideName: view.brideName,
                eventDate: view.eventDate, eventTime: view.eventTime, venueName: view.venueName, venueAddress: view.venueAddress,
                googleMapUrl: view.googleMapUrl, storyText: view.storyText, coverImage: view.coverImage,
                schedule: view.schedule, programDays: view.programDays, gallery: view.gallery, gift: view.gift, eventMenuV1: view.eventMenuV1,
            } });
            return;
        }
        try {
            const rawDate = data.eventDate ?? data.event?.date ?? data.weddingDate;
            const draft = { ...data };
            delete draft.accessPassword;
            delete draft.studioTemplateLooks;
            delete draft.studioSectionVisibility;
            const livePayload = {
                ...draft,
                previewEventId: eventId,
                previewVideoEntitled: videoEntitled,
                templateId: templateSlug,
                groomName: data.groomName ?? data.couple?.groom,
                brideName: data.brideName ?? data.couple?.bride,
                groom: data.groomName ?? data.couple?.groom,
                bride: data.brideName ?? data.couple?.bride,
                invitationTitle: data.title ?? data.invitationTitle,
                title: data.title ?? data.invitationTitle,
                invitationSubtitle: data.subtitle ?? data.invitationSubtitle ?? "យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ",
                subtitle: data.subtitle ?? data.invitationSubtitle ?? "យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ",
                messageTitle: data.messageTitle || "",
                messageText: data.messageText || data.message || "",
                message: data.messageText || data.message || "",
                blessingMessage: data.messageText || data.message || "",
                weddingDate: rawDate,
                dateText: rawDate !== undefined ? displayKhmerDate(rawDate, data.languageMode) : (data.eventDateText || data.dateText || ""),
                weddingTime: String(data.languageMode).toLowerCase() === "en" ? (data.eventTime || "") : formatTime24toKhmer(data.eventTime ?? data.event?.ceremonyTime ?? data.weddingTime ?? "") || "",
                receptionTime: String(data.languageMode).toLowerCase() === "en" ? (data.eventTime || "") : formatTime24toKhmer(data.event?.receptionTime ?? data.eventTime ?? data.weddingTime ?? "") || "",
                eventTime: data.eventTime ?? data.event?.ceremonyTime ?? '',
                venueName: data.venueName ?? data.event?.venueName,
                venueAddress: data.venueAddress ?? data.event?.venueAddress,
                googleMapUrl: data.googleMapUrl,
                googleMapsUrl: data.googleMapUrl,
                fontKhmer: data.fontKhmer || "",
                fontLatin: data.fontLatin || "",
                elementFonts: data.elementFonts,
                brandMark: data.brandMarkUrl || data.brandMark,
                showBrandMark: data.showBrandMark !== false,
                guestName: data.guestName || "លោកអ្នក និងក្រុមគ្រួសារ",
                guestLabel: data.guestLabel || "ជូនចំពោះ:",
                showGuestBanner: data.showGuestBanner !== false,
                openingVideoEnabled: data.openingVideoEnabled !== false,
                enabledSections: {
                    story: data.showStory !== false,
                    countdown: data.showCountdown !== false,
                    schedule: data.showSchedule !== false,
                    dressCode: data.showDressCode !== false,
                    party: data.showParty !== false,
                    faq: data.showFaq !== false,
                    ...data.enabledSections,
                },
                groomFather: data.groomFather,
                groomMother: data.groomMother,
                brideFather: data.brideFather,
                brideMother: data.brideMother,
                schedule: data.schedule,
                photos: data.photos,
                galleryImages: (data.photos || []).map((p) => p?.url || p?.preview || (typeof p === "string" ? p : "")).filter(Boolean),
                khqrDollar: data.khqrDollar,
                khqrRiel: data.khqrRiel,
                thankYouTitle: data.thankYouTitle,
                thankYouText: data.thankYouText,
                apologyTitle: data.apologyTitle,
                apologyText: data.apologyText,
                faq: data.faq,
                party: data.party,
                dressCode: data.dressCode,
                dressColors: data.dressColors,
                storyChapters: data.storyChapters,
                storyText: data.storyText,
                musicTrackId: data.musicTrackId,
                musicUrl: data.musicUrl,
                eventMenuV1: data.eventMenuV1,
                sectionOrder: data.sectionOrder,
            };
            sendPreview({ type: "LIVE_PREVIEW_SYNC", data: livePayload });
        } catch {
            // ignore
        }
    }, [data, eventId, videoEntitled, templateSlug, sendPreview, merged, previewKey]);
    useEffect(() => {
        if (handshakenPreview.current !== previewKey) return undefined;
        const frame = requestAnimationFrame(broadcastSync);
        return () => cancelAnimationFrame(frame);
    }, [broadcastSync, previewKey]);

    const handleSetGate = (shouldOpen) => {
        setIsGateOpen(shouldOpen);
        if (iframeRef.current?.contentWindow) {
            try {
                sendPreview({ type: "TOGGLE_GATE", open: shouldOpen, isOpen: shouldOpen });
            } catch {
                // The preview may navigate while the gate state is being sent.
            }
        }
    };

    useEffect(() => {
        const handleMsg = (event) => {
            if (!isTrustedPreviewMessage(event, iframePreviewChannel(iframeRef.current, previewSession))) return;
            if (event.data?.type === "GATE_STATE_CHANGE" || event.data?.type === "GATE_OPENED") {
                setIsGateOpen(Boolean(event.data.open ?? event.data.isOpen));
            }
            if (event.data?.type === "PREVIEW_READY") {
                if (handshakenPreview.current === previewKey) return;
                performance.mark('koupreng:preview-handshake');
                if (deferIframe && performance.getEntriesByName('koupreng:preview-open', 'mark').length) {
                    performance.measure('koupreng:preview-to-handshake', 'koupreng:preview-open', 'koupreng:preview-handshake');
                }
                setReadyPreview(previewKey);
                broadcastSync();
                sendPreview({ type: 'PREVIEW_EDIT_MODE', open: clickEditing });
                handshakenPreview.current = previewKey;
                sendPreview({ type: "TOGGLE_GATE", open: isGateOpen, isOpen: isGateOpen });
            }
            if (event.data?.type === 'EDIT_STUDIO_SECTION' && clickEditing) onEditSection?.(event.data.sectionKey);
            if (event.data?.type === 'PREVIEW_SCENE_STATE') setScene(event.data.data.scene);
            if (event.data?.type === 'PREVIEW_USER_SCROLL') setFollowPaused(true);
        };
        window.addEventListener("message", handleMsg);
        return () => window.removeEventListener("message", handleMsg);
    }, [broadcastSync, isGateOpen, previewSession, sendPreview, previewKey, clickEditing, onEditSection, deferIframe]);

    useEffect(() => {
        if (readyPreview !== previewKey || !followTarget?.section || !followEdits) return;
        if (followPaused && !followTarget.deliberate) return;
        if (followTarget.deliberate && followPaused) setFollowPaused(false);
        const meta = getPreviewFollowMeta(followTarget.section, followTarget.fieldKey);
        const shouldOpenGate = Boolean(meta.requiresOpenGate);
        if (shouldOpenGate && !isGateOpen) {
            setIsGateOpen(true);
            sendPreview({ type: "TOGGLE_GATE", open: true, isOpen: true });
        } else if (!shouldOpenGate && meta.preferClosedGate && isGateOpen) {
            setIsGateOpen(false);
            sendPreview({ type: "TOGGLE_GATE", open: false, isOpen: false });
        }
        sendPreview({
            type: 'PREVIEW_FOCUS_SECTION',
            sectionKey: followTarget.section,
            itemId: followTarget.itemId || undefined,
            fieldKey: followTarget.fieldKey || undefined,
            open: shouldOpenGate,
        });
    }, [followTarget, followEdits, followPaused, isGateOpen, previewKey, readyPreview, sendPreview]);

    // Check if running in headless test environment (Vitest / HappyDOM)
    const isTest = import.meta.env.MODE === "test" || Boolean(globalThis.__vitest_worker__);

    if (!templateSlug) return <aside className="pe-preview-column" role="alert">{uiCopy("មិនអាចបើកគំរូបានទេ។ សូមផ្ទុកបណ្ណាល័យគំរូឡើងវិញ ដើម្បីយកគំរូដែលបានជ្រើសរើស។", "Template unavailable. Reload the catalog to recover your selected template.")}</aside>;

    return (
        <aside ref={previewRef} className="pe-preview-column" aria-label={uiCopy("មើលសំបុត្រអញ្ជើញជាមុន", "Live invitation preview")}>
            {/* Compact Atelier Preview Control Bar */}
            <div className="pe-preview-top-bar">
                {templateSlug !== 'event-essential' && <div className="pe-sim-gate-switcher" role="tablist" aria-label={uiCopy("ទិដ្ឋភាពសំបុត្រអញ្ជើញ", "Invitation view")}>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={!isGateOpen}
                        onClick={() => handleSetGate(false)}
                        className={`pe-sim-gate-btn ${!isGateOpen ? "is-active" : ""}`}
                        title={uiCopy("មើលស្រោមសំបុត្រ ឬក្របទំព័រដើម", "View envelope / cover")}
                    >
                        <Layers size={15} />
                        <span>{en ? "Cover" : "ស្រោមសំបុត្រ"}</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={isGateOpen}
                        onClick={() => handleSetGate(true)}
                        className={`pe-sim-gate-btn ${isGateOpen ? "is-active" : ""}`}
                        title={uiCopy("មើលមាតិកាសំបុត្រអញ្ជើញពេញ", "View full invitation")}
                    >
                        <Eye size={15} />
                        <span>{en ? "Full invitation" : "មាតិកាពេញ"}</span>
                    </button>
                </div>}

                {followedSection && followEdits && !followPaused && readyPreview === previewKey && <span className="studio-follow-target">
                    {en ? "Following " : "កំពុងបង្ហាញ "}{followedSection[en ? 1 : 0]}
                </span>}
                <div className="studio-preview-tools" hidden={!showTools} aria-label={uiCopy("ជម្រើសមើលជាមុន", "Preview controls")}>
                    {onEditSection && templateSlug !== 'event-essential' && (
                        <button type="button" className="studio-tool-icon-btn" aria-pressed={clickEditing} title={en ? "Click to edit" : "ចុចដើម្បីកែសម្រួល"} onClick={() => { const next = !clickEditing; setClickEditing(next); sendPreview({ type: 'PREVIEW_EDIT_MODE', open: next }); }}>
                            <MousePointerClick size={15} />
                            <span>{en ? "Click to edit" : "ចុចកែ"}</span>
                        </button>
                    )}
                    <button
                        type="button"
                        className="studio-tool-icon-btn"
                        aria-pressed={followEdits && !followPaused}
                        title={en ? "Automatically follow edited section in preview" : "រំកិលតាមផ្នែកដែលកំពុងកែស្វ័យប្រវត្តិ"}
                        onClick={() => {
                            if (followPaused) {
                                setFollowPaused(false);
                                if (followTarget?.section) {
                                    const meta = getPreviewFollowMeta(followTarget.section, followTarget.fieldKey);
                                    sendPreview({ type: 'PREVIEW_FOCUS_SECTION', sectionKey: followTarget.section, itemId: followTarget.itemId || undefined, fieldKey: followTarget.fieldKey || undefined, open: Boolean(meta.requiresOpenGate) });
                                }
                            } else {
                                setFollowEdits((v) => !v);
                            }
                        }}
                    >
                        {followPaused ? <Play size={14} /> : <Navigation size={14} />}
                        <span>{followPaused ? (en ? "Resume follow" : "បន្តតាមដាន") : (en ? "Follow edits" : "តាមដានការកែ")}</span>
                    </button>
                    <div className="studio-device-switch" role="group" aria-label={uiCopy("ឧបករណ៍មើលជាមុន", "Preview device")}>
                        <button type="button" aria-pressed={device === "mobile"} title={deviceName || (en ? PHONE_PREVIEW.name : "ទូរស័ព្ទ")} aria-label={deviceName || (en ? PHONE_PREVIEW.name : "មើលតាមទូរស័ព្ទ")} onClick={() => setDevice("mobile")}>
                            <Smartphone size={15} />
                        </button>
                        <button type="button" aria-pressed={device === "desktop"} title={en ? "Desktop" : "កុំព្យូទ័រ"} aria-label={en ? "Desktop" : "កុំព្យូទ័រ"} onClick={() => setDevice("desktop")}>
                            <Monitor size={15} />
                        </button>
                    </div>
                    <div className="studio-zoom-cluster">
                        <button type="button" aria-label={uiCopy("បង្រួម", "Zoom out")} onClick={() => setZoom(String(Math.max(35, (zoom === "fit" ? Math.round(fitScale * 100) : Number(zoom)) - 10)))}><Minus size={14} /></button>
                        <select aria-label={uiCopy("ទំហំមើលជាមុន", "Preview zoom")} value={zoom} onChange={event => setZoom(event.target.value)}>
                            <option value="fit">{en ? "Fit" : "សម"} ({Math.round(fitScale * 100)}%)</option>
                            {[...new Set([35, 50, 75, 100, 125, ...(zoom === "fit" ? [] : [Number(zoom)])])].sort((a,b)=>a-b).map(value => <option key={value} value={value}>{value}%</option>)}
                        </select>
                        <button type="button" aria-label={uiCopy("ពង្រីក", "Zoom in")} onClick={() => setZoom(String(Math.min(125, (zoom === "fit" ? Math.round(fitScale * 100) : Number(zoom)) + 10)))}><Plus size={14} /></button>
                    </div>
                    <button type="button" className="studio-tool-icon-btn" title={en ? "Reset view" : "កំណត់ទិដ្ឋភាពដើម"} aria-label={en ? "Reset view" : "កំណត់ទិដ្ឋភាពដើម"} onClick={() => { setZoom("fit"); setDevice("mobile"); handleSetGate(false); }}>
                        <RotateCcw size={14} />
                    </button>
                    {typeof document !== "undefined" && document.fullscreenEnabled && (
                        <button type="button" className="studio-tool-icon-btn" title={en ? "Fullscreen" : "ពេញអេក្រង់"} aria-label={en ? "Fullscreen" : "ពេញអេក្រង់"} onClick={() => {
                            if (document.fullscreenElement) document.exitFullscreen();
                            else previewRef.current?.requestFullscreen();
                        }}>
                            <Maximize2 size={14} />
                        </button>
                    )}
                </div>
                <button type="button" className="studio-preview-toggle" aria-expanded={showTools} onClick={() => setShowTools(value => !value)}>{en ? "Controls" : "ឧបករណ៍"}</button>
            </div>

            {templateSlug === 'royal-garden-cinematic' && <div className="studio-scene-preview" aria-label={en ? 'Royal scene preview' : 'មើលទិដ្ឋភាពរាជជាមុន'}>
                <p role="status">{en ? 'Current scene' : 'ទិដ្ឋភាពបច្ចុប្បន្ន'}: {en ? ({ entrance: 'Entrance', video: 'Video', information: 'Information' })[scene] : ({ entrance: 'បើកសំបុត្រអញ្ជើញ', video: 'វីដេអូ', information: 'ព័ត៌មាន' })[scene]}</p>
                <div>{[['entrance', 'Preview entrance', 'មើលទំព័របើក'], ['video', 'Preview video scene', 'មើលទិដ្ឋភាពវីដេអូ'], ['information', 'Preview information', 'មើលព័ត៌មាន']].map(([key, english, khmer]) => <button type="button" key={key} disabled={(!isTest && readyPreview !== previewKey) || (key === 'video' && (!videoEntitled || data.preWeddingVideo?.enabled !== true || !data.preWeddingVideo?.videoMediaId))} onClick={() => { broadcastSync(); sendPreview({ type: 'PREVIEW_SCENE', data: { scene: key } }); }}>{en ? english : khmer}</button>)}
                <button type="button" onClick={() => handleSetGate(false)}>{en ? 'Restart animation' : 'ចាប់ផ្ដើមចលនាឡើងវិញ'}</button></div>
                {(!videoEntitled || !data.preWeddingVideo?.videoMediaId) && <small>{en ? (!videoEntitled ? 'Video preview requires the owner’s Premium package.' : 'Choose a video in Media & Opening to preview it.') : 'សូមជ្រើសរើសវីដេអូ និងមានកញ្ចប់ Premium ដើម្បីមើលវីដេអូជាមុន។'}</small>}
            </div>}
            <div className="studio-device-caption">{templateName} · {device === "mobile" ? "440 × 860" : "1200 × 800"} · {Math.round(scale * 100)}%</div>
            {/* Keep scroll focus stable as the iframe becomes interactive. Firefox's
                implicit scroll-container tab stop can disappear during that load. */}
            <div ref={viewportRef} className="studio-preview-viewport" tabIndex={0} role="region" aria-label={uiCopy("ផ្ទៃរំកិលមើលជាមុន", "Preview scroll area")}>
            {!isTest && readyPreview !== previewKey && <div className="studio-preview-notice">
                <div className="studio-preview-recovery">
                    <p role="status">{slowPreview === previewKey ? uiCopy("មើលជាមុនមិនទាន់ឆ្លើយតប។ ពង្រាងរបស់អ្នកនៅក្នុងផ្ទាំងកែសម្រួល។", "Preview has not responded. Your draft is still in the editor.") : uiCopy("កំពុងបើកពង្រាងមើលជាមុន…", "Loading draft preview…")}</p>
                    {slowPreview === previewKey && <button type="button" onClick={() => setPreviewAttempt(value => value + 1)}>{uiCopy("ផ្ទុកមើលជាមុនម្ដងទៀត", "Reload preview")}</button>}
                </div>
            </div>}
            <div className="studio-device-stage" style={{ width: deviceSize.width * scale, height: deviceSize.height * scale }}>
            <div className="pe-phone-frame pe-device-frame" data-device={device}
                style={{ width: deviceSize.width, height: deviceSize.height, transform: `scale(${scale})` }}>
                {device === "mobile" && <div className="pe-device-status" aria-hidden="true"><span>9:41</span><span className="pe-dynamic-island" /><span className="pe-device-status-icons"><Signal size={17} /><Wifi size={17} /><BatteryFull size={23} /></span></div>}
                {/* Real-time Isolated Live Preview using exact same engine as Admin */}
                <div className="pe-canvas-wrapper flex-1 w-full h-full relative bg-zinc-950 overflow-hidden">
                    {isTest ? (
                        merged?.tpl ? (
                            <Suspense fallback={null}>
                                <LazyTemplateExperience
                                    key={merged.tpl.id || merged.tpl.code}
                                    tpl={merged.tpl}
                                    variant={merged.variant}
                                    preview={true}
                                    previewStartClosed={!isGateOpen}
                                    showBreadcrumb={false}
                                    showActions={false}
                                    showStickyCta={true}
                                />
                            </Suspense>
                        ) : null
                    ) : iframeReadyToMount ? (
                        <iframe
                            key={previewKey}
                            ref={attachFrame}
                            allow="clipboard-write; clipboard-read; autoplay"
                            src={buildPreviewUrl(`/templates/${frameTemplate}/preview?embed=true&studio=true`, previewSession)}
                            className="w-full h-full border-0 bg-zinc-950"
                            title={en ? "Live User Template Preview" : "មើលគំរូសំបុត្រអញ្ជើញផ្ទាល់"}
                        />
                    ) : null}
                </div>
                {device === "mobile" && <div className="pe-device-home" aria-hidden="true"><span /></div>}
            </div>
            </div>
            </div>
        </aside>
    );
}
export default memo(LivePhoneSimulator);
