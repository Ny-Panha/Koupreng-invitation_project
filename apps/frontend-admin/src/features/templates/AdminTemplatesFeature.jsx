import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Copy,
  Crown,
  Edit3,
  ExternalLink,
  Gift,
  LayoutGrid,
  List,
  Music,
  Palette,
  RefreshCw,
  SlidersHorizontal,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import { useResource, useToast } from "../../shared/hooks";
import { formatDate } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import { studioApi } from "./creative/creativeApi";
import {
  ActionButton,
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  Empty,
  ErrorState,
  Loading,
  SearchInput,
  StatusBadge,
  Toast,
} from "../../shared/ui";
import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { userTemplateUrl } from "../../shared/config/runtime";
import TemplateThumbnail from "./TemplateThumbnail";
import AdminMusicLibraryPanel from "./AdminMusicLibraryPanel";
import "./catalog-workbench.css";

const hasDraft = (template) => template.status === "DRAFT" || Boolean(template.hasUnpublishedDraft);

const CATEGORIES = ["TRADITIONAL", "MODERN", "LUXURY", "MINIMALIST", "FLORAL", "OTHER"];
const EVENT_TYPES = ["WEDDING", "ENGAGEMENT", "HOUSEWARMING", "BIRTHDAY", "ANNIVERSARY"];
const LANGUAGES = ["BOTH", "KH", "EN"];

