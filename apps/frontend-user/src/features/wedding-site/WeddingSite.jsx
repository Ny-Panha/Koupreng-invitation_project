import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import "./wedding-site.css";
import TemplateExperience from "../templates/experience/TemplateExperience";
import { getTemplateById, templateFromCatalogItem } from "../templates/data/templatesData";
import { templateService } from "../templates/api/templateService";
import { resolveVariant } from "../templates/experience/config/templateExperienceThemes";
import { useLanguageStore } from '@/stores/useLanguageStore';
import { draftToTemplate } from "../wedding-builder/utils/draftToTemplate";
import { isTrustedPreviewMessage, postPreviewMessage, readEmbeddedPreviewChannel } from '@/shared/preview/previewMessaging';

const CreativeCanvas = lazy(() => import("../templates/creative/CreativeCanvas"));

function useEssentialStudioPreview(template) {
    const isEssential = (template?.code || template?.slug || template?.id) === "event-essential";
    const [draft, setDraft] = useState(null);

    useEffect(() => {
        const channel = isEssential && readEmbeddedPreviewChannel();
        if (!channel) return;
        const sync = event => {
            if (event.data?.type === "LIVE_PREVIEW_SYNC" && isTrustedPreviewMessage(event, channel)) {
                setDraft(event.data.data);
            }
        };
        window.addEventListener("message", sync);
        postPreviewMessage({ type: "PREVIEW_READY" }, channel);
        return () => window.removeEventListener("message", sync);
    }, [isEssential]);

    return useMemo(() => isEssential && draft
        ? draftToTemplate({ ...draft, templateCode: "event-essential" })?.tpl || template
        : template, [draft, isEssential, template]);
}

/**
 * WeddingSite — full-page public wedding invitation viewer.
 * Used by /templates/:id/preview and /w/:slug routes.
 *
 * Accepts either:
 *  - tpl (from props) when a parent already loaded the template
 *  - or falls back to looking up by :id route param
 */
export default function WeddingSite({
    tpl: tplProp,
    showBack = true,
    backTo,
    backLabel = "← ត្រឡប់",
}) {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const en = useLanguageStore(state => state.lang) === 'en';
    const [creative, setCreative] = useState(null);
    useEffect(() => {
        if (tplProp || !id || id === "creative-canvas") return;
        let current = true;
        const lookup = /^\d+$/.test(id) ? templateService.getPublic(id) : templateService.getPublicBySlug(id);
        lookup.then(row => {
            if (current && row?.creativeVersionId) setCreative({ route: id, template: templateFromCatalogItem(row) });
        }).catch(() => {});
        return () => { current = false; };
    }, [tplProp, id]);
    const baseTemplate = tplProp || (creative?.route === id ? creative.template : null) || getTemplateById(id);
    // Essential receives content through props. The other renderers already
    // consume the editor channel inside TemplateExperience.
    const tpl = useEssentialStudioPreview(baseTemplate
        || (id === "event-essential" && readEmbeddedPreviewChannel() ? { id, code: id } : null));
    const variant = useMemo(() => tpl ? resolveVariant(tpl) : null, [tpl]);
    if (id === "creative-canvas") return <Suspense fallback={null}><CreativeCanvas /></Suspense>;

    if (!tpl) return <main className="public-state template-unavailable"><h1>{en ? 'Template unavailable' : 'មិនមានគំរូនេះទេ'}</h1><p>{en ? 'Choose an available design to continue.' : 'សូមជ្រើសរើសគំរូដែលអាចប្រើបាន ដើម្បីបន្ត។'}</p><Link to="/templates">{en ? 'Browse templates' : 'មើលគំរូសន្លឹកការ'}</Link></main>;

    const isEmbedded = typeof window !== "undefined" && (
        window.self !== window.top ||
        searchParams.get("preview") === "true" ||
        searchParams.get("embed") === "true"
    );
    const requestedLanguage = searchParams.get("lang");
    const displayTemplate = isEmbedded && (requestedLanguage === "en" || requestedLanguage === "km")
        ? { ...tpl, languageMode: requestedLanguage === "en" ? "EN" : "KH" } : tpl;
    const startOpen = searchParams.get("open") === "true";
    const shouldShowBack = showBack && !isEmbedded;
    const backPath = backTo || `/templates/${tpl.id}`;

    return (
        <div className={`tpl-wed-root ${isEmbedded ? "tpl-wed-root--embedded" : ""}`}>
            {shouldShowBack && (
                <Link to={backPath} className="tpl-wed-back">
                    {backLabel}
                </Link>
            )}
            <TemplateExperience
                tpl={displayTemplate}
                variant={variant}
                preview={isEmbedded || startOpen}
                previewStartClosed={isEmbedded && !startOpen}
                showBreadcrumb={!isEmbedded}
                showActions={!isEmbedded}
                showStickyCta={!isEmbedded}
            />
        </div>
    );
}

