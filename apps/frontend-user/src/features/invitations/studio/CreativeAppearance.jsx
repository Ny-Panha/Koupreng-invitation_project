import contract from "../../templates/creative/contract-v1.json";
import { creativeComponents } from "../../templates/creative/creativeDocument";

const fonts = { serif: ["Serif", "អក្សរជើង"], sans: ["Sans serif", "អក្សរគ្មានជើង"], khmer: ["Moul", "អក្សរមូល"] };
const catalog = Object.fromEntries(contract.fontCatalog.map(font => [font.id, font]));

export default function CreativeAppearance({ document, value = {}, onChange, english }) {
  const copy = (en, km) => english ? en : km;
  const host = document.host || {};
  const set = (key, choice) => {
    const next = { ...value };
    if (choice === undefined) delete next[key];
    else next[key] = choice;
    onChange(next);
  };
  const nodes = creativeComponents(document.components).filter(node => node.hostCanHide);
  return <section className="pe-section-card studio-appearance" aria-label={copy("Advanced Mode", "របៀបកម្រិតខ្ពស់")}>
    <h4 className="pe-section-heading">{copy("Appearance", "រូបរាង")}</h4>
    {host.accent && <label className="pe-label">{copy("Accent color", "ពណ៌លម្អ")}<input type="color"
      value={value.accent || document.theme.accent || "#705822"} onChange={event => set("accent", event.target.value)} /></label>}
    {host.font && <label className="pe-label">{copy("Font", "ពុម្ពអក្សរ")}<select className="pe-input" value={value.font || ""}
      onChange={event => set("font", event.target.value || undefined)}>
      <option value="">{copy("Template default", "តាមគំរូដើម")}</option>
      {contract.fonts.map(font => <option key={font} value={font}>{catalog[font]?.label || copy(...fonts[font])}</option>)}
    </select></label>}
    {host.motion && <label className="pe-label"><input type="checkbox" checked={value.motion !== false}
      onChange={event => set("motion", event.target.checked)} /> {copy("Play template animations", "ចាក់ចលនាគំរូ")}</label>}
    {host.visibility && nodes.map(node => <label className="pe-label" key={node.id}><input type="checkbox"
      checked={!value.hidden?.includes(node.id)} onChange={event => set("hidden", event.target.checked
        ? (value.hidden || []).filter(id => id !== node.id) : [...(value.hidden || []), node.id])} />
      {" "}{node.props.text || node.props.textKm || contract.types.find(type => type.id === node.type)?.label[english ? "en" : "km"]}
    </label>)}
  </section>;
}
