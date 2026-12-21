import { useState } from "react";
import { Download, RefreshCw, Share, Smartphone, Wifi, WifiOff } from "lucide-react";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import { usePwaController } from "./pwaRuntime";
import { adminPwaController } from "./adminPwaController";
import { ActionButton } from "../ui";
import { api } from "../api/adminHttpClient";
import PushPreferences from "./PushPreferences";

export default function AdminDeviceReadinessCard() {
  const { lang } = useAdminLanguage();
  const en = lang === "en";
  const pwa = usePwaController(adminPwaController);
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
  };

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

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs m-0">
        <div className="rounded-[var(--ka-radius-md)] border border-[var(--ka-border-subtle)] bg-[var(--ka-surface-2)] px-3 py-2 flex sm:block items-center justify-between gap-2">
          <dt className="text-[var(--ka-text-muted)] font-medium">{en ? "Display mode" : "របៀបបង្ហាញ"}</dt>
          <dd className="m-0 sm:mt-0.5 font-semibold text-[var(--ka-text)]">
            {pwa.isStandalone ? (en ? "Running as an app" : "កំពុងប្រើជាកម្មវិធី") : en ? "Browser tab" : "ផ្ទាំងកម្មវិធីរុករក"}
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
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {!pwa.isStandalone && !pwa.installedThisSession && pwa.iosEligible && (
          <p className="m-0 text-xs text-[var(--ka-text-muted)] inline-flex items-center gap-1.5">
            <Share size={12} aria-hidden="true" />
            {en ? 'In Safari, tap Share, then Add to Home Screen.' : 'នៅក្នុង Safari ចុច Share រួចជ្រើស Add to Home Screen។'}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pwa.updateReady ? (
            <ActionButton variant="primary" size="sm" onClick={pwa.applyUpdate}>
              <RefreshCw size={13} aria-hidden="true" />
              <span>{en ? "Reload update" : "ផ្ទុកកំណែថ្មី"}</span>
            </ActionButton>
          ) : (
            <ActionButton variant="ghost" size="sm" onClick={handleCheckUpdate} disabled={!pwa.isOnline || pwa.checkingUpdate}>
              <RefreshCw size={13} aria-hidden="true" />
              <span>{pwa.checkingUpdate ? (en ? "Checking..." : "កំពុងពិនិត្យ...") : en ? "Check updates" : "ពិនិត្យកំណែថ្មី"}</span>
            </ActionButton>
          )}
          {!pwa.isStandalone && !pwa.installedThisSession && pwa.installPromptReady && (
            <ActionButton variant="primary" size="sm" onClick={pwa.promptInstall} disabled={!pwa.isOnline || pwa.installing}>
              <Download size={13} aria-hidden="true" />
              <span>{en ? "Install SILK OS" : "ដំឡើង SILK OS"}</span>
            </ActionButton>
          )}
        </div>
      </div>

      {pwa.installFailed && <p className="m-0 text-xs font-medium text-[var(--ka-text-muted)]" role="status">{en
        ? 'The install prompt closed unexpectedly. Try opening SILK OS again from your browser.'
        : 'ផ្ទាំងដំឡើងបានបិទដោយមិនរំពឹងទុក។ សូមសាកបើក SILK OS ម្ដងទៀតពីកម្មវិធីរុករក។'}</p>}

      <PushPreferences audience="admin" lang={lang} api={api} pwa={pwa} />

      {checkNote && (
        <p className="m-0 text-xs font-medium text-[var(--ka-accent)]" role="status">
          {checkNote}
        </p>
      )}
    </section>
  );
}
