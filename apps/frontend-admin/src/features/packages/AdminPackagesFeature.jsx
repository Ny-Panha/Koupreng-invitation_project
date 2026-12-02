import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  Crown,
  DollarSign,
  EyeOff,
  Globe,
  Layers,
  LayoutGrid,
  Mail,
  Pencil,
  Power,
  RotateCw,
  Sparkles,
  Table as TableIcon,
  Users,
  X,
} from "lucide-react";
import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import {
  AdminPageHeader,
  ConfirmDialog,
  Empty,
  ErrorState,
  Loading,
  SearchInput,
  StatCard,
  Toast,
} from "../../shared/ui";
import { useResource, useToast } from "../../shared/hooks";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import CustomerSubscriptionsTab from "./CustomerSubscriptionsTab";
import PackageEditorModal from "./PackageEditorModal";
import {
  EMPTY_FORM,
  FEATURE_LIST,
  getPlanCheckoutStatus,
  toForm,
  toPayload,
} from "./packageCatalogMeta";

export default function AdminPackagesPage() {
  const { lang, t } = useAdminLanguage();
  const copy = (en, km) => (lang === "en" ? en : km);
  const { data, setData, loading, refreshing, error, reload } = useResource(adminManagementService.packages);

  const [workspaceTab, setWorkspaceTab] = useState("catalog"); // 'catalog' | 'subscriptions'
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const drawerTrigger = useRef(null);
  const [activeTab, setActiveTab] = useState("basic");
  const [busyId, setBusyId] = useState(null);
  const [viewMode, setViewMode] = useState("cards");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [revisionConfirmOpen, setRevisionConfirmOpen] = useState(false);
  const { toast, show, clear } = useToast();

  const packages = useMemo(() => {
    return [...(data || [])].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }, [data]);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packages.filter((plan) => {
      const matchSearch =
        !q ||
        (plan.packageName && plan.packageName.toLowerCase().includes(q)) ||
        (plan.code && plan.code.toLowerCase().includes(q)) ||
        (plan.description && plan.description.toLowerCase().includes(q));

      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && plan.active) ||
        (statusFilter === "INACTIVE" && !plan.active);

      return matchSearch && matchStatus;
    });
  }, [packages, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = packages.length;
    const active = packages.filter((p) => p.active).length;
    const paid = packages.filter((p) => Number(p.price) > 0).length;
    const free = total - paid;
    return { total, active, paid, free };
  }, [packages]);

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleNameChange = (val) => {
    setField("packageName", val);
    if (!editingId) {
      const autoCode = val
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
      setField("code", autoCode);
    }
  };

  const applyPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      packageName: preset.name,
      code: preset.code,
      price: preset.price,
      currency: preset.currency || "USD",
      billingInterval: preset.billingInterval,
      durationDays: preset.durationDays,
      maxInvitations: preset.maxInvitations,
      maxGuests: preset.maxGuests,
      maxGuestsPerInvitation: preset.maxGuestsPerInvitation,
      maxTeamMembers: preset.maxTeamMembers,
      description: preset.description,
      ...preset.features,
    }));
    show(copy(`Selected preset "${preset.name}"`, `បានជ្រើសរើសគំរូ "${preset.name}"`));
  };

  const openCreateDrawer = (event) => {
    drawerTrigger.current = event.currentTarget;
    setEditingId(null);
    setForm(EMPTY_FORM);
    setActiveTab("basic");
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (plan, trigger) => {
    drawerTrigger.current = trigger;
    setEditingId(plan.id);
    setForm(toForm(plan));
    setActiveTab("basic");
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
    setRevisionConfirmOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const performSave = async () => {
    setBusyId(editingId || "new");
    try {
      const payload = toPayload(form);
      const saved = editingId
        ? await adminManagementService.updatePackage(editingId, payload)
        : await adminManagementService.createPackage(payload);
      setData((current) => {
        const rows = current || [];
        return editingId ? rows.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...rows];
      });
      show(
        editingId
          ? copy("Package updated successfully", "បានកែប្រែកញ្ចប់សេវាជោគជ័យ")
          : copy("Package created successfully", "បានបង្កើតកញ្ចប់សេវាថ្មីជោគជ័យ")
      );
      closeDrawer();
    } catch (err) {
      show(err?.message || copy("Package save failed", "បរាជ័យក្នុងការរក្សាទុកកញ្ចប់"), "error");
    } finally {
      setBusyId(null);
      setRevisionConfirmOpen(false);
    }
  };

  const save = async (event) => {
    event?.preventDefault();
    if (editingId && form.publicVisible && !revisionConfirmOpen) {
      setRevisionConfirmOpen(true);
      return;
    }
    await performSave();
  };

  const toggleActive = async (plan) => {
    setBusyId(plan.id);
    try {
      const saved = plan.active
        ? await adminManagementService.deactivatePackage(plan.id)
        : await adminManagementService.activatePackage(plan.id);
      setData((current) => (current || []).map((item) => (item.id === saved.id ? saved : item)));
      show(
        plan.active
          ? copy("Package deactivated", "បានផ្អាកដំណើរការកញ្ចប់")
          : copy("Package reactivated", "បានបើកដំណើរការកញ្ចប់ឡើងវិញ")
      );
    } catch (err) {
      show(err?.message || copy("Operation failed", "ប្រតិបត្តិការបរាជ័យ"), "error");
    } finally {
      setBusyId(null);
    }
  };

  const toggleVisibility = async (plan) => {
    setBusyId(plan.id);
    try {
      const saved = await adminManagementService.togglePackageVisibility(plan.id);
      setData((current) => (current || []).map((item) => (item.id === saved.id ? saved : item)));
      show(
        saved.publicVisible
          ? copy("Package is now public", "បានកំណត់កញ្ចប់ជាសាធារណៈ")
          : copy("Package is now unlisted", "បានកំណត់កញ្ចប់ជាឯកជន")
      );
    } catch (err) {
      show(err?.message || copy("Operation failed", "ប្រតិបត្តិការបរាជ័យ"), "error");
    } finally {
      setBusyId(null);
    }
  };

  const enabledFeaturesCount = useMemo(
    () => FEATURE_LIST.filter((f) => Boolean(form[f.key])).length,
    [form]
  );

  return (
    <div className="space-y-6">
      <RefreshStatus active={refreshing} error={Boolean(error && data)} onRetry={reload} />

      <AdminPageHeader
        eyebrow={copy("Plans & Entitlements", "កញ្ចប់សេវា និងសិទ្ធិប្រើប្រាស់")}
        title={t("packages.title", copy("Pricing & Packages", "កញ្ចប់សេវាកម្ម (Packages)"))}
        subtitle={t(
          "packages.subtitle",
          copy(
            "Manage package tiers, quotas, and customer subscription lifecycle. Published revisions apply to new orders only.",
            "កំណត់តម្លៃ កូតា និងតាមដានការជាវរបស់អតិថិជន។ កំណែថ្មីអនុវត្តចំពោះការជាវថ្មីប៉ុណ្ណោះ។"
          )
        )}
        actions={
          <>
            <button
              type="button"
              onClick={reload}
              className="btn btn-ghost btn-sm"
              title={copy("Refresh", "ផ្ទុកឡើងវិញ")}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>{t("packages.refresh", copy("Refresh", "ផ្ទុកឡើងវិញ"))}</span>
            </button>
            {workspaceTab === "catalog" && (
              <button type="button" onClick={openCreateDrawer} className="btn btn-primary btn-sm font-bold">
                <span>{t("packages.createBtn", copy("+ New Package", "+ បង្កើតកញ្ចប់ថ្មី"))}</span>
              </button>
            )}
          </>
        }
      />

      {/* Workspace Mode Switcher: Plans Catalog vs Customer Subscriptions */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-[var(--ui-radius-control)] border border-[var(--ui-theme-border)] bg-[var(--ui-theme-subtle)] p-1"
        role="tablist"
        aria-label={copy("Packages workspace sections", "ផ្នែកការគ្រប់គ្រងកញ្ចប់")}
      >
        <button
          type="button"
          role="tab"
          aria-selected={workspaceTab === "catalog"}
          onClick={() => setWorkspaceTab("catalog")}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-[calc(var(--ui-radius-control)-2px)] transition-colors cursor-pointer ${
            workspaceTab === "catalog"
              ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] shadow-xs"
              : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)]"
          }`}
        >
          {copy("Plans Catalog", "តារាងកញ្ចប់សេវា")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={workspaceTab === "subscriptions"}
          onClick={() => setWorkspaceTab("subscriptions")}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-[calc(var(--ui-radius-control)-2px)] transition-colors cursor-pointer ${
            workspaceTab === "subscriptions"
              ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] shadow-xs"
              : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)]"
          }`}
        >
          {copy("Customer Subscriptions", "ការជាវរបស់អតិថិជន")}
        </button>
      </div>

      {workspaceTab === "subscriptions" ? (
        <CustomerSubscriptionsTab />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label={t("packages.allPackages", copy("All Packages", "កញ្ចប់ទាំងអស់"))}
              value={String(stats.total)}
              note={copy("Total tiers in system", "កញ្ចប់សេវាទាំងអស់ក្នុងប្រព័ន្ធ")}
              icon={Layers}
              tone="amber"
            />
            <StatCard
              label={t("packages.activePackages", copy("Active", "សកម្ម (Active)"))}
              value={String(stats.active)}
              note={copy("Live & available", "កំពុងដំណើរការលើគេហទំព័រ")}
              icon={Power}
              tone="emerald"
            />
            <StatCard
              label={t("packages.paidPackages", copy("Paid", "កញ្ចប់បង់ប្រាក់ (Paid)"))}
              value={String(stats.paid)}
              note={copy("Commercial tiers", "កញ្ចប់បង់ប្រាក់ពាណិជ្ជកម្ម")}
              icon={DollarSign}
              tone="cyan"
            />
            <StatCard
              label={t("packages.freePackages", copy("Free", "ឥតគិតថ្លៃ (Free)"))}
              value={String(stats.free)}
              note={copy("Free starter tiers", "កញ្ចប់ឥតគិតថ្លៃសាកល្បង")}
              icon={Sparkles}
              tone="purple"
            />
          </div>

          <div className="card p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1">
              <div className="flex-1 sm:max-w-xs">
                <SearchInput
                  value={searchQuery}
                  onChange={(val) => setSearchQuery(typeof val === "string" ? val : "")}
                  onClear={() => setSearchQuery("")}
                  placeholder={t(
                    "packages.searchPlaceholder",
                    copy("Search by name or code...", "ស្វែងរកតាមឈ្មោះ ឬ Code...")
                  )}
                />
              </div>

              <select
                id="package-status-filter"
                aria-label={t(
                  "packages.statusFilterLabel",
                  copy("Filter by package status", "ចម្រាញ់តាមស្ថានភាពកញ្ចប់")
                )}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="select text-xs"
              >
                <option value="ALL">{t("packages.allStatus", copy("All Statuses", "ស្ថានភាពទាំងអស់"))}</option>
                <option value="ACTIVE">{t("packages.activeStatus", copy("Active", "សកម្ម (Active)"))}</option>
                <option value="INACTIVE">{t("packages.inactiveStatus", copy("Inactive", "អសកម្ម (Inactive)"))}</option>
              </select>
            </div>

            <div className="flex items-center gap-1 self-end sm:self-auto bg-[var(--ui-theme-subtle)] p-1 rounded-xl border border-[var(--ui-theme-border)]">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-primary)] shadow-xs"
                    : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>{t("packages.viewCards", "Cards")}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === "table"
                    ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-primary)] shadow-xs"
                    : "text-[var(--ui-theme-muted)] hover:text-[var(--ui-theme-ink)]"
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" />
                <span>{t("packages.viewTable", "Table")}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <Loading layout="pricing" />
          ) : error && !data ? (
            <ErrorState onRetry={reload} />
          ) : filteredPackages.length === 0 ? (
            <Empty label={t("packages.empty", copy("No packages found", "រកមិនឃើញកញ្ចប់សេវាកម្មទេ"))} />
          ) : viewMode === "cards" ? (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4">
              {filteredPackages.map((plan) => {
                const isFree = Number(plan.price) === 0;
                const checkoutStatus = getPlanCheckoutStatus(plan);
                const enabledCount = FEATURE_LIST.filter((f) => Boolean(plan[f.key])).length;
                const intervalText =
                  lang === "en"
                    ? plan.billingInterval === "YEARLY"
                      ? "year"
                      : plan.billingInterval === "MONTHLY"
                      ? "month"
                      : plan.billingInterval === "LIFETIME"
                      ? "lifetime"
                      : "one-time"
                    : plan.billingInterval === "YEARLY"
                    ? "ឆ្នាំ"
                    : plan.billingInterval === "MONTHLY"
                    ? "ខែ"
                    : plan.billingInterval === "LIFETIME"
                    ? "មួយជីវិត"
                    : "ម្តងគត់";

                const isPremiumTier = (plan.code || "").toUpperCase().includes("PREMIUM") || Number(plan.price) >= 300;
                const isProTier = (plan.code || "").toUpperCase().includes("PRO") || (Number(plan.price) > 0 && !isPremiumTier);

                return (
                  <div
                    key={plan.id}
                    className={`group relative overflow-hidden rounded-[var(--ui-radius-panel)] border border-[var(--ui-theme-border)] bg-[var(--ui-theme-surface)] p-5 shadow-[var(--ui-theme-shadow)] flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--ui-theme-border-strong)] ${
                      !plan.active ? "opacity-75" : ""
                    }`}
                  >
                    <div
                      className={`absolute inset-x-0 top-0 h-[3px] ${
                        isPremiumTier
                          ? "bg-[var(--ui-theme-gold)]"
                          : isProTier
                          ? "bg-[var(--ui-theme-primary)]"
                          : "bg-emerald-600"
                      }`}
                    />

                    <div className="space-y-3.5">
                      <div>
                        <div className="flex flex-col items-start gap-3 mb-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                                isPremiumTier
                                  ? "bg-[var(--ui-theme-gold-soft)] text-[var(--ui-theme-gold)] border-[color-mix(in_srgb,var(--ui-theme-gold)_30%,transparent)]"
                                  : isProTier
                                  ? "bg-[var(--ui-theme-subtle)] text-[var(--ui-theme-primary)] border-[var(--ui-theme-border)]"
                                  : "bg-[var(--ui-theme-success-soft)] text-[var(--ui-theme-success)] border-[color-mix(in_srgb,var(--ui-theme-success)_30%,transparent)]"
                              }`}
                            >
                              {isPremiumTier ? (
                                <Crown className="h-5 w-5" />
                              ) : isProTier ? (
                                <Sparkles className="h-5 w-5" />
                              ) : (
                                <Layers className="h-5 w-5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <h2 className="text-base font-bold text-[var(--ui-theme-ink)] break-words">
                                {plan.packageName}
                              </h2>
                              <span className="font-mono text-xs font-bold text-[var(--ui-theme-muted)] block truncate">
                                {plan.code}
                              </span>
                              <small className="text-xs text-[var(--ui-theme-muted)]">
                                {copy("Revision", "កំណែ")} {plan.revision ?? 0}
                              </small>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`badge ${plan.publicVisible ? "badge-amber" : "badge-gray"}`}
                              title={plan.publicVisible ? "Publicly listed on /pricing" : "Unlisted / hidden from /pricing"}
                            >
                              {plan.publicVisible ? copy("PUBLIC", "សាធារណៈ") : copy("UNLISTED", "ឯកជន")}
                            </span>
                            <span className={`badge ${plan.active ? "badge-green" : "badge-gray"}`}>
                              {plan.active ? "ACTIVE" : "INACTIVE"}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-[var(--ui-theme-muted)] line-clamp-2 min-h-[32px] mt-1">
                          {plan.description || t("packages.noDescription", copy("No description provided", "គ្មានការពិពណ៌នា"))}
                        </p>

                        <div className="mt-3 pt-3 border-t border-[var(--ui-theme-border)]">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-2xl font-black tracking-tight tabular-nums">
                              {isFree ? "$0.00" : `${plan.currency || "USD"} ${plan.price}`}
                            </span>
                            {isFree ? (
                              <span className="badge badge-green">{t("packages.freeBadge", "Free $0")}</span>
                            ) : (
                              <span className="text-xs font-semibold text-[var(--ui-theme-muted)]">
                                / {intervalText} ({plan.billingInterval})
                              </span>
                            )}
                          </div>

                          {plan.durationDays && (
                            <p className="text-[11px] text-[var(--ui-theme-muted)] mt-1 flex items-center gap-1.5">
                              <span>{t("packages.validity", copy("Duration:", "សុពលភាព:"))}</span>
                              <span className="font-semibold text-[var(--ui-theme-ink)]">
                                {plan.durationDays} {t("packages.days", copy("days", "ថ្ងៃ"))}
                              </span>
                            </p>
                          )}

                          {checkoutStatus.priceMismatch && (
                            <div className="mt-2.5 p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] flex items-start gap-1.5">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                              <span>
                                {lang === "en"
                                  ? `PayWay resolver enforces $${checkoutStatus.resolverPlan.price}, DB has $${plan.price}`
                                  : `PayWay គិតថ្លៃ $${checkoutStatus.resolverPlan.price}, ឯក្នុង DB គឺ $${plan.price}`}
                              </span>
                            </div>
                          )}

                          {checkoutStatus.isDev && (
                            <div className="mt-2.5 p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-800 dark:text-purple-300 text-[11px] flex items-center gap-1.5">
                              <Bot className="h-3.5 w-3.5 shrink-0 text-purple-500" />
                              <span>{copy("Dev/Internal code (unlisted)", "កូដ Dev/Internal (មិនបង្ហាញ)")}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 rounded-xl bg-[var(--ui-theme-raised)] border border-[var(--ui-theme-border)]">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ui-theme-muted)] flex items-center gap-1">
                            <Mail className="h-3 w-3 text-[var(--ui-theme-gold)]" />
                            <span>{copy("Invitations", "សំបុត្រអញ្ជើញ")}</span>
                          </span>
                          <p className="text-xs font-bold mt-0.5">
                            {plan.maxInvitations
                              ? `${plan.maxInvitations} ${t("packages.invitationsCount", copy("invites", "សំបុត្រ"))}`
                              : t("packages.unlimited", copy("Unlimited", "មិនកំណត់"))}
                          </p>
                        </div>
                        <div className="border-l border-[var(--ui-theme-border)] pl-2.5">
                          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ui-theme-muted)] flex items-center gap-1">
                            <Users className="h-3 w-3 text-[var(--ui-theme-gold)]" />
                            <span>{copy("Guests", "ចំនួនភ្ញៀវ")}</span>
                          </span>
                          <p className="text-xs font-bold mt-0.5">
                            {plan.maxGuests
                              ? `${plan.maxGuests} ${t("packages.guestsCount", copy("guests", "នាក់"))}`
                              : t("packages.unlimited", copy("Unlimited", "មិនកំណត់"))}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--ui-theme-border)]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ui-theme-muted)]">
                            {t("packages.featuresSec", copy("Key Features", "មុខងារពិសេស"))}
                          </span>
                          <span className="badge badge-amber">
                            {enabledCount}/{FEATURE_LIST.length} {copy("Active", "សកម្ម")}
                          </span>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          {FEATURE_LIST.map((feat) => {
                            const enabled = Boolean(plan[feat.key]);
                            const featLabel =
                              lang === "en" ? feat.labelEn || feat.label : (feat.labelKm || feat.label).split(" (")[0];
                            return (
                              <div key={feat.key} className="flex items-center gap-2">
                                {enabled ? (
                                  <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--ui-theme-success-soft)] text-[var(--ui-theme-success)]">
                                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                                  </div>
                                ) : (
                                  <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--ui-theme-subtle)] text-[var(--ui-theme-muted)]">
                                    <X className="h-2.5 w-2.5" />
                                  </div>
                                )}
                                <span className={`truncate ${enabled ? "font-medium" : "text-[var(--ui-theme-muted)]"}`}>
                                  {featLabel}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-[var(--ui-theme-border)] flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(event) => openEditDrawer(plan, event.currentTarget)}
                        className="btn btn-ghost btn-sm flex-1"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[var(--ui-theme-gold)]" />
                        <span>{t("packages.edit", copy("Edit", "កែសម្រួល"))}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === plan.id}
                        onClick={() => toggleVisibility(plan)}
                        className={`btn btn-sm ${plan.publicVisible ? "btn-primary" : "btn-ghost"}`}
                        title={
                          plan.publicVisible
                            ? copy("Make unlisted", "លាក់ពីសាធារណៈ")
                            : copy("Make public", "បង្ហាញជាសាធារណៈ")
                        }
                      >
                        {plan.publicVisible ? <Globe className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === plan.id}
                        onClick={() => toggleActive(plan)}
                        className={`btn btn-sm ${plan.active ? "btn-danger" : "btn-primary"}`}
                        title={
                          plan.active
                            ? t("packages.deactivate", copy("Deactivate", "ផ្អាកដំណើរការ"))
                            : t("packages.activate", copy("Activate", "បើកដំណើរការ"))
                        }
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <section className="card">
              <div className="table-wrap" tabIndex={0} role="region" aria-label={t("packages.title", "Pricing & Packages")}>
                <table className="data">
                  <thead>
                    <tr>
                      <th>{t("packages.colCode", "Code")}</th>
                      <th>{t("packages.colName", "ឈ្មោះកញ្ចប់")}</th>
                      <th>{t("packages.colPrice", "តម្លៃ (Price)")}</th>
                      <th>{t("packages.colLimits", "កូតាកំណត់ (Limits)")}</th>
                      <th>{t("packages.colFeatures", "មុខងារសំខាន់ៗ")}</th>
                      <th>{t("packages.colStatus", "ស្ថានភាព")}</th>
                      <th>{t("packages.colActions", "សកម្មភាព")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPackages.map((plan) => {
                      const isFree = Number(plan.price) === 0;
                      return (
                        <tr key={plan.id}>
                          <td>
                            <span className="font-mono font-bold text-[var(--ui-theme-gold)]">{plan.code}</span>
                          </td>
                          <td>
                            <p className="font-semibold">{plan.packageName}</p>
                            <small className="text-xs text-[var(--ui-theme-muted)]">
                              {copy("Revision", "កំណែ")} {plan.revision ?? 0}
                            </small>
                            {plan.description && (
                              <p className="text-xs text-[var(--ui-theme-muted)] truncate max-w-xs">{plan.description}</p>
                            )}
                          </td>
                          <td>
                            <span className="font-bold font-mono">
                              {isFree ? "Free" : `${plan.currency || "USD"} ${plan.price}`}
                            </span>
                            {!isFree && (
                              <span className="text-xs text-[var(--ui-theme-muted)] ml-1">/{plan.billingInterval}</span>
                            )}
                          </td>
                          <td>
                            <div className="text-xs space-y-0.5">
                              <p className="inline-flex items-center gap-1">
                                <Mail size={12} />
                                <span>
                                  {plan.maxInvitations || "—"} {t("packages.invitationsCount", "សំបុត្រអញ្ជើញ")}
                                </span>
                              </p>
                              <p className="text-[var(--ui-theme-muted)] flex items-center gap-1">
                                <Users size={12} />
                                <span>
                                  {plan.maxGuests || "—"} {t("packages.guestsCount", "ភ្ញៀវ")}
                                </span>
                              </p>
                            </div>
                          </td>
                          <td>
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {FEATURE_LIST.filter((f) => Boolean(plan[f.key])).map((f) => {
                                const badgeLabel =
                                  lang === "en" ? f.labelEn || f.label : (f.labelKm || f.label).split(" (")[0];
                                return (
                                  <span key={f.key} className="badge badge-gray">
                                    {badgeLabel}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                          <td>
                            <div className="flex flex-col gap-1 items-start">
                              <span className={`badge ${plan.active ? "badge-green" : "badge-gray"}`}>
                                {plan.active ? "ACTIVE" : "INACTIVE"}
                              </span>
                              <button
                                type="button"
                                disabled={busyId === plan.id}
                                onClick={() => toggleVisibility(plan)}
                                className={`badge cursor-pointer ${plan.publicVisible ? "badge-amber" : "badge-gray"}`}
                              >
                                {plan.publicVisible ? copy("PUBLIC", "សាធារណៈ") : copy("UNLISTED", "ឯកជន")}
                              </button>
                            </div>
                          </td>
                          <td>
                            <div className="row-actions">
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={(event) => openEditDrawer(plan, event.currentTarget)}
                              >
                                <Pencil className="h-3 w-3 text-[var(--ui-theme-gold)]" />
                                <span>{t("packages.editShort", copy("Edit", "កែ"))}</span>
                              </button>
                              <button
                                type="button"
                                className={plan.active ? "btn btn-danger btn-sm" : "btn btn-primary btn-sm"}
                                disabled={busyId === plan.id}
                                onClick={() => toggleActive(plan)}
                              >
                                {plan.active
                                  ? t("packages.deactivateShort", copy("Deactivate", "បិទ"))
                                  : t("packages.activateShort", copy("Activate", "បើក"))}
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
        </>
      )}

      <PackageEditorModal
        open={isDrawerOpen}
        onClose={closeDrawer}
        drawerTrigger={drawerTrigger}
        editingId={editingId}
        form={form}
        setField={setField}
        handleNameChange={handleNameChange}
        applyPreset={applyPreset}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        enabledFeaturesCount={enabledFeaturesCount}
        busyId={busyId}
        onSubmit={save}
        lang={lang}
        t={t}
      />

      <ConfirmDialog
        open={revisionConfirmOpen}
        title={copy("Publish new package revision?", "ផ្សព្វផ្ទាត់កំណែកញ្ចប់ថ្មី?")}
        description={copy(
          "This change will apply to NEW_ORDERS_ONLY. Existing customer entitlement snapshots remain frozen and unchanged.",
          "ការផ្លាស់ប្តូរនេះអនុវត្តចំពោះតែការជាវថ្មីប៉ុណ្ណោះ។ សិទ្ធិដែលអតិថិជនបានទិញរួចត្រូវបានរក្សាទុកដដែល។"
        )}
        confirmLabel={copy("Publish Revision", "ផ្សព្វផ្ទាត់កំណែថ្មី")}
        onCancel={() => setRevisionConfirmOpen(false)}
        onConfirm={performSave}
        loading={busyId === (editingId || "new")}
      />

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
