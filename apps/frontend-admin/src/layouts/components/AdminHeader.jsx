import { useState, useRef, useEffect } from "react";
import {
  Menu,
  Sun,
  Moon,
  LogOut,
  User,
  Shield,
  Bell,
  Search,
  Columns3,
  ArrowUpRight,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../app/providers/AdminAuthProvider";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import BrandLogo from "../../shared/branding/BrandLogo";
import adminService from "../../shared/api/adminService";

export default function AdminHeader({
  onShowSidebar,
  isMobileOpen,
  isDark,
  onToggleTheme,
  density,
  onToggleDensity,
  onOpenPalette,
  currentPageLabel,
}) {
  const { user, logout } = useAuth();
  const { lang, setLang } = useAdminLanguage();
  const en = lang === "en";
  const navigate = useNavigate();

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
    <header className="admin-header">
      <div className="admin-header-brand">
        <button
          type="button"
          className="admin-icon-button admin-mobile-toggle"
          onClick={(event) => {
            event.currentTarget.focus();
            onShowSidebar();
          }}
          aria-label={en ? "Open navigation" : "បើកម៉ឺនុយ"}
          aria-expanded={isMobileOpen}
          aria-controls={isMobileOpen ? "admin-mobile-navigation" : undefined}
        >
          <Menu size={21} aria-hidden="true" />
        </button>
        <NavLink
          to="/dashboard"
          className="admin-brand-link"
          aria-label={en ? "Koupreng dashboard" : "ផ្ទាំងគ្រប់គ្រងគូព្រេង"}
        >
          <BrandLogo variant="compact" responsiveIcon priority decorative />
        </NavLink>
        {currentPageLabel && (
          <div className="admin-header-crumb" aria-label={en ? "Current workspace section" : "ផ្នែកកំពុងមើល"}>
            <span aria-hidden="true">/</span>
            <span>{currentPageLabel}</span>
          </div>
        )}
      </div>

      {onOpenPalette && (
        <button
          type="button"
          onClick={onOpenPalette}
          className="admin-command-trigger"
          aria-label={en ? "Open command search (Ctrl+K)" : "បើកស្វែងរករហ័ស (Ctrl+K)"}
        >
          <Search size={15} aria-hidden="true" />
          <span className="admin-command-placeholder">
            {en ? "Search workspace, studio, or jump…" : "ស្វែងរកទំព័រ ឬពាក្យបញ្ជា…"}
          </span>
          <kbd>⌘K</kbd>
        </button>
      )}

      <div className="admin-header-actions">
        {onOpenPalette && (
          <button
            type="button"
            className="admin-icon-button admin-command-icon-mobile"
            onClick={onOpenPalette}
            aria-label={en ? "Open command search" : "ស្វែងរករហ័ស"}
          >
            <Search size={18} aria-hidden="true" />
          </button>
        )}

        <span className="admin-clock" title={en ? "Cambodia time (Asia/Phnom_Penh)" : "ម៉ោងកម្ពុជា (Asia/Phnom_Penh)"}>
          <small>ICT</small>
          <span>{timeString}</span>
        </span>

        {onToggleDensity && (
          <button
            type="button"
            className="admin-icon-button admin-density-toggle"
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
            <Columns3 size={18} aria-hidden="true" />
          </button>
        )}

        <div ref={inboxRef} className="relative">
          <button
            ref={inboxButtonRef}
            type="button"
            className="admin-icon-button admin-notifications"
            onClick={toggleInbox}
            aria-label={en ? "Notifications" : "ការជូនដំណឹង"}
            aria-expanded={isInboxOpen}
            aria-controls={isInboxOpen ? "admin-inbox-popover" : undefined}
          >
            <Bell size={19} aria-hidden="true" />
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
                <p className="admin-inbox-empty">{en ? "Loading recent notices…" : "កំពុងទាញយក…"}</p>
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
              ? isDark
                ? "Use light theme"
                : "Use dark theme"
              : isDark
              ? "ប្រើផ្ទៃភ្លឺ"
              : "ប្រើផ្ទៃងងឹត"
          }
          aria-pressed={isDark}
        >
          {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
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
            className="admin-icon-button admin-account-trigger"
            onClick={() => setIsAccountOpen((value) => !value)}
            aria-label={en ? "Account options" : "ជម្រើសគណនី"}
            aria-expanded={isAccountOpen}
            aria-controls={isAccountOpen ? "admin-account-options" : undefined}
          >
            <span aria-hidden="true">{Array.from(displayName)[0]?.toUpperCase()}</span>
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
    </header>
  );
}
