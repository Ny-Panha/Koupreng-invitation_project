import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  CalendarDays,
  CalendarPlus,
  CornerDownLeft,
  Gem,
  Palette,
  Receipt,
  Search,
  UserRound,
  Users,
} from "lucide-react";
import { ALL_EVENT_LINKS } from "@/features/events/workspace/eventNavigationModel";
import { eventPath } from "@/features/events/workspace/eventRoutes";
import { useLanguageStore } from "@/stores/useLanguageStore";
import "./CommandPalette.css";

const GLOBAL_DESTINATIONS = [
  { id: "events", path: "/app/events", en: "My Events", km: "កម្មវិធីរបស់ខ្ញុំ", hintEn: "Workspace event index & calendar", hintKm: "បញ្ជី និងប្រតិទិនកម្មវិធី", Icon: CalendarDays },
  { id: "create-event", path: "/app/events/new", en: "Create Event", km: "បង្កើតកម្មវិធីថ្មី", hintEn: "Launch a new wedding or celebration", hintKm: "ចាប់ផ្ដើមកម្មវិធីមង្គលថ្មី", Icon: CalendarPlus },
  { id: "browse-templates", path: "/templates/browse", en: "Browse Templates", km: "ស្វែងរកគំរូសំបុត្រ", hintEn: "Explore Khmer & modern invitation designs", hintKm: "មើលគំរូសំបុត្រខ្មែរ និងទំនើប", Icon: Palette },
  { id: "packages", path: "/app/packages", en: "Packages & Subscriptions", km: "កញ្ចប់សេវាកម្ម", hintEn: "Compare plans and active entitlements", hintKm: "ប្រៀបធៀបកញ្ចប់ និងសិទ្ធិប្រើប្រាស់", Icon: Gem },
  { id: "payments", path: "/app/payments", en: "Payment History", km: "ប្រវត្តិការទូទាត់", hintEn: "Receipts and ABA PayWay records", hintKm: "វិក្កយបត្រ និងការទូទាត់", Icon: Receipt },
  { id: "reports", path: "/dashboard/reports", en: "Financial Reports", km: "របាយការណ៍ហិរញ្ញវត្ថុ", hintEn: "Budget, expenses & gift ledger totals", hintKm: "ថវិកា ចំណាយ និងចងដៃ", Icon: BarChart3 },
  { id: "notifications", path: "/app/notifications", en: "Notifications", km: "ការជូនដំណឹង", hintEn: "RSVP alerts and system updates", hintKm: "ដំណឹងភ្ញៀវឆ្លើយតប និងប្រព័ន្ធ", Icon: Bell },
  { id: "organizations", path: "/app/organizations", en: "Teams & Workspaces", km: "ក្រុមការងារ", hintEn: "Collaborators & roles", hintKm: "អ្នករៀបចំ និងសិទ្ធិការងារ", Icon: Users },
  { id: "profile", path: "/app/profile", en: "Profile & Security", km: "គណនី និងសុវត្ថិភាព", hintEn: "Avatar, personal details & password", hintKm: "រូបភាពគណនី ព័ត៌មាន និងពាក្យសម្ងាត់", Icon: UserRound },
];

