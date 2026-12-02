import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { STARTERS, starterDocument } from "./creativeEditor";
import { studioApi } from "./creativeApi";
import { USER_APP_URL } from "../../../shared/config/runtime";

const EVENTS = { WEDDING: ["Wedding", "មង្គលការ"], ENGAGEMENT: ["Engagement", "ភ្ជាប់ពាក្យ"], BIRTHDAY: ["Birthday", "ខួបកំណើត"],
  ANNIVERSARY: ["Anniversary", "ខួបអនុស្សាវរីយ៍"], CORPORATE: ["Corporate", "កម្មវិធីក្រុមហ៊ុន"], OTHER: ["Other", "ផ្សេងៗ"] };
const CATEGORIES = { MODERN: ["Modern", "ទំនើប"], TRADITIONAL: ["Traditional", "ប្រពៃណី"], MINIMALIST: ["Minimal", "សាមញ្ញ"], FLORAL: ["Floral", "ផ្កា"], LUXURY: ["Luxury", "ប្រណីត"], OTHER: ["Other", "ផ្សេងៗ"] };

export default function CreativeCreation({ contract, copy, assets }) {
  const navigate = useNavigate();
  const [starter, setStarter] = useState(STARTERS[0]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [premium, setPremium] = useState(false);
  const [deliver, setDeliver] = useState({ event: "WEDDING", currency: "USD", price: "", language: "all", category: "MODERN", thumbnail: "", description: "" });
  const [status, setStatus] = useState({ busy: false, error: "" });
  const set = (key, value) => setDeliver(previous => ({ ...previous, [key]: value }));
  const onSubmit = async event => {
    event.preventDefault();
    if (status.busy) return;
    const document = starterDocument(contract, starter.id);
    if (!premium) delete document.host;
    setStatus({ busy: true, error: "" });
    try {
      const draft = await studioApi.create({ name, code, category: deliver.category, description: deliver.description, premium,
        thumbnailUrl: deliver.thumbnail || undefined, price: premium ? Number(deliver.price) : 0, currency: deliver.currency,
        supportedEventTypes: [deliver.event], supportedLanguages: deliver.language === "all" ? ["EN", "KH", "BOTH"] : [deliver.language],
        document });
      navigate(`/templates/${draft.template.id}`, { replace: true });
    } catch (error) {
      setStatus({ busy: false, error: copy(error.message || "Could not create the draft.", "មិនអាចបង្កើតសេចក្តីព្រាង។ ពិនិត្យព័ត៌មាន រួចសាកម្តងទៀត។") });
    }
  };
  return <main className="creative-creation cs-workspace">
    <Link className="cs-back" to="/templates"><ArrowLeft size={17} /> {copy("Templates", "គំរូសំបុត្រ")}</Link>
    <h1>{copy("New invitation template", "គំរូសំបុត្រថ្មី")}</h1>
    <form onSubmit={onSubmit} className="cs-creation-body">
      <section className="cs-starter-section">
        <h2>{copy("Start with a composition", "ចាប់ផ្តើមពីប្លង់គំរូ")}</h2>
        <div className="cs-starters">{STARTERS.map(item => <button type="button" key={item.id} aria-pressed={starter.id === item.id}
          onClick={() => {
            setStarter(item); setPremium(Boolean(item.premium)); set("event", item.event);
            set("thumbnail", item.image || "");
          }}>
          <span className="cs-starter-paper" aria-hidden="true">
            {item.image ? <img src={`${USER_APP_URL}${item.image}`} alt="" /> : <Plus size={23} />}
          </span><strong>{copy(...item.names)}</strong>
        </button>)}</div>
      </section>
      <section className="cs-create-fields"><h2>{copy("Catalog details", "ព័ត៌មានក្នុងបញ្ជីគំរូ")}</h2>
        <label>{copy("Template name", "ឈ្មោះគំរូ")}<input autoComplete="off" required maxLength={255} value={name} onChange={event => setName(event.target.value)} /></label>
        <label>{copy("Public code", "លេខកូដសាធារណៈ")}<div className="cs-input-prefix"><span>creative-</span><input required autoComplete="off"
          pattern="[a-z][a-z0-9]*(?:-[a-z0-9]+)*" maxLength={92} value={code} onChange={event => setCode(event.target.value)} placeholder="garden-evening" /></div></label>
        <div className="cs-field-pair"><label>{copy("Event type", "ប្រភេទកម្មវិធី")}<select value={deliver.event} onChange={event => set("event", event.target.value)}>
          {Object.entries(EVENTS).map(([key, label]) => <option key={key} value={key}>{copy(...label)}</option>)}</select></label>
          <label>{copy("Languages", "ភាសា")}<select value={deliver.language} onChange={event => set("language", event.target.value)}><option value="all">{copy("Khmer and English", "ខ្មែរ និងអង់គ្លេស")}</option>
            <option value="KH">{copy("Khmer", "ខ្មែរ")}</option><option value="EN">English</option></select></label></div>
        <div className="cs-field-pair"><label>{copy("Category", "ប្រភេទគំរូ")}<select value={deliver.category} onChange={event => set("category", event.target.value)}>
          {Object.entries(CATEGORIES).map(([key, label]) => <option key={key} value={key}>{copy(...label)}</option>)}</select></label>
          <label>{copy("Access", "សិទ្ធិប្រើប្រាស់")}<select value={premium ? "premium" : "free"} onChange={event => setPremium(event.target.value === "premium")}>
            <option value="free">{copy("Free", "ឥតគិតថ្លៃ")}</option><option value="premium">{copy("Premium", "ប្រណីត")}</option></select></label></div>
        {premium && <div className="cs-field-pair"><label>{copy("Catalog price", "តម្លៃក្នុងបញ្ជី")}<input required type="number" min={deliver.currency === "KHR" ? 1 : .01}
          step={deliver.currency === "KHR" ? 1 : .01} max="99999999" value={deliver.price} onChange={event => set("price", event.target.value)} /></label>
          <label>{copy("Currency", "រូបិយប័ណ្ណ")}<select value={deliver.currency} onChange={event => set("currency", event.target.value)}><option>USD</option><option>KHR</option></select></label></div>}
        <label>{copy("Thumbnail", "រូបតំណាង")}<select value={deliver.thumbnail} onChange={event => set("thumbnail", event.target.value)}>
          <option value="">{copy("Default cover", "គម្របដើម")}</option>{assets.filter(asset => asset.kind === "image").map(asset =>
            <option key={asset.id} value={asset.url}>{asset.name}</option>)}</select></label>
        <label>{copy("Description", "ការពិពណ៌នា")}<textarea maxLength={1400} value={deliver.description} onChange={event => set("description", event.target.value)} rows={2} /></label>
        {status.error && <p role="alert" className="cs-error">{status.error}</p>}
        <button type="submit" className="cs-primary" disabled={status.busy}>{status.busy ? copy("Creating…", "កំពុងបង្កើត…") : copy("Create draft", "បង្កើតសេចក្តីព្រាង")} <ArrowRight size={16} /></button>
      </section>
    </form>
  </main>;
}
