import AdminRouteSkeleton from "../shared/ui/AdminRouteSkeleton";
import { Suspense, useState, useEffect, useCallback } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { CalendarHeart, CreditCard, LayoutDashboard, Menu, Moon, Search, Settings2, Sun, Users } from "lucide-react";
import AdminSidebar from "./components/AdminSidebar";
import { ADMIN_ROUTE_PATHS as paths } from "../app/routes";
import { useAdminLanguage } from "../app/providers/AdminLanguageProvider";
import { adminNavigation } from "./components/adminNavigation";
import CommandPalette from "../shared/ui/CommandPalette";
import AdminModal from "../shared/ui/AdminModal";
import AdminPwaStatusHost from "../shared/pwa/AdminPwaStatusHost";
import { recordRecentRoute } from "../shared/utils/recentRoutes";
import "./AdminLayout.css";

const SIDEBAR_KEY = "koupreng.admin.sidebarCollapsed";
const DENSITY_KEY = "koupreng.admin.density";

function readPreference(key, values, fallback) {
  try {
    const value = localStorage.getItem(key);
    return values.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}
function persistPreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Session only. */ }
}

export default function AdminLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const location = useLocation();
  const { lang, setLang } = useAdminLanguage();
  const en = lang === "en";
  const currentPage = adminNavigation(lang).find((item) =>
    item.exact
      ? location.pathname === item.to
      : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );

  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_KEY);
      if (saved === "true" || saved === "false") return saved === "true";
      return typeof window !== "undefined" && window.innerWidth >= 1024 && window.innerWidth < 1260;
    } catch {
      return false;
    }
  });

  const [density, setDensity] = useState(() => {
    try {
      return localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable";
    } catch {
      return "comfortable";
    }
  });

  const [theme, setTheme] = useState(() => readPreference('theme', ['light', 'dark', 'system'], 'light'));
  const [systemDark, setSystemDark] = useState(() => Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));
  const [motion, setMotion] = useState(() => readPreference('koupreng.admin.motion', ['system', 'reduce'], 'system'));
  const [text, setText] = useState(() => readPreference('koupreng.admin.text', ['default', 'large'], 'default'));
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const isDark = theme === 'dark' || (theme === 'system' && systemDark);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (currentPage?.label) {
      recordRecentRoute(location.pathname, currentPage.label);
    }
  }, [location.pathname, currentPage?.label]);

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      document.getElementById("admin-main")?.focus({ preventScroll: true })
    );
    return () => cancelAnimationFrame(frame);
  }, [location.pathname]);

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(Boolean(query?.matches));
    query?.addEventListener('change', update);
    return () => query?.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const mode = isDark ? 'dark' : 'light';
    root.classList.toggle('dark', isDark);
    root.dataset.colorMode = mode;
    root.dataset.theme = mode;
    root.style.colorScheme = mode;
    persistPreference('theme', theme);
  }, [isDark, theme]);

  useEffect(() => {
    persistPreference('koupreng.admin.motion', motion);
    persistPreference('koupreng.admin.text', text);
  }, [motion, text]);

  useEffect(() => {
    window.document.documentElement.dataset.density = density;
    try {
      localStorage.setItem(DENSITY_KEY, density);
    } catch {
      // ignore
    }
  }, [density]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileOpen(false);
        try {
          if (localStorage.getItem(SIDEBAR_KEY) === null) {
            setCollapsed(window.innerWidth < 1260);
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleTheme = useCallback(() => setTheme(isDark ? 'light' : 'dark'), [isDark]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsPaletteOpen((value) => !value);
      } else if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "t") {
        const tag = event.target?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          event.preventDefault();
          toggleTheme();
        }
      }
    };
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [toggleTheme]);
  const toggleDensity = useCallback(
    () => setDensity((v) => (v === "compact" ? "comfortable" : "compact")),
    []
  );
  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <div data-admin-motion={motion} data-admin-text={text} className={`admin-shell ${collapsed ? "is-sidebar-collapsed" : ""}`.trim()}>
      <a className="admin-skip-link" href="#admin-main">
        {en ? "Skip to content" : "រំលងទៅមាតិកា"}
      </a>

      <AdminSidebar
        isMobileOpen={isMobileOpen}
        onNavigate={() => setIsMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        density={density}
        onToggleDensity={toggleDensity}
        onOpenPalette={() => setIsPaletteOpen(true)}
        onOpenPreferences={() => setPreferencesOpen(true)}
      />

      <main id="admin-main" tabIndex={-1} className="admin-main">
        <div className="admin-context-bar">
          <button
            type="button"
            className="admin-icon-button admin-mobile-toggle"
            onClick={(event) => {
              event.currentTarget.focus();
              setIsMobileOpen((value) => !value);
            }}
            aria-label={en ? "Open navigation" : "បើកម៉ឺនុយ"}
            aria-expanded={isMobileOpen}
            aria-controls={isMobileOpen ? "admin-mobile-navigation" : undefined}
          >
            <Menu size={18} aria-hidden="true" />
          </button>

          <div className="admin-context-title">
            <span className="admin-context-route">{currentPage?.label || "Koupreng SILK OS"}</span><span className="admin-context-brand">SILK OS</span>
          </div>

          <div className="admin-context-actions">
            <button type="button" className="admin-icon-button" aria-haspopup="dialog"
              onClick={() => setPreferencesOpen(true)} aria-label={en ? 'Display preferences' : 'ការកំណត់ការបង្ហាញ'}>
              <Settings2 size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="admin-icon-button"
              onClick={toggleTheme}
              aria-label={isDark ? (en ? "Switch to light mode" : "ប្ដូរទៅផ្ទៃភ្លឺ") : (en ? "Switch to dark mode" : "ប្ដូរទៅផ្ទៃងងឹត")}
            >
              {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="admin-icon-button admin-mobile-search"
              onClick={() => setIsPaletteOpen(true)}
              aria-label={en ? "Open command search" : "ស្វែងរករហ័ស"}
            >
              <Search size={17} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div key={location.pathname} className="min-w-0 ka-page-enter">
          <Suspense fallback={<AdminRouteSkeleton />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <nav className="admin-mobile-dock" aria-label={en ? "Quick operations" : "មុខងារប្រតិបត្តិការរហ័ស"}>
        {[
          { to: paths.dashboard, Icon: LayoutDashboard, label: en ? "Overview" : "ទិដ្ឋភាព", accessibleLabel: en ? "Overview dashboard" : undefined, end: true },
          { to: paths.users, Icon: Users, label: en ? "Users" : "អតិថិជន" },
          { to: paths.payments, Icon: CreditCard, label: en ? "Payments" : "ទូទាត់" },
          { to: paths.invitations, Icon: CalendarHeart, label: en ? "Events" : "កម្មវិធី" },
        ].map(({ to, Icon: NavIcon, label, accessibleLabel, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={accessibleLabel}
            className={({ isActive }) => `admin-mobile-dock-item${isActive ? " is-active" : ""}`}
          >
            <NavIcon size={18} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className="admin-mobile-dock-item"
          onClick={() => setIsMobileOpen(true)}
          aria-expanded={isMobileOpen}
          aria-controls={isMobileOpen ? "admin-mobile-navigation" : undefined}
        >
          <Menu size={18} aria-hidden="true" />
          <span>{en ? "More" : "បន្ថែម"}</span>
        </button>
      </nav>

      <CommandPalette
        open={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        density={density}
        onToggleDensity={toggleDensity}
        onOpenPreferences={() => setPreferencesOpen(true)}
      />
      {preferencesOpen && <AdminModal open onClose={() => setPreferencesOpen(false)}
        title={en ? 'Display and accessibility' : 'ការកំណត់ការបង្ហាញ'} icon={Settings2} size="compact">
        <div className="admin-preference-fields">
          {[
            [en ? 'Appearance' : 'ផ្ទៃបង្ហាញ', theme, setTheme, [['light', en ? 'Light' : 'ភ្លឺ'], ['dark', en ? 'Dark' : 'ងងឹត'], ['system', en ? 'Use device setting' : 'តាមឧបករណ៍']]],
            [en ? 'Language' : 'ភាសា', lang, setLang, [['km', 'ខ្មែរ'], ['en', 'English']]],
            [en ? 'Motion' : 'ចលនា', motion, setMotion, [['system', en ? 'Use device setting' : 'តាមឧបករណ៍'], ['reduce', en ? 'Reduce motion' : 'កាត់បន្ថយចលនា']]],
            [en ? 'Spacing' : 'គម្លាត', density, setDensity, [['comfortable', en ? 'Comfortable' : 'ទូលាយ'], ['compact', en ? 'Compact' : 'បង្រួម']]],
            [en ? 'Text size' : 'ទំហំអក្សរ', text, setText, [['default', en ? 'Default' : 'ធម្មតា'], ['large', en ? 'Large' : 'ធំ']]],
          ].map(([label, value, onChange, options]) => <label key={label}>{label}
            <select value={value} onChange={event => onChange(event.target.value)}>{options.map(([key, title]) =>
              <option key={key} value={key}>{title}</option>)}</select>
          </label>)}
        </div>
      </AdminModal>}
      <AdminPwaStatusHost />
    </div>
  );
}
