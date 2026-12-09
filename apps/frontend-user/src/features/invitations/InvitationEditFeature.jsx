import { InvitationStudioSkeleton } from '@/shared/ui/LoadingState';
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import InvitationForm from "./InvitationForm";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { mediaService } from "@/features/invitations/api/mediaApi";
import { getDraft, isUnclaimedDraft } from "@/shared/storage/weddingStorage";
import { getTemplateById, getTemplatePreset, registerDynamicTemplates } from "../templates/data/templatesData";
import { templateCatalogService } from "../templates/api/templateCatalogApi";
import { useBackendMessages } from "@/shared/i18n/useBackendMessages";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { resolveTemplateRenderer } from "../templates/registry/templateRegistry";
import { creativeTemplateFromInvitation } from "../templates/creative/creativeDocument";
import { TemplateUnavailable } from "../templates/experience/TemplateRenderGuard";
import { useEventWorkspace } from "@/features/events/workspace/EventContext";
import { prefetchStudioPreviewChunks } from "./studio/studioPreviewPrefetch";
import "@/features/events/EventsFeature.css";

export default function InvitationEditPage() {
    const { eventId, id } = useParams();
    const { user } = useAuth();
    return <VerifiedInvitationEditor key={`${user?.id || user?.userId}:${eventId || id || 'new'}`} />;
}

