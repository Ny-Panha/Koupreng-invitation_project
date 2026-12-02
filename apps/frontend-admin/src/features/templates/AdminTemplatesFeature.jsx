import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Crown,
  Edit3,
  ExternalLink,
  Gift,
  LayoutGrid,
  List,
  Palette,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
} from "lucide-react";
import { useResource, useToast } from "../../shared/hooks";
import { formatDate } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import {
  ActionButton,
  AdminPageHeader,
  ConfirmDialog,
  Empty,
  ErrorState,
  Loading,
  SearchInput,
  StatCard,
  StatusBadge,
  Toast,
} from "../../shared/ui";
import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import { USER_APP_URL } from "../../shared/config/runtime";
import TemplateThumbnail from "./TemplateThumbnail";

function formatTemplateDescription(description, lang) {
  const fallback =
    lang === "en"
      ? "Editorial Khmer wedding invitation template ready for guest preview and RSVP."
      : "គំរូសំបុត្រអញ្ជើញមង្គលការបែបប្រពៃណីខ្មែរ រចនាបទស្រស់ស្អាត និងទំនើប";
  if (!description) return fallback;
  const str = String(description).trim();
  if (str.startsWith("{") && str.endsWith("}")) {
    try {
      const parsed = JSON.parse(str);
      if (parsed.blessingMessage && typeof parsed.blessingMessage === "string" && parsed.blessingMessage.trim()) {
        return parsed.blessingMessage.trim();
      }
      if (parsed.invitationTitle && typeof parsed.invitationTitle === "string" && parsed.invitationTitle.trim()) {
        return `${parsed.invitationTitle} — ${lang === "en" ? "Digital invitation template" : "គំរូសំបុត្រអញ្ជើញឌីជីថល"}`;
      }
      if (parsed.groomName && parsed.brideName) {
        return `${parsed.groomName} & ${parsed.brideName}`;
      }
      if (parsed.description && typeof parsed.description === "string" && parsed.description.trim()) {
        return parsed.description.trim();
      }
      return fallback;
    } catch {
      return str;
    }
  }
  return str;
}

