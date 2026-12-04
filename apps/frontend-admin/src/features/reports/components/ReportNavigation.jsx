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
  const active = reportGroups.find((group) => group.codes.includes(code));
  const subItems = definitions.filter((item) => active?.codes.includes(item.code));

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

      <div className="kr-tabs-row">
        <div className="kr-tabs">
          {reportGroups.map((group, index) => {
            const Icon = icons[index];
            const first = definitions.find((item) => group.codes.includes(item.code));
            if (!first) return null;
            const isActive = active?.key === group.key;
            return (
              <button
                type="button"
                key={group.key}
                data-group={group.key}
                aria-pressed={isActive}
                className="kr-tab"
                onClick={() => {
                  if (!isActive) onChoose(first.code);
                }}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{workspaceText(group.key, lang)}</span>
              </button>
            );
          })}
        </div>

        {subItems.length > 0 && (
          <div className="kr-subtabs">
            {subItems.map((item) => (
              <button
                key={item.code}
                type="button"
                data-code={item.code}
                aria-current={code === item.code ? "page" : undefined}
                className="kr-subtab"
                onClick={() => onChoose(item.code)}
              >
                {reportLabel(item, lang)}
              </button>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
