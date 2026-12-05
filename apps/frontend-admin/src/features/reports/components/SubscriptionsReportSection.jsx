import ReportKpi from "./ReportKpi";
import { reportText } from "../reportModel";
import ReportLedger from "./ReportLedger";
export default function SubscriptionsReportSection({
  report,
  lang,
  children,
  ...props
}) {
  return (
    <div className="space-y-4">
      <section
        className="report-kpis"
        aria-label={reportText("activeSubscriptions", lang)}
      >
        <ReportKpi label={lang === "en" ? "Paid subscriptions" : "ការជាវដែលបានបង់ប្រាក់"}
          value={report.filteredSummary.paidSubscriptions} tone="cyan" />
        <ReportKpi label={lang === "en" ? "Complimentary grants" : "សិទ្ធិឥតគិតថ្លៃ"}
          value={report.filteredSummary.complimentaryGrants} tone="neutral" />
        {(report.filteredSummary.subscriptionTiers || []).map((tier) => (
          <ReportKpi
            key={tier.tier}
            label={tier.tier || reportText("unavailable", lang)}
            value={tier.activeSubscriptions}
            note={reportText("activeSubscriptions", lang)}
            tone="cyan"
          />
        ))}
      </section>
      {children}
      <ReportLedger report={report} lang={lang} {...props} />
    </div>
  );
}
