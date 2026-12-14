import { RefreshStatus } from "../../shared/ui/AdminSkeleton";
import SavedFiltersBar from "../../shared/ui/SavedFiltersBar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Eye, Shield, UserPlus } from "lucide-react";
import {
  ActionButton,
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  DetailDrawer,
  Empty,
  ErrorState,
  Loading,
  SearchInput,
  StatusBadge,
  Toast,
} from "../../shared/ui";
import { useResource, useToast } from "../../shared/hooks";
import { exportCsv, formatDate, readAuth } from "../../shared/utils";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import CustomerAccessDialog from "./CustomerAccessDialog";

const EMPTY_CREATE_FORM = {
  fullName: "",
  email: "",
  password: "",
  role: "ADMIN",
};

const MASTER_ADMIN_EMAIL = "admin.demo@koupreng.local";

function maskPii(value, masked) {
  if (!value) return "—";
  if (!masked) return value;
  const s = String(value);
  if (s.includes("@")) {
    const [local, domain] = s.split("@");
    const prefix = local.slice(0, Math.min(2, local.length));
    return `${prefix}${"•".repeat(Math.max(2, local.length - 2))}@${domain}`;
  }
  if (s.length <= 4) return "••••";
  return `${s.slice(0, 3)}••••${s.slice(-3)}`;
}

function calculatePasswordStrength(password) {
  if (!password) {
    return { score: 0, labelKey: "strengthWeak", label: "Weak", color: "bg-[var(--ui-theme-subtle)]", text: "text-[var(--ui-theme-muted)]" };
  }
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score++;

  if (score <= 1) return { score: 1, labelKey: "strengthWeak", label: "Weak", color: "bg-[var(--ui-theme-danger)]", text: "text-[var(--ui-theme-danger)]" };
  if (score === 2) return { score: 2, labelKey: "strengthFair", label: "Fair", color: "bg-[var(--ui-theme-warning)]", text: "text-[var(--ui-theme-warning)]" };
  if (score === 3) return { score: 3, labelKey: "strengthGood", label: "Good", color: "bg-[var(--ui-theme-info)]", text: "text-[var(--ui-theme-info)]" };
  return { score: 4, labelKey: "strengthStrong", label: "Strong", color: "bg-[var(--ui-theme-success)]", text: "text-[var(--ui-theme-success)]" };
}

