import { useState, useRef, useEffect, useMemo } from "react";
import { Calendar, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import {
  KHMER_DAYS_SHORT,
  KHMER_MONTHS,
  formatToKhmerDate,
  parseKhmerOrIsoDate,
  toIsoDate,
  toKhmerNum,
} from "./dateTimeUtils";

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

/**
 * Admin Dark Theme DatePicker
 * Emits (khmerFormattedDate, isoDate) to onChange
 */
export function DatePicker({
  value,
  onChange,
  placeholder = "ជ្រើសរើសថ្ងៃមង្គលការ",
  className = "",
}) {
  const today = useMemo(() => new Date(), []);
  const parsed = useMemo(() => parseKhmerOrIsoDate(value), [value]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => parsed?.year || today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (parsed ? parsed.month : today.getMonth()));
  const ref = useRef(null);

  // Sync view when incoming value changes
  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
  }, [parsed]);

  // Click outside to close
  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day) => {
    const formattedKhmer = formatToKhmerDate(viewYear, viewMonth, day);
    const iso = toIsoDate(viewYear, viewMonth, day);
    if (onChange) {
      onChange(formattedKhmer, iso);
    }
    setOpen(false);
  };

  const handleSelectToday = () => {
    const y = today.getFullYear();
    const m = today.getMonth();
    const d = today.getDate();
    setViewYear(y);
    setViewMonth(m);
    const formattedKhmer = formatToKhmerDate(y, m, d);
    const iso = toIsoDate(y, m, d);
    if (onChange) {
      onChange(formattedKhmer, iso);
    }
    setOpen(false);
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const isSelected = (day) =>
    parsed &&
    parsed.day === day &&
    parsed.month === viewMonth &&
    parsed.year === viewYear;

  const isToday = (day) =>
    day === today.getDate() &&
    viewMonth === today.getMonth() &&
    viewYear === today.getFullYear();

  const displayLabel = value || "";

  return (
    <div className="relative w-full" ref={ref}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`h-8 w-full rounded-lg border bg-[var(--ka-surface)] px-2.5 text-xs outline-none transition-all flex items-center justify-between gap-1.5 cursor-pointer select-none text-left ${
          open
            ? "border-[var(--ka-primary)] ring-2 ring-[var(--ka-focus)]/25 text-[var(--ka-text)]"
            : "border-[var(--ka-border)] hover:border-[var(--ka-border-strong)] text-[var(--ka-text)]"
        } ${className}`}
      >
        <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
          <Calendar className="w-3.5 h-3.5 text-[var(--ka-primary)] shrink-0" />
          <span className={`truncate text-xs ${displayLabel ? "text-[var(--ka-text)] font-medium" : "text-[var(--ka-text-muted)]"}`}>
            {displayLabel || placeholder}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--ka-text-muted)] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-[var(--ka-primary)]" : ""
          }`}
        />
      </button>

      {/* Dropdown Calendar Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Calendar picker"
          className="absolute left-0 top-full mt-1.5 z-50 w-72 rounded-xl border border-[var(--ka-border)] bg-[var(--ka-surface)] text-[var(--ka-text)] p-3 shadow-[var(--ui-shadow-overlay)] animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header Navigation */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--ka-border)]">
            <button
              type="button"
              onClick={prevMonth}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--ka-border)] bg-[var(--ka-subtle)] text-[var(--ka-text-muted)] hover:bg-[var(--ka-hover)] hover:text-[var(--ka-primary)] transition-colors cursor-pointer"
              title="ខែមុន"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-center">
              <span className="text-xs font-bold text-[var(--ka-primary)] tracking-wide">
                {KHMER_MONTHS[viewMonth]}
              </span>
              <span className="text-xs font-semibold text-[var(--ka-text)] ml-1.5">
                {toKhmerNum(viewYear)} ({viewYear})
              </span>
            </div>

            <button
              type="button"
              onClick={nextMonth}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--ka-border)] bg-[var(--ka-subtle)] text-[var(--ka-text-muted)] hover:bg-[var(--ka-hover)] hover:text-[var(--ka-primary)] transition-colors cursor-pointer"
              title="ខែបន្ទាប់"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Names */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {KHMER_DAYS_SHORT.map((dayName, idx) => (
              <span
                key={dayName}
                className={`text-[10px] font-semibold py-0.5 ${
                  idx === 0 ? "text-[var(--ka-danger)]" : idx === 6 ? "text-[var(--ka-accent)]" : "text-[var(--ka-text-muted)]"
                }`}
              >
                {dayName}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty offset padding */}
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`offset-${i}`} className="h-7 w-7" />
            ))}

            {/* Days in Month */}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const selected = isSelected(day);
              const currentDay = isToday(day);

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-7 w-7 rounded-lg text-xs font-medium flex items-center justify-center transition-all cursor-pointer relative ${
                    selected
                      ? "bg-[var(--ka-primary)] text-[var(--ka-on-primary)] font-bold shadow-sm"
                      : currentDay
                      ? "border border-[var(--ka-primary)] bg-[var(--ka-primary-soft)] text-[var(--ka-primary)] font-semibold hover:bg-[var(--ka-hover)]"
                      : "text-[var(--ka-text)] hover:bg-[var(--ka-hover)] hover:text-[var(--ka-primary)]"
                  }`}
                >
                  {toKhmerNum(day)}
                  {selected && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ka-accent)] opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--ka-accent)]"></span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Actions Footer */}
          <div className="mt-3 pt-2 border-t border-[var(--ka-border)] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleSelectToday}
              className="text-[11px] font-medium text-[var(--ka-primary)] hover:opacity-85 transition-colors cursor-pointer px-2 py-1 rounded hover:bg-[var(--ka-primary-soft)]"
            >
              🗓️ ថ្ងៃនេះ
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-medium text-[var(--ka-text-muted)] hover:text-[var(--ka-text)] transition-colors cursor-pointer px-2 py-1 rounded hover:bg-[var(--ka-hover)]"
            >
              បោះបង់
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DatePicker;
