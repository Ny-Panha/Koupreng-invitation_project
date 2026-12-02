import { useState } from "react";
import { Check } from "lucide-react";
import { creativeFontGroups, fontSpecimen, specimenFamily } from "./creativeEditor";

export default function CreativeFontStudioPanel({ document, update, contract, copy }) {
  const groups = creativeFontGroups(contract, copy);
  const activeFont = document.theme.font || "serif";
  const [category, setCategory] = useState(() => groups.find(group => group.fonts.some(font => font.id === activeFont))?.group);
  const current = groups.find(group => group.group === category) || groups[0];
  return <div className="cs-property-fields">
    <label>{copy("Font category", "ប្រភេទពុម្ពអក្សរ")}<select value={current.group} onChange={event => setCategory(event.target.value)}>
      {groups.map(group => <option key={group.group} value={group.group}>{group.label}</option>)}
    </select></label>
    <div className="cs-font-list" aria-label={current.label}>
      {current.fonts.map(font => <button key={font.id} type="button" className="cs-font-card" aria-pressed={activeFont === font.id}
        onClick={() => update(value => ({ ...value, theme: { ...value.theme, font: font.id } }))}>
        <span className="cs-font-card-heading"><strong>{font.label}</strong>
          {activeFont === font.id && <Check size={15} aria-hidden="true" />}</span>
        <span className="cs-font-specimen" lang={font.group.startsWith("khmer") || font.id === "khmer" ? "km" : "en"}
          style={{ fontFamily: specimenFamily(font) }}>{fontSpecimen(font)}</span>
      </button>)}
    </div>
  </div>;
}