export default function AdminUsersPage() {
  const { lang, t } = useAdminLanguage();
  const en = lang === "en";
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyId, setBusyId] = useState(null);
  const [busyCreate, setBusyCreate] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [selectedRows, setSelectedRows] = useState([]);
  const [joinedSort, setJoinedSort] = useState(null);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [confirmModal, setConfirmModal] = useState(null);
  const [inspectedUser, setInspectedUser] = useState(null);
  const [maskEmails, setMaskEmails] = useState(false);
  const { toast, show, clear } = useToast();
  const pageSize = 50;
  const loadDirectory = useCallback(() => {
    if (!adminManagementService.customerDirectory) return adminManagementService.users();
    return adminManagementService.customerDirectory({
      page: page - 1, size: pageSize, search: search.trim() || undefined,
      status: statusFilter === "INACTIVE" ? "DISABLED" : statusFilter === "ALL" ? undefined : statusFilter,
      role: roleFilter === "ALL" ? undefined : roleFilter,
    });
  }, [page, search, statusFilter, roleFilter]);
  const { data, setData, loading, refreshing, error, reload } = useResource(loadDirectory);

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query); setPage(1); }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const currentUser = useMemo(() => readAuth()?.user || null, []);

  const isMasterAdmin = (user) => Boolean(user?.email && user.email.toLowerCase() === MASTER_ADMIN_EMAIL);

  const isCurrentAccount = (user) => {
    if (!user || !currentUser) return false;
    const sameId = currentUser.id != null && user.id != null && String(currentUser.id) === String(user.id);
    const sameEmail = currentUser.email && user.email && user.email.toLowerCase() === currentUser.email.toLowerCase();
    return Boolean(sameId || sameEmail);
  };

  const isProtectedAdminUser = (user) => Boolean(user && (isMasterAdmin(user) || isCurrentAccount(user)));

  const getRoleLabel = (user) => {
    if (isMasterAdmin(user)) return t("users.masterAdmin", "Master Admin");
    if (user.role === "ADMIN") return t("users.admin", "Admin");
    if (user.role === "STAFF") return t("users.staff", "Staff");
    return t("users.regularUser", "Regular User");
  };

  const getRoleBadgeClass = (user) => {
    if (isMasterAdmin(user)) return "badge-gold";
    if (user.role === "ADMIN") return "badge-amber";
    if (user.role === "STAFF") return "badge-gray";
    return "badge-gray";
  };

  const pwdStrength = useMemo(() => calculatePasswordStrength(createForm.password), [createForm.password]);

  const counts = useMemo(() => {
    if (data && !Array.isArray(data)) {
      const { totalAccounts, activeAccounts, staffAccounts } = data;
      return {
        total: totalAccounts,
        active: activeAccounts,
        admins: staffAccounts,
        inactive: Number.isFinite(totalAccounts) && Number.isFinite(activeAccounts)
          ? totalAccounts - activeAccounts
          : undefined,
      };
    }
    const rows = data || [];
    return {
      total: rows.length,
      active: rows.filter((u) => u.active).length,
      admins: rows.filter((u) => u.role === "ADMIN" || u.role === "STAFF").length,
      inactive: rows.filter((u) => !u.active).length,
    };
  }, [data]);

  const users = useMemo(() => {
    if (data && !Array.isArray(data)) return data.accounts || [];
    const q = query.trim().toLowerCase();
    return (data || []).filter((user) => {
      const matchesRole =
        roleFilter === "ALL" ||
        (roleFilter === "ADMIN" && user.role === "ADMIN") ||
        (roleFilter === "STAFF" && user.role === "STAFF") ||
        (roleFilter === "USER" && user.role === "USER");
      if (!matchesRole) return false;
      if (statusFilter === "ACTIVE" && !user.active) return false;
      if (statusFilter === "INACTIVE" && user.active) return false;
      if (!q) return true;
      return [user.id, user.fullName, user.email, user.phone, user.role, user.status]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [data, query, roleFilter, statusFilter]);

  const paged = data && !Array.isArray(data);
  const resultTotal = paged ? data.total ?? users.length : users.length;
  const totalPages = (paged ? data.totalPages : Math.ceil(users.length / pageSize)) || 1;
  const currentUsers = paged ? users : users.slice((page - 1) * pageSize, page * pageSize);
  const paginatedUsers = joinedSort ? [...currentUsers].sort((left, right) => {
    const first = String(left.createdAt || '');
    const second = String(right.createdAt || '');
    return joinedSort === 'ascending' ? first.localeCompare(second) : second.localeCompare(first);
  }) : currentUsers;
  const selectedUsers = paginatedUsers.filter(user => selectedRows.includes(user.id));
  const rowScope = JSON.stringify([page, query, statusFilter, roleFilter]);
  useEffect(() => { setSelectedRows([]); }, [rowScope]);

  const executeUserUpdate = async (user, action, value) => {
    if (action === "deactivate" && isCurrentAccount(user)) {
      show(t("users.cannotDeactivateSelf", "You cannot deactivate your own account"), "error");
      setConfirmModal(null);
      return;
    }
    setBusyId(user.id);
    try {
      let updated;
      if (action === "activate") updated = await adminManagementService.activateUser(user.id);
      if (action === "deactivate") updated = await adminManagementService.deactivateUser(user.id);
      if (action === "role") updated = await adminManagementService.updateUserRole(user.id, value);
      if (paged) void reload();
      else setData((current) => (current || []).map((item) => (item.id === user.id ? updated : item)));
      if (inspectedUser?.id === user.id) setInspectedUser(updated);
      show(t("users.toastSuccess", "User updated successfully"));
      setConfirmModal(null);
    } catch (err) {
      show(err?.message || t("users.toastFail", "User update failed"), "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateUser = async (event) => {
    event.preventDefault();
    setBusyCreate(true);
    try {
      const payload = {
        fullName: createForm.fullName.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: "ADMIN",
      };
      await adminManagementService.createUser(payload);
      await reload();
      setCreateForm({ ...EMPTY_CREATE_FORM });
      setShowCreateModal(false);
      show(t("users.createToastSuccess", "Admin account created successfully"));
    } catch (err) {
      show(err?.message || t("users.createToastFail", "Could not create admin account"), "error");
    } finally {
      setBusyCreate(false);
    }
  };

  const handleExport = (rows, rowLabel) => {
    exportCsv(
      `koupreng-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Full Name", "Contact", "Role", "Status", "Joined At"],
      rows.map((u) => [u.id, u.fullName || "", maskPii(u.email || u.phone, maskEmails), u.role, u.status, u.createdAt || ""]),
      [["Generated (Asia/Phnom_Penh)", new Date().toISOString()], [rowLabel, String(rows.length)]]
    );
    show(en ? "Users CSV exported (formula-safe)." : "បាននាំចេញឯកសារ CSV អ្នកប្រើប្រាស់ដោយសុវត្ថិភាព។");
  };

  return (
    <div className="space-y-6">
      <RefreshStatus active={refreshing} error={Boolean(error && data)} onRetry={reload} />

      <AdminPageHeader
        title={t("users.title", "Users")}
        actions={
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <ActionButton
              variant="ghost"
              size="sm"
              onClick={() => setMaskEmails((v) => !v)}
              aria-pressed={maskEmails}
            >
              <Eye size={13} aria-hidden="true" />
              <span>{maskEmails ? (en ? "Show contacts" : "បង្ហាញព័ត៌មាន") : (en ? "Mask PII" : "លាក់ព័ត៌មាន")}</span>
            </ActionButton>
            <ActionButton variant="ghost" size="sm" onClick={() => handleExport(paginatedUsers, "Page rows")} disabled={!users.length}>
              <Download size={13} aria-hidden="true" />
              <span>{en ? "Export CSV" : "នាំចេញ CSV"}</span>
            </ActionButton>
            <ActionButton variant="ghost" size="sm" onClick={reload}>
              <span>{t("users.refresh", "Refresh")}</span>
            </ActionButton>
            <ActionButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setCreateForm({ ...EMPTY_CREATE_FORM });
                setShowCreateModal(true);
              }}
            >
              <UserPlus size={13} aria-hidden="true" />
              <span>{t("users.createAdminBtn", "Create Admin")}</span>
            </ActionButton>
            <ActionButton variant="primary" size="sm" onClick={() => setShowCustomerModal(true)}>
              <UserPlus size={13} aria-hidden="true" />
              <span>{en ? "Create customer" : "បង្កើតអតិថិជន"}</span>
            </ActionButton>
          </div>
        }
      />
      <SavedFiltersBar route="users" filters={{ roleFilter, statusFilter, joinedSort }}
        presets={[[en ? 'Staff accounts' : 'គណនីបុគ្គលិក', { roleFilter: 'STAFF' }], [en ? 'Disabled accounts' : 'គណនីផ្អាក', { statusFilter: 'INACTIVE' }]]}
        reset={() => { setQuery(''); setPage(1); setRoleFilter('ALL'); setStatusFilter('ALL'); setJoinedSort(null); }}
        apply={view => {
          setQuery(''); setPage(1);
          setRoleFilter(['ADMIN','STAFF','USER'].includes(view.roleFilter) ? view.roleFilter : 'ALL');
          setStatusFilter(['ACTIVE','INACTIVE'].includes(view.statusFilter) ? view.statusFilter : 'ALL');
          setJoinedSort(['ascending','descending'].includes(view.joinedSort) ? view.joinedSort : null);
        }} />

      {showCustomerModal && <CustomerAccessDialog mode="create" onClose={() => setShowCustomerModal(false)} onSaved={reload} />}

      <AdminModal
        open={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setCreateForm({ ...EMPTY_CREATE_FORM });
        }}
        title={t("users.createAdminTitle", "Create Admin Account")}
        icon={UserPlus}
        size="standard"
        busy={busyCreate}
        dirty={Boolean(createForm.fullName || createForm.email || createForm.password)}
        footer={
          <>
            <ActionButton
              variant="ghost"
              disabled={busyCreate}
              onClick={() => {
                setShowCreateModal(false);
                setCreateForm({ ...EMPTY_CREATE_FORM });
              }}
            >
              {en ? "Cancel" : "បោះបង់"}
            </ActionButton>
            <button type="submit" form="create-admin-user-form" className="btn btn-primary" disabled={busyCreate}>
              {busyCreate ? t("users.creating", "Creating...") : t("users.createAdminBtn", "Create Admin")}
            </button>
          </>
        }
      >
        <form id="create-admin-user-form" onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--ka-text)]">
              <span>{t("users.colName", "Name")}</span>
              <input
                className="text-input w-full"
                value={createForm.fullName}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, fullName: event.target.value }))}
                placeholder={t("users.namePlaceholder", "e.g. Sok Dara")}
                required
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--ka-text)]">
              <span>{t("users.emailLabel", "Email")}</span>
              <input
                className="text-input w-full"
                type="email"
                pattern="[^\s@]+@[^\s@]+"
                value={createForm.email}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, email: event.target.value }))}
                placeholder={t("users.emailPlaceholder", "admin@koupreng.local")}
                title={t("users.emailValidation", "Enter a valid email address containing @")}
                required
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--ka-text)]">
              <span>{t("users.passwordLabel", "Password")}</span>
              <input
                className="text-input w-full"
                type="password"
                minLength={8}
                value={createForm.password}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, password: event.target.value }))}
                placeholder={t("users.passwordPlaceholder", "Minimum 8 characters")}
                required
              />
              {createForm.password && (
                <div className="mt-1 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--ka-text-muted)]">{t("users.passwordStrength", "Password Strength")}:</span>
                    <span className={`font-bold ${pwdStrength.text}`}>{t(`users.${pwdStrength.labelKey}`, pwdStrength.label)}</span>
                  </div>
                  <div className="flex h-1.5 w-full gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-full flex-1 rounded-full transition-colors ${
                          pwdStrength.score >= step ? pwdStrength.color : "bg-[var(--ka-subtle)]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--ka-text)]">
              <span>{t("users.roleLabel", "Role")}</span>
              <select className="select w-full" value={createForm.role} disabled>
                <option value="ADMIN">ADMIN</option>
              </select>
            </label>
          </div>
        </form>
      </AdminModal>

      <div className="customer-directory-workspace">
        <aside className="customer-segments" aria-label={en ? "Directory filters and totals" : "តម្រង និងចំនួនគណនី"}>
          <h2>{en ? "Directory" : "បញ្ជីគណនី"}</h2>
        <div className="customer-segment-list" role="group" aria-label={t("users.roleFilters", "Filter users by role")}>
          {[
            ["ALL", t("users.filterAll", "All")],
            ["ADMIN", t("users.filterAdmins", "Admins")],
            ["STAFF", t("users.filterStaff", "Staff")],
            ["USER", t("users.filterUsers", "Users")],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={roleFilter === value}
              className="customer-segment"
              onClick={() => { setRoleFilter(value); setPage(1); }}
            >
              {label}
            </button>
          ))}
        </div>
      <dl className="customer-directory-summary" aria-label={en ? "Account totals" : "ចំនួនគណនី"}>
        {[[en ? "Total accounts" : "គណនីសរុប", counts.total], [en ? "Active accounts" : "គណនីសកម្ម", counts.active],
          [en ? "Admins & staff" : "អ្នកគ្រប់គ្រង និងបុគ្គលិក", counts.admins], [en ? "Deactivated" : "បានបិទ", counts.inactive]]
          .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}
      </dl>
        </aside>
        <section className="customer-results" aria-label={en ? "Matching accounts" : "គណនីដែលត្រូវគ្នា"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <SearchInput
              value={query}
              onChange={setQuery}
              onClear={() => setQuery("")}
              placeholder={t("users.searchPlaceholder", "Search users...")}
              className="flex-1 min-w-[220px]"
            />
            <div className="inline-flex flex-wrap items-center gap-1 rounded-[var(--ui-radius-control)] border border-[var(--ui-theme-border)] bg-[var(--ui-theme-subtle)] p-1" role="group" aria-label={en ? "Filter by account status" : "ចម្រោះតាមស្ថានភាព"}>
              {[
                ["ALL", en ? "All statuses" : "គ្រប់ស្ថានភាព"],
                ["ACTIVE", en ? "Active" : "សកម្ម"],
                ["INACTIVE", en ? "Deactivated" : "បានបិទ"],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  aria-pressed={statusFilter === val}
                  onClick={() => { setStatusFilter(val); setPage(1); }}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-[calc(var(--ui-radius-control)-2px)] transition-colors cursor-pointer ${
                    statusFilter === val
                      ? "bg-[var(--ka-surface-1)] text-[var(--ka-text)] shadow-xs"
                      : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <span className="text-xs text-[var(--ui-theme-muted)] font-medium tabular-nums">
            {resultTotal} {en ? "accounts" : "គណនី"}
          </span>
        </div>

        {loading ? (
          <Loading />
        ) : error && !data ? (
          <ErrorState onRetry={reload} />
        ) : users.length === 0 ? (
          <Empty />
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-label={en ? "Users table" : "តារាងអ្នកប្រើប្រាស់"}>
            <div className="admin-customer-selection">
              <label>
                <input type="checkbox" checked={selectedUsers.length === paginatedUsers.length && paginatedUsers.length > 0}
                  onChange={event => setSelectedRows(event.target.checked ? paginatedUsers.map(user => user.id) : [])} />
                {en ? 'Select this page' : 'ជ្រើសរើសទំព័រនេះ'}
              </label>
              <span role="status">{selectedUsers.length > 0 && (en ? selectedUsers.length + ' selected' : 'បានជ្រើស ' + selectedUsers.length + ' គណនី')}</span>
              {selectedUsers.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleExport(selectedUsers, "Selected rows")}>{en ? 'Export selected' : 'នាំចេញគណនីដែលបានជ្រើស'}</button>}
              <button type="button" className="btn btn-ghost btn-sm" aria-pressed={joinedSort === 'ascending'}
                onClick={() => setJoinedSort(value => value === 'ascending' ? 'descending' : 'ascending')}>
                {joinedSort === 'ascending' ? (en ? 'Page order: oldest first' : 'ទំព័រនេះ៖ ចាស់មុន') : (en ? 'Page order: newest first' : 'ទំព័រនេះ៖ ថ្មីមុន')}
              </button>
            </div>
            <table className="data" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader">{en ? "Customer account" : "គណនីអតិថិជន"}</th>
                  <th role="columnheader">{t("users.colRole", "Role")}</th>
                  <th role="columnheader">{en ? "Plan access" : "សិទ្ធិកញ្ចប់"}</th>
                  <th role="columnheader">{t("users.colStatus", "Status")}</th>
                  <th role="columnheader" aria-sort={joinedSort || "none"}>{t("users.colJoined", "Joined")}</th>
                  <th role="columnheader" className="text-right">{t("users.colActions", "Actions")}</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {paginatedUsers.map((user) => {
                  const protectedUser = isProtectedAdminUser(user);
                  const isCurrent = isCurrentAccount(user);

                  return (
                    <tr role="row" key={user.id}>
                      <td role="cell" data-label={en ? "Customer account" : "គណនីអតិថិជន"} data-card-primary="true">
                        <div className="customer-row-identity">
                          <input type="checkbox" aria-label={(en ? 'Select account ' : 'ជ្រើសគណនី ') + user.id}
                            checked={selectedRows.includes(user.id)} onChange={event => {
                              const checked = event.target.checked;
                              setSelectedRows(rows => checked ? [...rows, user.id] : rows.filter(id => id !== user.id));
                            }} />
                          <span className="customer-monogram" aria-hidden="true">
                            {String(user.fullName || user.email || user.phone || "#").trim().slice(0, 2)}
                          </span>
                          <div>
                            <Link className="customer-row-name" to={`/users/${user.id}`}>
                              {user.fullName || `#${user.id}`}
                            </Link>
                            {isCurrent && <span className="admin-current-account-badge">{t("users.youBadge", "You")}</span>}
                            <small className="customer-muted">{maskPii(user.email || user.phone, maskEmails)}</small>
                          </div>
                        </div>
                      </td>
                      <td role="cell" data-label={t("users.colRole", "Role")}>
                        <span className={`badge ${getRoleBadgeClass(user)}`}>
                          {getRoleLabel(user)}
                        </span>
                      </td>
                      <td role="cell" data-label={en ? "Plan access" : "សិទ្ធិកញ្ចប់"}>
                        <span className="customer-directory-plan">{user.activePlanName || "—"}</span>
                        {user.subscriptionSource === "ADMIN_GRANT" && <small className="customer-muted">{en ? "Complimentary" : "ឥតគិតថ្លៃ"}</small>}
                      </td>
                      <td role="cell" data-label={t("users.colStatus", "Status")}>
                        <StatusBadge status={user.status} />
                        {user.mustChangePassword && <small className="customer-muted">
                          {Date.parse(user.tempPasswordExpiresAt) <= Date.now()
                            ? en ? "Credential expired" : "ពាក្យសម្ងាត់ផុតកំណត់"
                            : en ? "Activation required" : "ត្រូវធ្វើឱ្យសកម្ម"}
                        </small>}
                      </td>
                      <td role="cell" data-label={t("users.colJoined", "Joined")} className="tabular-nums text-xs text-[var(--ui-theme-muted)]">
                        {formatDate(user.createdAt, lang)}
                      </td>
                      <td role="cell" data-label={t("users.colActions", "Actions")} data-card-actions="true">
                        <div className="row-actions flex-nowrap justify-end whitespace-nowrap">
                          {user.role === "USER" && <Link className="btn btn-ghost btn-sm" to={`/users/${user.id}?access=grant`}>
                            {en ? "Plan" : "កញ្ចប់"}
                          </Link>}
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setInspectedUser(user)}
                          >
                            {en ? "Inspect" : "ពិនិត្យ"}
                          </button>
                          {protectedUser ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--ui-theme-border)] bg-[var(--ui-theme-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ui-theme-muted)]"
                              title={isCurrent ? t("users.protectedSelf", "Your current account") : "Protected master admin account"}
                            >
                              <Shield size={12} aria-hidden="true" />
                              {isCurrent ? `${t("users.youBadge", "You")} (Protected)` : "Protected"}
                            </span>
                          ) : user.active ? (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={busyId === user.id}
                              onClick={() => setConfirmModal({ user, action: "deactivate" })}
                            >
                              {busyId === user.id ? "..." : t("users.deactivate", "Deactivate")}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={busyId === user.id}
                              onClick={() => setConfirmModal({ user, action: "activate" })}
                            >
                              {busyId === user.id ? "..." : t("users.activate", "Activate")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--ui-theme-border)] text-xs">
                <span className="text-[var(--ui-theme-muted)] tabular-nums">
                  {t("users.page", "Page")} {page} {t("users.of", "of")} {totalPages} ({resultTotal} {t("users.records", "total records")})
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    {t("users.previous", "Previous")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    {t("users.next", "Next")}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        </section>
      </div>

      <DetailDrawer
        open={Boolean(inspectedUser)}
        onClose={() => setInspectedUser(null)}
        title={inspectedUser?.fullName || inspectedUser?.email || ""}
        subtitle={inspectedUser ? `Account #${inspectedUser.id} · ${inspectedUser.role}` : ""}
        footer={
          inspectedUser && (
            <>
              <Link className="btn btn-primary btn-sm" to={`/users/${inspectedUser.id}`}>
                {en ? "Open full Customer 360" : "បើកព័ត៌មានលម្អិតពេញលេញ"}
              </Link>
              <ActionButton size="sm" onClick={() => setInspectedUser(null)}>
                {en ? "Close" : "បិទ"}
              </ActionButton>
            </>
          )
        }
      >
        {inspectedUser && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-4 text-xs">
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Email / Contact" : "អ៊ីមែល"}</dt>
                <dd className="font-semibold mt-0.5 break-all">{maskPii(inspectedUser.email || inspectedUser.phone, maskEmails)}</dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Status" : "ស្ថានភាព"}</dt>
                <dd className="mt-1"><StatusBadge status={inspectedUser.status} /></dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Role" : "តួនាទី"}</dt>
                <dd className="font-semibold mt-0.5">{getRoleLabel(inspectedUser)}</dd>
              </div>
              <div>
                <dt className="text-[var(--ui-theme-muted)]">{en ? "Joined" : "ថ្ងៃចូលរួម"}</dt>
                <dd className="font-semibold mt-0.5 tabular-nums">{formatDate(inspectedUser.createdAt, lang)}</dd>
              </div>
            </dl>
            {!isProtectedAdminUser(inspectedUser) && (
              <div className="rounded-xl border border-[var(--ui-theme-border)] p-4 space-y-2">
                <p className="text-xs font-semibold text-[var(--ui-theme-ink)]">
                  {en ? "Account access control" : "ការគ្រប់គ្រងសិទ្ធិគណនី"}
                </p>
                <p className="text-xs text-[var(--ui-theme-muted)]">
                  {en
                    ? "Suspension revokes access tokens immediately while preserving invitations, orders, and audit records."
                    : "ការផ្អាកគណនីនឹងដកសិទ្ធិចូលប្រើភ្លាមៗ ប៉ុន្តែរក្សាទុកធៀបអញ្ជើញ និងប្រវត្តិទូទាត់។"}
                </p>
                <div className="pt-1">
                  {inspectedUser.active ? (
                    <ActionButton
                      variant="danger"
                      size="sm"
                      onClick={() => setConfirmModal({ user: inspectedUser, action: "deactivate" })}
                    >
                      {t("users.deactivate", "Deactivate")}
                    </ActionButton>
                  ) : (
                    <ActionButton
                      variant="primary"
                      size="sm"
                      onClick={() => setConfirmModal({ user: inspectedUser, action: "activate" })}
                    >
                      {t("users.activate", "Activate")}
                    </ActionButton>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog
        open={Boolean(confirmModal)}
        onClose={() => setConfirmModal(null)}
        onConfirm={() => confirmModal && executeUserUpdate(confirmModal.user, confirmModal.action, confirmModal.value)}
        danger={confirmModal?.action === "deactivate"}
        busy={Boolean(confirmModal && busyId === confirmModal.user.id)}
        title={
          confirmModal?.action === "deactivate"
            ? t("users.confirmDeactivateTitle", "Deactivate User")
            : t("users.confirmActivateTitle", "Activate User")
        }
        description={
          confirmModal
            ? confirmModal.action === "deactivate"
              ? en
                ? `Are you sure you want to deactivate "${confirmModal.user.fullName || confirmModal.user.email}"? They will lose access immediately.`
                : `បញ្ជាក់ការបិទដំណើរការគណនី "${confirmModal.user.fullName || confirmModal.user.email}"? គណនីនេះនឹងបាត់បង់សិទ្ធិចូលប្រើប្រាស់ភ្លាមៗ។`
              : en
              ? `Are you sure you want to activate "${confirmModal.user.fullName || confirmModal.user.email}"?`
              : `បញ្ជាក់ការបើកដំណើរការគណនី "${confirmModal.user.fullName || confirmModal.user.email}" ឡើងវិញ?`
            : ""
        }
        summaryRows={
          confirmModal
            ? [
                [en ? "Account" : "គណនី", confirmModal.user.email || confirmModal.user.fullName || `#${confirmModal.user.id}`],
                [en ? "Role" : "តួនាទី", confirmModal.user.role],
              ]
            : []
        }
        confirmLabel={
          confirmModal?.action === "deactivate"
            ? t("users.deactivate", "Deactivate")
            : t("users.activate", "Activate")
        }
      />

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