function VerifiedInvitationEditor() {
    const { eventId, id = eventId } = useParams();
    const workspace = useEventWorkspace();
    const workspaceEvent = workspace?.event && String(workspace.event.id) === String(id) ? workspace.event : null;
    const workspaceEventRef = useRef(workspaceEvent);
    useEffect(() => {
        workspaceEventRef.current = workspaceEvent;
    }, [workspaceEvent]);
    const location = useLocation();
    const createEventUrl = `/app/events/new${location.search}`;
    const { user } = useAuth();
    const { text: t } = useBackendMessages("invitations");
    const [invitation, setInvitation] = useState(null);
    const [loading, setLoading] = useState(true);
    const [templateError, setTemplateError] = useState(false);
    const [unclaimed, setUnclaimed] = useState(false);

    useEffect(() => {
        let active = true;

        const loadData = async () => {
            setLoading(true);
            setInvitation(null);
            setTemplateError(false);

            const ownerUserId = user?.id || user?.userId;
            const targetId = id;
            if (!eventId && targetId && ownerUserId && isUnclaimedDraft(targetId)) {
                if (active) { setUnclaimed(true); setLoading(false); }
                return;
            }
            const localDraft = !eventId && targetId ? getDraft(targetId, ownerUserId) : null;
            const shouldFetchRemote = !localDraft && Boolean(id && /^\d+$/.test(String(id)));

            // Pre-warm the Studio preview route & experience modules while API calls run.
            const prefetchedEvent = workspaceEventRef.current;
            prefetchStudioPreviewChunks(localDraft?.templateCode || localDraft?.templateId || prefetchedEvent?.templateCode);

            // 0. Fetch template catalog in parallel with event details & media to eliminate serial waterfalls.
            let catalogItems;
            let remoteInvitationPromise = null;
            let remoteMediaPromise = null;
            if (shouldFetchRemote) {
                remoteInvitationPromise = prefetchedEvent ? Promise.resolve(prefetchedEvent) : invitationService.get(id).catch(() => null);
                remoteMediaPromise = mediaService.list(id).catch(() => null);
            }
            try {
                catalogItems = await templateCatalogService.list();
                if (!active) return;
                registerDynamicTemplates(catalogItems || []);
                if (!catalogItems?.length) throw new Error("Template catalog unavailable");
            } catch {
                const pinned = creativeTemplateFromInvitation(remoteInvitationPromise ? await remoteInvitationPromise : null);
                if (!resolveTemplateRenderer(pinned).creative) {
                    if (active) { setTemplateError(true); setLoading(false); }
                    return;
                }
                catalogItems = [];
            }

            // 1. Check local wedding draft storage first
            if (localDraft) {
                const chosenTemplateId = localDraft.templateId;
                const tpl = creativeTemplateFromInvitation(localDraft) || getTemplateById(chosenTemplateId);
                if (!tpl || !resolveTemplateRenderer(tpl).available) {
                    if (active) { setTemplateError(true); setLoading(false); }
                    return;
                }
                const preset = getTemplatePreset(tpl) || {};

                const isDefaultGold = localDraft.frontColor === "#f9af59" && localDraft.bottomColor === "#B08E4F";
                const isDefaultOpening = !localDraft.openingStyle || localDraft.openingStyle === "khmer-royal";
                const isDefaultCover = !localDraft.coverImage || localDraft.coverImage.includes("/facebook/all/03-card/cover-card.jpg");

                const cover = (!isDefaultCover && localDraft.coverImage) ? localDraft.coverImage : (preset.coverImage || "/facebook/all/03-card/cover-card.jpg");
                const frontColor = (!isDefaultGold && localDraft.frontColor) ? localDraft.frontColor : (preset.frontColor || "#f9af59");
                const bottomColor = (!isDefaultGold && localDraft.bottomColor) ? localDraft.bottomColor : (preset.bottomColor || "#B08E4F");
                const openingStyle = (!isDefaultOpening && localDraft.openingStyle) ? localDraft.openingStyle : (preset.openingStyle || "khmer-royal");

                const designPayload = {
                    coverImage: cover,
                    coverBackgroundImage: localDraft.coverBackgroundImage || localDraft.design?.coverBackgroundImage || "",
                    backgroundImage: localDraft.backgroundImage || localDraft.design?.backgroundImage || "",
                    frontColor,
                    bottomColor,
                    openingStyle,
                    templateId: chosenTemplateId,
                    presetId: preset.presetId || tpl?.presetId || "",
                    musicUrl: localDraft.musicUrl || preset.musicUrl || "",
                    photos: localDraft.photos?.length ? localDraft.photos : (preset.photos || []),
                    khqrDollar: localDraft.khqrDollar || null,
                    khqrRiel: localDraft.khqrRiel || null,
                };

                const isDefaultTitle = !localDraft.event?.title && (!localDraft.title || localDraft.title === "សួនរាជហង្សខ្មែរ" || localDraft.title === "Garden Royal Khmer Wedding");
                const isDefaultCouple = !localDraft.couple?.groom && !localDraft.groomName &&
                                        !localDraft.couple?.bride && !localDraft.brideName;

                const contentPayload = {
                    title: (!isDefaultTitle && (localDraft.event?.title || localDraft.title)) ? (localDraft.event?.title || localDraft.title) : (preset.title || "សិរីមង្គលអាពាហ៍ពិពាហ៍"),
                    subtitle: "សូមគោរពអញ្ជើញ",
                    coverBackgroundImage: localDraft.coverBackgroundImage || localDraft.design?.coverBackgroundImage || "",
                    backgroundImage: localDraft.backgroundImage || localDraft.design?.backgroundImage || "",
                    groomName: (!isDefaultCouple && (localDraft.couple?.groom || localDraft.groomName)) ? (localDraft.couple?.groom || localDraft.groomName) : "",
                    brideName: (!isDefaultCouple && (localDraft.couple?.bride || localDraft.brideName)) ? (localDraft.couple?.bride || localDraft.brideName) : "",
                    eventDateText: localDraft.event?.date || localDraft.eventDate || tpl?.dateText || "",
                    schedule: localDraft.schedule?.length ? localDraft.schedule : (preset.schedule || []),
                    agendaDays: localDraft.agendaDays || [],
                    venueName: (localDraft.event?.venueName && localDraft.event.venueName !== "The Premier Center Sen Sok") ? localDraft.event.venueName : ((localDraft.venueName && localDraft.venueName !== "The Premier Center Sen Sok") ? localDraft.venueName : ""),
                    venueAddress: (localDraft.event?.venueAddress && localDraft.event.venueAddress !== "អគារ A, សែនសុខ, ភ្នំពេញ") ? localDraft.event.venueAddress : ((localDraft.venueAddress && localDraft.venueAddress !== "អគារ A, សែនសុខ, ភ្នំពេញ") ? localDraft.venueAddress : ""),
                    googleMapUrl: localDraft.googleMapUrl || tpl?.mapQuery || "",
                    sketchMapImage: localDraft.sketchMapImage || null,
                    messageText: localDraft.message || preset.messageText || "",
                    thankYouText: localDraft.thankYouText || "",
                    khqrDollar: localDraft.khqrDollar || null,
                    khqrRiel: localDraft.khqrRiel || null,
                };

                const mappedInvitation = {
                    // Spread the full draft first so ALL saved fields are present
                    ...localDraft,
                    id: localDraft.backendInvitationId || localDraft.id,
                    backendInvitationId: localDraft.backendInvitationId || null,
                    slug: localDraft.slug || null,
                    templateId: chosenTemplateId,
                    presetId: localDraft.presetId || preset.presetId || tpl?.presetId || "",
                    title: localDraft.title || contentPayload.title,
                    groomName: localDraft.groomName || localDraft.couple?.groom || contentPayload.groomName,
                    brideName: localDraft.brideName || localDraft.couple?.bride || contentPayload.brideName,
                    eventDate: localDraft.eventDate || localDraft.event?.date || (tpl?.targetDate ? tpl.targetDate.split("T")[0] : "2026-01-28"),
                    eventTime: localDraft.eventTime || localDraft.event?.receptionTime || tpl?.receptionTime || "17:00",
                    venueName: localDraft.venueName || localDraft.event?.venueName || contentPayload.venueName,
                    venueAddress: localDraft.venueAddress || localDraft.event?.venueAddress || contentPayload.venueAddress,
                    googleMapUrl: localDraft.googleMapUrl || tpl?.mapQuery || "",
                    sketchMapImage: localDraft.sketchMapImage || null,
                    openingStyle,
                    frontColor,
                    bottomColor,
                    coverImage: cover,
                    coverBackgroundImage: localDraft.coverBackgroundImage || localDraft.design?.coverBackgroundImage || "",
                    backgroundImage: localDraft.backgroundImage || localDraft.design?.backgroundImage || "",
                    storyText: localDraft.messageText || localDraft.message || preset.messageText || "",
                    // Use saved designJson/contentJson if available (written by handleSave),
                    // otherwise fall back to the minimal reconstructed versions
                    designJson: localDraft.designJson || JSON.stringify(designPayload),
                    contentJson: localDraft.contentJson || JSON.stringify(contentPayload),
                };

                if (active) {
                    setInvitation(mappedInvitation);
                    setLoading(false);
                    return;
                }
            }

            // 2. If not found locally, await parallelized backend API fetches (only for numeric backend IDs)
            if (id && /^\d+$/.test(String(id))) {
                try {
                    const [data, media] = await Promise.all([
                        remoteInvitationPromise || invitationService.get(id),
                        remoteMediaPromise || mediaService.list(id).catch(() => null),
                    ]);
                    if (active && data) {
                        const catalogRow = catalogItems.find(item => String(item.id) === String(data.templateId));
                        const assigned = creativeTemplateFromInvitation(data) || (catalogRow && getTemplateById(catalogRow.code || catalogRow.id));
                        if (!assigned || (data.templateCode && assigned.code !== data.templateCode) || !resolveTemplateRenderer(assigned).available) {
                            setTemplateError(true); setLoading(false); return;
                        }
                        prefetchStudioPreviewChunks(data.templateCode || assigned.code);
                        setInvitation({
                            ...data,
                            coverUrl: media?.coverImage?.fileUrl || data.coverUrl || null,
                            media,
                        });
                        setLoading(false);
                        return;
                    }
                } catch {
                    // Not found in backend
                }
            }

            // 3. No event created yet -> set null to show empty state with Go to Create Events
            if (active) {
                setInvitation(id ? null : { status: "DRAFT", templateId: null });
                setLoading(false);
            }
        };

        loadData();

        return () => {
            active = false;
        };
    }, [id, eventId, user?.id, user?.userId]);

    if (loading) return <InvitationStudioSkeleton label={t("loading")} />;

    // A route without an id is a local, unsaved editor draft.
    if (templateError) return <TemplateUnavailable />;
    if (unclaimed) return <main className="events-page" role="alert">
        <h1>Draft recovery required · ត្រូវការស្ដារពង្រាង</h1>
        <p>This older draft has no verified owner. Its original data remains on this device. Recover ownership before editing or syncing it.</p>
        <p lang="km">ពង្រាងចាស់នេះមិនមានម្ចាស់ដែលបានផ្ទៀងផ្ទាត់ទេ។ ទិន្នន័យដើមនៅលើឧបករណ៍នេះ។ សូមស្ដារភាពជាម្ចាស់ មុនកែសម្រួល ឬរក្សាទុកលើម៉ាស៊ីនមេ។</p>
        <Link to="/app/events">My events · កម្មវិធីរបស់ខ្ញុំ</Link>
    </main>;
    if (!invitation) {
        return (
            <main className="events-page">
                <header className="events-page-header">
                    <div>
                        <span>{t("brand") || "គូព្រេង INVITATIONS"}</span>
                        <h1>{t("title") || "គំរូសំបុត្រអញ្ជើញ"}</h1>
                        <p>{t("subtitle") || "គ្រប់គ្រង និងកែសម្រួលគំរូសំបុត្រអញ្ជើញអាពាហ៍ពិពាហ៍"}</p>
                    </div>
                    <Link to={createEventUrl} className="events-create-btn">
                        {t("createBtn") || "+ បង្កើតកម្មវិធី"}
                    </Link>
                </header>

                <section className="events-empty">
                    <div className="events-empty-icon">{t("emptyIcon") || "គម្រោង"}</div>
                    <h2>{t("emptyTitle") || "មិនទាន់មានកម្មវិធី"}</h2>
                    <p>{t("emptyText") || "សូមចាប់ផ្តើមបង្កើតកម្មវិធីជាមុនសិន ដើម្បីកែសម្រួលគំរូសំបុត្រអញ្ជើញឌីជីថល។"}</p>
                    <Link to={createEventUrl} className="events-empty-btn">
                        {t("emptyActionBtn") || "+ បង្កើតកម្មវិធី"}
                    </Link>
                </section>
            </main>
        );
    }

    return <InvitationForm key={invitation.id || "new"} invitation={invitation} />;
}

