import { useState } from "react";
import { BarChart3, Table2 } from "lucide-react";

export default function EventBreakdownPanel({ platformReport, lang = "km" }) {
  const en = lang === "en";
  const [view, setView] = useState("chart");
  const categories = Array.isArray(platformReport?.summary?.eventCategoryBreakdown)
    ? platformReport.summary.eventCategoryBreakdown
    : [];
  const tiers = Array.isArray(platformReport?.summary?.subscriptionTiers)
    ? platformReport.summary.subscriptionTiers
    : [];

  if (!categories.length && !tiers.length) return null;

  const maxTotal = Math.max(1, ...categories.map((c) => Number(c.total || 0)));

  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-breakdown-title">
      <div className="dashboard-panel-header">
        <div>
          <h2 id="dashboard-breakdown-title">
            {en ? "Event categories & active plans" : "ប្រភេទកម្មវិធី និងកញ្ចប់សកម្ម"}
          </h2>
          <p>
            {en
              ? "Publication conversion by event type and active subscription distribution."
              : "អត្រាផ្សាយតាមប្រភេទកម្មវិធី និងចំនួនកញ្ចប់សេវាសកម្ម។"}
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--ui-theme-border)] bg-[var(--ui-theme-subtle)] p-0.5">
          <button
            type="button"
            onClick={() => setView("chart")}
            aria-pressed={view === "chart"}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              view === "chart"
                ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] shadow-xs"
                : "text-[var(--ui-theme-muted)]"
            }`}
          >
            <BarChart3 size={13} aria-hidden="true" />
            <span>{en ? "Visual" : "ក្រាហ្វ"}</span>
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            aria-pressed={view === "table"}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              view === "table"
                ? "bg-[var(--ui-theme-surface)] text-[var(--ui-theme-ink)] shadow-xs"
                : "text-[var(--ui-theme-muted)]"
            }`}
          >
            <Table2 size={13} aria-hidden="true" />
            <span>{en ? "Table" : "តារាង"}</span>
          </button>
        </div>
      </div>

      {view === "chart" ? (
        <div className="space-y-3">
          {categories.map((cat) => {
            const total = Number(cat.total || 0);
            const published = Number(cat.published || 0);
            const widthPct = Math.round((total / maxTotal) * 100);
            const pubPct = total > 0 ? Math.round((published / total) * 100) : 0;
            return (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--ui-theme-ink)]">{cat.category}</span>
                  <span className="tabular-nums text-[var(--ui-theme-muted)]">
                    {published}/{total} {en ? "published" : "បានផ្សាយ"} ({pubPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--ui-theme-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--ui-theme-action)]"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="dashboard-payments">
            <thead>
              <tr>
                <th scope="col">{en ? "Category" : "ប្រភេទ"}</th>
                <th scope="col" className="dashboard-amount">{en ? "Total" : "សរុប"}</th>
                <th scope="col" className="dashboard-amount">{en ? "Published" : "បានផ្សាយ"}</th>
                <th scope="col" className="dashboard-amount">{en ? "Draft" : "ព្រាង"}</th>
                <th scope="col" className="dashboard-amount">{en ? "Rate" : "អត្រា"}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.category}>
                  <th scope="row">{cat.category}</th>
                  <td className="dashboard-amount">{cat.total}</td>
                  <td className="dashboard-amount">{cat.published}</td>
                  <td className="dashboard-amount">{cat.draft}</td>
                  <td className="dashboard-amount">{cat.publishRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tiers.length > 0 && (
        <div className="mt-5 pt-4 border-t border-[var(--ui-theme-border)] flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--ui-theme-muted)] mr-1">
            {en ? "Active plans:" : "កញ្ចប់សកម្ម៖"}
          </span>
          {tiers.map((tier) => (
            <span
              key={tier.tier}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ui-theme-border)] bg-[var(--ui-theme-raised)] px-2.5 py-0.5 text-xs font-semibold tabular-nums"
            >
              <span>{tier.tier}</span>
              <span className="text-[var(--ui-theme-gold)]">{tier.activeSubscriptions}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
