import { isPublicCatalogTemplate, matchesTemplateSearch, requiresTemplateAccess, templateCategory } from "../model/catalogPolicy";
import TemplateFirstPageStage from "../components/TemplateFirstPageStage";
import TemplateQuickPreviewModal from "../components/TemplateQuickPreviewModal";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useNavigate, useSearchParams } from "react-router-dom";
import {
  IoAddOutline,
  IoCheckmarkCircleOutline,
  IoCloseCircleOutline,
  IoDiamondOutline,
  IoEyeOutline,
  IoSearchOutline,
  IoSparkles,
} from "react-icons/io5";

import { templateCatalogService } from "@/features/templates/api/templateCatalogApi";
import { paymentService } from "@/features/payments/paymentService";
import { useBackendMessages } from "@/shared/i18n/useBackendMessages";
import { CardGridSkeleton } from "@/shared/ui/LoadingState";
import { Skeleton } from "@/shared/ui/Skeleton";
import { feedback } from '@/shared/feedback/feedback';
import { presentTemplate } from "../model/templatePresentation";
import { templateIdentity, templatePriceLabel, templateUsePath } from "../model/templateIdentity";
import { useAuth } from "@/features/auth/hooks/useAuth";
import "./BrowseTemplates.css";

const PAGE_SIZE = 12;

function formatTemplateDescription(description) {
  if (!description) return "";
  const str = String(description).trim();
  if (str.startsWith("{") && str.endsWith("}")) {
    try {
      const parsed = JSON.parse(str);
      if (parsed.blessingMessage && typeof parsed.blessingMessage === "string" && parsed.blessingMessage.trim()) {
        return parsed.blessingMessage.trim();
      }
      if (parsed.invitationTitle && typeof parsed.invitationTitle === "string" && parsed.invitationTitle.trim()) {
        return `${parsed.invitationTitle} — គំរូធៀបអញ្ជើញឌីជីថលបែបប្រណីត`;
      }
      if (parsed.groomName && parsed.brideName) {
        return `គំរូធៀបអញ្ជើញមង្គលការ ${parsed.groomName} & ${parsed.brideName}`;
      }
      if (parsed.description && typeof parsed.description === "string" && parsed.description.trim()) {
        return parsed.description.trim();
      }
      return "គំរូធៀបអញ្ជើញមង្គលការបែបប្រពៃណីខ្មែរ រចនាបទស្រស់ស្អាត និងទំនើប";
    } catch {
      return str;
    }
  }
  return str;
}

const EVENT_TYPE_FILTERS = [
  { id: "ALL", km: "គ្រប់កម្មវិធី", en: "All Events" },
  { id: "WEDDING", km: "អាពាហ៍ពិពាហ៍", en: "Wedding" },
  { id: "HOUSEWARMING", km: "ឡើងផ្ទះថ្មី", en: "Housewarming" },
  { id: "ENGAGEMENT", km: "ភ្ជាប់ពាក្យ", en: "Engagement" },
  { id: "BIRTHDAY", km: "ខួបកំណើត", en: "Birthday" },
  { id: "ANNIVERSARY", km: "ខួបអនុស្សាវរីយ៍", en: "Anniversary" },
  { id: "CORPORATE", km: "កម្មវិធីក្រុមហ៊ុន", en: "Corporate" },
  { id: "OTHER", km: "ផ្សេងៗ", en: "Other" },
];

function matchesEventTypeFilter(tpl, eventType) {
  if (!eventType || eventType === "ALL") return true;
  const supported = Array.isArray(tpl?.supportedEventTypes)
    ? tpl.supportedEventTypes.map((item) => String(item).toUpperCase())
    : [];
  if (!supported.length) {
    const code = String(tpl?.code || "").toLowerCase();
    return eventType === "WEDDING" || !code.includes("wedding");
  }
  return supported.includes(eventType);
}

function eventTypeBadgeLabel(tpl, lang) {
  const supported = Array.isArray(tpl?.supportedEventTypes)
    ? tpl.supportedEventTypes.map((item) => String(item).toUpperCase())
    : [];
  if (!supported.length) {
    const code = String(tpl?.code || "").toLowerCase();
    if (code.includes("wedding")) return lang === "en" ? "Wedding" : "អាពាហ៍ពិពាហ៍";
    return lang === "en" ? "All Events" : "គ្រប់កម្មវិធី";
  }
  if (supported.length >= 5) return lang === "en" ? "All Events" : "គ្រប់កម្មវិធី";
  return supported
    .slice(0, 2)
    .map((key) => {
      const match = EVENT_TYPE_FILTERS.find((item) => item.id === key);
      return match ? (lang === "en" ? match.en : match.km) : key;
    })
    .join(" · ");
}

