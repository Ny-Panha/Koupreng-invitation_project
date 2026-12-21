import { useId, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpDown, ArrowUpRight, BookOpen, Search, SearchX, SlidersHorizontal, Smartphone, Sparkles, X } from "lucide-react";
import { TEMPLATES } from "../data/templatesData";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLanguageStore } from "../../../stores/useLanguageStore";
import { usePublicTemplateCatalog } from "../hooks/usePublicTemplateCatalog";
import { localTemplateFor, presentTemplate } from "../model/templatePresentation";
import PublicTemplateCard from "./PublicTemplateCard";
import TemplateQuickPreviewModal from "./TemplateQuickPreviewModal";
import { matchesTemplateSearch } from "../model/catalogPolicy";
import { BlurText, EmptyState, FadeContent, Magnet, ShinyText, SpotlightCard } from "@/shared/ui/vendor";
import { CeremonialDivider, KbachCornerOrnament, KouprengCrestMark } from "@/shared/ui/KouprengOrnaments";
import AtelierBackdrop from "@/features/marketing/components/AtelierBackdrop";
import "./templates.css";

const EVENT_TYPE_OPTIONS = [
  ["all", "គ្រប់កម្មវិធី", "All Events"],
  ["WEDDING", "អាពាហ៍ពិពាហ៍", "Wedding"],
  ["HOUSEWARMING", "ឡើងផ្ទះថ្មី", "Housewarming"],
  ["ENGAGEMENT", "ភ្ជាប់ពាក្យ", "Engagement"],
  ["BIRTHDAY", "ខួបកំណើត", "Birthday"],
  ["ANNIVERSARY", "ខួបអនុស្សាវរីយ៍", "Anniversary"],
  ["CORPORATE", "កម្មវិធីក្រុមហ៊ុន", "Corporate"],
  ["OTHER", "ផ្សេងៗ", "Other"],
];

function templateEventTypes(tpl) {
  const supported = Array.isArray(tpl.supportedEventTypes)
    ? tpl.supportedEventTypes.map((item) => String(item).toUpperCase())
    : [];
  if (supported.length) return supported;
  const local = localTemplateFor({ code: tpl.code || tpl.identity, slug: tpl.slug });
  // Only known local designs have a legacy event-type fallback. Unknown
  // designs remain discoverable under All Events without invented compatibility.
  return local?.supportedEventTypes || (local ? ["WEDDING"] : []);
}

function matchesEventTypePreference(tpl, eventTypeFilter) {
  return !eventTypeFilter || eventTypeFilter === "all" || templateEventTypes(tpl).includes(eventTypeFilter);
}

function orderAcrossEventTypes(templates) {
  const representatives = new Set();
  for (const [type] of EVENT_TYPE_OPTIONS.slice(1)) {
    const candidates = templates.filter((tpl) => templateEventTypes(tpl).includes(type) && !representatives.has(tpl));
    const dedicated = candidates.find((tpl) => templateEventTypes(tpl).length === 1);
    if (dedicated || candidates[0]) representatives.add(dedicated || candidates[0]);
  }
  return [...representatives, ...templates.filter((tpl) => !representatives.has(tpl))];
}

