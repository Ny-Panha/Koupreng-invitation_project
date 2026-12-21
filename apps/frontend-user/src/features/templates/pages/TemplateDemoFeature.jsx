import { PageSkeleton } from '@/shared/ui/LoadingState';
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import TemplateExperience from "../experience/TemplateExperience";
import { DB_TEMPLATE_ID_MAP, getTemplateById, KHMER_FLORAL_GOLD_TEMPLATE, TEMPLATES, templateFromCatalogItem } from "../data/templatesData";
import { templateService } from "../api/templateService";
import {
    resolveVariant,
    VARIANT_ROUTE_ALIASES,
} from "../experience/config/templateExperienceThemes";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { templateIdentity, templateUsePath } from "../model/templateIdentity";
import { useLanguageStore } from "@/stores/useLanguageStore";

/**
 * TemplateDemoPage — public template detail / demo page.
 * Loads live active template data from backend API with local schema support.
 */
export default function TemplateDemoPage({ backLink, backLabel, primaryCtaLabel }) {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const embeddedPublicDemo = searchParams.get("embed") === "demo";
    const aliasTargetId = VARIANT_ROUTE_ALIASES[id];
    const targetId = aliasTargetId || id;
    const [remoteTpl, setRemoteTpl] = useState(null);
    const [loading, setLoading] = useState(true);
    const [unavailable, setUnavailable] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [retry, setRetry] = useState(0);
    const { isAuthenticated } = useAuth();
    const lang = useLanguageStore(state => state.lang);
    const setLang = useLanguageStore(state => state.setLang);

    useEffect(() => {
        let active = true;
        setRemoteTpl(null);
        setUnavailable(false);
        setLoadError(false);
        setLoading(true);
        const fetcher = /^\d+$/.test(targetId)
            ? templateService.getPublic(targetId)
            : templateService.getPublicBySlug(targetId);

        fetcher
            .then((res) => {
                if (!res || Array.isArray(res) || !res.id || !res.code) throw new Error("Invalid template response");
                if (res.status && String(res.status).toUpperCase() !== "ACTIVE") {
                    const inactiveErr = new Error("Template unavailable");
                    inactiveErr.status = 404;
                    throw inactiveErr;
                }
                if (["garden-royal-khmer-wedding", "khmer-royal-lotus"].includes(res.code) || ["garden-royal-khmer-wedding", "khmer-royal-lotus"].includes(res.slug)) {
                    throw new Error("Template retired");
                }
                if (active && res) {
                    setRemoteTpl(res);
                }
            })
            .catch((err) => {
                const status = Number(err?.status || err?.response?.status || 0);
                if (active && [403, 404, 410].includes(status)) {
                    setUnavailable(true);
                }
                if (active && (status === 429 || status >= 500 || err?.code === "ERR_NETWORK")) setLoadError(true);
                // Keep local fallback on transient network errors for verified local templates
            }).finally(() => { if (active) setLoading(false); });

        return () => {
            active = false;
        };
    }, [targetId, retry]);

    const tpl = useMemo(() => {
        const baseTpl = (remoteTpl ? templateFromCatalogItem(remoteTpl) : getTemplateById(targetId)) || { design: {}, opening: {} };
        if (!remoteTpl) return baseTpl;
        if (remoteTpl.creativeVersionId != null) return { ...baseTpl, languageMode: lang === "en" ? "EN" : "KH" };

        let parsedConfig = {};
        try {
            if (remoteTpl.description && remoteTpl.description.startsWith("{")) {
                parsedConfig = JSON.parse(remoteTpl.description);
            }
        } catch {
            // keep standard description
        }

        return {
            ...baseTpl,
            code: remoteTpl.code,
            slug: remoteTpl.slug || remoteTpl.code,
            languageMode: remoteTpl.code === "event-essential" ? (lang === "en" ? "EN" : "KH") : parsedConfig.languageMode || baseTpl.languageMode,
            id: remoteTpl.code || String(remoteTpl.id) || baseTpl.id,
            name: remoteTpl.name || baseTpl.name,
            title: remoteTpl.code === "event-essential" ? (parsedConfig.invitationTitle || (lang === "en" ? "You are invited" : "សូមអញ្ជើញចូលរួម")) : baseTpl.title,
            style: remoteTpl.name || baseTpl.style,
            description: parsedConfig.blessingMessage || remoteTpl.description || baseTpl.description,
            image: remoteTpl.thumbnailUrl || baseTpl.image,
            mainImage: parsedConfig.coverImage || baseTpl.mainImage || remoteTpl.thumbnailUrl,
            phoneCoverImage: parsedConfig.coverImage || baseTpl.phoneCoverImage || remoteTpl.thumbnailUrl,
            presetId: parsedConfig.presetId || parsedConfig.theme || baseTpl.presetId,
            price: remoteTpl.price ?? baseTpl.price,
            isPremium: Boolean(remoteTpl.isPremium || remoteTpl.premium),
            design: {
                ...baseTpl.design,
                ...parsedConfig,
                openingStyle: parsedConfig.gateStyle || parsedConfig.openingStyle || baseTpl.design?.openingStyle,
                primaryColor: parsedConfig.primaryColor || baseTpl.design?.primaryColor,
                secondaryColor: parsedConfig.secondaryColor || baseTpl.design?.secondaryColor,
            },
            groom: parsedConfig.groomName || baseTpl.groom,
            bride: parsedConfig.brideName || baseTpl.bride,
            dateText: parsedConfig.weddingDate || baseTpl.dateText,
            opening: {
                ...baseTpl.opening,
                heading: parsedConfig.invitationTitle || baseTpl.opening?.heading,
                invitationText: parsedConfig.invitationSubtitle || baseTpl.opening?.invitationText,
            },
            badge: parsedConfig.badgeText || baseTpl.badge,
            amp: parsedConfig.ampSymbol || baseTpl.amp,
            // This public marketing route may use the cleared demonstration track.
            // Owner presets/public adapters continue to start with no selected song.
            music: remoteTpl.code === 'khmer-floral-gold'
                ? (parsedConfig.bgMusicUrl ?? KHMER_FLORAL_GOLD_TEMPLATE.music)
                : baseTpl.music,
        };
    }, [remoteTpl, targetId, lang]);

    const forcedVariant = aliasTargetId ? id : undefined;
    const useTemplateLink = templateUsePath(remoteTpl ? templateIdentity(remoteTpl) : targetId, isAuthenticated);

    const variant = resolveVariant(tpl, forcedVariant);
    const knownId = DB_TEMPLATE_ID_MAP[targetId] || targetId;
    const knownLocal = TEMPLATES.some((item) => [item.id, item.code, item.slug].includes(knownId));
    if (unavailable || (!remoteTpl && !knownLocal)) {
        if (loading) return <PageSkeleton layout="public" label="កំពុងផ្ទុកគំរូ… / Loading template…" />;
        if (loadError) return <main className="public-state" lang={lang === "en" ? "en" : "km"}>
            <h1>{lang === "en" ? "The preview could not load" : "មិនអាចផ្ទុកការមើលជាមុនបានទេ"}</h1>
            <button className="ci-action" type="button" onClick={() => setRetry(value => value + 1)}>
                {lang === "en" ? "Try again" : "សាកល្បងម្ដងទៀត"}
            </button>
        </main>;
        return <main className="public-state"><h1>រកគំរូមិនឃើញ / Template unavailable</h1><Link to={backLink || "/templates"} style={{ display: "inline-flex", alignItems: "center", minHeight: "44px", padding: "0 16px" }}>{backLabel || "មើលគំរូធៀបអញ្ជើញ / Browse templates"}</Link></main>;
    }

    return (
        <TemplateExperience
            tpl={tpl}
            onTemplateLanguageChange={setLang}
            useTemplateLink={useTemplateLink}
            variant={variant}
            backLink={backLink}
            backLabel={backLabel}
            primaryCtaLabel={primaryCtaLabel}
            preview={embeddedPublicDemo}
            previewStartClosed={embeddedPublicDemo}
            showBreadcrumb={!embeddedPublicDemo}
            showActions={!embeddedPublicDemo}
            showStickyCta={!embeddedPublicDemo}
        />
    );
}