function matchesLangFilter(tpl, langFilter) {
  if (!langFilter || langFilter === "ALL") return true;
  const supported = Array.isArray(tpl?.supportedLanguages)
    ? tpl.supportedLanguages.map((item) => String(item).toUpperCase())
    : [];
  const mode = String(tpl?.languageMode || "").toUpperCase();
  if (langFilter === "BOTH") {
    return mode === "BOTH" || supported.includes("BOTH") || (supported.includes("KH") && supported.includes("EN"));
  }
  if (langFilter === "KH") {
    return mode === "KH" || mode === "BOTH" || supported.includes("KH") || supported.includes("BOTH") || (!mode && !supported.length);
  }
  if (langFilter === "EN") {
    return mode === "EN" || mode === "BOTH" || supported.includes("EN") || supported.includes("BOTH");
  }
  return true;
}

export default function BrowseTemplatesFeature() {
  const { lang, text: t } = useBackendMessages("templates");
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const catalogQuery = searchParams.toString();
  const selectedTemplate = searchParams.get("template");
  const [templates, setTemplates] = useState([]);
  const [serverStats, setServerStats] = useState(null);
  const [serverTotal, setServerTotal] = useState(null);
  const [usingServerBrowse, setUsingServerBrowse] = useState(false);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [verifiedQuery, setVerifiedQuery] = useState(null);
  const [quickPreviewTemplate, setQuickPreviewTemplate] = useState(null);
  const activeCategory = searchParams.get("category") || "ALL";
  const activeEventType = (searchParams.get("eventType") || "ALL").toUpperCase();
  const langFilter = searchParams.get("langFilter") || "ALL";
  const sortBy = searchParams.get("sort") || "curated";
  const searchQuery = searchParams.get("q") || "";
  const [pagination, setPagination] = useState(null);
  const page = pagination?.query === catalogQuery ? pagination.page : 0;

  const setCatalogFilter = (key, value, replace = false) => {
    setPagination(null);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!value || ((key === "category" || key === "eventType" || key === "langFilter") && value === "ALL") || (key === "sort" && value === "curated")) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
      return next;
    }, { replace, preventScrollReset: true });
  };
  const setActiveCategory = value => setCatalogFilter("category", value);
  const setActiveEventType = value => setCatalogFilter("eventType", value);
  const setLangFilter = value => setCatalogFilter("langFilter", value);
  const setSortBy = value => setCatalogFilter("sort", value);
  const setSearchQuery = value => setCatalogFilter("q", value, true);

  const categories = useMemo(() => [
    { id: "ALL", label: t("catAll") || (lang === "en" ? "All" : "ទាំងអស់") },
    { id: "PAID", label: lang === "en" ? "Paid Templates" : "បានទិញរួច" },
    { id: "FREE", label: t("catFree") || (lang === "en" ? "Free" : "ឥតគិតថ្លៃ") },
    { id: "PREMIUM", label: lang === "en" ? "Premium" : "គំរូបង់ប្រាក់" },
    { id: "MODERN", label: t("catModern") || (lang === "en" ? "Modern" : "សម័យទំនើប") },
    { id: "TRADITIONAL", label: t("catTraditional") || (lang === "en" ? "Traditional" : "ប្រពៃណីខ្មែរ") },
    { id: "FLORAL", label: t("catFloral") || (lang === "en" ? "Floral" : "ផ្កាភ្ញី") },
    { id: "LUXURY", label: lang === "en" ? "Luxury" : "រចនាបទប្រណីត" },
    { id: "MINIMALIST", label: t("catMinimalist") || (lang === "en" ? "Minimalist" : "បែបសាមញ្ញ") },
  ], [lang, t]);

  useEffect(() => {
    const unsubscribe = typeof templateCatalogService?.subscribe === "function"
      ? templateCatalogService.subscribe(() => { setPagination(null); setRevision(value => value + 1); })
      : () => {};
    const revalidateOnFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (typeof templateCatalogService?.checkVersion === "function") {
        void templateCatalogService.checkVersion().catch(() => {});
      }
    };
    window.addEventListener("focus", revalidateOnFocus);
    document.addEventListener("visibilitychange", revalidateOnFocus);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", revalidateOnFocus);
      document.removeEventListener("visibilitychange", revalidateOnFocus);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const isLoadMore = page > 0;
    if (isLoadMore) setLoadingMore(true);
    else setLoading(true);

    const canServerBrowse = typeof templateCatalogService.browse === "function"
      && !selectedTemplate
      && activeCategory !== "PAID";

    if (canServerBrowse) {
      const serverTier = activeCategory === "FREE" ? "FREE" : activeCategory === "PREMIUM" ? "PREMIUM" : undefined;
      const serverCategory = !["ALL", "FREE", "PREMIUM", "PAID"].includes(activeCategory) ? activeCategory : undefined;
      templateCatalogService
        .browse({
          q: searchQuery.trim() || undefined,
          eventType: activeEventType !== "ALL" ? activeEventType : undefined,
          category: serverCategory,
          tier: serverTier,
          lang: langFilter !== "ALL" ? langFilter : undefined,
          sort: sortBy,
          page,
          size: PAGE_SIZE,
        })
        .then((res) => {
          if (!active) return;
          const incoming = (res?.items || []).filter(isPublicCatalogTemplate);
          setUsingServerBrowse(true);
          setServerStats(res?.stats || null);
          setServerTotal(res?.total ?? incoming.length);
          setTemplates(prev => (page > 0 ? [...prev, ...incoming.filter(item => !prev.some(p => p.id === item.id))] : incoming));
          setVerifiedQuery(catalogQuery);
          setError("");
        })
        .catch((err) => {
          if (active) {
            setError(err.message || (t("error") || "មិនអាចផ្ទុកគំរូធៀបអញ្ជើញបានទេ"));
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
            setLoadingMore(false);
          }
        });
    } else {
      templateCatalogService
        .list({ force: revision > 0 })
        .then((items) => {
          if (active) {
            setUsingServerBrowse(false);
            setServerStats(null);
            setServerTotal(null);
            setTemplates((items || []).filter(isPublicCatalogTemplate));
            setVerifiedQuery(catalogQuery);
            setError("");
          }
        })
        .catch((err) => {
          if (active) {
            setError(err.message || (t("error") || "មិនអាចផ្ទុកគំរូធៀបអញ្ជើញបានទេ"));
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
            setLoadingMore(false);
          }
        });
    }
    return () => {
      active = false;
    };
  }, [t, revision, activeEventType, activeCategory, langFilter, sortBy, searchQuery, page, selectedTemplate, catalogQuery]);

  const [paidIds, setPaidIds] = useState(new Set());

  useEffect(() => {
    let active = true;
    if (typeof paymentService?.paidTemplates === "function") {
      paymentService
        .paidTemplates()
        .then((res) => {
          if (active && Array.isArray(res)) {
            const ids = new Set(res.map((item) => String(item.templateId || item.id)));
            setPaidIds(ids);
          }
        })
        .catch(() => {
          // Silently ignore if not authenticated or offline
        });
    }
    return () => {
      active = false;
    };
  }, []);

  const isPremium = useCallback((tpl) => requiresTemplateAccess(tpl), []);
  const isUnlocked = useCallback((tpl) => !isPremium(tpl) || paidIds.has(String(tpl.id)) || paidIds.has(String(tpl.slug)), [isPremium, paidIds]);
  const categoryLabel = useCallback((template) => {
    const category = String(template?.category || "OTHER").toUpperCase();
    const labels = {
      MODERN: lang === "en" ? "Modern" : "សម័យទំនើប",
      TRADITIONAL: lang === "en" ? "Traditional" : "ប្រពៃណីខ្មែរ",
      MINIMALIST: lang === "en" ? "Minimalist" : "បែបសាមញ្ញ",
      FLORAL: lang === "en" ? "Floral" : "ផ្កាភ្ញី",
      LUXURY: lang === "en" ? "Luxury" : "ប្រណីត",
      OTHER: lang === "en" ? "Other" : "ផ្សេងៗ",
    };
    return labels[category] || category;
  }, [lang]);

  const filteredTemplates = useMemo(() => {
    if (usingServerBrowse) return templates;
    const list = templates.filter((tpl) => {
      if (selectedTemplate && ![tpl.code, tpl.slug, String(tpl.id)].includes(selectedTemplate)) return false;
      if (!matchesEventTypeFilter(tpl, activeEventType)) return false;
      const prem = isPremium(tpl);
      if (activeCategory === "PAID" && !(prem && isUnlocked(tpl))) return false;
      if (activeCategory === "FREE" && prem) return false;
      if (activeCategory === "PREMIUM" && !prem) return false;
      if (
        !["ALL", "PAID", "FREE", "PREMIUM"].includes(activeCategory) &&
        templateCategory(tpl) !== activeCategory
      ) {
        return false;
      }
      if (!matchesLangFilter(tpl, langFilter)) return false;
      if (!matchesTemplateSearch(tpl, searchQuery)) return false;
      return true;
    });
    if (sortBy === "name-asc") {
      return [...list].sort((a, b) => (a.name || "").localeCompare(b.name || "", lang === "km" ? "km" : "en"));
    }
    if (sortBy === "name-desc") {
      return [...list].sort((a, b) => (b.name || "").localeCompare(a.name || "", lang === "km" ? "km" : "en"));
    }
    if (activeEventType !== "ALL" && sortBy === "curated") {
      return [...list].sort((a, b) => {
        const aTypes = Array.isArray(a.supportedEventTypes) ? a.supportedEventTypes : [];
        const bTypes = Array.isArray(b.supportedEventTypes) ? b.supportedEventTypes : [];
        const aSpec = aTypes.includes(activeEventType) ? aTypes.length : Number.MAX_SAFE_INTEGER;
        const bSpec = bTypes.includes(activeEventType) ? bTypes.length : Number.MAX_SAFE_INTEGER;
        return aSpec - bSpec;
      });
    }
    return list;
  }, [usingServerBrowse, templates, activeEventType, activeCategory, searchQuery, langFilter, sortBy, isPremium, isUnlocked, selectedTemplate, lang]);

  const stats = useMemo(() => {
    if (serverStats) {
      return {
        total: serverStats.total ?? templates.length,
        free: serverStats.free ?? 0,
        premium: serverStats.premium ?? 0,
      };
    }
    const total = templates.length;
    const free = templates.filter((t) => !isPremium(t)).length;
    const premium = templates.filter((t) => isPremium(t)).length;
    return { total, free, premium };
  }, [serverStats, templates, isPremium]);

  const handleSelect = async (template) => {
    if (!isPublicCatalogTemplate(template)) return;
    if (isPremium(template) && !isUnlocked(template)) {
      try {
        const access = await paymentService.templateAccess(template.id);
        if (access?.hasAccess) { navigate(templateUsePath(templateIdentity(template), true)); return; }
      } catch (error) {
        if (!feedback.explain(error, { feature: 'PREMIUM_TEMPLATES' })) feedback.error(lang === 'en' ? 'Could not verify template access. Try again.' : 'មិនអាចផ្ទៀងផ្ទាត់សិទ្ធិគំរូបានទេ។ សូមសាកម្តងទៀត។');
        return;
      }
      void feedback.upgrade({ feature: 'PREMIUM_TEMPLATES', template, returnTo: `/templates/browse?template=${encodeURIComponent(templateIdentity(template))}` });
      return;
    }
    navigate(templateUsePath(templateIdentity(template), true));
  };

  const handlePreview = (template) => {
    const tplId = templateIdentity(template);
    if (template.previewUrl && /^(\/(?!\/)|https?:\/\/)/.test(template.previewUrl)) {
      if (template.previewUrl.startsWith("/")) {
        navigate(template.previewUrl);
      } else {
        window.open(template.previewUrl, "_blank", "noopener,noreferrer");
      }
      return;
    }
    navigate(`/templates/browse/${encodeURIComponent(tplId)}`);
  };

  const totalResultsCount = usingServerBrowse && serverTotal != null ? serverTotal : filteredTemplates.length;
  const hasMore = usingServerBrowse && templates.length < totalResultsCount;
  const hasVerifiedResults = verifiedQuery === catalogQuery;
  const showResultsStatus = !loading && !error && hasVerifiedResults;
  const renderStat = value => {
    if (hasVerifiedResults) return value;
    return loading ? <Skeleton width="3rem" height="1em" /> : '—';
  };

  return (
    <main className="dash-main pe-guests-page pe-templates-browse-page">
      {/* Header */}
      <header className="dash-page-header">
        <div>
          <span className="dash-kicker">
            <IoSparkles /> {t("kicker")}
          </span>
          <h1>{t("title")}</h1>
          <p>{t("subtitle")}</p>
        </div>
      </header>
      {selectedTemplate && <p className="tp-catalog-status">{lang === "en" ? "Showing your selected design." : "កំពុងបង្ហាញគំរូដែលអ្នកបានជ្រើសរើស។"} <button type="button" className="inv-secondary-btn" onClick={() => { const next = new URLSearchParams(searchParams); next.delete("template"); setSearchParams(next); }}>{lang === "en" ? "Show all templates" : "បង្ហាញគំរូទាំងអស់"}</button></p>}

      {/* Stats Summary matching GuestsPage */}
      <section className="pe-summary-grid">
        <article className="pe-summary-card">
          <span>{t("statTotal")}</span>
          <strong>{renderStat(stats.total)}</strong>
        </article>
        <article className="pe-summary-card pe-summary-card--free">
          <span>{t("statFree")}</span>
          <strong>{renderStat(stats.free)}</strong>
        </article>
        <article className="pe-summary-card pe-summary-card--premium">
          <span>{t("statPremium")}</span>
          <strong>{renderStat(stats.premium)}</strong>
        </article>
        <article className="pe-summary-card">
          <span>{t("statResults")}</span>
          <strong>{renderStat(totalResultsCount)}</strong>
        </article>
      </section>

      {/* Toolbar & Filters */}
      <section className="tb-toolbar">
        <div className="tb-event-types" role="group" aria-label={lang === "en" ? "Filter by event type" : "តម្រងតាមប្រភេទកម្មវិធី"}>
          <span className="tb-filter-heading">{lang === "en" ? "Event Type:" : "ប្រភេទកម្មវិធី៖"}</span>
          {EVENT_TYPE_FILTERS.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setActiveEventType(ev.id)}
              aria-pressed={activeEventType === ev.id}
              className={`tb-category-chip tb-event-chip ${activeEventType === ev.id ? "active" : ""}`}
            >
              <span>{lang === "en" ? ev.en : ev.km}</span>
            </button>
          ))}
        </div>

        <div className="tb-categories" role="group" aria-label={lang === "en" ? "Filter by style and price" : "តម្រងតាមរចនាបទ និងតម្លៃ"}>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              aria-pressed={activeCategory === cat.id}
              className={`tb-category-chip ${activeCategory === cat.id ? "active" : ""}`}
            >
              {cat.id === "PREMIUM" && <IoDiamondOutline />}
              {cat.id === "FREE" && <IoCheckmarkCircleOutline />}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        <div className="tb-toolbar-controls">
          <div className="tb-search-wrap">
            <IoSearchOutline aria-hidden="true" />
            <input
              type="text"
              aria-label={t("searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="tb-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                className="tb-search-clear-btn"
                onClick={() => setSearchQuery("")}
                aria-label={lang === "en" ? "Clear search" : "សម្អាតការស្វែងរក"}
              >
                <IoCloseCircleOutline aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            aria-label={lang === "en" ? "Filter by language" : "ចម្រាញ់តាមភាសា"}
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="tb-select"
          >
            <option value="ALL">{lang === "en" ? "All languages" : "គ្រប់ភាសា"}</option>
            <option value="BOTH">KM + EN</option>
            <option value="KH">{lang === "en" ? "Khmer" : "ខ្មែរ"}</option>
            <option value="EN">{lang === "en" ? "English" : "អង់គ្លេស"}</option>
          </select>

          <select
            aria-label={lang === "en" ? "Sort templates" : "តម្រៀបគំរូ"}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="tb-select"
          >
            <option value="curated">{lang === "en" ? "Curated" : "លំនាំដើម"}</option>
            <option value="newest">{lang === "en" ? "Newest" : "ថ្មីបំផុត"}</option>
            <option value="name-asc">{lang === "en" ? "Name A–Z" : "ឈ្មោះ A–Z"}</option>
            <option value="name-desc">{lang === "en" ? "Name Z–A" : "ឈ្មោះ Z–A"}</option>
          </select>
        </div>
      </section>

      {/* Content Grid */}
      {showResultsStatus && <p className="tp-catalog-status" role="status">{lang === "en" ? `${totalResultsCount} designs` : `គំរូ ${totalResultsCount}`}</p>}
      {error && !loading && !loadingMore && (
        <div className="tb-empty" role="alert"><p>{error}</p><button type="button" className="inv-secondary-btn" onClick={() => setRevision(value => value + 1)}>{lang === "en" ? "Try again" : "សាកម្តងទៀត"}</button></div>
      )}
      {loading && !hasVerifiedResults ? (
        <CardGridSkeleton variant="template" />
      ) : !hasVerifiedResults ? null : filteredTemplates.length === 0 ? showResultsStatus && (
        <div className="tb-empty">
          <h3>{t("emptyTitle")}</h3>
          <p style={{ margin: "8px 0 0", fontSize: "0.875rem" }}>
            {t("emptyDesc")}
          </p>
        </div>
      ) : (
        <>
          <section className="tb-grid" aria-busy={loading || loadingMore}>
            {filteredTemplates.map((template, index) => (
              <article key={template.id} className="tb-card" data-template={templateIdentity(template)}>
                {/* Media Preview */}
                <div className="tb-card-media">
                  <div className="tb-card-first-page">
                    <TemplateFirstPageStage
                      template={template}
                      lang={lang}
                      compact
                      priority={index < 3}
                      framed={false}
                      label={`${template.name} — ${lang === "en" ? "First page preview" : "ទំព័រដំបូងនៃធៀបអញ្ជើញ"}`}
                    />
                  </div>
                </div>

                {/* Body Info */}
                <div className="tb-card-body">
                  <div className="tb-card-badges">
                    {isPremium(template) && isUnlocked(template) ? (
                      <span className="tb-badge tb-badge--unlocked">
                        {lang === "en" ? "Purchased" : "បានទិញរួច"}
                      </span>
                    ) : (
                      <span className={`tb-badge tb-badge--${isPremium(template) ? "premium" : "free"}`}>
                        {isPremium(template) ? (lang === "en" ? "Premium" : "ប្រណីត") : (lang === "en" ? "Free" : "ឥតគិតថ្លៃ")}
                      </span>
                    )}
                    {template.category && (
                      <span className="tb-badge tb-badge--cat">{categoryLabel(template)}</span>
                    )}
                    <span className="tb-badge tb-badge--event">{eventTypeBadgeLabel(template, lang)}</span>
                  </div>
                  <h3 className="tb-card-title">{template.name}</h3>
                  {template.description && (
                    <p className="tb-card-desc">{formatTemplateDescription(template.description)}</p>
                  )}

                  {/* Actions */}
                  <div className="tb-card-actions">
                    <button
                      type="button"
                      onClick={() => handleSelect(template)}
                      className="tb-btn tb-btn--primary"
                    >
                      {isPremium(template) && !isUnlocked(template) ? (
                        <>
                          <IoDiamondOutline />
                          <span>{template.checkoutEligible && templatePriceLabel(template, lang)
                            ? `${lang === "en" ? "Buy design" : "ទិញគំរូ"} (${templatePriceLabel(template, lang)})`
                            : (lang === "en" ? "View pricing — price unavailable" : "មើលតម្លៃ — មិនមានតម្លៃគំរូ")}</span>
                        </>
                      ) : (
                        <>
                          <IoAddOutline />
                          <span>{lang === "en" ? "Use Template" : "ជ្រើសរើស"}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePreview(template)}
                      className="tb-btn tb-btn--preview"
                      title={t("previewTitle")}
                    >
                      <IoEyeOutline />
                      <span>{lang === "en" ? "Preview" : "មើលគំរូ"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickPreviewTemplate(presentTemplate(template, lang, true))}
                      className="tb-btn tb-btn--quick"
                      title={lang === "en" ? "Interactive quick preview" : "មើលរហ័ស"}
                    >
                      <span>{lang === "en" ? "Quick view" : "មើលរហ័ស"}</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
          {hasMore && (
            <div className="tb-load-more">
              <button
                type="button"
                className="tb-btn tb-btn--preview"
                disabled={loading || loadingMore}
                onClick={() => setPagination({ query: catalogQuery, page: page + 1 })}
              >
                {loadingMore
                  ? (lang === "en" ? "Loading…" : "កំពុងផ្ទុក…")
                  : (lang === "en" ? `Load more (${totalResultsCount - templates.length} remaining)` : `បង្ហាញបន្ថែម (${totalResultsCount - templates.length} ទៀត)`)}
              </button>
            </div>
          )}
        </>
      )}

      {quickPreviewTemplate && (
        <TemplateQuickPreviewModal
          template={quickPreviewTemplate}
          lang={lang}
          isAuthenticated={isAuthenticated}
          onClose={() => setQuickPreviewTemplate(null)}
        />
      )}
    </main>
  );
}
