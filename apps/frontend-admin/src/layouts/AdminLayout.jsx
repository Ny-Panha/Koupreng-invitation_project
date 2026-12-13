import { AdminSkeleton } from "../shared/ui/AdminSkeleton";
import { Suspense, useState, useEffect, useCallback } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { CalendarHeart, CreditCard, LayoutDashboard, Menu, Moon, Search, Sun, Users } from "lucide-react";
import AdminSidebar from "./components/AdminSidebar";
import { ADMIN_ROUTE_PATHS as paths } from "../app/routes";
import { useAdminLanguage } from "../app/providers/AdminLanguageProvider";
import { adminNavigation } from "./components/adminNavigation";
import CommandPalette from "../shared/ui/CommandPalette";
import AdminPwaStatusHost from "../shared/pwa/AdminPwaStatusHost";
import { recordRecentRoute } from "../shared/utils/recentRoutes";
import "./AdminLayout.css";

const SIDEBAR_KEY = "koupreng.admin.sidebarCollapsed";
const DENSITY_KEY = "koupreng.admin.density";

export default function AdminLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const location = useLocation();
  const { lang } = useAdminLanguage();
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

  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("theme") === "dark";
    }
    return false;
  });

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
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      root.dataset.colorMode = "dark";
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      root.dataset.colorMode = "light";
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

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

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsPaletteOpen((value) => !value);
      } else if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "t") {
        const tag = event.target?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          event.preventDefault();
          setIsDark((v) => !v);
        }
      }
    };
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  const toggleTheme = useCallback(() => setIsDark((v) => !v), []);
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
    <div className={`admin-shell ${collapsed ? "is-sidebar-collapsed" : ""}`.trim()}>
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
            <span>{currentPage?.label || "Koupreng SILK OS"}</span>
          </div>

          <div className="admin-context-actions">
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
          <Suspense fallback={<AdminSkeleton />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <nav className="admin-mobile-dock" aria-label={en ? "Quick operations" : "មុខងារប្រតិបត្តិការរហ័ស"}>
        {[
          { to: paths.dashboard, Icon: LayoutDashboard, label: en ? "Overview" : "ទិដ្ឋភាព", accessibleLabel: en ? "Overview dashboard" : "ទិដ្ឋភាពផ្ទាំងគ្រប់គ្រង", end: true },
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
      />
      <AdminPwaStatusHost />
    </div>
  );
}
