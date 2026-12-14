import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef, useCallback } from "react";
import { motion, MotionConfig } from "framer-motion";
import {
  Bell,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  LifeBuoy,
  Palette,
  Gem,
  LogOut,
  UserRound,
  Users,
  Receipt,
  BarChart3,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useBackendMessages } from "../../shared/i18n/useBackendMessages";
import { useLanguageStore } from "../../stores/useLanguageStore";
import BrandLogo from "@/shared/branding/BrandLogo";
import HostCommandPalette from "./HostCommandPalette";
import { Search as CommandSearch } from "lucide-react";
import DisplayPreferences from '@/shared/preferences/DisplayPreferences';
import "./HostNav.css";

const NAV_DICTIONARY = {
  km: {
    events: "កម្មវិធីរបស់ខ្ញុំ",
    createEvent: "បង្កើតកម្មវិធី",
    packages: "កញ្ចប់សេវាកម្ម",
    browseTemplates: "ស្វែងរកគំរូ",
    myInvitation: "គំរូសំបុត្រអញ្ជើញ",
    paidTemplates: "គំរូដែលបានទិញ",
    paymentHistory: "ប្រវត្តិការទូទាត់",
    financialReports: "របាយការណ៍ហិរញ្ញវត្ថុ",
    organizations: "ក្រុមការងារ",
    notifications: "ការជូនដំណឹង",
    support: "ជំនួយ និងការគាំទ្រ",
    dashboard: "ផ្ទាំងគ្រប់គ្រង",
    guests: "បញ្ជីភ្ញៀវ",
    expenses: "គម្រោងថវិកា",
    gifts: "ចងដៃមង្គល",
  },
  en: {
    events: "My Events",
    createEvent: "Create Event",
    packages: "Packages",
    browseTemplates: "Browse Templates",
    myInvitation: "Invitation Template",
    paidTemplates: "Paid Templates",
    paymentHistory: "Payment History",
    financialReports: "Financial Reports",
    organizations: "Teams & Workspaces",
    notifications: "Notifications",
    support: "Help & Support",
    dashboard: "Dashboard",
    guests: "Guests",
    expenses: "Budget",
    gifts: "Gifts",
  },
};

function toAppRelativeUploadUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.pathname.startsWith("/uploads/")) {
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    // Relative paths can be used as-is.
  }
  return value;
}

