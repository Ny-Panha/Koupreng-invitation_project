import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Layers, Moon, Plus, Search, Sparkles, Sun } from "lucide-react";
import { STARTERS, starterDocument } from "./creativeEditor";
import { studioApi } from "./creativeApi";
import { USER_APP_URL } from "../../../shared/config/runtime";

const EVENTS = {
  WEDDING: ["Wedding", "មង្គលការ"],
  ENGAGEMENT: ["Engagement", "ភ្ជាប់ពាក្យ"],
  BIRTHDAY: ["Birthday", "ខួបកំណើត"],
  ANNIVERSARY: ["Anniversary", "ខួបអនុស្សាវរីយ៍"],
  CORPORATE: ["Corporate", "កម្មវិធីក្រុមហ៊ុន"],
  OTHER: ["Other", "ផ្សេងៗ"],
};

const CATEGORIES = {
  MODERN: ["Modern", "ទំនើប"],
  TRADITIONAL: ["Traditional", "ប្រពៃណី"],
  MINIMALIST: ["Minimal", "សាមញ្ញ"],
  FLORAL: ["Floral", "ផ្កា"],
  LUXURY: ["Luxury", "ប្រណីត"],
  OTHER: ["Other", "ផ្សេងៗ"],
};

const DIRECTIONS = {
  "": ["Modern", "ផ្ទាំងទំនេរសម្រាប់រចនាពីដំបូង", "Build your own composition from a clean page.", "MODERN", ["#F7F3E9", "#1B4338", "#9A7438"], ["Clean canvas", "ផ្ទាំងទំនេរ"]],
  essential: ["Essential", "ប្លង់បែបសាមញ្ញជាមួយក្រដាសពណ៌ភ្លុក", "Ivory stationery with a simple event layout.", "MINIMALIST", ["#F7F3E9", "#253127", "#705822"], ["Editorial stationery", "ប្លង់ក្រដាសប្រពៃណី"]],
  royal: ["Botanical", "សួនពណ៌បៃតង និងក្បាច់មាសខ្មែរ", "Olive botanicals, Khmer type and a ceremonial opening.", "FLORAL", ["#263324", "#FAEFD5", "#DFC47D"], ["Envelope ceremony", "ស្រោមសំបុត្រពិធី"]],
  "botanical-heritage": ["Botanical", "ទេសភាពបឹងឈូក ស៊ុមឆ្លាក់ និងផ្ទាំងអក្សរកាត់", "A lotus wetland, carved arch and cinematic monogram.", "FLORAL", ["#FBF6EB", "#722F37", "#B89352"], ["Botanical ceremony (4.3s)", "ពិធីបឹងឈូក (4.3វិនាទី)"]],
  birthday: ["Celebration", "ពណ៌កក់ក្តៅ និងប្លង់សម្រាប់ពិធីខួបកំណើត", "Warm colors and a story-led birthday layout.", "MODERN", ["#F4E3CD", "#382635", "#80385D"], ["Story layout", "ប្លង់សាច់រឿង"]],
  editorial: ["Editorial", "សូត្រពណ៌ក្រហម និងប្លង់បែបទស្សនាវដ្ដី", "Garnet silk and expressive editorial type.", "LUXURY", ["#F7EDE4", "#391F2B", "#794959"], ["Silk envelope", "ស្រោមសំបុត្រសូត្រ"]],
};

const DEFAULT_COVER = "/creative-assets/essential-cover.webp";
const BLANK_PAPER = "/creative-assets/ivory-paper.webp";
const defaultIdentity = { event: "WEDDING", currency: "USD", price: "", language: "all", category: "MODERN", thumbnail: "", description: "" };

function resolveStarters(contract) {
  const configured = Array.isArray(contract?.starters)
    ? contract.starters.filter((item) => item && item.available !== false)
    : null;
  if (configured && configured.length > 0) {
    return configured.map((item) => ({
      id: item.id ?? "",
      names: Array.isArray(item.names) ? item.names : [item.name || "Starter", item.nameKm || item.name || "ប្លង់"],
      event: item.event || "WEDDING",
      category: item.category || DIRECTIONS[item.id ?? ""]?.[3] || "MODERN",
      direction: item.direction || DIRECTIONS[item.id ?? ""]?.[0] || "Modern",
      description: item.description || DIRECTIONS[item.id ?? ""]?.[2] || "",
      descriptionKm: item.descriptionKm || DIRECTIONS[item.id ?? ""]?.[1] || "",
      image: item.image || "",
      premium: Boolean(item.premium),
      featured: Boolean(item.featured),
    }));
  }
  return STARTERS.map((item) => {
    const fallback = DIRECTIONS[item.id] || DIRECTIONS[""];
    return {
      ...item,
      category: fallback[3],
      direction: fallback[0],
      description: fallback[2],
      descriptionKm: fallback[1],
    };
  });
}