function matchesLanguagePreference(tpl, langFilter) {
  if (langFilter === "all") return true;
  const supported = Array.isArray(tpl.supportedLanguages)
    ? tpl.supportedLanguages.map((item) => String(item).toUpperCase())
    : [];
  const mode = String(tpl.languageMode || "").toUpperCase();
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

export default function PublicTemplateGrid(props) {
  const lang = useLanguageStore((state) => state.lang);
  const catalog = usePublicTemplateCatalog(lang);
  return <TemplateGrid {...props} catalog={catalog} />;
}

export function TemplateGrid({ featured = false, catalog }) {
  const { isAuthenticated } = useAuth();
  const lang = useLanguageStore((state) => state.lang);
  const { items, status, retry } = catalog;
  const [searchParams, setSearchParams] = useSearchParams();
  const [featuredEventType, setFeaturedEventType] = useState("all");
  const [featuredVisibleCount, setFeaturedVisibleCount] = useState(4);

  const filter = (key, fallback) => featured ? fallback : searchParams.get(key) || fallback;
  const category = filter("category", "all");
  const eventTypeFilter = featured ? featuredEventType : filter("eventType", "all");
  const pricePreference = filter("price", "all");
  const langFilter = filter("langFilter", "all");
  const search = filter("q", "");
  const sortBy = filter("sort", "default");
  const visibleCount = Math.max(12, Math.min(10000, Number.parseInt(filter("limit", "12"), 10) || 12));
  const setFilter = (key, value, fallback, replace = false) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (key !== "limit") next.delete("limit");
      if (value === fallback) next.delete(key);
      else next.set(key, value);
      return next.toString() !== prev.toString() ? next : prev;
    }, { replace, preventScrollReset: true });
  };
  const setCategory = (value) => setFilter("category", value, "all");
  const setEventTypeFilter = (value) => {
    if (featured) {
      setFeaturedEventType(value);
      setFeaturedVisibleCount(4);
    } else setFilter("eventType", value, "all");
  };
  const setPricePreference = (value) => setFilter("price", value, "all");
  const setLangFilter = (value) => setFilter("langFilter", value, "all");
  const setSearch = (value) => setFilter("q", value, "", true);
  const setSortBy = (value) => setFilter("sort", value, "default");
  const [cardFraming, setCardFraming] = useState("folio"); // "folio" | "device"
  const [quickPreviewTemplate, setQuickPreviewTemplate] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();
  const reduced = useReducedMotion();

  const copy = (km, en) => (lang === "en" ? en : km);

  const categories = useMemo(
    () => {
      const pick = (kh, en) => (lang === "en" ? en : kh);
      return {
        ancient: pick("ប្រពៃណីខ្មែរ", "Khmer tradition"),
        modern: pick("ទំនើប", "Modern"),
        contemporary: pick("សហសម័យ", "Contemporary"),
        luxury: pick("បែបប្រណីត", "Luxury"),
        minimalist: pick("សាមញ្ញថ្លៃថ្នូរ", "Minimalist"),
        floral: pick("ផ្កាស្រស់", "Floral"),
        other: pick("រចនាបទផ្សេងៗ", "Other designs"),
      };
    },
    [lang]
  );

  const source = status === "error" ? TEMPLATES : items;
  const presented = useMemo(
    () => source.map((item) => presentTemplate(item, lang, status === "ready")),
    [source, lang, status]
  );

  const sorted = useMemo(
    () =>
      [...presented].sort((a, b) => {
        const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        if (featDiff !== 0) return featDiff;
        const orderA = Number.isFinite(Number(a.sortOrder)) ? Number(a.sortOrder) : 999;
        const orderB = Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 999;
        if (orderA !== orderB) return orderA - orderB;
        return 0;
      }),
    [presented]
  );

  const baseFiltered = sorted.filter(
    (tpl) =>
      (category === "all" || category === tpl.category) &&
      matchesEventTypePreference(tpl, eventTypeFilter) &&
      (pricePreference === "all" ||
        (pricePreference === "free" && !tpl.isPremium && tpl.live) ||
        (pricePreference === "premium" && tpl.isPremium)) &&
      matchesLanguagePreference(tpl, langFilter) &&
      matchesTemplateSearch(tpl, search)
  );

  const sortedList = [...baseFiltered].sort((a, b) => {
    if (sortBy === "name-asc") {
      return (a.name || "").localeCompare(b.name || "", lang === "km" ? "km" : "en");
    }
    if (sortBy === "name-desc") {
      return (b.name || "").localeCompare(a.name || "", lang === "km" ? "km" : "en");
    }
    if (eventTypeFilter !== "all") {
      const aTypes = Array.isArray(a.supportedEventTypes) ? a.supportedEventTypes.map((v) => String(v).toUpperCase()) : [];
      const bTypes = Array.isArray(b.supportedEventTypes) ? b.supportedEventTypes.map((v) => String(v).toUpperCase()) : [];
      const aSpec = aTypes.includes(eventTypeFilter) ? aTypes.length : Number.MAX_SAFE_INTEGER;
      const bSpec = bTypes.includes(eventTypeFilter) ? bTypes.length : Number.MAX_SAFE_INTEGER;
      if (aSpec !== bSpec) return aSpec - bSpec;
    }
    return 0;
  });

  const filtered = featured
    ? (eventTypeFilter === "all" ? orderAcrossEventTypes(sortedList) : sortedList)
    : sortedList;

  const activeFilters = [
    eventTypeFilter !== "all" && {
      key: "eventType",
      label: (() => {
        const match = EVENT_TYPE_OPTIONS.find(([id]) => id === eventTypeFilter);
        return match ? copy(match[1], match[2]) : eventTypeFilter;
      })(),
      clear: () => setEventTypeFilter("all"),
    },
    category !== "all" && {
      key: "category",
      label: categories[category] || category,
      clear: () => setCategory("all"),
    },
    pricePreference !== "all" && {
      key: "price",
      label: pricePreference === "free" ? copy("ឥតគិតថ្លៃ", "Free") : copy("ប្រណីត", "Premium"),
      clear: () => setPricePreference("all"),
    },
    langFilter !== "all" && {
      key: "langFilter",
      label: langFilter === "BOTH" ? "KM + EN" : langFilter === "KH" ? copy("ភាសាខ្មែរ", "Khmer") : copy("អង់គ្លេស", "English"),
      clear: () => setLangFilter("all"),
    },
    search.trim() && {
      key: "search",
      label: `"${search.trim()}"`,
      clear: () => setSearch(""),
    },
    sortBy !== "default" && {
      key: "sort",
      label: sortBy === "name-asc" ? "A–Z" : "Z–A",
      clear: () => setSortBy("default"),
    },
  ].filter(Boolean);

  const hasActiveFilters = activeFilters.length > 0;
  const visibleTemplates = filtered.slice(0, featured ? featuredVisibleCount : visibleCount);
  const hasMoreTemplates = filtered.length > visibleTemplates.length;

  const clearAllFilters = () => {
    if (featured) {
      setEventTypeFilter("all");
      return;
    }
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const key of ["eventType", "category", "price", "langFilter", "sort", "q", "limit"]) next.delete(key);
      return next;
    }, { preventScrollReset: true });
  };

  const content = (
    <>
      {!featured && (
        <div className="tp-catalog-controls" role="group" aria-label={copy("ប្រភេទគំរូ", "Template categories")}>
          <div className="tp-toolbar-primary">
            <div className="kp-catalog-search-wrap">
              <label className="kp-catalog-search">
                <Search size={16} aria-hidden="true" className="kp-catalog-search-icon" />
                <span className="sr-only">{copy("ស្វែងរកគំរូ", "Search designs")}</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={copy("ស្វែងរកតាមឈ្មោះ ឬស្ទីលធៀប…", "Search name or style…")}
                  aria-label={copy("ស្វែងរកគំរូធៀបអញ្ជើញ", "Search invitation designs")}
                />
              </label>
              {search && (
                <button
                  type="button"
                  className="kp-search-clear-btn"
                  onClick={() => setSearch("")}
                  aria-label={copy("សម្អាតការស្វែងរក", "Clear search")}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              className="tp-filter-toggle"
              type="button"
              aria-expanded={filtersOpen}
              aria-controls={filtersId}
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>{copy("តម្រង", "Filters")}</span>
              {hasActiveFilters && <span className="tp-filter-badge">{activeFilters.length}</span>}
            </button>
          </div>

          <div id={filtersId} className="tp-advanced-filters" data-expanded={filtersOpen}>
          {Object.keys(categories).some((key) => presented.some((tpl) => tpl.category === key)) && (
            <div className="tp-category-buttons">
              {[["all", copy("ទាំងអស់", "All")], ...Object.entries(categories).filter(([key]) => presented.some((tpl) => tpl.category === key))].map(([key, label]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={category === key}
                  onClick={() => setCategory(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="tp-event-type-buttons" role="group" aria-label={copy("ប្រភេទកម្មវិធី", "Event types")}>
            <span className="tp-filter-label">{copy("ប្រភេទកម្មវិធី", "Event")}:</span>
            {EVENT_TYPE_OPTIONS.map(([val, km, enLabel]) => (
              <button
                type="button"
                key={val}
                aria-pressed={eventTypeFilter === val}
                onClick={() => setEventTypeFilter(val)}
              >
                {copy(km, enLabel)}
              </button>
            ))}
          </div>

          <div className="tp-controls-subrow">
            <div className="tp-price-filter-row" role="group" aria-label={copy("តម្លៃគំរូ", "Price filter")}>
              <span className="tp-filter-label">{copy("តម្លៃ", "Price")}:</span>
              {[
                ["all", copy("ទាំងអស់", "All")],
                ["free", copy("ឥតគិតថ្លៃ", "Free")],
                ["premium", copy("ប្រណីត", "Premium")],
              ].map(([val, label]) => (
                <button
                  type="button"
                  key={val}
                  className={`tp-price-pill ${pricePreference === val ? "is-active" : ""}`}
                  aria-pressed={pricePreference === val}
                  onClick={() => setPricePreference(val)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="tp-lang-filter-row" role="group" aria-label={copy("ភាសាគំរូ", "Language filter")}>
              <span className="tp-filter-label">{copy("ភាសា", "Language")}:</span>
              {[
                ["all", copy("ទាំងពីរ", "Any")],
                ["BOTH", "KM + EN"],
                ["KH", copy("ខ្មែរ", "Khmer")],
                ["EN", copy("អង់គ្លេស", "English")],
              ].map(([val, label]) => (
                <button
                  type="button"
                  key={val}
                  className={`tp-price-pill ${langFilter === val ? "is-active" : ""}`}
                  aria-pressed={langFilter === val}
                  onClick={() => setLangFilter(val)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="tp-sort-wrap">
              <label htmlFor="tp-sort-select" className="tp-filter-label">
                <ArrowUpDown size={14} aria-hidden="true" />
                <span>{copy("តម្រៀបតាម", "Sort by")}:</span>
              </label>
              <select
                id="tp-sort-select"
                className="tp-sort-select"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                aria-label={copy("តម្រៀបគំរូធៀបអញ្ជើញ", "Sort invitation designs")}
              >
                <option value="default">{copy("លំដាប់ណែនាំ", "Curated order")}</option>
                <option value="name-asc">{copy("ឈ្មោះ (A–Z)", "Name (A–Z)")}</option>
                <option value="name-desc">{copy("ឈ្មោះ (Z–A)", "Name (Z–A)")}</option>
              </select>
            </div>

          </div>
          </div>

          <div className="tp-results-bar">
            <div className="tp-results-left">
              <span role={filtered.length > 0 ? "status" : undefined} className="tp-results-count">
                {copy(`បង្ហាញ ${filtered.length} គំរូ`, `Showing ${filtered.length} designs`)}
              </span>
              {hasActiveFilters && (
                <div className="tp-active-chips" aria-label={copy("តម្រងកំពុងប្រើ", "Active filters")}>
                  {activeFilters.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      className="tp-active-chip"
                      onClick={chip.clear}
                      aria-label={`${copy("ដកតម្រង", "Remove filter")} ${chip.label}`}
                    >
                      <span>{chip.label}</span>
                      <X size={12} aria-hidden="true" />
                    </button>
                  ))}
                  <button
                    type="button"
                    className="tp-reset-filters-btn"
                    onClick={clearAllFilters}
                  >
                    {copy("កំណត់តម្រងឡើងវិញ", "Reset filters")}
                  </button>
                </div>
              )}
            </div>

            <div className="tp-framing-toggle" role="group" aria-label={copy("របៀបបង្ហាញកាត", "Card framing")}>
              <button
                type="button"
                className={`tp-framing-btn${cardFraming === "folio" ? " is-active" : ""}`}
                aria-pressed={cardFraming === "folio"}
                onClick={() => setCardFraming("folio")}
              >
                {cardFraming === "folio" && !reduced && (
                  <motion.span
                    layoutId="tp-framing-pill"
                    className="tp-framing-pill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    aria-hidden="true"
                  />
                )}
                <BookOpen size={14} aria-hidden="true" />
                <span>{copy("ក្រដាសធៀប", "Folio")}</span>
              </button>
              <button
                type="button"
                className={`tp-framing-btn${cardFraming === "device" ? " is-active" : ""}`}
                aria-pressed={cardFraming === "device"}
                onClick={() => setCardFraming("device")}
              >
                {cardFraming === "device" && !reduced && (
                  <motion.span
                    layoutId="tp-framing-pill"
                    className="tp-framing-pill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    aria-hidden="true"
                  />
                )}
                <Smartphone size={14} aria-hidden="true" />
                <span>{copy("ទូរស័ព្ទ", "Device")}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {status === "loading" && (
        <>
          <p role="status" className="tp-catalog-status">
            {copy("កំពុងទាញយកបណ្ដុំគំរូធៀបអញ្ជើញ…", "Loading the invitation collection…")}
          </p>
          <div className="kp-design-grid" aria-hidden="true">
            {[1, 2, 3].map((key) => (
              <div key={key} className="kp-design-skeleton" />
            ))}
          </div>
        </>
      )}

      {status === "error" && (
        <p role="status" className="tp-catalog-status">
          {copy(
            "មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេដើម្បីទាញយកគំរូបានទេ។ ខាងក្រោមនេះជាគំរូសម្រាប់មើលសាកល្បងប៉ុណ្ណោះ សូមពិនិត្យតម្លៃ និងសិទ្ធិប្រើប្រាស់ម្ដងទៀតពេលជ្រើសរើស។",
            "The live collection is unavailable. These are demo designs; availability and price must be checked when you select one."
          )}{" "}
          <button type="button" onClick={retry}>
            {copy("ព្យាយាមម្ដងទៀត", "Try again")}
          </button>
        </p>
      )}

      {status !== "loading" && filtered.length === 0 && (
        <EmptyState
          icon={SearchX}
          headline={
            items.length === 0 && status === "ready"
              ? copy("មិនទាន់មានគំរូធៀបនៅក្នុងបញ្ជីនេះនៅឡើយទេ", "There are no designs in the collection yet.")
              : copy("រកមិនឃើញគំរូដែលត្រូវនឹងការស្វែងរកនេះទេ", "No designs match this selection")
          }
          description={
            items.length === 0 && status === "ready"
              ? copy("សូមត្រឡប់មកពិនិត្យម្ដងទៀតនៅពេលក្រោយ។", "Please check back later for new invitation designs.")
              : copy(
                  "សាកល្បងជ្រើសរើសប្រភេទផ្សេង ឬលុបពាក្យស្វែងរកចេញ។",
                  "Try another category or clear your search to explore other designs."
                )
          }
          primaryAction={
            hasActiveFilters ? (
              <button
                type="button"
                className="kp-button"
                onClick={clearAllFilters}
              >
                {copy("សម្អាតតម្រង", "Clear filters")}
              </button>
            ) : undefined
          }
        />
      )}

      {status !== "loading" && (
        <>
          <div className={`kp-design-grid tp-grid${featured ? " tp-grid--featured" : ""}${cardFraming === "device" && !featured ? " tp-grid--device" : ""}`}>
            {visibleTemplates.map((tpl, index) => (
              <FadeContent
                key={tpl.identity}
                blur={false}
                duration={0.42}
                delay={Math.min(index * 0.04, 0.2)}
                className="kp-design-card-reveal"
              >
                <PublicTemplateCard
                  template={tpl}
                  lang={lang}
                  isAuthenticated={isAuthenticated}
                  categoryLabel={categories[tpl.category] || categories.other}
                  compact={featured}
                  priority={!featured && index === 0}
                  onQuickPreview={setQuickPreviewTemplate}
                />
              </FadeContent>
            ))}
          </div>
          {hasMoreTemplates && (
            <div className="tp-load-more-wrap">
              <button
                type="button"
                className="kp-button kp-button--outline"
                onClick={() => featured ? setFeaturedVisibleCount((count) => count + 4) : setFilter("limit", String(visibleCount + 12), "12")}
              >
                {copy(
                  `បង្ហាញគំរូបន្ថែម (${filtered.length - visibleTemplates.length} ទៀត)`,
                  `Show more designs (${filtered.length - visibleTemplates.length} remaining)`
                )}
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
    </>
  );

  if (featured) {
    return (
      <section className="kp-collection kp-section" aria-labelledby="kp-collection-title">
        <div className="kp-section-heading">
          <div>
            <p className="kp-showcase-label">{copy("បណ្ដុំគំរូធៀបអញ្ជើញ", "Invitation collection")}</p>
            <h2 id="kp-collection-title">
              <BlurText
                text={copy("ជ្រើសរើសធៀបអញ្ជើញដែលត្រូវចិត្ត\nសម្រាប់គ្រប់កម្មវិធីរបស់អ្នក", "Find your invitation for every occasion")}
                trigger="inView"
              />
            </h2>
          </div>
          <Link to={eventTypeFilter === "all" ? "/templates" : `/templates?eventType=${encodeURIComponent(eventTypeFilter)}`} className="kp-text-link">
            {copy("មើលគំរូធៀបទាំងអស់", "Explore the collection")}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="kp-collection-categories" role="group" aria-label={copy("ប្រភេទកម្មវិធី", "Event types")}>
          {EVENT_TYPE_OPTIONS.map(([value, km, en]) => (
            <button key={value} type="button" aria-pressed={eventTypeFilter === value} onClick={() => setEventTypeFilter(value)}>
              {copy(km, en)}
            </button>
          ))}
        </div>
        {status === "ready" && (
          <p className="kp-collection-count" role="status">
            {copy(`បង្ហាញ ${visibleTemplates.length} ក្នុងចំណោម ${filtered.length} គំរូ`, `Showing ${visibleTemplates.length} of ${filtered.length} designs`)}
          </p>
        )}
        {content}
      </section>
    );
  }

  const freeCount = presented.filter((tpl) => !tpl.isPremium).length;
  const premiumCount = presented.filter((tpl) => tpl.isPremium).length;

  return (
    <div className="tp-page kp-public-catalog" lang={lang}>
      <AtelierBackdrop variant="templates" />
      <div className="tp-container">
        <header className="tp-header-section tp-header-editorial">
          <div className="tp-header-editorial-main">
            <p className="kp-hero-kicker">
              <span className="kp-hero-kicker-crest" aria-hidden="true">
                <KouprengCrestMark size={18} />
              </span>
              <ShinyText text={copy("បណ្ដុំគំរូធៀបអញ្ជើញគូព្រេង", "The invitation collection")} speed={5.5} />
            </p>
            <h1 className="tp-title">
              <BlurText text={copy("ជ្រើសរើសស្ទីលធៀប\nដែលត្រូវនឹងកម្មវិធីរបស់អ្នក។", "A design that feels like you.")} trigger="mount" />
            </h1>
          </div>
          <div className="tp-header-editorial-aside">
            <p className="tp-header-editorial-lead">
              {copy(
                "ចុចមើលគំរូពេញលេញជាមុន មុនពេលជ្រើសរើសរចនាបទសម្រាប់ថ្ងៃមង្គលរបស់អ្នក។ គ្រប់គំរូអាចកែឈ្មោះ រូបភាព និងតារាងកម្មវិធីបានយ៉ាងងាយស្រួល។",
                "Preview the complete invitation before choosing the aesthetic for your celebration."
              )}
            </p>
            {status === "ready" && presented.length > 0 && (
              <div className="tp-header-stats" aria-hidden="true">
                <span className="tp-header-stat-pill">
                  <Sparkles size={13} />
                  <span>{copy(`${presented.length} គំរូសម្រាប់ជ្រើសរើស`, `${presented.length} curated designs`)}</span>
                </span>
                {freeCount > 0 && (
                  <span className="tp-header-stat-pill tp-header-stat-pill--subtle">
                    <span>{copy(`${freeCount} ឥតគិតថ្លៃ`, `${freeCount} free`)}</span>
                  </span>
                )}
                {premiumCount > 0 && (
                  <span className="tp-header-stat-pill tp-header-stat-pill--subtle">
                    <span>{copy(`${premiumCount} ប្រណីត`, `${premiumCount} premium`)}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </header>
        {content}
        {status === "ready" && (
          <>
            <div className="kp-chapter-divider tp-catalog-divider" aria-hidden="true">
              <CeremonialDivider />
            </div>
            <SpotlightCard as="section" className="tp-collection-footer-cta" aria-label={copy("ជំហានបន្ទាប់", "Next steps")}>
              <KbachCornerOrnament corner="top-left" size={28} className="tp-footer-corner tp-footer-corner--tl" />
              <KbachCornerOrnament corner="bottom-right" size={28} className="tp-footer-corner tp-footer-corner--br" />
              <div className="tp-collection-footer-copy">
                <p className="tp-collection-footer-eyebrow">{copy("ចង់សាកល្បងរចនាភ្លាមមែនទេ?", "Ready when you are")}</p>
                <h2>{copy("រកឃើញគំរូដែលត្រូវចិត្តហើយ ឬត្រូវការជំនួយជ្រើសរើស?", "Found your favorite aesthetic or comparing packages?")}</h2>
                <p>
                  {copy(
                    "អ្នកអាចចាប់ផ្ដើមបង្កើតធៀបអញ្ជើញឥឡូវនេះ ឬចូលពិនិត្យតារាងតម្លៃ និងកញ្ចប់សេវាកម្មឱ្យច្បាស់លាស់ជាមុន។",
                    "Start crafting your invitation in the studio or review transparent package allowances before confirming."
                  )}
                </p>
              </div>
              <div className="tp-collection-footer-actions">
                <Magnet strength={0.16} maxOffset={6}>
                  <Link to="/app/events/new" className="kp-button">
                    <span>{copy("បង្កើតធៀបអញ្ជើញ", "Create invitation")}</span>
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                </Magnet>
                <Link to="/pricing" className="kp-text-link">
                  {copy("មើលតម្លៃ និងកញ្ចប់", "Compare packages")}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </SpotlightCard>
          </>
        )}
      </div>
    </div>
  );
}