export default function CommandPalette({ open = false, onOpenChange }) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const returnFocusRef = useRef(null);
  const openedPathRef = useRef("");
  const navigate = useNavigate();
  const location = useLocation();
  const language = useLanguageStore((state) => state.lang);
  const en = language === "en";

  const activeEventMatch = location.pathname.match(/^\/app\/events\/([^/]+)/);
  const activeEventId = activeEventMatch && activeEventMatch[1] !== "new"
    ? decodeURIComponent(activeEventMatch[1])
    : null;

  useEffect(() => {
    const onGlobalKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange?.(!open);
      }
    };
    const onCustomOpen = () => onOpenChange?.(true);
    window.addEventListener("keydown", onGlobalKey);
    window.addEventListener("koupreng:open-command-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onGlobalKey);
      window.removeEventListener("koupreng:open-command-palette", onCustomOpen);
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      returnFocusRef.current = document.activeElement;
      openedPathRef.current = location.pathname;
      setQuery("");
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (
      openedPathRef.current === location.pathname &&
      returnFocusRef.current &&
      typeof returnFocusRef.current.focus === "function"
    ) {
      returnFocusRef.current.focus();
      returnFocusRef.current = null;
    } else {
      returnFocusRef.current = null;
    }
  }, [open, location.pathname]);

  const items = useMemo(() => {
    const eventItems = activeEventId
      ? ALL_EVENT_LINKS.map((item) => ({
          id: `event-${item.path || "overview"}`,
          group: en ? "Active event workspace" : "កម្មវិធីបច្ចុប្បន្ន",
          path: eventPath(activeEventId, item.path),
          title: en ? item.en : item.km,
          hint: en ? item.km : item.en,
          searchText: `${item.en} ${item.km} ${item.path}`,
          Icon: item.Icon,
        }))
      : [];

    const globalItems = GLOBAL_DESTINATIONS.map((item) => ({
      id: item.id,
      group: en ? "Workspace" : "ផ្ទាំងការងារ",
      path: item.path,
      title: en ? item.en : item.km,
      hint: en ? item.hintEn : item.hintKm,
      searchText: `${item.en} ${item.km} ${item.hintEn} ${item.hintKm}`,
      Icon: item.Icon,
    }));

    const combined = [...eventItems, ...globalItems];
    const q = query.trim().toLocaleLowerCase();
    if (!q) return combined;
    return combined.filter((item) => item.searchText.toLocaleLowerCase().includes(q));
  }, [activeEventId, en, query]);

  useEffect(() => {
    if (selectedIndex >= items.length) {
      setSelectedIndex(0);
    }
  }, [items.length, selectedIndex]);

  if (!open) return null;

  const closePalette = () => onOpenChange?.(false);

  const selectItem = (item) => {
    if (!item) return;
    navigate(item.path);
    closePalette();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closePalette();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length) setSelectedIndex((idx) => (idx + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length) setSelectedIndex((idx) => (idx - 1 + items.length) % items.length);
    } else if (event.key === "Enter" && items[selectedIndex]) {
      event.preventDefault();
      selectItem(items[selectedIndex]);
    }
  };

  let lastGroup = null;

  return (
    <div
      className="kp-command-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closePalette();
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        className="kp-command-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={en ? "Quick workspace navigation" : "រុករកផ្ទាំងការងាររហ័ស"}
      >
        <div className="kp-command-search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className="kp-command-input"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedIndex(0);
            }}
            placeholder={
              en
                ? "Jump to event tools, reports, packages, profile..."
                : "ទៅកាន់ឧបករណ៍កម្មវិធី របាយការណ៍ កញ្ចប់ ឬគណនី..."
            }
            aria-label={en ? "Search workspace destinations" : "ស្វែងរកទីតាំងការងារ"}
          />
          <button
            type="button"
            className="kp-command-close"
            onClick={closePalette}
            aria-label={en ? "Close quick navigation" : "បិទការរុករករហ័ស"}
          >
            ESC
          </button>
        </div>

        <div className="kp-command-results" role="listbox">
          {items.length === 0 ? (
            <p className="kp-command-empty" role="status">
              {en ? "No matching workspace destination." : "រកមិនឃើញមុខងារត្រូវនឹងការស្វែងរកនេះទេ។"}
            </p>
          ) : (
            items.map((item, idx) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const ItemIcon = item.Icon;
              const active = idx === selectedIndex;

              return (
                <div key={item.id}>
                  {showGroup && (
                    <div className="kp-command-group-label" aria-hidden="true">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`kp-command-item${active ? " is-selected" : ""}`}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => selectItem(item)}
                  >
                    <span className="kp-command-item-left">
                      <span className="kp-command-item-icon" aria-hidden="true">
                        <ItemIcon size={16} />
                      </span>
                      <span className="kp-command-item-text">
                        <span className="kp-command-item-title">{item.title}</span>
                        <span className="kp-command-item-hint">{item.hint}</span>
                      </span>
                    </span>
                    <CornerDownLeft size={14} aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="kp-command-footer" aria-hidden="true">
          <span>
            <span className="kp-command-kbd">↑↓</span> {en ? "Navigate" : "រំកិល"} ·{" "}
            <span className="kp-command-kbd">↵</span> {en ? "Open" : "បើក"}
          </span>
          <span className="kp-command-kbd">Ctrl / ⌘ K</span>
        </div>
      </div>
    </div>
  );
}
