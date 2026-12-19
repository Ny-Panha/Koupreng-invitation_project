import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  Columns3,
  Globe,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Sun,
  User,
  X,
} from "lucide-react";
import { Settings2 as PreferencesIcon } from "lucide-react";
import { useAuth } from "../../app/providers/AdminAuthProvider";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import AdminDialog from "./AdminDialog";
import {
  adminNavigationGroups,
  filterAdminNavigation,
  REPORT_SIDEBAR_SUBLINKS,
} from "./adminNavigation";
import BrandLogo from "../../shared/branding/BrandLogo";
import adminService from "../../shared/api/adminService";

function NavigationGroups({ groups, onNavigate, collapsed = false, onExpandReports, currentPath, currentSearch, en }) {
  const idPrefix = useId();
  const [reportsOpen, setReportsOpen] = useState(() => currentPath?.startsWith("/reports"));
  const activeReport = new URLSearchParams(currentSearch || "").get("report") || "executive";

  return groups.map(
    ({ id, label, items }) =>
      items.length > 0 && (
        <div className="admin-nav-group" key={id} role="group" aria-labelledby={`${idPrefix}-${id}`}>
          <p id={`${idPrefix}-${id}`} className={collapsed ? "sr-only" : "admin-nav-label"}>
            {label}
          </p>
          <ul>
            {items.map(({ to, icon: Icon, label: name, exact, hasReportSublinks }) => {
              const isReportsActive = hasReportSublinks && currentPath?.startsWith("/reports");
              return (
                <li key={to}>
                  {hasReportSublinks ? (
                    <button
                      type="button"
                      className={`admin-nav-link admin-nav-disclosure ${isReportsActive ? "is-active" : ""}`.trim()}
                      aria-expanded={!collapsed && reportsOpen}
                      aria-controls={!collapsed ? `${idPrefix}-reports` : undefined}
                      aria-label={collapsed ? name : undefined}
                      title={collapsed ? name : undefined}
                      data-tooltip={collapsed ? name : undefined}
                      onClick={() => {
                        if (collapsed) {
                          onExpandReports?.();
                          setReportsOpen(true);
                        } else setReportsOpen((open) => !open);
                      }}
                    >
                      <Icon size={17} strokeWidth={1.85} aria-hidden="true" />
                      {!collapsed && <><span className="admin-nav-text">{name}</span><ChevronDown size={15} className="admin-nav-chevron" aria-hidden="true" /></>}
                    </button>
                  ) : <NavLink
                    to={to}
                    end={exact}
                    onClick={onNavigate}
                    title={collapsed ? name : undefined}
                    data-tooltip={collapsed ? name : undefined}
                    aria-label={collapsed ? name : undefined}
                    className={({ isActive }) =>
                      `admin-nav-link ${isActive ? "is-active" : ""}`.trim()
                    }
                  >
                    <Icon size={17} strokeWidth={1.85} aria-hidden="true" />
                    {!collapsed && <span className="admin-nav-text">{name}</span>}
                  </NavLink>}
                  {hasReportSublinks && !collapsed && (
                    <ul id={`${idPrefix}-reports`} hidden={!reportsOpen} className="admin-nav-sublist" aria-label={en ? "Report families" : "ប្រភេទរបាយការណ៍"}>
                      {REPORT_SIDEBAR_SUBLINKS.map((sub) => {
                        const query = new URLSearchParams({ report: sub.code });
                        if (isReportsActive) {
                          const current = new URLSearchParams(currentSearch);
                          for (const key of ["from", "to", "preset"]) {
                            if (current.has(key)) query.set(key, current.get(key));
                          }
                        }
                        const activeSub = isReportsActive && activeReport === sub.code;
                        const target = activeSub ? `/reports${currentSearch || ""}` : `/reports?${query}`;
                        return (
                          <li key={sub.code}>
                            <Link
                              to={target}
                              onClick={onNavigate}
                              className={`admin-nav-sublink ${activeSub ? "is-active" : ""}`.trim()}
                              aria-current={activeSub ? "page" : undefined}
                            >
                              <span>{en ? sub.labelEn : sub.labelKm}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )
  );
}

function MobileNavigation({
  groups,
  en,
  lang,
  setLang,
  onNavigate,
  isDark,
  onToggleTheme,
  density,
  onToggleDensity,
  onOpenPalette,
  displayName,
  email,
  onLogout,
  currentPath,
  currentSearch,
}) {
  const [query, setQuery] = useState("");
  const matches = groups.map((group) => ({
    ...group,
    items: filterAdminNavigation(group.items, query),
  }));

  return (
    <AdminDialog
      id="admin-mobile-navigation"
      label={en ? "Admin navigation" : "ម៉ឺនុយរដ្ឋបាល"}
      className="admin-navigation-dialog"
      onClose={onNavigate}
    >
      <div className="admin-navigation-panel">
        <div className="admin-drawer-head">
          <div className="admin-drawer-brand">
            <BrandLogo variant="icon" priority decorative />
            <div className="admin-brand-copy">
              <strong>Koupreng</strong>
              <span>SILK OS</span>
            </div>
          </div>
          <button
            type="button"
            className="admin-icon-button"
            onClick={onNavigate}
            aria-label={en ? "Close navigation" : "បិទម៉ឺនុយ"}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="admin-drawer-search-stack" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label className="sr-only" htmlFor="admin-mobile-page-search">
            {en ? "Find a page" : "ស្វែងរកទំព័រ"}
          </label>
          <div className="admin-search-field" style={{ flex: "1 1 0", minWidth: 0 }}>
            <Search size={16} aria-hidden="true" />
            <input
              id="admin-mobile-page-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={en ? "Filter menu pages…" : "ត្រងទំព័រ…"}
            />
          </div>
          {onOpenPalette && (
            <button
              type="button"
              className="admin-icon-button"
              style={{ border: "1px solid var(--ka-border-default)", background: "var(--ka-surface-1)" }}
              onClick={() => {
                onNavigate();
                onOpenPalette();
              }}
              aria-label={en ? "Open command search" : "ស្វែងរករហ័ស"}
              title={en ? "Command palette (⌘K)" : "ស្វែងរករហ័ស (⌘K)"}
            >
              <Search size={17} aria-hidden="true" />
            </button>
          )}
        </div>

        <nav className="admin-mobile-links" aria-label={en ? "Workspace pages" : "ទំព័រកន្លែងធ្វើការ"}>
          <NavigationGroups
            groups={matches}
            onNavigate={onNavigate}
            currentPath={currentPath}
            currentSearch={currentSearch}
            en={en}
          />
          {!matches.some((group) => group.items.length) && (
            <p className="admin-search-empty" role="status">
              {en
                ? "No pages found. Try a different page name."
                : "រកមិនឃើញទំព័រ។ សូមសាកឈ្មោះទំព័រផ្សេងទៀត។"}
            </p>
          )}
        </nav>

        <footer className="admin-drawer-footer">
          <div className="admin-drawer-utils">
            <button
              type="button"
              className="admin-utility-btn"
              onClick={onToggleTheme}
              aria-label={
                en
                  ? isDark ? "Use light theme" : "Use dark theme"
                  : isDark ? "ប្រើផ្ទៃភ្លឺ" : "ប្រើផ្ទៃងងឹត"
              }
              aria-pressed={isDark}
            >
              {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
              <span>{isDark ? (en ? "Light" : "ភ្លឺ") : (en ? "Dark" : "ងងឹត")}</span>
            </button>

            <button
              type="button"
              className="admin-utility-btn"
              onClick={onToggleDensity}
              aria-label={
                density === "compact"
                  ? en ? "Switch to comfortable density" : "ប្តូរទៅដង់ស៊ីតេទូលាយ"
                  : en ? "Switch to compact density" : "ប្តូរទៅដង់ស៊ីតេបង្រួម"
              }
              aria-pressed={density === "compact"}
            >
              <Columns3 size={16} aria-hidden="true" />
              <span>{density === "compact" ? (en ? "Compact" : "បង្រួម") : (en ? "Comfort" : "ទូលាយ")}</span>
            </button>

            <select
              className="admin-language-select"
              value={lang}
              onChange={(event) => setLang(event.target.value)}
              aria-label={en ? "Interface language" : "ភាសាកម្មវិធី"}
            >
              <option value="km">ខ្មែរ</option>
              <option value="en">EN</option>
            </select>
          </div>

          <div className="admin-drawer-account">
            <div className="admin-account-avatar" aria-hidden="true">
              {Array.from(displayName)[0]?.toUpperCase()}
            </div>
            <div className="admin-account-meta">
              <strong>{displayName}</strong>
              <span>{email || (en ? "Administrator" : "អ្នកគ្រប់គ្រង")}</span>
            </div>
            <button
              type="button"
              className="admin-icon-button admin-sign-out-icon"
              onClick={() => {
                onNavigate();
                onLogout();
              }}
              aria-label={en ? "Sign out" : "ចាកចេញ"}
              title={en ? "Sign out" : "ចាកចេញ"}
            >
              <LogOut size={17} aria-hidden="true" />
            </button>
          </div>
        </footer>
      </div>
    </AdminDialog>
  );
}

export default function AdminSidebar({
  isMobileOpen,
  onNavigate,
  collapsed,
  onToggleCollapse,
  isDark,
  onToggleTheme,
  density,
  onToggleDensity,
  onOpenPalette,
  onOpenPreferences,
}) {
  const { user, logout } = useAuth();
  const { lang, setLang } = useAdminLanguage();
  const en = lang === "en";
  const navigate = useNavigate();
  const groups = adminNavigationGroups(lang);
  const { pathname, search } = useLocation();

  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [inboxItems, setInboxItems] = useState(null);
  const [inboxLoading, setInboxLoading] = useState(false);

  const accountRef = useRef(null);
  const accountButtonRef = useRef(null);
  const inboxRef = useRef(null);
  const inboxButtonRef = useRef(null);
  const [now, setNow] = useState(() => new Date());

  const displayName = user?.fullName || user?.email || (en ? "Administrator" : "អ្នកគ្រប់គ្រង");
  const email = user?.email || "";
  const timeString = new Intl.DateTimeFormat(en ? "en-GB" : "km-KH", {
    timeZone: "Asia/Phnom_Penh",
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isAccountOpen) return undefined;
    const outside = (event) => {
      if (!accountRef.current?.contains(event.target)) setIsAccountOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setIsAccountOpen(false);
        accountButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [isAccountOpen]);

  useEffect(() => {
    if (!isInboxOpen) return undefined;
    const outside = (event) => {
      if (!inboxRef.current?.contains(event.target)) setIsInboxOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setIsInboxOpen(false);
        inboxButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [isInboxOpen]);

  const toggleInbox = () => {
    const next = !isInboxOpen;
    setIsInboxOpen(next);
    if (next) setIsAccountOpen(false);
    if (next && !inboxLoading) {
      setInboxLoading(true);
      adminService
        .notifications()
        .then((res) => {
          const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
          setInboxItems(rows.slice(0, 6));
        })
        .catch(() => {
          setInboxItems([]);
        })
        .finally(() => setInboxLoading(false));
    }
  };

  return (
    <>
      <aside
        className={`admin-sidebar ${collapsed ? "is-collapsed" : ""}`}
        aria-label={en ? "Primary sidebar" : "របារចំហៀងចម្បង"}
      >
        <div className="admin-sidebar-top">
          <div className="admin-sidebar-brand-row">
            {!collapsed && (
              <NavLink
                to="/dashboard"
                className="admin-brand-link"
              >
                <BrandLogo variant="icon" priority decorative />
                <div className="admin-brand-copy">
                  <strong>Koupreng</strong>
                  <span aria-hidden="true">SILK OS</span>
                </div>
              </NavLink>
            )}
            <button
              type="button"
              className="admin-icon-button admin-sidebar-collapse"
              onClick={onToggleCollapse}
              aria-label={
                collapsed
                  ? en ? "Expand sidebar" : "ពង្រីករបារចំហៀង"
                  : en ? "Compact navigation" : "បង្រួមរបារចំហៀង"
              }
              aria-pressed={collapsed}
              title={
                collapsed
                  ? en ? "Expand sidebar" : "ពង្រីករបារចំហៀង"
                  : en ? "Compact navigation" : "បង្រួមរបារចំហៀង"
              }
            >
              {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
            </button>
          </div>

          {onOpenPalette && (
            <button
              type="button"
              onClick={onOpenPalette}
              className="admin-sidebar-search"
              aria-keyshortcuts="Control+k Meta+k"
              aria-label={collapsed ? (en ? "Search workspace, studio, or jump…" : "ស្វែងរកទំព័រ ឬពាក្យបញ្ជា…") : undefined}
              title={collapsed ? (en ? "Search workspace (⌘K)" : "ស្វែងរករហ័ស (⌘K)") : undefined}
            >
              <Search size={16} aria-hidden="true" />
              {!collapsed && (
                <>
                  <span className="admin-command-placeholder">
                    {en ? "Search workspace…" : "ស្វែងរករហ័ស…"}
                  </span>
                  <kbd aria-hidden="true">⌘K</kbd>
                </>
              )}
            </button>
          )}
        </div>

        <nav aria-label={en ? "Admin navigation" : "ម៉ឺនុយរដ្ឋបាល"} className="admin-sidebar-nav">
          <NavigationGroups
            groups={groups}
            collapsed={collapsed}
            onExpandReports={onToggleCollapse}
            currentPath={pathname}
            currentSearch={search}
            en={en}
          />
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-sidebar-status-row" aria-hidden={collapsed || undefined}>
            <span
              className="admin-clock"
              title={en ? "Cambodia time (Asia/Phnom_Penh)" : "ម៉ោងកម្ពុជា (Asia/Phnom_Penh)"}
            >
              <small>ICT</small>
              <span>{timeString}</span>
            </span>
            <select
              className="admin-language-select"
              value={lang}
              onChange={(event) => setLang(event.target.value)}
              aria-label={en ? "Interface language" : "ភាសាកម្មវិធី"}
              tabIndex={collapsed ? -1 : undefined}
            >
              <option value="km">ខ្មែរ</option>
              <option value="en">EN</option>
            </select>
          </div>

          <div className="admin-sidebar-utils">
            <div ref={inboxRef} className="admin-inbox">
              <button
                ref={inboxButtonRef}
                type="button"
                className="admin-icon-button"
                onClick={toggleInbox}
                aria-label={en ? "Notifications" : "ការជូនដំណឹង"}
                aria-expanded={isInboxOpen}
                aria-controls={isInboxOpen ? "admin-inbox-popover" : undefined}
                title={en ? "Notifications" : "ការជូនដំណឹង"}
              >
                <Bell size={17} aria-hidden="true" />
              </button>
              {isInboxOpen && (
                <div id="admin-inbox-popover" className="admin-inbox-popover">
                  <div className="admin-inbox-header">
                    <strong>{en ? "Notification inbox" : "ប្រអប់សារជូនដំណឹង"}</strong>
                    <button
                      type="button"
                      onClick={() => {
                        setIsInboxOpen(false);
                        navigate("/notifications");
                      }}
                    >
                      {en ? "Open all" : "មើលទាំងអស់"}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  </div>
                  {inboxLoading ? (
                    <p className="admin-inbox-empty">{en ? "Loading recent notices…" : "កំពុងផ្ទុក…"}</p>
                  ) : !inboxItems?.length ? (
                    <p className="admin-inbox-empty">{en ? "No recent notifications recorded." : "មិនទាន់មានសារជូនដំណឹងថ្មីទេ។"}</p>
                  ) : (
                    <ul className="admin-inbox-list">
                      {inboxItems.map((item) => (
                        <li key={item.id}>
                          <div className="admin-inbox-row-top">
                            <span>{item.title || item.type}</span>
                            <small>{item.status}</small>
                          </div>
                          <p>{item.message}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="admin-icon-button"
              onClick={onToggleTheme}
              aria-label={
                en
                  ? isDark ? "Use light theme" : "Use dark theme"
                  : isDark ? "ប្រើផ្ទៃភ្លឺ" : "ប្រើផ្ទៃងងឹត"
              }
              aria-pressed={isDark}
              title={
                en
                  ? isDark ? "Use light theme" : "Use dark theme"
                  : isDark ? "ប្រើផ្ទៃភ្លឺ" : "ប្រើផ្ទៃងងឹត"
              }
            >
              {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>

            {onOpenPreferences && <button type="button" className="admin-icon-button" onClick={onOpenPreferences}
              aria-haspopup="dialog" aria-label={en ? "Display preferences" : "ការកំណត់ការបង្ហាញ"}
              title={en ? "Display preferences" : "ការកំណត់ការបង្ហាញ"}>
              <PreferencesIcon size={17} aria-hidden="true" />
            </button>}
            {onToggleDensity && (
              <button
                type="button"
                className="admin-icon-button"
                onClick={onToggleDensity}
                aria-label={
                  density === "compact"
                    ? en ? "Switch to comfortable density" : "ប្តូរទៅដង់ស៊ីតេទូលាយ"
                    : en ? "Switch to compact density" : "ប្តូរទៅដង់ស៊ីតេបង្រួម"
                }
                aria-pressed={density === "compact"}
                title={
                  density === "compact"
                    ? en ? "Density: Compact" : "ដង់ស៊ីតេ៖ បង្រួម"
                    : en ? "Density: Comfortable" : "ដង់ស៊ីតេ៖ ទូលាយ"
                }
              >
                <Columns3 size={17} aria-hidden="true" />
              </button>
            )}

            {collapsed && (
              <button
                type="button"
                className="admin-icon-button"
                onClick={() => setLang(en ? "km" : "en")}
                aria-label={en ? "Switch language to Khmer" : "ប្តូរភាសាទៅអង់គ្លេស"}
                title={en ? "ខ្មែរ / EN" : "EN / ខ្មែរ"}
              >
                <Globe size={17} aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            ref={accountRef}
            className="admin-account"
            onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
                setIsAccountOpen(false);
              }
            }}
          >
            <button
              ref={accountButtonRef}
              type="button"
              className="admin-account-trigger"
              onClick={() => {
                setIsInboxOpen(false);
                setIsAccountOpen((value) => !value);
              }}
              aria-label={collapsed ? (en ? "Account options" : "ជម្រើសគណនី") : undefined}
              aria-expanded={isAccountOpen}
              aria-controls={isAccountOpen ? "admin-account-options" : undefined}
            >
              <span className="admin-account-avatar" aria-hidden="true">
                {Array.from(displayName)[0]?.toUpperCase()}
              </span>
              {!collapsed && (
                <span className="admin-account-meta">
                  <strong>{displayName}</strong>
                  <small>{en ? "Administrator" : "អ្នកគ្រប់គ្រង"}</small>
                </span>
              )}
            </button>

            {isAccountOpen && (
              <div id="admin-account-options" className="admin-account-options">
                <div className="admin-account-identity">
                  <strong>{displayName}</strong>
                  {email && <span>{email}</span>}
                  <small>
                    <Shield size={13} aria-hidden="true" />
                    {en ? "Administrator" : "អ្នកគ្រប់គ្រង"}
                  </small>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAccountOpen(false);
                    navigate("/users");
                  }}
                >
                  <User size={16} aria-hidden="true" />
                  {en ? "Manage users" : "គ្រប់គ្រងអ្នកប្រើប្រាស់"}
                </button>
                <button
                  type="button"
                  className="admin-sign-out"
                  onClick={() => {
                    setIsAccountOpen(false);
                    logout();
                  }}
                >
                  <LogOut size={16} aria-hidden="true" />
                  {en ? "Sign out" : "ចាកចេញ"}
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {isMobileOpen && (
        <MobileNavigation
          groups={groups}
          en={en}
          lang={lang}
          setLang={setLang}
          onNavigate={onNavigate}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          density={density}
          onToggleDensity={onToggleDensity}
          onOpenPalette={onOpenPalette}
          displayName={displayName}
          email={email}
          onLogout={logout}
          currentPath={pathname}
          currentSearch={search}
        />
      )}
    </>
  );
}
