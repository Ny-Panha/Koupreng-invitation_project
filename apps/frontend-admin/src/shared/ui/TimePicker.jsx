import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Clock, ChevronDown, Sun, Moon, Check } from "lucide-react";
import {
  formatTimeDisplay,
  parseTime,
  to24HourString,
  toKhmerNum,
} from "./dateTimeUtils";

const HOURS_12 = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const MINUTES_STEP = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

const PRESETS = [
  { label24: "07:00", hour12: "07", minute: "00", period: "ព្រឹក", desc: "ពិធីពេលព្រឹក" },
  { label24: "11:30", hour12: "11", minute: "30", period: "ព្រឹក", desc: "អាហារថ្ងៃត្រង់" },
  { label24: "17:00", hour12: "05", minute: "00", period: "ល្ងាច", desc: "ទទួលភ្ញៀវល្ងាច" },
  { label24: "18:00", hour12: "06", minute: "00", period: "ល្ងាច", desc: "ពិសាភោជនាហារ" },
];

/**
 * Admin Dark Theme TimePicker
 * Emits 24h string ("HH:MM") to onChange
 */
export function TimePicker({
  value,
  onChange,
  placeholder = "ជ្រើសរើសម៉ោង",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const parsed = useMemo(() => parseTime(value), [value]);

  const [hour, setHour] = useState(parsed.hour12);
  const [minute, setMinute] = useState(parsed.minute);
  const [period, setPeriod] = useState(parsed.period);
  const ref = useRef(null);

  const syncFromCurrentValue = useCallback(() => {
    const p = parseTime(value);
    setHour(p.hour12);
    setMinute(p.minute);
    setPeriod(p.period);
  }, [value]);

  useEffect(() => {
    syncFromCurrentValue();
  }, [syncFromCurrentValue]);

  // Click outside handler
  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        syncFromCurrentValue();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [syncFromCurrentValue]);

  const handleApply = (h = hour, m = minute, p = period) => {
    const val24 = to24HourString(h, m, p);
    if (onChange) {
      onChange(val24);
    }
    setOpen(false);
  };

  const handlePresetSelect = (preset) => {
    setHour(preset.hour12);
    setMinute(preset.minute);
    setPeriod(preset.period);
    handleApply(preset.hour12, preset.minute, preset.period);
  };

  const displayLabel = value ? formatTimeDisplay(value) : "";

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
            ? "border-[var(--ka-primary)] ring-2 ring-[var(--ka-focus)]/25 text-[var(--ka-text)] font-bold"
            : "border-[var(--ka-border)] hover:border-[var(--ka-border-strong)] text-[var(--ka-text)] font-bold"
        } ${className}`}
      >
        <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
          <Clock className="w-3.5 h-3.5 text-[var(--ka-primary)] shrink-0" />
          <span className={`truncate text-xs ${displayLabel ? "text-[var(--ka-text)]" : "text-[var(--ka-text-muted)] font-normal"}`}>
            {displayLabel || placeholder}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--ka-text-muted)] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-[var(--ka-primary)]" : ""
          }`}
        />
      </button>

      {/* Popover Dropdown */}
      {open && (
        <div
          role="dialog"
          aria-label="Time picker"
          className="absolute right-0 top-full mt-1.5 z-50 w-72 rounded-xl border border-[var(--ka-border)] bg-[var(--ka-surface)] text-[var(--ka-text)] p-3.5 shadow-[var(--ui-shadow-overlay)] animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header Preview & Period Switch */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--ka-border)]">
            <div>
              <div className="text-[10px] text-[var(--ka-text-muted)] font-medium">ម៉ោងដែលបានជ្រើស</div>
              <div className="text-base font-bold text-[var(--ka-primary)] tracking-wider">
                {hour}:{minute}{" "}
                <span className="text-xs font-semibold text-[var(--ka-text)]">
                  ({toKhmerNum(hour)}:{toKhmerNum(minute)} {period})
                </span>
              </div>
            </div>

            {/* Segmented AM / PM */}
            <div className="flex rounded-lg bg-[var(--ka-subtle)] border border-[var(--ka-border)] p-0.5">
              <button
                type="button"
                onClick={() => setPeriod("ព្រឹក")}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  period === "ព្រឹក"
                    ? "bg-[var(--ka-primary)] text-[var(--ka-on-primary)] shadow-sm"
                    : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
                }`}
              >
                <Sun className="w-3 h-3" />
                ព្រឹក
              </button>
              <button
                type="button"
                onClick={() => setPeriod("ល្ងាច")}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  period === "ល្ងាច"
                    ? "bg-[var(--ka-primary)] text-[var(--ka-on-primary)] shadow-sm"
                    : "text-[var(--ka-text-muted)] hover:text-[var(--ka-text)]"
                }`}
              >
                <Moon className="w-3 h-3" />
                ល្ងាច
              </button>
            </div>
          </div>

          {/* Quick Minute Jump Chips */}
          <div className="flex items-center gap-1.5 mb-3">
            <span className="text-[10px] text-[var(--ka-text-muted)] shrink-0 font-medium">នាទី:</span>
            {["00", "15", "30", "45"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMinute(m)}
                className={`flex-1 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer border ${
                  minute === m
                    ? "bg-[var(--ka-primary-soft)] border-[var(--ka-primary)] text-[var(--ka-primary)]"
                    : "border-[var(--ka-border)] bg-[var(--ka-subtle)] text-[var(--ka-text-muted)] hover:bg-[var(--ka-hover)] hover:text-[var(--ka-text)]"
                }`}
              >
                :{m}
              </button>
            ))}
          </div>

          {/* Hours Grid */}
          <div className="mb-2.5">
            <div className="text-[10px] text-[var(--ka-text-muted)] mb-1 font-medium">ជ្រើសរើសម៉ោង (១–១២)៖</div>
            <div className="grid grid-cols-6 gap-1">
              {HOURS_12.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHour(h)}
                  className={`h-7 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                    hour === h
                      ? "bg-[var(--ka-primary)] text-[var(--ka-on-primary)] shadow-sm"
                      : "bg-[var(--ka-subtle)] border border-[var(--ka-border)] text-[var(--ka-text)] hover:bg-[var(--ka-hover)] hover:text-[var(--ka-primary)]"
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          {/* Minutes Step Grid */}
          <div className="mb-3">
            <div className="text-[10px] text-[var(--ka-text-muted)] mb-1 font-medium">ជ្រើសរើសនាទី៖</div>
            <div className="grid grid-cols-6 gap-1">
              {MINUTES_STEP.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinute(m)}
                  className={`h-6 rounded-md text-[11px] font-medium flex items-center justify-center transition-all cursor-pointer ${
                    minute === m
                      ? "bg-[var(--ka-primary)] text-[var(--ka-on-primary)] font-bold shadow-sm"
                      : "bg-[var(--ka-subtle)] text-[var(--ka-text-muted)] hover:bg-[var(--ka-hover)] hover:text-[var(--ka-text)]"
                  }`}
                >
                  :{m}
                </button>
              ))}
            </div>
          </div>

          {/* Popular Presets */}
          <div className="mb-3 pt-2.5 border-t border-[var(--ka-border)]">
            <div className="text-[10px] text-[var(--ka-text-muted)] mb-1.5 font-medium">ម៉ោងពេញនិយម៖</div>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESETS.map((p) => {
                const isSelected =
                  hour === p.hour12 && minute === p.minute && period === p.period;
                return (
                  <button
                    key={p.label24}
                    type="button"
                    onClick={() => handlePresetSelect(p)}
                    className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[var(--ka-primary)] bg-[var(--ka-primary-soft)] text-[var(--ka-primary)]"
                        : "border-[var(--ka-border)] bg-[var(--ka-subtle)] hover:bg-[var(--ka-hover)] text-[var(--ka-text)]"
                    }`}
                  >
                    <div className="text-xs font-bold">{p.label24} ({toKhmerNum(p.hour12)}:{toKhmerNum(p.minute)})</div>
                    <div className="text-[10px] text-[var(--ka-text-muted)]">{p.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 border-t border-[var(--ka-border)] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                syncFromCurrentValue();
                setOpen(false);
              }}
              className="px-2.5 py-1 text-xs text-[var(--ka-text-muted)] hover:text-[var(--ka-text)] transition-colors cursor-pointer rounded hover:bg-[var(--ka-hover)]"
            >
              បោះបង់
            </button>
            <button
              type="button"
              onClick={() => handleApply()}
              className="bg-[var(--ka-primary)] text-[var(--ka-on-primary)] hover:bg-[var(--ka-primary-hover)] px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              កំណត់ម៉ោង
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TimePicker;