function StarterArtwork({ image, className, priority }) {
  return (
    <span className={className} aria-hidden="true" data-blank={!image || undefined}>
      <img src={`${USER_APP_URL}${image || BLANK_PAPER}`} alt="" loading={priority ? "eager" : "lazy"} />
      {!image && <Plus size={24} />}
    </span>
  );
}

function ChoiceGallery({ startersList, starter, choose, copy }) {
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState("");

  const availableCategories = useMemo(
    () => [...new Set(startersList.map((item) => item.category || DIRECTIONS[item.id]?.[3] || "MODERN"))],
    [startersList]
  );

  const starters = startersList.filter((item) => {
    const category = item.category || DIRECTIONS[item.id]?.[3] || "MODERN";
    const searchHaystack = [
      ...item.names,
      ...(EVENTS[item.event] || []),
      ...(CATEGORIES[category] || []),
      item.direction || "",
      item.description || "",
      item.descriptionKm || "",
    ]
      .join(" ")
      .toLowerCase();
    return (!direction || category === direction) && searchHaystack.includes(query.toLowerCase().trim());
  });

  return (
    <>
      <div className="cs-creation-filters">
        <label className="cs-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label={copy("Search starters", "ស្វែងរកប្លង់គំរូ")}
            placeholder={copy("Search starters", "ស្វែងរកប្លង់គំរូ")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="cs-create-filter">
          <span>{copy("Art direction", "រចនាប័ទ្ម")}</span>
          <select value={direction} onChange={(event) => setDirection(event.target.value)}>
            <option value="">{copy("All directions", "រចនាប័ទ្មទាំងអស់")}</option>
            {availableCategories.map((key) => (
              <option key={key} value={key}>
                {copy(...(CATEGORIES[key] || [key, key]))}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="cs-starters">
        {starters.map((item) => {
          const category = item.category || DIRECTIONS[item.id]?.[3] || "MODERN";
          const km = item.descriptionKm || DIRECTIONS[item.id]?.[1] || "";
          const en = item.description || DIRECTIONS[item.id]?.[2] || "";
          const selected = starter.id === item.id;
          return (
            <button
              type="button"
              key={item.id || "blank"}
              data-starter={item.id}
              aria-pressed={selected}
              onClick={() => choose(item)}
            >
              <span className="cs-starter-visual">
                <StarterArtwork className="cs-starter-paper" image={item.image} priority={item.id === "botanical-heritage"} />
                <span className="cs-starter-tier" data-premium={item.premium || undefined}>
                  {item.premium ? copy("Premium", "ប្រណីត") : copy("Free", "ឥតគិតថ្លៃ")}
                </span>
                {selected && (
                  <span className="cs-starter-check">
                    <Check size={16} aria-hidden="true" />
                  </span>
                )}
              </span>
              <span className="cs-starter-copy">
                <small>
                  {item.id ? copy(...(EVENTS[item.event] || [item.event, item.event])) : copy("Any event", "គ្រប់កម្មវិធី")}
                  <span aria-hidden="true"> · </span>
                  {copy(...(CATEGORIES[category] || [category, category]))}
                </small>
                <strong>{copy(...item.names)}</strong>
                <span>{copy(en, km)}</span>
              </span>
            </button>
          );
        })}
      </div>
      {!starters.length && (
        <div className="cs-creation-empty" role="status">
          <p>{copy("No starters match your filters.", "គ្មានប្លង់គំរូត្រូវនឹងការស្វែងរក។")}</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDirection("");
            }}
          >
            {copy("Clear filters", "សម្អាតតម្រង")}
          </button>
        </div>
      )}
    </>
  );
}

export default function CreativeCreation({ contract, copy, assets }) {
  const navigate = useNavigate();
  const heading = useRef(null);
  const pending = useRef(false);
  const changedCode = useRef(false);
  const startersList = useMemo(() => resolveStarters(contract), [contract]);
  const [step, setStep] = useState(0);
  const [starter, setStarter] = useState(() => startersList.find(item => item.id === "") || startersList[0]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [premium, setPremium] = useState(() => Boolean(starter?.premium));
  const [identity, setIdentity] = useState(defaultIdentity);
  const [status, setStatus] = useState({ busy: false, error: "" });
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("koupreng.creative.theme");
    return saved
      ? saved === "dark"
      : window.document.documentElement.classList.contains("dark") ||
          window.document.documentElement.dataset.colorMode === "dark";
  });

  const toggleTheme = () => {
    localStorage.setItem("koupreng.creative.theme", dark ? "light" : "dark");
    setDark(!dark);
  };

  const set = (key, value) => setIdentity((previous) => ({ ...previous, [key]: value }));
  const move = (next) => {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  };

  const choose = (item) => {
    if (item.id === starter.id) return;
    setStarter(item);
    setPremium(Boolean(item.premium));
    const category = item.category || DIRECTIONS[item.id]?.[3] || "MODERN";
    setIdentity((current) => ({ ...current, event: item.event, thumbnail: item.image || "", category }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    const document = starterDocument(contract, starter.id);
    if (!premium) delete document.host;
    setStatus({ busy: true, error: "" });
    try {
      const draft = await studioApi.create({
        name: name.trim(),
        code,
        category: identity.category,
        description: identity.description.trim(),
        premium,
        thumbnailUrl: identity.thumbnail || undefined,
        price: premium ? Number(identity.price) : 0,
        currency: identity.currency,
        supportedEventTypes: [identity.event],
        supportedLanguages: identity.language === "all" ? ["EN", "KH", "BOTH"] : [identity.language],
        document,
      });
      navigate(`/templates/${draft.template.id}`, { replace: true });
    } catch (error) {
      pending.current = false;
      setStatus({
        busy: false,
        error: copy(error.message || "Could not create the draft.", "មិនអាចបង្កើតសេចក្តីព្រាង។ ពិនិត្យព័ត៌មាន រួចសាកម្តងទៀត។"),
      });
    }
  };

  const updateName = (event) => {
    const title = event.target.value;
    setName(title);
    event.target.setCustomValidity(title.length && !title.trim() ? copy("Enter a template name.", "បញ្ចូលឈ្មោះគំរូ។") : "");
    if (!changedCode.current) {
      setCode(
        title
          .toLowerCase()
          .normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^[^a-z]+|-$/g, "")
          .slice(0, 91)
          .replace(/-$/g, "")
      );
    }
  };

  const details = step === 1;
  const cover = details ? identity.thumbnail || DEFAULT_COVER : starter.image;
  const publicCode = code.startsWith("creative-") ? code : `creative-${code}`;
  const directionMeta = DIRECTIONS[starter.id] || DIRECTIONS[""];
  const paletteSwatches = directionMeta[4] || ["#F7F3E9", "#1B4338", "#9A7438"];
  const ceremonyPair = Array.isArray(directionMeta[5]) ? directionMeta[5] : [directionMeta[5] || "Creative composition", "រចនាសំបុត្រ"];
  const ceremonyLabel = copy(...ceremonyPair);

  return (
    <main className="creative-creation cs-workspace" data-dark={dark}>
      <header className="cs-creation-top">
        <div className="cs-creation-nav-left">
          <Link className="cs-back" to="/templates">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{copy("Templates", "គំរូសំបុត្រ")}</span>
          </Link>
          <span className="cs-atelier-mark">
            <Sparkles size={13} aria-hidden="true" />
            <span>Atelier 02</span>
          </span>
        </div>

        <div className="cs-creation-nav-right">
          <ol className="cs-creation-steps" aria-label={copy("Creation steps", "ជំហានបង្កើត")}>
            <li aria-current={!step ? "step" : undefined}>
              <span>{step ? <Check size={13} aria-hidden="true" /> : 1}</span>
              {copy("Starting point", "ប្លង់ដំបូង")}
            </li>
            <li aria-current={step ? "step" : undefined}>
              <span>2</span>
              {copy("Template details", "ព័ត៌មានគំរូ")}
            </li>
          </ol>
          <button
            type="button"
            className="cs-theme-pill"
            aria-label={copy("Toggle workspace theme", "ប្ដូរពណ៌ផ្ទៃការងារ")}
            aria-pressed={dark}
            onClick={toggleTheme}
          >
            {dark ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <div className="cs-creation-title">
        <div className="cs-creation-title-inner">
          <div>
            <p className="cs-creation-eyebrow">
              {copy("Koupreng Creative Studio · Silk & Ink", "ស្ទូឌីយោរចនាគំរូសំបុត្រ · សូត្រ និងទឹកខ្មៅ")}
            </p>
            <h1 ref={heading} tabIndex={-1}>
              {step ? copy("Name your template", "ដាក់ឈ្មោះគំរូ") : copy("New invitation template", "គំរូសំបុត្រថ្មី")}
            </h1>
            <p className="cs-creation-lead">
              {step
                ? copy(
                    "Set catalog identity, access tier, and compatible event metadata before entering the canvas.",
                    "កំណត់អត្តសញ្ញាណគំរូ សិទ្ធិប្រើប្រាស់ និងប្រភេទកម្មវិធី មុនពេលចូលផ្ទាំងរចនា។"
                  )
                : copy(
                    "Choose a curated Cambodian editorial starting point or compose from a clean page.",
                    "ជ្រើសរើសប្លង់ចាប់ផ្ដើមដែលបានរៀបចំយ៉ាងផ្ចិតផ្ចង់ ឬចាប់ផ្ដើមពីផ្ទាំងទទេ។"
                  )}
            </p>
          </div>
          {!step && (
            <div className="cs-creation-count-pill">
              <Layers size={14} aria-hidden="true" />
              <span>{copy(`${startersList.length} curated starters`, `ប្លង់គំរូ ${startersList.length}`)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="cs-creation-body" data-step={step}>
        <section className="cs-starter-section" hidden={step !== 0} aria-label={copy("Starters", "ប្លង់គំរូ")}>
          <ChoiceGallery startersList={startersList} starter={starter} choose={choose} copy={copy} />
        </section>

        {step !== 0 && (
          <form
            id="creative-draft-form"
            onSubmit={onSubmit}
            className="cs-create-fields"
            aria-label={copy("Catalog details", "ព័ត៌មានក្នុងបញ្ជីគំរូ")}
          >
            <fieldset disabled={status.busy}>
              <legend>{copy("Identity", "អត្តសញ្ញាណ")}</legend>
              <label>
                {copy("Template name", "ឈ្មោះគំរូ")}
                <input autoComplete="off" required pattern={".*\\S.*"} maxLength={255} value={name} onChange={updateName} />
              </label>
              <label>
                {copy("Public code", "លេខកូដសាធារណៈ")}
                <input
                  required
                  autoComplete="off"
                  pattern="[a-z][a-z0-9]*(?:-[a-z0-9]+)*"
                  aria-describedby="cs-code-help"
                  maxLength={91}
                  value={code}
                  onChange={(event) => {
                    changedCode.current = true;
                    setCode(event.target.value);
                  }}
                  placeholder="garden-evening"
                />
              </label>
              <small id="cs-code-help" className="cs-muted">
                {copy(
                  "Start with an English letter. Use lowercase letters, digits and single hyphens.",
                  "ចាប់ផ្ដើមដោយអក្សរអង់គ្លេស។ ប្រើអក្សរតូច លេខ និងសញ្ញាដក។"
                )}
              </small>
              <div className="cs-field-pair">
                <label>
                  {copy("Event type", "ប្រភេទកម្មវិធី")}
                  <select value={identity.event} onChange={(event) => set("event", event.target.value)}>
                    {Object.entries(EVENTS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {copy(...label)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {copy("Languages", "ភាសា")}
                  <select value={identity.language} onChange={(event) => set("language", event.target.value)}>
                    <option value="all">{copy("Khmer and English", "ខ្មែរ និងអង់គ្លេស")}</option>
                    <option value="KH">{copy("Khmer", "ខ្មែរ")}</option>
                    <option value="EN">English</option>
                  </select>
                </label>
              </div>
            </fieldset>

            <fieldset disabled={status.busy}>
              <legend>{copy("Catalog", "បញ្ជីគំរូ")}</legend>
              <div className="cs-field-pair">
                <label>
                  {copy("Category", "ប្រភេទគំរូ")}
                  <select value={identity.category} onChange={(event) => set("category", event.target.value)}>
                    {Object.entries(CATEGORIES).map(([key, label]) => (
                      <option key={key} value={key}>
                        {copy(...label)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {copy("Access", "សិទ្ធិប្រើប្រាស់")}
                  <select value={premium ? "premium" : "free"} onChange={(event) => setPremium(event.target.value === "premium")}>
                    <option value="free">{copy("Free", "ឥតគិតថ្លៃ")}</option>
                    <option value="premium">{copy("Premium", "ប្រណីត")}</option>
                  </select>
                </label>
              </div>
              {premium && (
                <div className="cs-field-pair">
                  <label>
                    {copy("Catalog price", "តម្លៃក្នុងបញ្ជី")}
                    <input
                      required
                      type="number"
                      min={identity.currency === "KHR" ? 1 : 0.01}
                      step={identity.currency === "KHR" ? 1 : 0.01}
                      max={identity.currency === "KHR" ? "99999999" : "99999999.99"}
                      value={identity.price}
                      onChange={(event) => set("price", event.target.value)}
                    />
                  </label>
                  <label>
                    {copy("Currency", "រូបិយប័ណ្ណ")}
                    <select value={identity.currency} onChange={(event) => set("currency", event.target.value)}>
                      <option>USD</option>
                      <option>KHR</option>
                    </select>
                  </label>
                </div>
              )}
              <label>
                {copy("Thumbnail", "រូបតំណាង")}
                <select value={identity.thumbnail} onChange={(event) => set("thumbnail", event.target.value)}>
                  <option value="">{copy("Default cover", "គម្របដើម")}</option>
                  {assets
                    .filter((asset) => asset.kind === "image")
                    .map((asset) => (
                      <option key={asset.id} value={asset.url}>
                        {asset.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                {copy("Description", "ការពិពណ៌នា")}
                <textarea maxLength={1400} value={identity.description} onChange={(event) => set("description", event.target.value)} rows={3} />
              </label>
            </fieldset>
          </form>
        )}

        <aside className="cs-creation-summary" aria-label={copy("Selected design", "ប្លង់ដែលបានជ្រើស")}>
          <StarterArtwork className="cs-summary-paper" image={cover} priority />
          <div className="cs-summary-text">
            <p className="cs-summary-status">
              <Check size={14} aria-hidden="true" />
              {copy("Selected starter", "ប្លង់ដែលបានជ្រើស")}
            </p>
            <h2>{step && name.trim() ? name.trim() : copy(...starter.names)}</h2>
            {details && name.trim() && <p className="cs-summary-base">{copy(...starter.names)}</p>}
            <p className="cs-summary-meta">
              {starter.id || step ? copy(...(EVENTS[identity.event] || [identity.event, identity.event])) : copy("Any event", "គ្រប់កម្មវិធី")}
              <span aria-hidden="true"> · </span>
              {premium ? copy("Premium", "ប្រណីត") : copy("Free", "ឥតគិតថ្លៃ")}
              {details && premium && identity.price && ` · ${identity.price} ${identity.currency}`}
            </p>

            <div className="cs-summary-specimen">
              <div className="cs-summary-swatches" aria-hidden="true">
                {paletteSwatches.map((hex) => (
                  <span key={hex} style={{ background: hex }} title={hex} />
                ))}
              </div>
              <small>{ceremonyLabel}</small>
            </div>

            {details && code && <p className="cs-slug-preview">/templates/{publicCode}</p>}
            {status.error && (
              <p role="alert" className="cs-error">
                {status.error}
              </p>
            )}
            {step ? (
              <div className="cs-create-actions">
                <button type="button" onClick={() => move(0)} disabled={status.busy}>
                  {copy("Back to starters", "ត្រឡប់ទៅប្លង់គំរូ")}
                </button>
                <button type="submit" form="creative-draft-form" className="cs-primary" disabled={status.busy}>
                  {status.busy ? copy("Creating…", "កំពុងបង្កើត…") : copy("Create draft", "បង្កើតសេចក្តីព្រាង")}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button type="button" className="cs-primary cs-creation-next" onClick={() => move(1)}>
                <span>{copy("Continue", "បន្ត")}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
