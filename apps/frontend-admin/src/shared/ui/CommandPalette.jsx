import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  Columns3,
  Globe,
  Layers,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { adminNavigation } from "../../layouts/components/adminNavigation";
import { readRecentRoutes } from "../utils/recentRoutes";
import { adminService } from "../api/adminService";

export default function CommandPalette({
  open,
  onClose,
  isDark,
  onToggleTheme,
  density,
  onToggleDensity,
}) {
  const { lang, setLang } = useAdminLanguage();
  const en = lang === "en";
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [templatesCache, setTemplatesCache] = useState([]);
  const inputRef = useRef(null);

  const navItems = useMemo(() => adminNavigation(lang), [lang]);

  useEffect(() => {
    if (!open || templatesCache.length > 0) return;
    let active = true;
    adminService
      .templates()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setTemplatesCache(rows);
      })
      .catch(() => {
        // Ignore if unauthorized or offline in isolated unit tests
      });
    return () => {
      active = false;
    };
  }, [open, templatesCache.length]);

  const recent = useMemo(() => {
    if (!open) return [];
    return readRecentRoutes();
  }, [open]);

  const commands = useMemo(() => {
    const routeCommands = navItems.map((item) => ({
      id: `route:${item.to}`,
      group: en ? "Navigation" : "ការរុករក",
      label: item.label,
      hint: item.to,
      icon: item.icon,
      run: () => navigate(item.to),
    }));

    const templateCommands = templatesCache.map((tpl) => ({
      id: `template:${tpl.id}`,
      group: en ? "Templates" : "គំរូធៀបការ",
      label: tpl.name || tpl.code,
      hint: `/templates/${tpl.id}`,
      icon: Layers,
      run: () => navigate(`/templates/${tpl.id}`),
    }));

    const quickActions = [
      {
        id: "action:new-template",
        group: en ? "Quick actions" : "សកម្មភាពរហ័ស",
        label: en ? "Create template in Creative Studio" : "បង្កើតគំរូថ្មីក្នុង Creative Studio",
        hint: "/templates/new",
        icon: Plus,
        run: () => navigate("/templates/new"),
      },
      {
        id: "report:payments",
        group: en ? "Report Center" : "មជ្ឈមណ្ឌលរបាយការណ៍",
        label: en ? "Financial transaction ledger" : "បញ្ជីប្រតិបត្តិការហិរញ្ញវត្ថុ",
        hint: "/reports?report=payments",
        icon: Sparkles,
        run: () => navigate("/reports?report=payments"),
      },
      {
        id: "report:reconciliation",
        group: en ? "Report Center" : "មជ្ឈមណ្ឌលរបាយការណ៍",
        label: en ? "Payment reconciliation report" : "របាយការណ៍ផ្ទៀងផ្ទាត់ការទូទាត់",
        hint: "/reports?report=reconciliation",
        icon: Sparkles,
        run: () => navigate("/reports?report=reconciliation"),
      },
      {
        id: "report:engagement",
        group: en ? "Report Center" : "មជ្ឈមណ្ឌលរបាយការណ៍",
        label: en ? "Guest, RSVP & check-in analytics" : "របាយការណ៍ភ្ញៀវ និងការចូលរួម",
        hint: "/reports?report=engagement",
        icon: Sparkles,
        run: () => navigate("/reports?report=engagement"),
      },
      {
        id: "report:templates",
        group: en ? "Report Center" : "មជ្ឈមណ្ឌលរបាយការណ៍",
        label: en ? "Template performance analytics" : "របាយការណ៍គំរូសំបុត្រអញ្ជើញ",
        hint: "/reports?report=templates",
        icon: Sparkles,
        run: () => navigate("/reports?report=templates"),
      },
      {
        id: "action:theme",
        group: en ? "Preferences" : "ចំណូលចិត្ត",
        label: isDark
          ? en ? "Switch to Light Mode (Porcelain)" : "ប្តូរទៅផ្ទៃភ្លឺ"
          : en ? "Switch to Dark Mode (Obsidian)" : "ប្តូរទៅផ្ទៃងងឹត",
        hint: "Alt+T",
        icon: isDark ? Sun : Moon,
        run: onToggleTheme,
      },
      {
        id: "action:locale",
        group: en ? "Preferences" : "ចំណូលចិត្ត",
        label: en ? "Switch interface to Khmer (ខ្មែរ)" : "Switch interface to English",
        hint: en ? "KM" : "EN",
        icon: Globe,
        run: () => setLang(en ? "km" : "en"),
      },
      {
        id: "action:density",
        group: en ? "Preferences" : "ចំណូលចិត្ត",
        label:
          density === "compact"
            ? en ? "Switch to Comfortable density" : "ប្តូរទៅដង់ស៊ីតេទូលាយ"
            : en ? "Switch to Compact density" : "ប្តូរទៅដង់ស៊ីតេបង្រួម",
        hint: density,
        icon: Columns3,
        run: onToggleDensity,
      },
    ];

    const recentCommands = !query.trim()
      ? recent.map((item) => ({
          id: `recent:${item.path}`,
          group: en ? "Recent" : "ថ្មីៗ",
          label: item.label || item.path,
          hint: item.path,
          icon: Clock,
          run: () => navigate(item.path),
        }))
      : [];

    const q = query.trim().toLowerCase();
    const all = [...recentCommands, ...routeCommands, ...quickActions, ...(q ? templateCommands : [])];
    if (!q) return all;
    return all.filter((cmd) => `${cmd.label} ${cmd.hint} ${cmd.group}`.toLowerCase().includes(q));
  }, [navItems, en, navigate, isDark, onToggleTheme, setLang, density, onToggleDensity, recent, query, templatesCache]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  if (!open) return null;

  const execute = (cmd) => {
    if (!cmd) return;
    onClose();
    cmd.run();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((idx) => (commands.length ? (idx + 1) % commands.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((idx) => (commands.length ? (idx - 1 + commands.length) % commands.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      execute(commands[activeIndex] || commands[0]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[var(--ka-z-palette)] flex items-start justify-center bg-[var(--ui-theme-scrim)] pt-[12vh] px-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={en ? "Command palette" : "ផ្ទាំងបញ្ជារហ័ស"}
        onKeyDown={handleKeyDown}
        className="w-full max-w-xl overflow-hidden rounded-[var(--ui-radius-panel)] border border-[var(--ui-theme-border-strong)] bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] shadow-[var(--ui-theme-shadow-elevated)]"
      >
        <div className="flex items-center gap-3 border-b border-[var(--ui-theme-border)] px-4 py-3">
          <Search size={18} className="text-[var(--ui-theme-gold)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={
              en
                ? "Jump to page, studio, payment, or preference..."
                : "រកមើលទំព័រ Creative Studio ការទូទាត់ ឬការកំណត់..."
            }
            aria-label={en ? "Command search" : "ស្វែងរកពាក្យបញ្ជា"}
            className="w-full bg-transparent text-sm text-[var(--ui-theme-ink)] placeholder:text-[var(--ui-theme-muted)] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={en ? "Close command palette" : "បិទ"}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ui-theme-muted)] hover:bg-[var(--ui-theme-hover)] cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {commands.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-[var(--ui-theme-muted)]">
              <Sparkles size={20} className="mb-2 opacity-60" aria-hidden="true" />
              <p>{en ? "No matching destinations or actions." : "មិនមានលទ្ធផលត្រូវគ្នាទេ។"}</p>
            </div>
          ) : (
            <ul role="listbox" aria-label={en ? "Commands" : "ពាក្យបញ្ជា"} className="space-y-0.5">
              {commands.map((cmd, idx) => {
                const Icon = cmd.icon || ArrowRight;
                const selected = idx === activeIndex;
                return (
                  <li key={cmd.id} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => execute(cmd)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm cursor-pointer ${
                        selected
                          ? "bg-[var(--ui-theme-selection)] text-[var(--ui-theme-ink)] font-semibold"
                          : "text-[var(--ui-theme-ink)] hover:bg-[var(--ui-theme-hover)]"
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          size={16}
                          className={selected ? "text-[var(--ui-theme-gold)] shrink-0" : "text-[var(--ui-theme-muted)] shrink-0"}
                          aria-hidden="true"
                        />
                        <span className="truncate">{cmd.label}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0 text-[11px] text-[var(--ui-theme-muted)]">
                        <span>{cmd.group}</span>
                        <code className="rounded bg-[var(--ui-theme-subtle)] px-1.5 py-0.5 font-mono text-[10px]">
                          {cmd.hint}
                        </code>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="flex items-center justify-between border-t border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] px-4 py-2 text-[11px] text-[var(--ui-theme-muted)]">
          <span>{en ? "↑↓ navigate · Enter open · Esc close" : "↑↓ រំកិល · Enter បើក · Esc បិទ"}</span>
          <span className="font-mono">Ctrl/⌘ + K</span>
        </footer>
      </div>
    </div>
  );
}
