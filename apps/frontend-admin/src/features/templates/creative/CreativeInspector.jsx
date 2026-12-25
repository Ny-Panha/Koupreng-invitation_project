import { useState } from "react";
import { ChevronDown, ChevronRight, MousePointer2, X } from "lucide-react";
import { changedField, creativeFontGroups, creativeMediaUrl as mediaUrl, fontSpecimen, optionLabel, specimenFamily } from "./creativeEditor";

export function Property({ name, rule, value, change, copy, options = {} }) {
  const label = optionLabel(name, copy);
  const choice = Array.isArray(rule) && typeof rule[0] === "string" ? rule : options[rule];
  if (rule === "font") {
    const font = options.fontGroups.flatMap(group => group.fonts).find(font => font.id === value);
    return <div className="cs-property-fields cs-font-field"><label>{label}<select value={value ?? ""} onChange={event => change(event.target.value || undefined)}>
      <option value="">{copy("Default", "តាមលំនាំដើម")}</option>
      {options.fontGroups.map(group => <optgroup label={group.label} key={group.group}>
        {group.fonts.map(font => <option key={font.id} value={font.id}>{font.label}</option>)}
      </optgroup>)}
    </select></label>{font && <p className="cs-font-specimen" style={{ fontFamily: specimenFamily(font) }}
      lang={font.group.startsWith("khmer") || font.id === "khmer" ? "km" : "en"}>{fontSpecimen(font)}</p>}</div>;
  }
  if (rule === "boolean") return <label className="cs-check"><input type="checkbox" checked={value === true}
    onChange={event => change(event.target.checked)} />{label}</label>;
  if (choice) return rule === "audio" ? <div className="cs-property-fields">
    <label>{label}<select value={value ?? ""} onChange={event => change(event.target.value || undefined)}>
      <option value="">{copy("Default", "តាមលំនាំដើម")}</option>
      {choice.map(item => typeof item === "string" ? <option key={item} value={item}>{optionLabel(item, copy)}</option>
        : <option key={item.id} value={item.url}>{item.name}</option>)}
    </select></label>
    {value && <audio controls preload="none" src={mediaUrl(value)} aria-label={label} style={{ width: "100%", height: "34px" }} />}
  </div> : <label>{label}<select value={value ?? ""} onChange={event => change(event.target.value || undefined)}>
    <option value="">{copy("Default", "តាមលំនាំដើម")}</option>
    {choice.map(item => typeof item === "string" ? <option key={item} value={item}>{optionLabel(item, copy)}</option>
      : <option key={item.id} value={item.url}>{item.name}</option>)}</select></label>;
  if (rule === "color") return <div className="cs-color-field"><label>{label}<div className="cs-color-control"><input type="color" value={value || "#73634f"}
    onChange={event => change(event.target.value)} /><code className="cs-color-hex">{(value || "#73634f").toUpperCase()}</code></div></label>{value && <button type="button" onClick={() => change(undefined)}>{copy("Reset", "កំណត់ឡើងវិញ")}</button>}</div>;
  if (rule === "longText") return <label>{label}<textarea rows={3} maxLength={2400} value={value || ""}
    onChange={event => change(event.target.value || undefined)} /></label>;
  if (Array.isArray(rule)) return <label>{label}<input type="number" min={rule[0]} max={rule[1]} step={rule[0] % 1 || rule[1] <= 2 ? .05 : 1}
    value={value ?? ""} onChange={event => {
      const input = event.target;
      if (!input.value) change(undefined);
      else if (input.validity.valid) change(input.valueAsNumber);
    }} /></label>;
  return <label>{label}<input value={value || ""} maxLength={240} onChange={event => change(event.target.value || undefined)} /></label>;
}