export default function HostNav({ eventWorkspace = false, eventTitleRef }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const language = useLanguageStore((state) => state.lang);
  const profileRef = useRef(null);
  const profileTriggerRef = useRef(null);
  const profileMenuRef = useRef(null);
  const mobileNavRef = useRef(null);
  const mobileDialogRef = useRef(null);
  const hamburgerRef = useRef(null);
  const [commandOpen, setCommandOpen] = useState(false);
  useEffect(() => {
    const onShortcut = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        setCommandOpen(current => !current);
      }
    };
    document.addEventListener('keydown', onShortcut);
    return () => document.removeEventListener('keydown', onShortcut);
  }, []);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const { text: navText } = useBackendMessages("hostNav");

  const displayName = user?.fullName?.trim()
    || user?.full_name?.trim()
    || user?.name?.trim()
    || user?.email?.split("@")[0]
    || navText("accountFallback")
    || (language === "en" ? "Account" : "គណនី");
  const rawProfileImage = user?.profileImage || user?.profile_image || user?.avatarUrl || user?.avatar_url || "";
  const profileImage = toAppRelativeUploadUrl(rawProfileImage);
  const profileInitial = displayName.charAt(0)?.toUpperCase() || "K";

  // Scroll detection for sticky navigation elevation
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Synchronize document language
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Click outside and escape handling for profile menu
  useEffect(() => {
    const handlePointerDown = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (profileOpen) {
          setProfileOpen(false);
          profileTriggerRef.current?.focus();
        }
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          hamburgerRef.current?.focus();
        }
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen, mobileMenuOpen]);

  // Native modality isolates the background. Keep the existing Tab loop, with
  // one owner for scroll locking and synchronous focus after inert is removed.
  useEffect(() => {
    const dialog = mobileDialogRef.current;
    const trigger = hamburgerRef.current;
    if (mobileMenuOpen) {
      const previousOverflow = document.body.style.overflow;
      dialog.showModal();
      document.body.style.overflow = "hidden";
      const focusables = mobileNavRef.current?.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      focusables?.[0]?.focus();

      const handleTrapTab = (e) => {
        if (e.key !== "Tab" || !focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      };

      document.addEventListener("keydown", handleTrapTab);
      return () => {
        document.removeEventListener("keydown", handleTrapTab);
        dialog.close();
        document.body.style.overflow = previousOverflow;
        if (!trigger?.getClientRects().length) document.querySelector('.host-nav-links a[aria-current="page"], .host-nav-links a')?.focus();
      };
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
  }, [location.key, user?.id, user?.userId]);

  useEffect(() => {
    if (profileOpen) profileMenuRef.current?.querySelector('[role="menuitem"]')?.focus();
  }, [profileOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1201px)");
    const closeAtDesktop = () => {
      if (desktop.matches) {
        setMobileMenuOpen(false);
      }
    };
    desktop.addEventListener("change", closeAtDesktop);
    return () => desktop.removeEventListener("change", closeAtDesktop);
  }, []);

  const dynamicNavItems = [
    { labelKey: "events", path: "/app/events", Icon: CalendarDays },
    { labelKey: "createEvent", path: "/app/events/new", Icon: CalendarPlus },
    { labelKey: "packages", path: "/app/packages", Icon: Gem },
    { labelKey: "browseTemplates", path: "/templates/browse", Icon: Palette },
  ];

  const isActive = useCallback((path) => {
    if (path === "/app/events") return location.pathname === path;
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  }, [location.pathname]);

  const closeMobileMenu = useCallback((event) => {
    setMobileMenuOpen(false);
    // Explicit dismissal returns focus before the drawer becomes inert.
    if (event?.currentTarget?.tagName === "BUTTON" ||
        event?.currentTarget?.classList?.contains("host-mobile-overlay")) {
      hamburgerRef.current?.focus();
    }
  }, []);

  const getNavLabel = useCallback((key) => {
    const serverText = navText(key);
    if (serverText && serverText !== key && serverText !== `hostNav.${key}`) {
      return serverText;
    }
    return NAV_DICTIONARY[language]?.[key] || NAV_DICTIONARY.km[key] || key;
  }, [language, navText]);

  const handleLogout = useCallback(() => {
    closeMobileMenu();
    setProfileOpen(false);
    logout();
    navigate("/", { replace: true });
  }, [closeMobileMenu, logout, navigate]);

  // Profile menu keyboard navigation
  const handleProfileKeyDown = (e) => {
    if (!profileOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault(); setProfileOpen(true); return;
    }
    if (!profileOpen) return;
    const items = profileMenuRef.current?.querySelectorAll('[role="menuitem"]');
    if (!items || items.length === 0) return;
    const itemsArray = Array.from(items);
    const currentIndex = itemsArray.indexOf(document.activeElement);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const nextIndex = currentIndex < itemsArray.length - 1 ? currentIndex + 1 : 0;
      itemsArray[nextIndex]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prevIndex = currentIndex > 0 ? currentIndex - 1 : itemsArray.length - 1;
      itemsArray[prevIndex]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      itemsArray[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      itemsArray[itemsArray.length - 1]?.focus();
    } else if (e.key === "Tab") {
      setProfileOpen(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={`host-header-wrapper${scrolled ? " is-scrolled" : ""}`}>
        <header className={`host-header-container${eventWorkspace ? " host-header-container--event" : ""}`}>
          <Link
            to="/"
            className="host-logo-box"
            aria-label={language === "en" ? "Koupreng · Home" : "គូព្រេង · ទំព័រដើម"}
          >
            <BrandLogo variant="compact" priority decorative responsiveIcon={eventWorkspace} />
            <span className="host-logo-tip" role="tooltip">
              {language === "en" ? "Home" : "ទំព័រដើម"}
            </span>
          </Link>

          {eventWorkspace ? <div ref={eventTitleRef} className="host-event-context" /> : <nav
            className="host-nav-links"
            aria-label={language === "en" ? "Main navigation" : "ម៉ឺនុយចម្បង"}
          >
            {dynamicNavItems.map((item) => {
              const active = isActive(item.activePath || item.path);
              return (
                <span key={item.labelKey} className="host-nav-item-wrap">
                  <Link
                    to={item.path}
                    className={`host-nav-link${active ? " active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <item.Icon size={17} aria-hidden="true" />
                    <span>{getNavLabel(item.labelKey)}</span>
                    {active && (
                      <motion.span
                        layoutId="kp-host-nav-indicator"
                        className="host-nav-indicator"
                        transition={{ type: "spring", stiffness: 460, damping: 38 }}
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                </span>
              );
            })}
          </nav>}

          <div className="host-user-actions">
            <button type="button" className="host-command-trigger" aria-haspopup="dialog"
              aria-keyshortcuts="Control+K Meta+K" aria-label={language === 'en' ? 'Find a page or event' : 'ស្វែងរកទំព័រ និងកម្មវិធី'}
              onClick={() => setCommandOpen(true)}><CommandSearch size={18} aria-hidden="true" /></button>
            <Link to="/app/notifications" className="host-notification-link" aria-label={getNavLabel('notifications')} title={getNavLabel('notifications')}><Bell size={20} strokeWidth={1.7} aria-hidden="true" /></Link>
            <DisplayPreferences compact />
            {commandOpen && <HostCommandPalette onClose={() => setCommandOpen(false)} />}

            {/* Profile Menu Trigger */}
            <div className="host-profile-selector" ref={profileRef} onKeyDown={handleProfileKeyDown}>
              <button
                type="button"
                ref={profileTriggerRef}
                className={`host-profile-pill${profileOpen ? " open" : ""}`}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label={displayName}
                onClick={() => setProfileOpen((value) => !value)}
              >
                <span
                  className="host-profile-avatar"
                  aria-hidden="true"
                  data-initial={!profileImage ? profileInitial : undefined}
                >
                  {profileImage ? <img key={profileImage} src={profileImage} alt="" /> : null}
                </span>
                <span className="host-profile-name">{displayName}</span>
                <ChevronDown className="host-profile-chevron" aria-hidden="true" />
              </button>

              {profileOpen && (
                <div className="host-profile-menu" role="menu" ref={profileMenuRef}>
                  <Link
                    to="/app/profile"
                    className="host-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                  >
                    <UserRound aria-hidden="true" />
                    <span>
                      {user?.fullName?.trim() || user?.full_name?.trim()
                        ? navText("editProfile") || (language === "en" ? "Edit Profile" : "កែប្រែគណនី")
                        : navText("createProfile") || (language === "en" ? "Create Profile" : "បង្កើតគណនី")}
                    </span>
                  </Link>

                  <Link
                    to="/app/packages"
                    className="host-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                  >
                    <Gem aria-hidden="true" className="host-nav-icon--gold" />
                    <span>{getNavLabel("packages")}</span>
                  </Link>

                  <Link
                    to="/app/templates/paid"
                    className="host-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                  >
                    <Gem aria-hidden="true" className="host-nav-icon--gold" />
                    <span>{getNavLabel("paidTemplates")}</span>
                  </Link>

                  <Link
                    to="/app/payments"
                    className="host-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                  >
                    <Receipt aria-hidden="true" />
                    <span>{getNavLabel("paymentHistory")}</span>
                  </Link>

                  <Link
                    to="/app/events?module=reports"
                    className="host-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                  >
                    <BarChart3 aria-hidden="true" className="host-nav-icon--gold" />
                    <span>{getNavLabel("financialReports")}</span>
                  </Link>

                  <Link
                    to="/app/organizations"
                    className="host-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                  >
                    <Users aria-hidden="true" />
                    <span>{getNavLabel("organizations")}</span>
                  </Link>

                  <Link
                    to="/app/notifications"
                    className="host-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                  >
                    <Bell aria-hidden="true" />
                    <span>{getNavLabel("notifications")}</span>
                  </Link>

                  <Link
                    to="/contact"
                    className="host-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                  >
                    <LifeBuoy aria-hidden="true" />
                    <span>{getNavLabel("support")}</span>
                  </Link>

                  <div className="host-profile-menu-divider" role="separator" />

                  <button
                    type="button"
                    className="host-profile-menu-item logout"
                    onClick={handleLogout}
                    role="menuitem"
                  >
                    <LogOut aria-hidden="true" />
                    <span>{navText("logout") || (language === "en" ? "Sign Out" : "ចាកចេញ")}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Hamburger Button (Mobile) */}
            {!eventWorkspace && <button
              type="button"
              className={`host-hamburger-btn${mobileMenuOpen ? " open" : ""}`}
              ref={hamburgerRef}
              onClick={event => { event.currentTarget.focus(); setMobileMenuOpen(!mobileMenuOpen); }}
              aria-label={language === "en" ? "Main menu" : "ម៉ឺនុយចម្បង"}
              aria-expanded={mobileMenuOpen}
              aria-controls="host-mobile-navigation"
            >
              <span aria-hidden="true"></span>
              <span aria-hidden="true"></span>
              <span aria-hidden="true"></span>
            </button>}
          </div>
        </header>
      </div>

      {!eventWorkspace && <dialog ref={mobileDialogRef} className="host-navigation-dialog"
        aria-label={language === "en" ? "Main menu" : "ម៉ឺនុយចម្បង"}
        onCancel={event => { event.preventDefault(); closeMobileMenu(); hamburgerRef.current?.focus(); }}
        onClick={event => { if (event.target === event.currentTarget) { closeMobileMenu(); hamburgerRef.current?.focus(); } }}>
      <nav
        ref={mobileNavRef}
        id="host-mobile-navigation"
        className={`host-mobile-menu${mobileMenuOpen ? " open" : ""}`}
        inert={!mobileMenuOpen}
        aria-hidden={!mobileMenuOpen}
        aria-label={language === "en" ? "Main navigation" : "ម៉ឺនុយចម្បង"}
      >
        <div className="host-mobile-header">
          <Link
            to="/app/profile"
            className="host-profile-pill"
            aria-label={displayName}
            onClick={closeMobileMenu}
          >
            <span
              className="host-profile-avatar"
              aria-hidden="true"
              data-initial={!profileImage ? profileInitial : undefined}
            >
              {profileImage ? <img src={profileImage} alt="" /> : null}
            </span>
            <span className="host-profile-name">{displayName}</span>
          </Link>
          <button
            type="button"
            className="host-mobile-close-btn"
            onClick={closeMobileMenu}
            aria-label={language === "en" ? "Close menu" : "បិទម៉ឺនុយ"}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="host-mobile-preferences"><DisplayPreferences compact language={false} /></div>

        {dynamicNavItems.map((item) => {
          const ItemIcon = item.Icon;
          const active = isActive(item.activePath || item.path);
          return (
            <Link
              key={item.labelKey}
              to={item.path}
              className={`host-mobile-menu-item${active ? " active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={closeMobileMenu}
            >
              <span className="menu-icon"><ItemIcon aria-hidden="true" /></span>
              <span>{getNavLabel(item.labelKey)}</span>
            </Link>
          );
        })}

        <div className="host-mobile-menu-divider" />

        <Link
          to="/app/templates/paid"
          className={`host-mobile-menu-item${isActive("/app/templates/paid") ? " active" : ""}`}
          aria-current={isActive("/app/templates/paid") ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          <span className="menu-icon"><Gem aria-hidden="true" /></span>
          <span>{getNavLabel("paidTemplates")}</span>
        </Link>

        <Link
          to="/app/payments"
          className={`host-mobile-menu-item${isActive("/app/payments") ? " active" : ""}`}
          aria-current={isActive("/app/payments") ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          <span className="menu-icon"><Receipt aria-hidden="true" /></span>
          <span>{getNavLabel("paymentHistory")}</span>
        </Link>

        <Link
          to="/app/events?module=reports"
          className={`host-mobile-menu-item${isActive("/app/events?module=reports") ? " active" : ""}`}
          aria-current={isActive("/app/events?module=reports") ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          <span className="menu-icon"><BarChart3 aria-hidden="true" /></span>
          <span>{getNavLabel("financialReports")}</span>
        </Link>

        <Link
          to="/app/organizations"
          className={`host-mobile-menu-item${isActive("/app/organizations") ? " active" : ""}`}
          aria-current={isActive("/app/organizations") ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          <span className="menu-icon"><Users aria-hidden="true" /></span>
          <span>{getNavLabel("organizations")}</span>
        </Link>

        <Link
          to="/app/notifications"
          className={`host-mobile-menu-item${isActive("/app/notifications") ? " active" : ""}`}
          aria-current={isActive("/app/notifications") ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          <span className="menu-icon"><Bell aria-hidden="true" /></span>
          <span>{getNavLabel("notifications")}</span>
        </Link>

        <Link
          to="/contact"
          className={`host-mobile-menu-item${isActive("/contact") ? " active" : ""}`}
          aria-current={isActive("/contact") ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          <span className="menu-icon"><LifeBuoy aria-hidden="true" /></span>
          <span>{getNavLabel("support")}</span>
        </Link>

        <div className="host-mobile-menu-divider" />

        <button
          type="button"
          className="host-mobile-logout-btn"
          onClick={handleLogout}
        >
          <span className="menu-icon"><LogOut aria-hidden="true" /></span>
          <span>{navText("logout") || (language === "en" ? "Sign Out" : "ចាកចេញ")}</span>
        </button>
      </nav>
      </dialog>}
    </MotionConfig>
  );
}
