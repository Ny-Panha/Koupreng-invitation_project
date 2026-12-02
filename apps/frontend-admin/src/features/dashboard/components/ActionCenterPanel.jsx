import { Link } from "react-router-dom";
import { AlertTriangle, ArrowUpRight, CheckCircle2, CreditCard, Info, ShieldAlert } from "lucide-react";
import { StatusBadge } from "../../../shared/ui/AdminUI";

const SEVERITY_META = {
  HIGH: { icon: ShieldAlert, tone: "red", labelEn: "High", labelKm: "ខ្ពស់" },
  WARNING: { icon: AlertTriangle, tone: "amber", labelEn: "Attention", labelKm: "ត្រូវពិនិត្យ" },
  INFO: { icon: Info, tone: "info", labelEn: "Queue", labelKm: "រង់ចាំ" },
  OK: { icon: CheckCircle2, tone: "green", labelEn: "Clear", labelKm: "ធម្មតា" },
};

function mapAlertAction(title = "") {
  const lower = String(title).toLowerCase();
  if (lower.includes("payment")) return "/payments?status=REVIEW";
  if (lower.includes("notification") || lower.includes("telegram")) return "/notifications";
  if (lower.includes("invitation") || lower.includes("event")) return "/invitations";
  return "/system-logs";
}

export default function ActionCenterPanel({ alertsReport, recentPayments = [], lang = "km", loading = false }) {
  const en = lang === "en";
  const rawRows = Array.isArray(alertsReport?.rows) ? alertsReport.rows : [];
  const pendingReviews = (recentPayments || []).filter((p) =>
    ["REVIEW_REQUIRED", "PAID_PENDING_REVIEW", "DETECTED", "MATCHED_UNVERIFIED"].includes(String(p.status || "").toUpperCase())
  );

  // Deduplicate by title/category; never fabricate alerts when backend data is unavailable
  const queueItems = [];
  const seen = new Set();

  for (const row of rawRows) {
    const key = String(row.title || "alert").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const severity = String(row.severity || "INFO").toUpperCase();
    if (severity === "OK" && pendingReviews.length === 0 && rawRows.length === 1) continue;
    queueItems.push({
      id: key,
      severity,
      title: row.title,
      count: row.count ?? 0,
      description: row.description,
      to: mapAlertAction(row.title),
    });
  }

  if (pendingReviews.length > 0 && !seen.has("payments waiting for review")) {
    queueItems.unshift({
      id: "recent-pending-review",
      severity: "WARNING",
      title: en ? "Recent orders awaiting bank verification" : "ការបញ្ជាទិញថ្មីៗរង់ចាំការផ្ទៀងផ្ទាត់ធនាគារ",
      count: pendingReviews.length,
      description: en
        ? "Detected or review-flagged orders must be verified against authoritative bank records."
        : "ការបញ្ជាទិញដែលបានរកឃើញត្រូវផ្ទៀងផ្ទាត់ជាមួយកំណត់ត្រាធនាគារជាមុន។",
      to: "/payments?status=REVIEW",
    });
  }

  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-action-center-title">
      <div className="dashboard-panel-header">
        <div>
          <h2 id="dashboard-action-center-title">
            {en ? "Action Center" : "មជ្ឈមណ្ឌលសកម្មភាព"}
          </h2>
          <p>
            {en
              ? "Server-verified operational queues requiring review or retry."
              : "ជួររង់ចាំការត្រួតពិនិត្យ និងដោះស្រាយដែលផ្អែកលើទិន្នន័យម៉ាស៊ីនមេ។"}
          </p>
        </div>
        <span className="dashboard-period tabular-nums">
          {loading && !alertsReport
            ? en ? "Checking…" : "កំពុងពិនិត្យ…"
            : `${queueItems.length} ${en ? "active" : "សកម្ម"}`}
        </span>
      </div>

      {!alertsReport && loading ? (
        <p className="dashboard-empty" role="status">
          {en ? "Checking operational queues…" : "កំពុងពិនិត្យជួរប្រតិបត្តិការ…"}
        </p>
      ) : !alertsReport ? (
        <p className="dashboard-empty" role="status">
          {en ? "Action queue unavailable. Refresh to retry." : "មិនអាចទាញយកជួរសកម្មភាពបានទេ។"}
        </p>
      ) : queueItems.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] p-4 text-sm text-[var(--ui-theme-muted)]">
          <CheckCircle2 size={18} className="text-[var(--ui-theme-success)] shrink-0" aria-hidden="true" />
          <span>
            {en
              ? "All operational queues are clear. No failed deliveries or pending payment reviews detected."
              : "ជួរប្រតិបត្តិការទាំងអស់មានសភាពធម្មតា។ គ្មានការបរាជ័យ ឬការរង់ចាំពិនិត្យទេ។"}
          </span>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {queueItems.map((item) => {
            const meta = SEVERITY_META[item.severity] || SEVERITY_META.INFO;
            const Icon = meta.icon;
            return (
              <li
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] px-4 py-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Icon size={17} className="mt-0.5 shrink-0 text-[var(--ui-theme-gold)]" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm font-semibold text-[var(--ui-theme-ink)]">
                        {item.title}
                      </strong>
                      <StatusBadge
                        status={item.severity}
                        tone={meta.tone}
                        label={`${en ? meta.labelEn : meta.labelKm} · ${item.count}`}
                      />
                    </div>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-[var(--ui-theme-muted)]">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
                <Link
                  to={item.to}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ui-theme-link)] hover:underline shrink-0"
                >
                  <CreditCard size={13} aria-hidden="true" className="hidden" />
                  <span>{en ? "Inspect queue" : "ពិនិត្យ"}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
