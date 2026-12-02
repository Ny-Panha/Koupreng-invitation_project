import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { AdminSkeleton } from "./AdminSkeleton";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";

export function Loading({ label, layout = "table" }) {
  return <AdminSkeleton label={layout === "dashboard" ? label : label} layout={layout} />;
}

export function ErrorState({ message, onRetry }) {
  const { lang } = useAdminLanguage();
  const isEn = lang === "en";
  return (
    <div className="state state-error" role="alert">
      <AlertTriangle size={22} aria-hidden="true" />
      <p className="font-semibold">
        {message || (isEn ? "Could not load records." : "មានបញ្ហាក្នុងការផ្ទុកទិន្នន័យ")}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-ghost btn-sm mt-1" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" />
          <span>{isEn ? "Retry" : "ព្យាយាមម្តងទៀត"}</span>
        </button>
      )}
    </div>
  );
}

export function Empty({ label }) {
  const { lang } = useAdminLanguage();
  const text = label || (lang === "en" ? "No records found" : "មិនមានទិន្នន័យ");
  return (
    <div className="state">
      <Inbox size={22} aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}
