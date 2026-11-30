import { useId, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpDown, ArrowUpRight, BookOpen, Search, SearchX, SlidersHorizontal, Smartphone, X } from "lucide-react";
import { TEMPLATES } from "../data/templatesData";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLanguageStore } from "../../../stores/useLanguageStore";
import { usePublicTemplateCatalog } from "../hooks/usePublicTemplateCatalog";
import { presentTemplate } from "../model/templatePresentation";
import PublicTemplateCard from "./PublicTemplateCard";
import TemplateQuickPreviewModal from "./TemplateQuickPreviewModal";
import { FEATURED_TEMPLATE_CODES as FEATURED, matchesTemplateSearch } from "../model/catalogPolicy";
import { EmptyState } from "@/shared/ui/vendor/untitledui/EmptyState";
import "./templates.css";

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

export default function TemplateGrid({ featured = false }) {
  const { isAuthenticated } = useAuth();
  const lang = useLanguageStore((state) => state.lang);
  const { items, status, retry } = usePublicTemplateCatalog(lang);
  const [searchParams, setSearchParams] = useSearchParams();

  const filter = (key, fallback) => featured ? fallback : searchParams.get(key) || fallback;
  const category = filter("category", "all");
  const pricePreference = filter("price", "all");
  const langFilter = filter("langFilter", "all");
  const search = filter("q", "");
  const sortBy = filter("sort", "default");
  const visibleCount = Math.max(12, Math.min(10000, Number.parseInt(filter("limit", "12"), 10) || 12));
  const setFilter = (key, value, fallback, replace = false) => {
    const next = new URLSearchParams(searchParams);
    if (key !== "limit") next.delete("limit");
    if (value === fallback) next.delete(key);
    else next.set(key, value);
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace, preventScrollReset: true });
  };
  const setCategory = (value) => setFilter("category", value, "all");
  const setPricePreference = (value) => setFilter("price", value, "all");
  const setLangFilter = (value) => setFilter("langFilter", value, "all");
  const setSearch = (value) => setFilter("q", value, "", true);
  const setSortBy = (value) => setFilter("sort", value, "default");
  const [cardFraming, setCardFraming] = useState("folio"); // "folio" | "device"
  const [quickPreviewTemplate, setQuickPreviewTemplate] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();

  const copy = (km, en) => (lang === "en" ? en : km);

  const categories = useMemo(
    () => {
      const pick = (kh, en) => (lang === "en" ? en : kh);
      return {
        ancient: pick("ប្រពៃណីខ្មែរ", "Khmer tradition"),
        modern: pick("ទំនើប", "Modern"),
        contemporary: pick("សហសម័យ", "Contemporary"),
        luxury: pick("ប្រណិត", "Luxury"),
        minimalist: pick("សាមញ្ញ", "Minimalist"),
        floral: pick("ផ្កា", "Floral"),
        other: pick("រចនាបទផ្សេងៗ", "Other designs"),
      };
    },
    [lang]
  );

  const source = status === "error" ? TEMPLATES.filter((item) => FEATURED.includes(item.id)) : items;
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
    return 0;
  });

  const backendFeatured = sorted.filter((tpl) => tpl.featured === true);
  const curatedFallback = sorted.filter((tpl) => FEATURED.includes(tpl.identity));
  const filtered = featured
    ? (backendFeatured.length > 0 ? backendFeatured : (curatedFallback.length > 0 ? curatedFallback : sorted)).slice(0, 4)
    : sortedList;

  const activeFilters = [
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
  const visibleTemplates = featured ? filtered : filtered.slice(0, visibleCount);
  const hasMoreTemplates = !featured && filtered.length > visibleCount;

  const clearAllFilters = () => {
    const next = new URLSearchParams(searchParams);
    for (const key of ["category", "price", "langFilter", "sort", "q", "limit"]) next.delete(key);
    setSearchParams(next, { preventScrollReset: true });
  };

  const content = (
    <>
      {!featured && (
        <div className="tp-catalog-controls" role="group" aria-label={copy("ប្រភេទគំរូ", "Template categories")}>
<<<<<<< HEAD
          <div className="tp-toolbar-primary">
            <div className="kp-catalog-search-wrap">
              <label className="kp-catalog-search">
                <Search size={16} aria-hidden="true" className="kp-catalog-search-icon" />
                <span className="sr-only">{copy("ស្វែងរកគំរូ", "Search designs")}</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={copy("ឈ្មោះ ឬរចនាបទ…", "Search name or style…")}
                  aria-label={copy("ស្វែងរកគំរូសន្លឹកការ", "Search invitation designs")}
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
=======
          <div className="tp-toolbar-row">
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

            <div className="tp-toolbar-tools">
>>>>>>> d3a162e8 (Update user interface/UI)
              <select
                id="tp-price-select"
                className="tp-sort-select"
                value={pricePreference}
                onChange={(event) => setPricePreference(event.target.value)}
                aria-label={copy("តម្រងតម្លៃគំរូ", "Filter by price")}
              >
                <option value="all">{copy("តម្លៃ៖ ទាំងអស់", "Price: All")}</option>
                <option value="free">{copy("ឥតគិតថ្លៃ", "Free")}</option>
                <option value="premium">{copy("ប្រណីត", "Premium")}</option>
              </select>

<<<<<<< HEAD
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
                <BookOpen size={14} aria-hidden="true" />
                <span>{copy("សន្លឹកការ", "Folio")}</span>
              </button>
              <button
                type="button"
                className={`tp-framing-btn${cardFraming === "device" ? " is-active" : ""}`}
                aria-pressed={cardFraming === "device"}
                onClick={() => setCardFraming("device")}
              >
                <Smartphone size={14} aria-hidden="true" />
                <span>{copy("ទូរស័ព្ទ", "Device")}</span>
              </button>
            </div>
          </div>
=======
              <div className="tp-sort-wrap">
                <ArrowUpDown size={14} aria-hidden="true" className="tp-sort-icon" />
                <select
                  id="tp-sort-select"
                  className="tp-sort-select"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  aria-label={copy("តម្រៀបគំរូសន្លឹកការ", "Sort invitation designs")}
                >
                  <option value="default">{copy("តម្រៀប៖ លំនាំដើម", "Sort: Curated")}</option>
                  <option value="name-asc">{copy("ឈ្មោះ (A–Z)", "Name (A–Z)")}</option>
                  <option value="name-desc">{copy("ឈ្មោះ (Z–A)", "Name (Z–A)")}</option>
                </select>
              </div>

              <div className="kp-catalog-search-wrap">
                <label className="kp-catalog-search">
                  <Search size={15} aria-hidden="true" className="kp-catalog-search-icon" />
                  <span className="sr-only">{copy("ស្វែងរកគំរូ", "Search designs")}</span>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={copy("ស្វែងរកគំរូ…", "Search designs…")}
                    aria-label={copy("ស្វែងរកគំរូសន្លឹកការ", "Search invitation designs")}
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

              <span role={filtered.length > 0 ? "status" : undefined} className="tp-results-count">
                {copy(`${filtered.length} គំរូ`, `${filtered.length} designs`)}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="tp-reset-filters-btn"
                  onClick={clearAllFilters}
                >
                  {copy("កំណត់ឡើងវិញ", "Reset")}
                </button>
              )}
            </div>
          </div>
>>>>>>> d3a162e8 (Update user interface/UI)
        </div>
      )}

      {status === "loading" && (
        <>
          <p role="status" className="tp-catalog-status">
            {copy("កំពុងផ្ទុកគំរូសន្លឹកការ…", "Loading the invitation collection…")}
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
            "មិនអាចផ្ទុកគំរូពីម៉ាស៊ីនមេបាន។ ខាងក្រោមជាគំរូបង្ហាញប៉ុណ្ណោះ។ សិទ្ធិ និងតម្លៃត្រូវពិនិត្យពេលជ្រើសរើស។",
            "The live collection is unavailable. These are demo designs; availability and price must be checked when you select one."
          )}{" "}
          <button type="button" onClick={retry}>
            {copy("សាកម្ដងទៀត", "Try again")}
          </button>
        </p>
      )}

      {status !== "loading" && filtered.length === 0 && (
        <EmptyState
          icon={SearchX}
          headline={
            items.length === 0 && status === "ready"
              ? copy("មិនទាន់មានគំរូក្នុងបញ្ជីនេះទេ", "There are no designs in the collection yet.")
              : copy("មិនមានគំរូត្រូវនឹងការជ្រើសរើសនេះទេ", "No designs match this selection")
          }
          description={
            items.length === 0 && status === "ready"
              ? copy("សូមពិនិត្យម្ដងទៀតនៅពេលក្រោយ។", "Please check back later for new wedding themes.")
              : copy(
                  "សាកជ្រើសរើសប្រភេទផ្សេង ឬសម្អាតការស្វែងរក។",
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
          <div className={`kp-design-grid tp-grid${cardFraming === "device" && !featured ? " tp-grid--device" : ""}`}>
            {visibleTemplates.map((tpl, index) => (
              <PublicTemplateCard
                key={tpl.identity}
                template={tpl}
                lang={lang}
                isAuthenticated={isAuthenticated}
                categoryLabel={categories[tpl.category] || categories.other}
                compact={featured}
                priority={!featured && index === 0}
                onQuickPreview={setQuickPreviewTemplate}
              />
            ))}
          </div>
          {hasMoreTemplates && (
            <div className="tp-load-more-wrap">
              <button
                type="button"
                className="kp-button kp-button--outline"
                onClick={() => setFilter("limit", String(visibleCount + 12), "12")}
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
            <h2 id="kp-collection-title">
              {copy("ជ្រើសរើសគំរូដែលសាកសមនឹងថ្ងៃពិសេស", "Curated designs for your wedding day")}
            </h2>
          </div>
          <Link to="/templates" className="kp-text-link">
            {copy("មើលគំរូទាំងអស់", "Explore the collection")}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        {content}
      </section>
    );
  }

  return (
    <div className="tp-page kp-public-catalog">
      <div className="tp-container">
        <header className="tp-header-section tp-header-editorial">
          <div className="tp-header-editorial-main">
            <p className="kp-hero-kicker">
              <span className="kp-hero-kicker-rule" aria-hidden="true" />
              <span>{copy("គំរូសន្លឹកការប្រណិត", "The invitation collection")}</span>
            </p>
            <h1 className="tp-title">{copy("រចនាបទដែលជារបស់អ្នក។", "A design that feels like you.")}</h1>
          </div>
          <p className="tp-header-editorial-lead">
            {copy(
              "មើលគំរូពេញលេញ រួចជ្រើសរើសគំរូសម្រាប់ថ្ងៃពិសេសរបស់អ្នក។",
              "Preview the complete invitation before choosing the aesthetic for your celebration."
            )}
          </p>
        </header>
        {content}
      </div>
    </div>
  );
}