export default function AdminTemplatesPage() {
  const { lang, t } = useAdminLanguage();
  const copy = (en, km) => (lang === "en" ? en : km);
  const navigate = useNavigate();
  const { data, setData, loading, refreshing, error, reload } = useResource(adminManagementService.templates);
  const { toast, show, clear } = useToast();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("grid");
  const [busyId, setBusyId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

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
    return { total, premium, free, active };
  }, [templatesList]);

  const filteredTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templatesList.filter((item) => {
      if (categoryFilter !== "ALL" && (item.category || "OTHER") !== categoryFilter) {
        return false;
      }
      if (typeFilter === "PREMIUM" && !item.premium) return false;
      if (typeFilter === "FREE" && item.premium) return false;
      if (statusFilter === "ACTIVE" && item.status === "INACTIVE") return false;
      if (statusFilter === "INACTIVE" && item.status !== "INACTIVE") return false;

      if (!q) return true;
      return [item.name, item.category, item.slug, item.code, item.status, String(item.id), formatTemplateDescription(item.description, lang)]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [templatesList, query, categoryFilter, typeFilter, statusFilter, lang]);

  const handleOpenCreate = () => {
    navigate("/templates/new");
  };

  const handleOpenEdit = (template) => {
    navigate(`/templates/${template.id}`);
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
      show(nextVal ? copy("Updated to Premium tier", "បានកំណត់ជាកញ្ចប់ Premium") : copy("Updated to Free tier", "បានកំណត់ជាកញ្ចប់ Free"));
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
          item.id === template.id ? { ...item, status: isActive ? "ACTIVE" : "INACTIVE" } : item
        )
      );
      show(err?.message || copy("Failed to update status", "បរាជ័យក្នុងការប្ដូរស្ថានភាព"), "error");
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
      show(copy("Template deleted", "បានលុបគំរូសំបុត្រអញ្ជើញរួចរាល់"));
      setDeleteConfirm(null);
    } catch (err) {
      show(err?.message || copy("Could not delete template", "មិនអាចលុបគំរូនេះបានទេ"), "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <RefreshStatus active={refreshing} error={Boolean(error && data)} onRetry={reload} />

      <AdminPageHeader
        eyebrow={copy("Catalog & Creative Studio", "គំរូ និងស្ទូឌីយោរចនា")}
        title={t("nav.templates", copy("Invitation Templates", "គំរូសំបុត្រអញ្ជើញ"))}
        subtitle={copy(
          "Curate Khmer & English digital wedding suites, pricing tiers, and Creative Studio publications.",
          "គ្រប់គ្រងគំរូសំបុត្រអញ្ជើញឌីជីថល កំណត់កញ្ចប់សេវា និងការផ្សាយពី Creative Studio។"
        )}
        actions={
          <>
            <ActionButton variant="ghost" size="sm" onClick={reload}>
              <RefreshCw className="h-4 w-4" />
              <span>{t("common.refresh", copy("Refresh", "ផ្ទុកឡើងវិញ"))}</span>
            </ActionButton>
            <ActionButton variant="primary" size="sm" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              <span>{copy("New Template", "បង្កើតគំរូថ្មី")}</span>
            </ActionButton>
          </>
        }
      />

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label={copy("All Templates", "គំរូទាំងអស់")}
          value={stats.total}
          note={copy("Catalog suites", "ចំនួនគំរូសរុបក្នុងប្រព័ន្ធ")}
          icon={Palette}
          tone="amber"
        />
        <StatCard
          label={copy("Premium Suites", "គំរូ Premium")}
          value={stats.premium}
          note={copy("Commercial tier designs", "សម្រាប់គណនីបង់ប្រាក់")}
          icon={Crown}
          tone="purple"
        />
        <StatCard
          label={copy("Free Suites", "គំរូឥតគិតថ្លៃ")}
          value={stats.free}
          note={copy("Open starter designs", "សម្រាប់អតិថិជនទូទៅ")}
          icon={Gift}
          tone="emerald"
        />
        <StatCard
          label={copy("Active Published", "កំពុងដំណើរការ")}
          value={stats.active}
          note={copy("Visible in User Catalog", "បង្ហាញលើគេហទំព័រ")}
          icon={CheckCircle2}
          tone="cyan"
        />
      </section>

      <section className="card">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-[240px]">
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
              <option value="LUXURY">{copy("Luxury Royal", "ប្រណិត")}</option>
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
              <option value="PREMIUM">{copy("Premium", "ប្រណិត (Premium)")}</option>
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
              <option value="INACTIVE">{copy("Inactive", "បានបិទ")}</option>
            </select>

            <div className="flex items-center rounded-[var(--ui-radius-control)] border border-[var(--ui-theme-border)] bg-[var(--ui-theme-subtle)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-primary)] shadow-xs"
                    : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)]"
                }`}
                title={copy("Grid Cards View", "ទម្រង់ Grid Cards")}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                  viewMode === "table"
                    ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-primary)] shadow-xs"
                    : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)]"
                }`}
                title={copy("Table View", "ទម្រង់តារាង Table")}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <Loading layout="template" label={copy("Loading templates...", "កំពុងទាញយកបញ្ជីគំរូសំបុត្រអញ្ជើញ...")} />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filteredTemplates.length === 0 ? (
        <div className="card py-12 text-center space-y-3">
          <Empty
            label={copy("No templates match your filters", "រកមិនឃើញគំរូសំបុត្រអញ្ជើញឡើយ")}
          />
          <div>
            <ActionButton variant="primary" size="sm" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              <span>{copy("Create New Template", "បង្កើតគំរូថ្មីឥឡូវនេះ")}</span>
            </ActionButton>
          </div>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredTemplates.map((template) => {
            const isPremium = Boolean(template.premium || template.isPremium);
            const isActive = template.status === "ACTIVE" || !template.status;
            const isBusy = busyId === template.id;
            const catalogCode = template.code || template.slug;

            return (
              <article
                key={template.id}
                className="group relative flex flex-col overflow-hidden rounded-[var(--ui-radius-panel)] border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] shadow-[var(--ui-theme-shadow)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--ui-theme-border-strong)]"
              >
                <button
                  type="button"
                  onClick={() => handleOpenEdit(template)}
                  className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--ui-theme-border)] text-left cursor-pointer"
                  aria-label={`${copy("Open in Studio:", "បើកក្នុងស្ទូឌីយោ៖")} ${template.name}`}
                >
                  <TemplateThumbnail
                    src={template.thumbnailUrl}
                    alt={template.name}
                    category={template.category}
                    name={template.name}
                  />

                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                    <span className={`badge ${isPremium ? "badge-amber" : "badge-green"}`}>
                      {isPremium ? copy("PREMIUM", "ប្រណិត") : copy("FREE", "ឥតគិតថ្លៃ")}
                    </span>

                    <span className={`badge ${isActive ? "badge-green" : "badge-red"}`}>
                      {isActive ? copy("ACTIVE", "ដំណើរការ") : copy("INACTIVE", "បានបិទ")}
                    </span>
                  </div>
                </button>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="badge badge-gray">{template.category || "TRADITIONAL"}</span>
                      {template.creative && (
                        <span className="text-[10px] font-mono font-semibold text-[var(--ui-theme-gold)]">
                          Studio
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-[var(--ui-theme-muted)]">#{template.id}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(template)}
                    className="text-left text-base font-bold tracking-tight text-[var(--ui-theme-ink)] hover:text-[var(--ui-theme-primary)] transition-colors line-clamp-1 cursor-pointer"
                  >
                    {template.name}
                  </button>

                  <p className="text-xs text-[var(--ui-theme-muted)] mt-1 line-clamp-2 leading-relaxed flex-1">
                    {formatTemplateDescription(template.description, lang)}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-[var(--ui-theme-border)] flex items-center justify-between text-[11px] text-[var(--ui-theme-muted)]">
                    <span>
                      {copy("Created:", "បង្កើត៖")} {formatDate(template.createdAt, lang)}
                    </span>
                    {catalogCode && isActive && (
                      <a
                        href={`${USER_APP_URL}/templates/${catalogCode}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--ui-theme-primary)] hover:underline"
                      >
                        <span>{copy("Preview", "មើល")}</span>
                        <ExternalLink size={11} />
                      </a>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-[var(--ui-theme-border)] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={isBusy || template.creative}
                      onClick={() => handleTogglePremium(template)}
                      className={`btn btn-sm ${isPremium ? "btn-primary" : "btn-ghost"}`}
                      title={
                        isPremium
                          ? copy("Switch to Free tier", "ប្ដូរទៅឥតគិតថ្លៃ")
                          : copy("Switch to Premium tier", "ប្ដូរទៅ Premium")
                      }
                    >
                      {isPremium ? <Crown className="h-3.5 w-3.5" /> : <Gift className="h-3.5 w-3.5" />}
                      <span>{isPremium ? copy("Premium", "Premium") : copy("Free", "ឥតគិតថ្លៃ")}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy || (template.creative && !isActive)}
                        onClick={() => handleToggleActive(template)}
                        className="btn btn-ghost btn-sm"
                        aria-label={
                          isActive
                            ? `${copy("Deactivate", "បិទ")} ${template.name}`
                            : `${copy("Activate", "បើក")} ${template.name}`
                        }
                        title={isActive ? copy("Deactivate", "បិទការប្រើប្រាស់") : copy("Activate", "បើកការប្រើប្រាស់")}
                      >
                        {isActive ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(template)}
                        className="btn btn-ghost btn-sm"
                        aria-label={`${copy("Edit", "កែប្រែ")} ${template.name}`}
                        title={copy("Edit in Studio", "កែប្រែក្នុងស្ទូឌីយោ")}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy || template.creative}
                        onClick={() => setDeleteConfirm(template)}
                        className="btn btn-danger btn-sm"
                        aria-label={`${copy("Delete", "លុប")} ${template.name}`}
                        title={copy("Delete template", "លុបគំរូ")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
                  <th>{copy("Template", "គំរូសំបុត្រអញ្ជើញ")}</th>
                  <th>{copy("Category", "ប្រភេទ")}</th>
                  <th>{copy("Tier", "កញ្ចប់")}</th>
                  <th>{copy("Status", "ស្ថានភាព")}</th>
                  <th>{copy("Created", "កាលបរិច្ឆេទ")}</th>
                  <th>{copy("Actions", "សកម្មភាព")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredTemplates.map((template) => {
                  const isPremium = Boolean(template.premium || template.isPremium);
                  const isActive = template.status === "ACTIVE" || !template.status;
                  const isBusy = busyId === template.id;

                  return (
                    <tr key={template.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 rounded-lg overflow-hidden border border-[var(--ui-theme-border)]">
                            <TemplateThumbnail
                              src={template.thumbnailUrl}
                              alt={template.name}
                              category={template.category}
                              name={template.name}
                            />
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(template)}
                              className="font-bold text-[var(--ui-theme-primary)] hover:underline text-left cursor-pointer"
                            >
                              {template.name}
                            </button>
                            <div className="text-[11px] font-mono text-[var(--ui-theme-muted)]">
                              #{template.id} {template.creative ? "· Creative Studio" : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-gray">{template.category || "TRADITIONAL"}</span>
                      </td>
                      <td>
                        <span className={`badge ${isPremium ? "badge-amber" : "badge-green"}`}>
                          {isPremium ? copy("PREMIUM", "ប្រណិត") : copy("FREE", "ឥតគិតថ្លៃ")}
                        </span>
                      </td>
                      <td>
                        <StatusBadge
                          status={isActive ? copy("ACTIVE", "ដំណើរការ") : copy("INACTIVE", "បានបិទ")}
                          tone={isActive ? "green" : "rose"}
                        />
                      </td>
                      <td className="whitespace-nowrap text-xs">{formatDate(template.createdAt, lang)}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            disabled={isBusy || template.creative}
                            onClick={() => handleTogglePremium(template)}
                            className="btn btn-ghost btn-sm"
                            title={copy("Toggle tier", "ប្ដូរកញ្ចប់")}
                          >
                            <Crown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || (template.creative && !isActive)}
                            onClick={() => handleToggleActive(template)}
                            className="btn btn-ghost btn-sm"
                            title={copy("Toggle active status", "ប្ដូរស្ថានភាព")}
                          >
                            {isActive ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(template)}
                            className="btn btn-ghost btn-sm"
                            title={copy("Edit in Studio", "កែប្រែក្នុងស្ទូឌីយោ")}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || template.creative}
                            onClick={() => setDeleteConfirm(template)}
                            className="btn btn-danger btn-sm"
                            title={copy("Delete", "លុប")}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        danger
        title={copy("Delete template?", "លុបគំរូសំបុត្រអញ្ជើញ?")}
        description={
          deleteConfirm
            ? copy(
                `Remove "${deleteConfirm.name}" (#${deleteConfirm.id})? Existing user invitations stay intact; this action is recorded in the audit log.`,
                `តើអ្នកពិតជាចង់លុបគំរូ "${deleteConfirm.name}" (#${deleteConfirm.id}) មែនទេ? សកម្មភាពនេះត្រូវបានកត់ត្រាក្នុងប្រព័ន្ធសវនកម្ម។`
              )
            : ""
        }
        confirmLabel={copy("Delete Template", "យល់ព្រមលុប")}
        onCancel={() => setDeleteConfirm(null)}
        onConfirm={handleConfirmDelete}
        loading={busyId === deleteConfirm?.id}
      />

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