export default function CreativeInspector({ selected, definition, contract, assets, patch, copy, premium, parent, select, clearSelection }) {
  const [tab, setTab] = useState("content");
  const [viewport, setViewport] = useState("");
  const tabs = [["content", "Content", "ខ្លឹមសារ"], ["binding", "Binding", "ទិន្នន័យ"], ["layout", "Layout", "ប្លង់"],
    ["style", "Appearance", "រូបរាង"], ["motion", "Motion", "ចលនា"], ["host", "Host", "ម្ចាស់កម្មវិធី"]];
  const options = { image: assets.filter(asset => asset.kind === "image" && (asset.demoOnly !== true || tab === "content")),
    video: assets.filter(asset => asset.kind === "video"),
    audio: assets.filter(asset => asset.kind === "audio"), binding: contract.bindings, fontGroups: creativeFontGroups(contract, copy) };
  if (!selected) return <div className="cs-inspector-empty"><MousePointer2 size={22} aria-hidden="true" />
    <strong>{copy("Select a component", "ជ្រើសធាតុមួយ")}</strong>
    <p>{copy("Choose an item on the canvas or in Layers to see its settings.", "ជ្រើសធាតុនៅលើផ្ទាំង ឬក្នុងស្រទាប់ ដើម្បីមើលការកំណត់។")}</p></div>;
  const node = selected.node;
  const isLockedClosing = node.type === "CLOSING";
  const getStyle = viewport ? node.responsive?.[viewport] || {} : node.style || {};
  const setNested = (group, key, value) => patch(node.id, current => ({ ...current, [group]: changedField(current[group], key, value) }));
  const setStyle = (key, value) => viewport
    ? patch(node.id, current => ({ ...current, responsive: { ...current.responsive, [viewport]: changedField(current.responsive?.[viewport], key, value) } }))
    : setNested("style", key, value);
  const groups = tab === "layout" ? [
    ["Size and spacing", "ទំហំ និងគម្លាត", ["width", "padding", ...(definition.children ? ["columns", "gap"] : [])]],
    ["Alignment and visibility", "តម្រឹម និងការបង្ហាញ", isLockedClosing ? ["align"] : ["align", "hidden"]],
  ] : [
    ["Typography", "អក្សរ", ["font", "fontSize", "weight", "color", "leading", "tracking"]],
    ["Background", "ផ្ទៃខាងក្រោយ", ["background", "gradient", "texture", ...(contract.styles.repeatTexture ? ["repeatTexture"] : [])]],
    ["Borders and effects", "ស៊ុម និងបែបផែន", ["border", "radius", "shadow", "opacity"]],
  ];
  const fields = Object.entries(definition.fields).filter(([key]) => tab === "binding" ? key === "binding" || key === "coverPhoto" : key !== "binding" && key !== "coverPhoto");
  const motion = node.motion;
  return <div className="cs-inspector">
    <div className="cs-inspector-title"><div><span>{copy("Selected component", "ធាតុដែលបានជ្រើស")}</span>
      <div className="cs-inspector-path">{parent && <><button type="button" onClick={() => select(parent.id)}>{copy("Group", "ក្រុម")}</button><ChevronRight size={13} aria-hidden="true" /></>}
        <strong>{copy(definition.label.en, definition.label.km)}</strong></div></div>
      <button type="button" onClick={clearSelection} aria-label={copy("Deselect component", "ដកការជ្រើសធាតុ")}><X size={16} aria-hidden="true" /></button></div>
    <div className="cs-tab-row" aria-label={copy("Inspector views", "ផ្ទាំងលក្ខណៈ")} role="group">
      {tabs.map(([id, en, km]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{copy(en, km)}</button>)}
    </div>
    {["content", "binding"].includes(tab) && <div className="cs-property-fields">
      {!fields.length && <p className="cs-muted">{tab === "binding" ? copy("This component reads invitation data automatically.", "ធាតុនេះទាញទិន្នន័យសំបុត្រដោយស្វ័យប្រវត្តិ។") : copy("This component has no content settings.", "ធាតុនេះគ្មានការកំណត់ខ្លឹមសារ។")}</p>}
      {fields.map(([name, rule]) => <Property key={name} name={name} rule={rule} value={node.props[name]}
        change={value => setNested("props", name, value)} options={options} copy={copy} />)}
    </div>}
    {["layout", "style"].includes(tab) && <div className="cs-property-fields">
      <label>{copy("Apply to", "អនុវត្តចំពោះ")}<select value={viewport} onChange={event => setViewport(event.target.value)}>
        <option value="">{copy("All sizes", "គ្រប់ទំហំ")}</option>
        {contract.responsive.map(size => <option key={size} value={size}>{optionLabel(size, copy)}</option>)}</select></label>
      {groups.map(([en, km, fields], index) => <details className="cs-style-group" key={en} open={index === 0}>
        <summary>{copy(en, km)}<ChevronDown size={15} aria-hidden="true" /></summary>
        <div className="cs-property-fields">{fields.map(name => <Property key={name} name={name} rule={contract.styles[name]} value={getStyle[name]} change={value => setStyle(name, value)} options={options} copy={copy} />)}</div>
      </details>)}
      <button type="button" className="cs-link" onClick={() => patch(node.id, current => viewport
        ? ({ ...current, responsive: changedField(current.responsive, viewport, undefined) }) : { ...current, style: {} })}>{copy("Reset styles for this size", "កំណត់រូបរាងឡើងវិញ")}</button>
    </div>}
    {tab === "motion" && <div className="cs-property-fields">
      <label>{copy("Preset", "លំនាំចលនា")}<select value={motion?.preset || ""} onChange={event => {
        const preset = event.target.value;
        patch(node.id, current => preset ? ({ ...current, motion: { ...current.motion, preset } }) : changedField(current, "motion", undefined));
      }}><option value="">{copy("None", "គ្មាន")}</option>{contract.motions.map(key => <option key={key} value={key}>{optionLabel(key, copy)}</option>)}</select></label>
      {motion && <>
        <label>{copy("Trigger", "ពេលចាប់ផ្តើម")}<select value={motion.trigger || "enter"} onChange={event => setNested("motion", "trigger", event.target.value)}>
          {["enter", "open", "scroll"].map(key => <option key={key} value={key}>{optionLabel(key, copy)}</option>)}</select></label>
        <label>{copy("Duration (ms)", "រយៈពេល (ms)")}<input type="number" min={100} max={3000} step={50} value={motion.duration ?? 600}
          onChange={event => event.target.validity.valid && event.target.value && setNested("motion", "duration", event.target.valueAsNumber)} /></label>
        <label>{copy("Delay (ms)", "ការពន្យារ (ms)")}<input type="number" min={0} max={8000} step={50} value={motion.delay ?? 0}
          onChange={event => event.target.validity.valid && event.target.value && setNested("motion", "delay", event.target.valueAsNumber)} /></label>
        <label>{copy("Timing curve", "ខ្សែកោងល្បឿន")}<select value={motion.easing || "ease-out"} onChange={event => setNested("motion", "easing", event.target.value)}>
          <option value="ease-out">{copy("Slow at end", "យឺតនៅចុង")}</option><option value="ease-in-out">{copy("Slow at edges", "យឺតនៅដើម និងចុង")}</option>
          <option value="linear">{copy("Linear", "ល្បឿនថេរ")}</option><option value="ease">{copy("Ease", "ទន់ភ្លន់")}</option></select></label>
      </>}
    </div>}
    {tab === "host" && (isLockedClosing
      ? <p className="cs-muted">{copy("Final Closing Section — Required. Hosts can customize text and social links but cannot hide or remove it.", "ផ្នែកបញ្ចប់ចាំបាច់ — ម្ចាស់កម្មវិធីអាចកែសារ និងតំណសង្គម ប៉ុន្តែមិនអាចលាក់ ឬលុបបានទេ។")}</p>
      : (premium ? <label className="cs-check"><input type="checkbox" checked={node.hostCanHide === true}
      onChange={event => patch(node.id, current => ({ ...current, hostCanHide: event.target.checked }))} />
      {copy("Allow hosts to hide this component", "អនុញ្ញាតឱ្យម្ចាស់កម្មវិធីលាក់ធាតុនេះ")}</label>
      : <p className="cs-muted">{copy("Hosts using a Free template use Simple Mode.", "ម្ចាស់កម្មវិធីប្រើគំរូឥតគិតថ្លៃក្នុងរបៀបសាមញ្ញ។")}</p>))}
  </div>;
}

export function CreativeTheme({ document, change, contract, copy }) {
  return <div className="cs-property-fields">
    <div className="cs-theme-swatches" aria-hidden="true">{["background", "color", "accent"].map(key =>
      <span key={key} style={{ background: document.theme[key] }} />)}</div>
    {["background", "color", "accent", "font"].map(key => <Property key={key} name={key} rule={key === "font" ? "font" : "color"}
      value={document.theme[key]} copy={copy} options={{ fontGroups: creativeFontGroups(contract, copy) }}
      change={value => change(current => ({ ...current, theme: changedField(current.theme, key, value) }))} />)}
  </div>;
}