function parseJsonDescriptionConfig(description) {
  if (typeof description !== "string") return null;
  const str = description.trim();
  if (!str.startsWith("{") || !str.endsWith("}")) return null;
  try {
    const parsed = JSON.parse(str);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function formatTemplateDescription(description, lang) {
  const fallback =
    lang === "en"
      ? "Digital wedding invitation template"
      : "គំរូធៀបការឌីជីថល";
  if (!description) return fallback;
  const str = String(description).trim();
  const parsed = parseJsonDescriptionConfig(str);
  if (parsed) {
    if (parsed.blessingMessage && typeof parsed.blessingMessage === "string" && parsed.blessingMessage.trim()) {
      return parsed.blessingMessage.trim();
    }
    if (parsed.invitationTitle && typeof parsed.invitationTitle === "string" && parsed.invitationTitle.trim()) {
      return parsed.invitationTitle.trim();
    }
    if (parsed.groomName && parsed.brideName) {
      return `${parsed.groomName} & ${parsed.brideName}`;
    }
    if (parsed.description && typeof parsed.description === "string" && parsed.description.trim()) {
      return parsed.description.trim();
    }
    return fallback;
  }
  return str;
}

export default function AdminTemplatesPage() {
  const { lang, t } = useAdminLanguage();
  const en = lang === "en";
  const copy = (e, k) => (en ? e : k);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "music" ? "music" : "templates";
  const setActiveTab = (nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "music") next.set("tab", "music");
    else next.delete("tab");
    setSearchParams(next, { replace: true });
  };
  const { data, setData, loading, refreshing, error, reload } = useResource(adminManagementService.templates);
  const { toast, show, clear } = useToast();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("grid");
  const [busyId, setBusyId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [duplicateTarget, setDuplicateTarget] = useState(null);
  const [duplicateName, setDuplicateName] = useState("");
  const [duplicateBusy, setDuplicateBusy] = useState(false);

  const [metadataTarget, setMetadataTarget] = useState(null);
  const [metadataForm, setMetadataForm] = useState(null);
  const [metadataBusy, setMetadataBusy] = useState(false);

  const templatesList = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const retiredCodes = new Set(["garden-royal-khmer-wedding", "khmer-royal-lotus"]);
    const retiredNames = new Set(["garden royal khmer wedding", "khmer royal lotus"]);
    return list.filter((item) => {
      const code = String(item.code || "").toLowerCase();
      const slug = String(item.slug || "").toLowerCase();
      const name = String(item.name || "").toLowerCase();
      return !retiredCodes.has(code) && !retiredCodes.has(slug) && !retiredNames.has(name);
    });
  }, [data]);

  const stats = useMemo(() => {
    const total = templatesList.length;
    const premium = templatesList.filter((item) => Boolean(item.premium)).length;
    const free = total - premium;
    const active = templatesList.filter((item) => item.status === "ACTIVE" || !item.status).length;
    const drafts = templatesList.filter(hasDraft).length;
    return { total, premium, free, active, drafts };
  }, [templatesList]);

  const filteredTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templatesList.filter((item) => {
      if (categoryFilter !== "ALL" && (item.category || "OTHER") !== categoryFilter) {
        return false;
      }
      if (typeFilter === "PREMIUM" && !item.premium) return false;
      if (typeFilter === "FREE" && item.premium) return false;
      if (statusFilter === "ACTIVE" && item.status !== "ACTIVE") return false;
      if (statusFilter === "INACTIVE" && item.status !== "INACTIVE") return false;
      if (statusFilter === "DRAFT" && item.status !== "DRAFT") return false;
      if (statusFilter === "UNPUBLISHED" && !hasDraft(item)) return false;

      if (!q) return true;
      return [item.name, item.category, item.slug, item.code, item.status, String(item.id), formatTemplateDescription(item.description, lang)]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [templatesList, query, categoryFilter, typeFilter, statusFilter, lang]);

  const handleOpenEdit = (template) => {
    navigate(`/templates/${template.id}`);
  };

  const openDuplicateModal = (template) => {
    setDuplicateTarget(template);
    setDuplicateName(`${template.name} (${copy("Copy", "ច្បាប់ចម្លង")})`);
  };

  const handleConfirmDuplicate = async (event, openInStudio = false) => {
    if (event) event.preventDefault();
    if (!duplicateTarget) return;
    setDuplicateBusy(true);
    try {
      const created = await studioApi.duplicate(duplicateTarget.id, {
        name: duplicateName.trim() || `${duplicateTarget.name} (Copy)`,
      });
      if (created?.template) {
        setData((current) => [created.template, ...(current || [])]);
      } else {
        await reload();
      }
      setDuplicateTarget(null);
      show(copy("Template duplicated as draft", "បានចម្លងគំរូជាព្រាងថ្មី"));
      if (openInStudio && created?.template?.id) {
        navigate(`/templates/${created.template.id}`);
      }
    } catch (err) {
      show(err?.message || copy("Could not duplicate template", "មិនអាចចម្លងគំរូបានទេ"), "error");
    } finally {
      setDuplicateBusy(false);
    }
  };

  const openMetadataModal = (template) => {
    const rawDescription = typeof template.description === "string" ? template.description : "";
    const jsonConfig = parseJsonDescriptionConfig(rawDescription);
    const initialSummary = jsonConfig
      ? (typeof jsonConfig.description === "string" ? jsonConfig.description : "")
      : rawDescription;
    setMetadataTarget(template);
    setMetadataForm({
      name: template.name || "",
      category: template.category || "TRADITIONAL",
      description: initialSummary,
      rawDescriptionJson: jsonConfig ? rawDescription : null,
      thumbnailUrl: template.thumbnailUrl || "",
      premium: Boolean(template.premium || template.isPremium),
      price: template.price != null ? String(template.price) : "0",
      currency: template.currency || "USD",
      status: template.status || "DRAFT",
      featured: Boolean(template.featured),
      supportedEventTypes: Array.isArray(template.supportedEventTypes) && template.supportedEventTypes.length
        ? template.supportedEventTypes
        : ["WEDDING"],
      supportedLanguages: Array.isArray(template.supportedLanguages) && template.supportedLanguages.length
        ? template.supportedLanguages
        : ["BOTH"],
    });
  };

  const handleSaveMetadata = async (event) => {
    event.preventDefault();
    if (!metadataTarget || !metadataForm) return;
    setMetadataBusy(true);
    try {
      const isPrem = Boolean(metadataForm.premium);
      const parsedPrice = isPrem ? Number(metadataForm.price || 0) : 0;
      const trimmedSummary = metadataForm.description.trim();
      let nextDescription = trimmedSummary;
      if (metadataForm.rawDescriptionJson) {
        const parsed = parseJsonDescriptionConfig(metadataForm.rawDescriptionJson);
        if (parsed) {
          const originalSummary = typeof parsed.description === "string" ? parsed.description.trim() : "";
          if (trimmedSummary === originalSummary) {
            nextDescription = metadataForm.rawDescriptionJson;
          } else if (trimmedSummary) {
            nextDescription = JSON.stringify({ ...parsed, description: trimmedSummary });
          } else {
            const rest = { ...parsed };
            delete rest.description;
            nextDescription = JSON.stringify(rest);
          }
        } else {
          nextDescription = metadataForm.rawDescriptionJson;
        }
      }
      const updated = await studioApi.updateMetadata(metadataTarget.id, {
        name: metadataForm.name.trim(),
        category: metadataForm.category,
        description: nextDescription,
        thumbnailUrl: metadataForm.thumbnailUrl.trim() || undefined,
        premium: isPrem,
        price: parsedPrice,
        currency: metadataForm.currency,
        status: metadataForm.status,
        featured: Boolean(metadataForm.featured),
        supportedEventTypes: metadataForm.supportedEventTypes,
        supportedLanguages: metadataForm.supportedLanguages,
      });
      if (updated?.template) {
        setData((current) =>
          (current || []).map((item) => (item.id === metadataTarget.id ? updated.template : item))
        );
      } else {
        await reload();
      }
      setMetadataTarget(null);
      show(copy("Catalog metadata updated", "បានកែប្រែព័ត៌មានគំរូរួចរាល់"));
    } catch (err) {
      show(err?.message || copy("Could not update metadata", "មិនអាចកែប្រែព័ត៌មានបានទេ"), "error");
    } finally {
      setMetadataBusy(false);
    }
  };

  const handleTogglePremium = async (template) => {
    const nextVal = !template.premium;
    setBusyId(template.id);
    setData((current) =>
      (current || []).map((item) => (item.id === template.id ? { ...item, premium: nextVal } : item))
    );
    try {
      const updated = await adminManagementService.updateTemplatePremium(template.id, nextVal);
      setData((current) =>
        (current || []).map((item) =>
          item.id === template.id ? { ...item, premium: nextVal, ...(updated || {}) } : item
        )
      );
      show(nextVal ? copy("Updated to Premium tier", "បានកំណត់ជាគំរូប្រណីត") : copy("Updated to Free tier", "បានកំណត់ជាគំរូឥតគិតថ្លៃ"));
    } catch (err) {
      setData((current) =>
        (current || []).map((item) => (item.id === template.id ? { ...item, premium: !nextVal } : item))
      );
      show(err?.message || copy("Could not change pricing tier", "មិនអាចប្ដូរប្រភេទគំរូបានទេ"), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (template) => {
    const isActive = template.status === "ACTIVE" || !template.status;
    const nextStatus = isActive ? "INACTIVE" : "ACTIVE";
    setBusyId(template.id);
    setData((current) =>
      (current || []).map((item) => (item.id === template.id ? { ...item, status: nextStatus } : item))
    );
    try {
      const updated = isActive
        ? await adminManagementService.deactivateTemplate(template.id)
        : await adminManagementService.activateTemplate(template.id);
      setData((current) =>
        (current || []).map((item) =>
          item.id === template.id ? { ...item, status: nextStatus, ...(updated || {}) } : item
        )
      );
      show(isActive ? copy("Template deactivated", "បានបិទដំណើរការគំរូ") : copy("Template activated", "បានបើកដំណើរការគំរូ"));
    } catch (err) {
      setData((current) =>
        (current || []).map((item) =>
          item.id === template.id ? { ...item, status: template.status } : item
        )
      );
      show(err?.message || copy("Failed to update status", "បរាជ័យក្នុងការប្ដូរស្ថានភាព"), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (template) => {
    const nextFeatured = !template.featured;
    setBusyId(template.id);
    setData((current) =>
      (current || []).map((item) => (item.id === template.id ? { ...item, featured: nextFeatured } : item))
    );
    try {
      const updated = await adminManagementService.updateTemplateFeatured(template.id, nextFeatured);
      setData((current) =>
        (current || []).map((item) =>
          item.id === template.id ? { ...item, featured: nextFeatured, ...(updated || {}) } : item
        )
      );
      show(nextFeatured ? copy("Featured on homepage", "បានដាក់បង្ហាញលើទំព័រដើម") : copy("Removed from homepage featured", "បានដកចេញពីទំព័រដើម"));
    } catch (err) {
      setData((current) =>
        (current || []).map((item) => (item.id === template.id ? { ...item, featured: !nextFeatured } : item))
      );
      show(err?.message || copy("Failed to update featured status", "បរាជ័យក្នុងការកំណត់ការបង្ហាញ"), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setBusyId(deleteConfirm.id);
    try {
      await adminManagementService.deleteTemplate(deleteConfirm.id);
      setData((current) => (current || []).filter((item) => item.id !== deleteConfirm.id));
      show(copy("Template deleted", "បានលុបគំរូធៀបអញ្ជើញរួចរាល់"));
      setDeleteConfirm(null);
    } catch (err) {
      show(err?.message || copy("Could not delete template", "មិនអាចលុបគំរូនេះបានទេ"), "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <RefreshStatus active={refreshing} error={Boolean(error && data)} onRetry={reload} />

      <AdminPageHeader
        title={t("nav.templates", copy("Invitation Templates", "គំរូធៀបអញ្ជើញ"))}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-[var(--ui-radius-control)] border border-[var(--ka-border-default)] bg-[var(--ka-subtle)] p-0.5" role="tablist" aria-label={copy("Catalog workspace", "ផ្ទាំងការងារគំរូ")}>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "templates"}
                onClick={() => setActiveTab("templates")}
                className={`inline-flex items-center gap-1.5 rounded-[var(--ka-radius-xs)] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "templates"
                    ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs"
                    : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
                }`}
              >
                <Palette size={14} aria-hidden="true" />
                <span>{copy("Templates", "គំរូធៀប")}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "music"}
                onClick={() => setActiveTab("music")}
                className={`inline-flex items-center gap-1.5 rounded-[var(--ka-radius-xs)] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "music"
                    ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs"
                    : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
                }`}
              >
                <Music size={14} aria-hidden="true" />
                <span>{copy("Music Library", "បណ្ណាល័យបទចម្រៀង")}</span>
              </button>
            </div>
            {activeTab === "templates" && (
              <ActionButton variant="ghost" size="sm" onClick={reload}>
                <RefreshCw size={14} aria-hidden="true" />
                <span>{t("common.refresh", copy("Refresh", "ផ្ទុកឡើងវិញ"))}</span>
              </ActionButton>
            )}
          </div>
        }
      />

      {activeTab === "music" ? (
        <AdminMusicLibraryPanel onNotify={show} />
      ) : (
        <>

      <div className="catalog-editing-bar">
        <button type="button" disabled={!data} aria-pressed={statusFilter === "UNPUBLISHED"}
          onClick={() => { setQuery(""); setTypeFilter("ALL"); setCategoryFilter("ALL"); setStatusFilter(statusFilter === "UNPUBLISHED" ? "ALL" : "UNPUBLISHED"); }}>
          <Edit3 size={18} aria-hidden="true" />
          <span>{copy("Unpublished changes", "ការកែប្រែមិនទាន់ផ្សាយ")}</span>
          <strong>{data ? stats.drafts : "—"}</strong>
        </button>
        <dl aria-label={copy("Catalog activity", "សកម្មភាពបញ្ជីគំរូ")}>
          {[
            [copy("Templates", "គំរូ"), stats.total],
            [copy("Published", "បានផ្សាយ"), stats.active],
            [copy("Premium", "ប្រណីត"), stats.premium],
            [copy("Free", "ឥតគិតថ្លៃ"), stats.free],
          ].map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
        </dl>
      </div>

      <section className="card">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-[220px]">
            <SearchInput
              value={query}
              onChange={(val) => setQuery(typeof val === "string" ? val : "")}
              onClear={() => setQuery("")}
              placeholder={copy("Search by name, category, ID...", "ស្វែងរកតាមឈ្មោះ, ប្រភេទ, ID...")}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              id="template-category-filter"
              aria-label={copy("Filter by category", "ចម្រាញ់តាមប្រភេទ")}
              className="select text-xs"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">{copy("All Categories", "គ្រប់ប្រភេទ")}</option>
              <option value="TRADITIONAL">{copy("Traditional Khmer", "ប្រពៃណីខ្មែរ")}</option>
              <option value="MODERN">{copy("Modern Minimal", "សម័យទំនើប")}</option>
              <option value="LUXURY">{copy("Luxury Royal", "ប្រណីត")}</option>
              <option value="MINIMALIST">{copy("Minimalist", "សាមញ្ញ")}</option>
              <option value="FLORAL">{copy("Floral Garden", "ផ្កាស្រស់")}</option>
              <option value="OTHER">{copy("Other", "ផ្សេងៗ")}</option>
            </select>

            <select
              id="template-type-filter"
              aria-label={copy("Filter by pricing tier", "ចម្រាញ់តាមតម្លៃ")}
              className="select text-xs"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">{copy("All Tiers", "គ្រប់ប្រភេទតម្លៃ")}</option>
              <option value="FREE">{copy("Free", "ឥតគិតថ្លៃ")}</option>
              <option value="PREMIUM">{copy("Premium", "ប្រណីត")}</option>
            </select>

            <select
              id="template-status-filter"
              aria-label={copy("Filter by status", "ចម្រាញ់តាមស្ថានភាព")}
              className="select text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">{copy("All Statuses", "ស្ថានភាពទាំងអស់")}</option>
              <option value="ACTIVE">{copy("Active", "ដំណើរការ")}</option>
              <option value="DRAFT">{copy("Draft", "ព្រាង")}</option>
              <option value="UNPUBLISHED">{copy("Unpublished changes", "ការកែប្រែមិនទាន់ផ្សាយ")}</option>
              <option value="INACTIVE">{copy("Inactive", "បានបិទ")}</option>
            </select>

            <div className="flex items-center rounded-[var(--ui-radius-control)] border border-[var(--ka-border-default)] bg-[var(--ka-subtle)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={`flex h-8 w-8 items-center justify-center rounded-[var(--ka-radius-xs)] transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs"
                    : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
                }`}
                title={copy("Grid View", "ទម្រង់ក្រឡា")}
              >
                <LayoutGrid size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                className={`flex h-8 w-8 items-center justify-center rounded-[var(--ka-radius-xs)] transition-colors cursor-pointer ${
                  viewMode === "table"
                    ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs"
                    : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
                }`}
                title={copy("Table View", "ទម្រង់តារាង")}
              >
                <List size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <Loading layout="template" label={copy("Loading templates...", "កំពុងផ្ទុកបញ្ជីគំរូធៀបអញ្ជើញ...")} />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filteredTemplates.length === 0 ? (
        <div className="card py-12 text-center space-y-3">
          <Empty label={copy("No templates match your filters", "រកមិនឃើញគំរូធៀបអញ្ជើញឡើយ")} />
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredTemplates.map((template) => {
            const isPremium = Boolean(template.premium || template.isPremium);
            const isActive = template.status === "ACTIVE" || !template.status;
            const isDraft = template.status === "DRAFT";
            const isBusy = busyId === template.id;
            const catalogCode = template.code || template.slug;

            return (
              <article
                key={template.id}
                className="group relative flex flex-col overflow-hidden rounded-[var(--ui-radius-panel)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)] shadow-[var(--ka-shadow-subtle)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--ka-border-strong)]"
              >
                <button
                  type="button"
                  onClick={() => handleOpenEdit(template)}
                  className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--ka-border-subtle)] text-left cursor-pointer"
                  aria-label={`${copy("Open in Studio:", "បើកក្នុងស្ទូឌីយោ៖")} ${template.name}`}
                >
                  <TemplateThumbnail
                    src={template.thumbnailUrl}
                    alt={template.name}
                    category={template.category}
                    name={template.name}
                    templateCode={template.code}
                    slug={template.slug}
                    lang={lang}
                  />

                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                    {template.featured ? (
                      <span className="inline-flex items-center gap-1 rounded-[var(--ka-radius-xs)] bg-[var(--ui-theme-gold-soft)] border border-[color-mix(in_srgb,var(--ui-theme-gold)_38%,transparent)] px-2 py-0.5 text-[11px] font-bold text-[var(--ui-theme-gold)]">
                        <Star size={11} className="fill-current" aria-hidden="true" />
                        {copy("Featured", "ពិសេស")}
                      </span>
                    ) : (
                      <span />
                    )}

                    <StatusBadge
                      status={template.status || "ACTIVE"}
                      tone={isActive ? "green" : isDraft ? "amber" : "red"}
                      label={
                        isActive
                          ? copy("ACTIVE", "ដំណើរការ")
                          : isDraft
                          ? copy("DRAFT", "ព្រាង")
                          : copy("INACTIVE", "បានបិទ")
                      }
                    />
                  </div>
                </button>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] text-[var(--ka-text-muted)]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold uppercase tracking-wide">{template.category || "TRADITIONAL"}</span>
                      <span aria-hidden="true">·</span>
                      <span className={isPremium ? "font-bold text-[var(--ui-theme-gold)]" : "font-medium"}>
                        {isPremium ? copy("Premium", "ប្រណីត") : copy("Free", "ឥតគិតថ្លៃ")}
                      </span>
                      {template.activeVersionNumber != null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">v{template.activeVersionNumber}</span>
                        </>
                      )}
                      {template.hasUnpublishedDraft && isActive && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--ui-theme-warning)]" title={copy("Unpublished draft changes in Studio", "មានការកែព្រាងថ្មីមិនទាន់ផ្សាយ")}>
                            {copy("Draft ahead", "មានព្រាងថ្មី")}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="font-mono shrink-0">#{template.id}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(template)}
                    className="text-left text-base font-bold tracking-tight text-[var(--ka-text)] hover:text-[var(--ui-theme-gold)] transition-colors line-clamp-1 cursor-pointer"
                  >
                    {template.name}
                  </button>

                  <p className="text-xs text-[var(--ka-text-muted)] mt-1 line-clamp-2 leading-relaxed flex-1">
                    {formatTemplateDescription(template.description, lang)}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-[var(--ka-border-subtle)] flex items-center justify-between text-[11px] text-[var(--ka-text-muted)]">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTogglePremium(template)}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[var(--ka-text)] cursor-pointer"
                      title={isPremium ? copy("Switch to Free", "ប្ដូរទៅឥតគិតថ្លៃ") : copy("Switch to Premium", "ប្ដូរទៅគំរូប្រណីត")}
                    >
                      {isPremium ? <Crown size={12} className="text-[var(--ui-theme-gold)]" aria-hidden="true" /> : <Gift size={12} aria-hidden="true" />}
                      <span>{isPremium ? copy("Pro tier", "កម្រិតប្រណីត") : copy("Free tier", "ឥតគិតថ្លៃ")}</span>
                    </button>
                    {catalogCode && isActive && (
                      <a
                        href={userTemplateUrl(catalogCode)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--ui-theme-gold)] hover:underline"
                      >
                        <span>{copy("Preview", "មើល")}</span>
                        <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[var(--ka-border-subtle)] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(template)}
                      className="btn btn-primary btn-sm whitespace-nowrap shrink-0"
                      aria-label={`${copy("Edit", "កែប្រែ")} ${template.name}`}
                      title={copy("Open in Studio", "បើកក្នុងស្ទូឌីយោ")}
                    >
                      <Edit3 size={13} aria-hidden="true" />
                      <span>{copy("Edit in Studio", "កែក្នុងស្ទូឌីយោ")}</span>
                    </button>

                    <div className="flex items-center gap-1 flex-wrap shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleFeatured(template)}
                        aria-pressed={Boolean(template.featured)}
                        className="btn btn-ghost btn-sm !px-2"
                        aria-label={`${template.featured ? copy("Unfeature", "ដកចេញពីទំព័រដើម") : copy("Feature", "ដាក់លើទំព័រដើម")} ${template.name}`}
                        title={template.featured ? copy("Featured on homepage", "បង្ហាញលើទំព័រដើម") : copy("Feature on homepage", "ដាក់បង្ហាញលើទំព័រដើម")}
                      >
                        <Star size={13} className={template.featured ? "fill-[var(--ui-theme-gold)] text-[var(--ui-theme-gold)]" : ""} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openMetadataModal(template)}
                        className="btn btn-ghost btn-sm !px-2"
                        aria-label={`${copy("Metadata", "ព័ត៌មាន")} ${template.name}`}
                        title={copy("Edit metadata", "កែប្រែព័ត៌មាន")}
                      >
                        <SlidersHorizontal size={13} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openDuplicateModal(template)}
                        className="btn btn-ghost btn-sm !px-2"
                        aria-label={`${copy("Duplicate", "ចម្លង")} ${template.name}`}
                        title={copy("Duplicate template", "ចម្លងគំរូ")}
                      >
                        <Copy size={13} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(template)}
                        className="btn btn-ghost btn-sm !px-2"
                        aria-label={isActive ? `${copy("Deactivate", "បិទ")} ${template.name}` : `${copy("Activate", "បើក")} ${template.name}`}
                        title={isActive ? copy("Deactivate", "បិទ") : copy("Activate", "បើក")}
                      >
                        {isActive ? (
                          <CheckCircle2 size={14} className="text-[var(--ui-theme-success)]" aria-hidden="true" />
                        ) : (
                          <XCircle size={14} className="text-[var(--ui-theme-danger)]" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteConfirm(template)}
                        className="btn btn-danger btn-sm !px-2"
                        aria-label={`${copy("Delete", "លុប")} ${template.name}`}
                        title={copy("Delete template", "លុបគំរូ")}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="card">
          <div className="table-wrap" tabIndex={0} role="region" aria-label={copy("Templates Table", "តារាងគំរូ")}>
            <table className="data">
              <thead>
                <tr>
                  <th>{copy("Template", "គំរូធៀបអញ្ជើញ")}</th>
                  <th>{copy("Category", "ប្រភេទ")}</th>
                  <th>{copy("Tier", "កញ្ចប់")}</th>
                  <th>{copy("Status", "ស្ថានភាព")}</th>
                  <th>{copy("Created", "កាលបរិច្ឆេទ")}</th>
                  <th className="text-right">{copy("Actions", "សកម្មភាព")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredTemplates.map((template) => {
                  const isPremium = Boolean(template.premium || template.isPremium);
                  const isActive = template.status === "ACTIVE" || !template.status;
                  const isDraft = template.status === "DRAFT";
                  const isBusy = busyId === template.id;
                  const catalogCode = template.code || template.slug;

                  return (
                    <tr key={template.id}>
                      <td data-label={copy("Template", "គំរូធៀបអញ្ជើញ")} data-card-primary="true">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 rounded-[var(--ka-radius-sm)] overflow-hidden border border-[var(--ka-border-default)]">
                            <TemplateThumbnail
                              src={template.thumbnailUrl}
                              alt={template.name}
                              category={template.category}
                              name={template.name}
                              templateCode={template.code}
                              slug={template.slug}
                              lang={lang}
                            />
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(template)}
                              className="font-semibold text-[var(--ka-text)] hover:text-[var(--ui-theme-gold)] hover:underline text-left cursor-pointer"
                            >
                              {template.name}
                            </button>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[var(--ka-text-muted)]">
                              <span>#{template.id} · {template.code}</span>
                              {template.activeVersionNumber != null && (
                                <span className="badge badge-gray !px-1.5 !py-0 !text-[10px]">
                                  v{template.activeVersionNumber}
                                </span>
                              )}
                              {template.featured && (
                                <span className="badge badge-gold !px-1.5 !py-0 !text-[10px]">
                                  {copy("Featured", "ណែនាំ")}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td data-label={copy("Category", "ប្រភេទ")}>
                        <span className="badge badge-gray">{template.category || "TRADITIONAL"}</span>
                      </td>
                      <td data-label={copy("Tier", "កញ្ចប់")}>
                        <span className={`badge ${isPremium ? "badge-gold" : "badge-green"}`}>
                          {isPremium ? copy("PREMIUM", "ប្រណិត") : copy("FREE", "ឥតគិតថ្លៃ")}
                        </span>
                      </td>
                      <td data-label={copy("Status", "ស្ថានភាព")}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge
                            status={template.status || "ACTIVE"}
                            tone={isActive ? "green" : isDraft ? "amber" : "red"}
                            label={isActive ? copy("ACTIVE", "ដំណើរការ") : isDraft ? copy("DRAFT", "ព្រាង") : copy("INACTIVE", "បានបិទ")}
                          />
                          {template.hasUnpublishedDraft && template.activeVersionNumber != null && (
                            <span className="badge badge-gold !text-[10px]">
                              {copy("Draft ahead", "មានព្រាងថ្មី")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label={copy("Created", "កាលបរិច្ឆេទ")} className="whitespace-nowrap text-xs tabular-nums">{formatDate(template.createdAt, lang)}</td>
                      <td data-label={copy("Actions", "សកម្មភាព")} data-card-actions="true">
                        <div className="row-actions justify-end">
                          {catalogCode && isActive && (
                            <a
                              href={userTemplateUrl(catalogCode)}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-ghost btn-sm"
                              aria-label={`${copy("Preview", "មើល")} ${template.name}`}
                              title={copy("Preview", "មើល")}
                            >
                              <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleFeatured(template)}
                            aria-pressed={Boolean(template.featured)}
                            className="btn btn-ghost btn-sm"
                            aria-label={
                              template.featured
                                ? `${copy("Remove featured", "ដកការណែនាំ")} ${template.name}`
                                : `${copy("Feature on homepage", "ដាក់បង្ហាញលើទំព័រដើម")} ${template.name}`
                            }
                            title={
                              template.featured
                                ? copy("Featured on homepage (click to remove)", "កំពុងបង្ហាញលើទំព័រដើម (ចុចដើម្បីដក)")
                                : copy("Feature on homepage", "ដាក់បង្ហាញលើទំព័រដើម")
                            }
                          >
                            <Star
                              size={13}
                              aria-hidden="true"
                              className={template.featured ? "fill-current text-[var(--ui-theme-gold)]" : undefined}
                            />
                          </button>
                          <button type="button" disabled={isBusy} onClick={() => handleTogglePremium(template)} className="btn btn-ghost btn-sm" title={copy("Toggle tier", "ប្ដូរកញ្ចប់")}>
                            <Crown size={13} aria-hidden="true" />
                          </button>
                          <button type="button" disabled={isBusy} onClick={() => openMetadataModal(template)} className="btn btn-ghost btn-sm" title={copy("Edit metadata", "កែប្រែព័ត៌មាន")}>
                            <SlidersHorizontal size={13} aria-hidden="true" />
                          </button>
                          <button type="button" disabled={isBusy} onClick={() => openDuplicateModal(template)} className="btn btn-ghost btn-sm" title={copy("Duplicate", "ចម្លង")}>
                            <Copy size={13} aria-hidden="true" />
                          </button>
                          <button type="button" disabled={isBusy} onClick={() => handleToggleActive(template)} className="btn btn-ghost btn-sm" title={copy("Toggle active status", "ប្ដូរស្ថានភាព")}>
                            {isActive ? <CheckCircle2 size={14} className="text-[var(--ui-theme-success)]" /> : <XCircle size={14} className="text-[var(--ui-theme-danger)]" />}
                          </button>
                          <button type="button" onClick={() => handleOpenEdit(template)} className="btn btn-ghost btn-sm" title={copy("Open in Studio", "បើកក្នុងស្ទូឌីយោ")}>
                            <Edit3 size={13} aria-hidden="true" />
                          </button>
                          <button type="button" disabled={isBusy} onClick={() => setDeleteConfirm(template)} className="btn btn-danger btn-sm" title={copy("Delete", "លុប")}>
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <AdminModal
        open={Boolean(duplicateTarget)}
        onClose={() => !duplicateBusy && setDuplicateTarget(null)}
        title={copy("Duplicate Template", "ចម្លងគំរូធៀបការ")}
        icon={Copy}
        size="compact"
        busy={duplicateBusy}
        footer={
          <>
            <ActionButton variant="ghost" disabled={duplicateBusy} onClick={() => setDuplicateTarget(null)}>
              {copy("Cancel", "បោះបង់")}
            </ActionButton>
            <ActionButton
              variant="ghost"
              disabled={duplicateBusy || !duplicateName.trim()}
              onClick={(e) => handleConfirmDuplicate(e, false)}
            >
              {copy("Save Draft Copy", "រក្សាទុកជាព្រាង")}
            </ActionButton>
            <button
              type="button"
              disabled={duplicateBusy || !duplicateName.trim()}
              onClick={(e) => handleConfirmDuplicate(e, true)}
              className="btn btn-primary"
            >
              {duplicateBusy ? copy("Duplicating…", "កំពុងចម្លង…") : copy("Duplicate & Edit", "ចម្លង និងបើកកែ")}
            </button>
          </>
        }
      >
        <form onSubmit={(e) => handleConfirmDuplicate(e, true)} className="space-y-4">
          <label className="grid gap-1.5 text-xs font-semibold text-[var(--ka-text)]">
            <span>{copy("New Template Name", "ឈ្មោះគំរូថ្មី")}</span>
            <input
              className="text-input w-full"
              value={duplicateName}
              onChange={(e) => setDuplicateName(e.target.value)}
              required
              maxLength={255}
            />
          </label>
          <p className="text-xs text-[var(--ka-text-muted)]">
            {copy(
              "Creates an independent draft copy with its own Creative Studio revision.",
              "បង្កើតច្បាប់ចម្លងថ្មីដោយឡែកដោយមិនប៉ះពាល់គំរូដើមឡើយ។"
            )}
          </p>
        </form>
      </AdminModal>

      <AdminModal
        open={Boolean(metadataTarget && metadataForm)}
        onClose={() => !metadataBusy && setMetadataTarget(null)}
        title={copy("Catalog Metadata", "ព័ត៌មានគំរូ")}
        subtitle={metadataTarget ? `${metadataTarget.code} (#${metadataTarget.id})` : ""}
        icon={SlidersHorizontal}
        size="standard"
        busy={metadataBusy}
        footer={
          <>
            <ActionButton variant="ghost" disabled={metadataBusy} onClick={() => setMetadataTarget(null)}>
              {copy("Cancel", "បោះបង់")}
            </ActionButton>
            <button type="submit" form="template-metadata-form" className="btn btn-primary" disabled={metadataBusy}>
              {metadataBusy ? copy("Saving…", "កំពុងរក្សាទុក…") : copy("Save Changes", "រក្សាទុក")}
            </button>
          </>
        }
      >
        {metadataForm && (
          <form id="template-metadata-form" onSubmit={handleSaveMetadata} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="grid gap-1 text-xs font-semibold text-[var(--ka-text)] sm:col-span-2">
                <span>{copy("Template Name", "ឈ្មោះគំរូ")}</span>
                <input
                  className="text-input w-full"
                  value={metadataForm.name}
                  onChange={(e) => setMetadataForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-[var(--ka-text)]">
                <span>{copy("Category", "ប្រភេទ")}</span>
                <select
                  className="select w-full"
                  value={metadataForm.category}
                  onChange={(e) => setMetadataForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-semibold text-[var(--ka-text)]">
                <span>{copy("Status", "ស្ថានភាព")}</span>
                <select
                  className="select w-full"
                  value={metadataForm.status}
                  onChange={(e) => setMetadataForm((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs font-semibold text-[var(--ka-text)]">
                <span>{copy("Tier", "ប្រភេទតម្លៃ")}</span>
                <select
                  className="select w-full"
                  value={metadataForm.premium ? "PREMIUM" : "FREE"}
                  onChange={(e) =>
                    setMetadataForm((f) => ({
                      ...f,
                      premium: e.target.value === "PREMIUM",
                      price: e.target.value === "PREMIUM" ? (Number(f.price) > 0 ? f.price : "15") : "0",
                    }))
                  }
                >
                  <option value="FREE">{copy("Free ($0)", "ឥតគិតថ្លៃ ($0)")}</option>
                  <option value="PREMIUM">{copy("Premium", "Premium")}</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-xs font-semibold text-[var(--ka-text)]">
                  <span>{copy("Price", "តម្លៃ")}</span>
                  <input
                    className="text-input w-full tabular-nums"
                    type="number"
                    min="0"
                    step={metadataForm.currency === "KHR" ? "100" : "0.01"}
                    disabled={!metadataForm.premium}
                    value={metadataForm.price}
                    onChange={(e) => setMetadataForm((f) => ({ ...f, price: e.target.value }))}
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-[var(--ka-text)]">
                  <span>{copy("Currency", "រូបិយប័ណ្ណ")}</span>
                  <select
                    className="select w-full"
                    value={metadataForm.currency}
                    onChange={(e) => setMetadataForm((f) => ({ ...f, currency: e.target.value }))}
                  >
                    <option value="USD">USD</option>
                    <option value="KHR">KHR</option>
                  </select>
                </label>
              </div>
              <div className="sm:col-span-2 grid gap-2">
                <span className="text-xs font-semibold text-[var(--ka-text)]">
                  {copy("Thumbnail / Cover URL", "តំណរូបភាពគម្រប")}
                </span>
                <div className="flex flex-col sm:flex-row gap-3 items-start">
                  <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-[var(--ka-radius-sm)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-2)]">
                    <TemplateThumbnail
                      src={metadataForm.thumbnailUrl}
                      alt={metadataForm.name || metadataTarget?.name || copy("Template preview", "មើលគម្រប")}
                      category={metadataForm.category}
                      name={metadataForm.name || metadataTarget?.name || ""}
                    />
                  </div>
                  <div className="flex-1 w-full grid gap-1.5">
                    <input
                      aria-label={copy("Thumbnail URL", "តំណរូបភាពគម្រប")}
                      className="text-input w-full font-mono text-xs"
                      placeholder="/templates/example/cover.webp"
                      value={metadataForm.thumbnailUrl}
                      onChange={(e) => setMetadataForm((f) => ({ ...f, thumbnailUrl: e.target.value }))}
                    />
                    <p className="text-[11px] text-[var(--ka-text-muted)]">
                      {copy(
                        "Supports relative user-app paths (/templates/, /images/, /creative-assets/, /uploads/) or HTTPS URLs.",
                        "គាំទ្រផ្លូវឯកសារ /templates/, /images/, /creative-assets/, /uploads/ ឬតំណ HTTPS។"
                      )}
                    </p>
                  </div>
                </div>
              </div>
              <label className="grid gap-1 text-xs font-semibold text-[var(--ka-text)] sm:col-span-2">
                <span>
                  {metadataForm.rawDescriptionJson
                    ? copy("Catalog Summary (JSON config protected)", "សេចក្តីសង្ខេប (ការពារ JSON config)")
                    : copy("Catalog Summary", "សេចក្តីសង្ខេប")}
                </span>
                {metadataForm.rawDescriptionJson && (
                  <p className="rounded-[var(--ka-radius-xs)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-2)] px-2.5 py-2 text-[11px] font-normal text-[var(--ka-text-muted)]">
                    {copy(
                      "This template stores structured JSON config in description. Saving keeps existing config keys intact.",
                      "គំរូនេះរក្សាទុក JSON config នៅក្នុង description។ ការរក្សាទុកនឹងមិនលុប ឬបំបែក key ដើមឡើយ។"
                    )}
                  </p>
                )}
                <textarea
                  className="text-input w-full py-2 min-h-[72px]"
                  rows={3}
                  maxLength={1400}
                  placeholder={
                    metadataForm.rawDescriptionJson
                      ? copy("Optional summary stored under description key", "សេចក្តីសង្ខេបបន្ថែម (រក្សាទុកក្នុង key description)")
                      : ""
                  }
                  value={metadataForm.description}
                  onChange={(e) => setMetadataForm((f) => ({ ...f, description: e.target.value }))}
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-[var(--ka-text)] sm:col-span-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(metadataForm.featured)}
                  onChange={(e) => setMetadataForm((f) => ({ ...f, featured: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--ui-theme-action)]"
                />
                <span>{copy("Feature on User homepage", "ដាក់បង្ហាញនៅផ្នែកគំរូពិសេសលើទំព័រដើម")}</span>
              </label>
              <div className="grid gap-1 text-xs font-semibold text-[var(--ka-text)]">
                <span>{copy("Languages", "ភាសាគាំទ្រ")}</span>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {LANGUAGES.map((code) => {
                    const active = metadataForm.supportedLanguages.includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? metadataForm.supportedLanguages.filter((x) => x !== code)
                            : [...metadataForm.supportedLanguages, code];
                          if (next.length) setMetadataForm((f) => ({ ...f, supportedLanguages: next }));
                        }}
                        className={`px-2.5 py-1 rounded-[var(--ka-radius-xs)] text-[11px] font-semibold border cursor-pointer ${
                          active
                            ? "bg-[var(--ui-theme-action)] text-[var(--ui-theme-on-action)] border-transparent"
                            : "border-[var(--ka-border-default)] text-[var(--ka-text-muted)]"
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid gap-1 text-xs font-semibold text-[var(--ka-text)]">
                <span>{copy("Event Types", "ប្រភេទកម្មវិធី")}</span>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {EVENT_TYPES.map((evt) => {
                    const active = metadataForm.supportedEventTypes.includes(evt);
                    return (
                      <button
                        key={evt}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? metadataForm.supportedEventTypes.filter((x) => x !== evt)
                            : [...metadataForm.supportedEventTypes, evt];
                          if (next.length) setMetadataForm((f) => ({ ...f, supportedEventTypes: next }));
                        }}
                        className={`px-2 py-1 rounded-[var(--ka-radius-xs)] text-[10px] font-semibold border cursor-pointer ${
                          active
                            ? "bg-[var(--ui-theme-action)] text-[var(--ui-theme-on-action)] border-transparent"
                            : "border-[var(--ka-border-default)] text-[var(--ka-text-muted)]"
                        }`}
                      >
                        {evt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </form>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        danger
        title={copy("Delete template?", "លុបគំរូធៀបអញ្ជើញ?")}
        description={
          deleteConfirm
            ? copy(
                `Remove "${deleteConfirm.name}" (#${deleteConfirm.id})? Existing user invitations stay intact; this action is recorded in the audit log.`,
                `បញ្ជាក់ការលុបគំរូ "${deleteConfirm.name}" (#${deleteConfirm.id})? សកម្មភាពនេះនឹងត្រូវកត់ត្រាទុកក្នុងកំណត់ត្រាសវនកម្ម។`
              )
            : ""
        }
        confirmLabel={copy("Delete Template", "យល់ព្រមលុប")}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleConfirmDelete}
        busy={busyId === deleteConfirm?.id}
      />
        </>
      )}

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
