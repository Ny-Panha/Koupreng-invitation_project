import { reportValue } from "../reportModel";
import { workspaceText } from "../reportWorkspace";

export default function ReportOverviewCards({ summary, lang }) {
  const text = (key) => workspaceText(key, lang);
  const en = lang === "en";
  const activity = [
    ["totalInvitations", "NUMBER"],
    ["totalUsers", "NUMBER"],
    ["activeSubscriptions", "NUMBER"],
    ["periodGrowth", "PERCENT"],
  ];

  return (
    <section className="kr-executive-summary" aria-label={text("fullScope")}>
      <article className="kr-cash-register">
        <h3>{en ? "Verified cash receipts" : "ចំណូលបានផ្ទៀងផ្ទាត់"}</h3>
        <dl>
          {[
            ["USD", en ? "US Dollar" : "ប្រាក់ដុល្លារ"],
            ["KHR", en ? "Khmer Riel" : "ប្រាក់រៀល"],
          ].map(([currency, label]) => (
            <div key={currency}>
              <dt><span>{currency}</span>{label}</dt>
              <dd>{reportValue(summary.confirmedReceiptsByCurrency?.[currency], { type: "MONEY" }, lang, { currency })}</dd>
            </div>
          ))}
        </dl>
      </article>
      <div className="kr-activity-register">
        <h3>{en ? "Platform activity" : "សកម្មភាពប្រព័ន្ធ"}</h3>
        <dl>
          {activity.map(([key, type]) => <div key={key}>
            <dt>{text(key)}</dt>
            <dd>{reportValue(summary[key], { type }, lang)}</dd>
          </div>)}
        </dl>
      </div>
    </section>
  );
}
