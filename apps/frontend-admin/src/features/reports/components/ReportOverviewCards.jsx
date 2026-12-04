import { reportValue } from "../reportModel";
import { workspaceText } from "../reportWorkspace";
import ReportKpi from "./ReportKpi";

export default function ReportOverviewCards({ summary, lang }) {
  const text = (key) => workspaceText(key, lang);
  const en = lang === "en";
  const growth = summary.periodGrowth;
  const growthTone =
    growth == null ? "neutral" : Number(growth) >= 0 ? "emerald" : "rose";

  return (
    <section className="kr-bento" aria-label={text("fullScope")}>
      {/* Hero Treasury Card: Dual Currency (USD & KHR strictly separated) */}
      <article className="kr-treasury-card">
        <header className="kr-treasury-head">
          <div>
            <span className="kr-treasury-tag">
              {en ? "Verified Collections" : "ចំណូលបានផ្ទៀងផ្ទាត់"}
            </span>
            <h4>
              {en ? "Platform Revenue Summary" : "សង្ខេបចំណូលជាក់ស្តែង"}
            </h4>
          </div>
          <span className="kr-treasury-pill">USD · KHR</span>
        </header>

        <div className="kr-treasury-split">
          {["USD", "KHR"].map((currency) => (
            <div key={currency} className="kr-currency-col">
              <span className="kr-currency-label">
                {currency === "USD"
                  ? en ? "US Dollar" : "ប្រាក់ដុល្លារ (USD)"
                  : en ? "Khmer Riel" : "ប្រាក់រៀល (KHR)"}
              </span>
              <strong className="kr-currency-value">
                {reportValue(
                  summary.confirmedReceiptsByCurrency?.[currency],
                  { type: "MONEY" },
                  lang,
                  { currency },
                )}
              </strong>
              <small className="kr-currency-note">
                {en ? "Matched cash only" : "គិតតែប្រតិបត្តិការត្រូវគ្នា"}
              </small>
            </div>
          ))}
        </div>
      </article>

      {/* Right Operational 2x2 KPI Mosaic */}
      <div className="kr-mosaic">
        <ReportKpi
          label={text("totalInvitations")}
          value={reportValue(summary.totalInvitations, { type: "NUMBER" }, lang)}
          note={en ? "Created in period" : "ក្នុងរយៈពេលជ្រើសរើស"}
        />
        <ReportKpi
          label={text("totalUsers")}
          value={reportValue(summary.totalUsers, { type: "NUMBER" }, lang)}
          note={en ? "Current accounts" : "គណនីបច្ចុប្បន្ន"}
        />
        <ReportKpi
          label={text("activeSubscriptions")}
          value={reportValue(summary.activeSubscriptions, { type: "NUMBER" }, lang)}
          note={en ? "Active plans" : "កញ្ចប់កំពុងដំណើរការ"}
        />
        <ReportKpi
          label={text("periodGrowth")}
          value={reportValue(growth, { type: "PERCENT" }, lang)}
          tone={growthTone}
          note={
            growth == null
              ? text("noActivity")
              : en ? "Vs. preceding period" : "ធៀបនឹងរយៈពេលមុន"
          }
        />
      </div>
    </section>
  );
}
