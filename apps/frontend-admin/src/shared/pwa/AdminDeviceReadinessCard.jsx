import { useState } from "react";
import { BellRing, Download, RefreshCw, Share, Smartphone, Wifi, WifiOff } from "lucide-react";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { getDeviceCapabilities, usePwaController } from "./pwaRuntime";
import { adminPwaController } from "./adminPwaController";
import { ActionButton } from "../ui";

export default function AdminDeviceReadinessCard() {
  const { lang } = useAdminLanguage();
  const en = lang === "en";
  const pwa = usePwaController(adminPwaController);
  const [caps, setCaps] = useState(() => getDeviceCapabilities());
  const [checkNote, setCheckNote] = useState("");

  const handleCheckUpdate = async () => {
    setCheckNote("");
    const ok = await pwa.checkForUpdates();
    setCheckNote(
      ok
        ? en
          ? "Worker update check completed."
          : "បានពិនិត្យកំណែកម្មវិធីរួចរាល់។"
        : en
          ? "Update check unavailable right now."
          : "មិនអាចពិនិត្យកំណែថ្មីនៅពេលនេះទេ។"
    );
    setCaps(getDeviceCapabilities());
  };

  const pushLabel = !caps.pushSupported
    ? caps.iosSafari && !caps.standalone
      ? en
        ? "Requires Add to Home Screen"
        : "ត្រូវដំឡើងលើអេក្រង់ដើមជាមុន"
      : en
        ? "Unsupported on this browser"
        : "មិនគាំទ្រលើកម្មវិធីរុករកនេះ"
    : caps.notificationPermission === "granted"
      ? en
        ? "Browser allowed (Awaiting V8.2 Admin Push)"
        : "បានអនុញ្ញាតក្នុងកម្មវិធីរុករក (រង់ចាំ V8.2 Server Push)"
      : caps.notificationPermission === "denied"
        ? en
          ? "Blocked in browser settings"
          : "ត្រូវបានបិទក្នុងការកំណត់កម្មវិធីរុករក"
        : en
          ? "Ready (Opt-in on V8.2 release)"
          : "រួចរាល់ (អាចបើកពេលតភ្ជាប់ V8.2)";

  return (
    <section
      className="card space-y-3"
      aria-label={en ? "SILK OS Device & Update Readiness" : "ស្ថានភាពកម្មវិធី SILK OS និងឧបករណ៍"}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Smartphone size={16} aria-hidden="true" className="text-[var(--ka-accent)] shrink-0" />
          <h2 className="text-[14px] font-semibold text-[var(--ka-text)] m-0">
            {en ? "SILK OS & Device Readiness" : "ស្ថានភាពកម្មវិធី SILK OS"}
          </h2>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
            pwa.isOnline
              ? "bg-[var(--ui-theme-success-soft)] text-[var(--ui-theme-success)] border-[color-mix(in_srgb,var(--ui-theme-success)_32%,transparent)]"
              : "bg-[var(--ui-theme-warning-soft)] text-[var(--ui-theme-warning)] border-[color-mix(in_srgb,var(--ui-theme-warning)_32%,transparent)]"
          }`}
        >
          {pwa.isOnline ? <Wifi size={12} aria-hidden="true" /> : <WifiOff size={12} aria-hidden="true" />}
          <span>{pwa.isOnline ? (en ? "Online" : "អនឡាញ") : en ? "Offline" : "គ្មានអ៊ីនធឺណិត"}</span>
        </span>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs m-0">
        <div className="rounded-[var(--ka-radius-md)] border border-[var(--ka-border-subtle)] bg-[var(--ka-surface-2)] px-3 py-2 flex sm:block items-center justify-between gap-2">
          <dt className="text-[var(--ka-text-muted)] font-medium">{en ? "Display mode" : "របៀបបង្ហាញ"}</dt>
          <dd className="m-0 sm:mt-0.5 font-semibold text-[var(--ka-text)]">
            {pwa.isStandalone ? (en ? "Installed PWA" : "បានដំឡើងជាកម្មវិធី") : en ? "Browser tab" : "ផ្ទាំងកម្មវិធីរុករក"}
          </dd>
        </div>
        <div className="rounded-[var(--ka-radius-md)] border border-[var(--ka-border-subtle)] bg-[var(--ka-surface-2)] px-3 py-2 flex sm:block items-center justify-between gap-2">
          <dt className="text-[var(--ka-text-muted)] font-medium">{en ? "Admin worker" : "ប្រព័ន្ធក្រៅអ៊ីនធឺណិត"}</dt>
          <dd className="m-0 sm:mt-0.5 font-semibold text-[var(--ka-text)]">
            {pwa.updateReady
              ? en
                ? "Update ready"
                : "មានកំណែថ្មី"
              : pwa.swReady
                ? en
                  ? "Isolated · Active"
                  : "ដំណើរការ · ឯករាជ្យ"
                : en
                  ? "Standby"
                  : "រង់ចាំ"}
          </dd>
        </div>
        <div className="rounded-[var(--ka-radius-md)] border border-[var(--ka-border-subtle)] bg-[var(--ka-surface-2)] px-3 py-2 flex sm:block items-center justify-between gap-2">
          <dt className="text-[var(--ka-text-muted)] font-medium">{en ? "Alert Push" : "ការជូនដំណឹង Push"}</dt>
          <dd className="m-0 sm:mt-0.5 font-semibold text-[var(--ka-text)]">{pushLabel}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="m-0 text-xs text-[var(--ka-text-muted)] inline-flex items-center gap-1.5">
          <BellRing size={13} aria-hidden="true" className="shrink-0 text-[var(--ui-theme-gold)]" />
          <span>
            {!pwa.isStandalone && pwa.iosEligible ? (
              <span className="inline-flex items-center gap-1">
                <Share size={12} aria-hidden="true" />
                {en
                  ? 'Tap Share → "Add to Home Screen" for full-screen Admin launch.'
                  : 'ចុច Share → "Add to Home Screen" ដើម្បីប្រើ SILK OS ពេញអេក្រង់។'}
              </span>
            ) : en ? (
              "Admin approvals and KHQR reconciliation stay online-only; background push activates in V8.2."
            ) : (
              "ការអនុម័ត និង KHQR តម្រូវឱ្យមានអ៊ីនធឺណិតផ្ទាល់។ Web Push នឹងដំណើរការក្នុង V8.2។"
            )}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pwa.updateReady ? (
            <ActionButton variant="primary" size="sm" onClick={pwa.applyUpdate}>
              <RefreshCw size={13} aria-hidden="true" />
              <span>{en ? "Reload update" : "ផ្ទុកកំណែថ្មី"}</span>
            </ActionButton>
          ) : (
            <ActionButton variant="ghost" size="sm" onClick={handleCheckUpdate} disabled={pwa.checkingUpdate}>
              <RefreshCw size={13} aria-hidden="true" />
              <span>{pwa.checkingUpdate ? (en ? "Checking..." : "កំពុងពិនិត្យ...") : en ? "Check updates" : "ពិនិត្យកំណែថ្មី"}</span>
            </ActionButton>
          )}
          {!pwa.isStandalone && pwa.installPromptReady && (
            <ActionButton variant="primary" size="sm" onClick={pwa.promptInstall} disabled={pwa.installing}>
              <Download size={13} aria-hidden="true" />
              <span>{en ? "Install SILK OS" : "ដំឡើង SILK OS"}</span>
            </ActionButton>
          )}
        </div>
      </div>

      {checkNote && (
        <p className="m-0 text-xs font-medium text-[var(--ka-accent)]" role="status">
          {checkNote}
        </p>
      )}
    </section>
  );
}
