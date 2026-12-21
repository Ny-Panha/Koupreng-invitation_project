import {
  LayoutDashboard,
  WalletCards,
  CalendarDays,
  Users,
  ChartNoAxesCombined,
  Settings2,
} from "lucide-react";
import { reportLabel } from "../reportModel";
import { reportGroups, workspaceText } from "../reportWorkspace";

const icons = [
  LayoutDashboard,
  WalletCards,
  CalendarDays,
  Users,
  ChartNoAxesCombined,
  Settings2,
];

export default function ReportNavigation({
  definitions,
  code,
  onChoose,
  lang,
}) {
  return (
    <nav className="kr-nav" aria-label={workspaceText("title", lang)}>
      <label className="kr-mobile-select">
        <span>{workspaceText("chooseReport", lang)}</span>
        <select value={code} onChange={(event) => onChoose(event.target.value)}>
          {!definitions.some((item) => item.code === code) && (
            <option value={code}>{workspaceText("chooseReport", lang)}</option>
          )}
          {reportGroups.map((group) => (
            <optgroup key={group.key} label={workspaceText(group.key, lang)}>
              {definitions
                .filter((item) => group.codes.includes(item.code))
                .map((item) => (
                  <option key={item.code} value={item.code}>
                    {reportLabel(item, lang)}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>

      <div className="report-mobile-families">
        {reportGroups.map(group => {
          const first = definitions.find(item => group.codes.includes(item.code));
          return first && <button type="button" className="btn btn-ghost btn-sm" key={group.key}
            aria-pressed={group.codes.includes(code)} onClick={() => onChoose(first.code)}>{workspaceText(group.key, lang)}</button>;
        })}
      </div>
      <div className="kr-tabs-row">
        <div className="kr-tabs">
          {reportGroups.map((group, index) => {
            const Icon = icons[index];
            const items = definitions.filter((item) => group.codes.includes(item.code));
            if (!items.length) return null;
            return (
              <section key={group.key} className="kr-report-group">
                <h2><Icon size={15} aria-hidden="true" />{workspaceText(group.key, lang)}</h2>
                {items.map((item) => (
                  <button type="button" key={item.code} data-code={item.code}
                    aria-current={code === item.code ? "page" : undefined}
                    className="kr-subtab" onClick={() => onChoose(item.code)}>
                    {reportLabel(item, lang)}
                  </button>
                ))}
              </section>
            );
          })}
        </div>

      </div>
    </nav>
  );
}
