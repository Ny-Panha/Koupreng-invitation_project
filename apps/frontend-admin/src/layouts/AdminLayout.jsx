import { AdminSkeleton } from "../shared/ui/AdminSkeleton";
import { Suspense, useState, useEffect, useCallback } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import AdminSidebar from "./components/AdminSidebar";
import AdminHeader from "./components/AdminHeader";
import { useAdminLanguage } from "../app/providers/AdminLanguageProvider";
import { adminNavigation } from "./components/adminNavigation";
import CommandPalette from "../shared/ui/CommandPalette";
import { recordRecentRoute } from "../shared/utils/recentRoutes";
import "./AdminLayout.css";

const SIDEBAR_KEY = "koupreng.admin.sidebarCollapsed";
const DENSITY_KEY = "koupreng.admin.density";

export default function AdminLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const location = useLocation();
  const { lang } = useAdminLanguage();
  const currentPage = adminNavigation(lang).find((item) =>
    item.exact
      ? location.pathname === item.to
      : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === "true";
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
    try {
      localStorage.setItem(SIDEBAR_KEY, String(collapsed));
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileOpen(false);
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
  const toggleCollapse = useCallback(() => setCollapsed((v) => !v), []);

  return (
    <div className={`admin-shell ${collapsed ? "is-sidebar-collapsed" : ""}`}>
      <a className="admin-skip-link" href="#admin-main">
        {lang === "en" ? "Skip to content" : "រំលងទៅមាតិកា"}
      </a>

      <AdminHeader
        onShowSidebar={() => setIsMobileOpen((value) => !value)}
        isMobileOpen={isMobileOpen}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        density={density}
        onToggleDensity={toggleDensity}
        onOpenPalette={() => setIsPaletteOpen(true)}
        currentPageLabel={currentPage?.label}
      />

      <AdminSidebar
        isMobileOpen={isMobileOpen}
        onNavigate={() => setIsMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />

      <main id="admin-main" tabIndex={-1} className="admin-main">
        <nav
          className="admin-breadcrumb"
          aria-label={lang === "en" ? "Breadcrumb" : "ទីតាំងទំព័រ"}
        >
          <Link to="/dashboard">{lang === "en" ? "Workspace" : "ប្រព័ន្ធគ្រប់គ្រង"}</Link>
          {currentPage && (
            <>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{currentPage.label}</span>
            </>
          )}
        </nav>
        <div key={location.pathname} className="min-w-0 ka-page-enter">
          <Suspense fallback={<AdminSkeleton />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <CommandPalette
        open={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        density={density}
        onToggleDensity={toggleDensity}
      />
    </div>
  );
}
