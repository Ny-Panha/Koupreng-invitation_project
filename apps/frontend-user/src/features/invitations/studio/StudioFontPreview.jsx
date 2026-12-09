import { useState } from "react";
import { celestialFont } from "@/features/templates/layouts/KhmerCelestial/celestialTypography";
import "./StudioFontPreview.css";

const KHMER = [
  "Moul",
  "Moulpali",
  "Bayon",
  "Preahvihear",
  "Siemreap",
  "Kantumruy Pro",
  "Battambang",
  "Hanuman",
  "Koulen",
  "Metal",
  "Fasthand",
  "Noto Serif Khmer",
  "Noto Sans Khmer",
];

const LATIN = [
  "Cormorant Garamond",
  "Playfair Display",
  "Cinzel",
  "EB Garamond",
  "Libre Baskerville",
  "Crimson Text",
  "DM Sans",
  "Inter",
  "Source Sans 3",
  "Alex Brush",
  "Great Vibes",
];

const CURATED_PAIRINGS = [
  { id: "royal-angkor", khmer: "Moul", latin: "Cormorant Garamond", en: "Royal Angkor", km: "រាជវង្សអង្គរ" },
  { id: "modern-phnom-penh", khmer: "Kantumruy Pro", latin: "DM Sans", en: "Modern Silk", km: "សូត្រទំនើប" },
  { id: "ceremonial-seal", khmer: "Preahvihear", latin: "Cinzel", en: "Ceremonial Seal", km: "ត្រាមង្គល" },
  { id: "poetic-editorial", khmer: "Bayon", latin: "Playfair Display", en: "Poetic Editorial", km: "បទនិពន្ធប្រពៃណី" },
  { id: "heritage-classic", khmer: "Noto Serif Khmer", latin: "EB Garamond", en: "Heritage Classic", km: "អក្សរសាស្ត្រប្រពៃណី" },
];

export default function StudioFontPreview({ form, update, english }) {
  const [scale, setScale] = useState("heading");
  const [customSample, setCustomSample] = useState("");
  const activeKhmer = form.fontKhmer || "Moul";
  const activeLatin = form.fontLatin || "Cormorant Garamond";

  return (
    <div className="studio-font-preview">
      <div className="studio-font-selects">
        {[
          ["fontKhmer", KHMER, english ? "Khmer heading" : "អក្សរចំណងជើងខ្មែរ"],
          ["fontLatin", LATIN, english ? "Latin heading" : "អក្សរចំណងជើងឡាតាំង"],
        ].map(([key, fonts, label]) => (
          <label className="pe-label" key={key}>
            {label}
            <select
              className="pe-input"
              value={form[key] || ""}
              onChange={(event) => update(key, event.target.value)}
            >
              <option value="">{english ? "Template default" : "តាមគំរូដើម"}</option>
              {form[key] && !fonts.includes(form[key]) && (
                <option value={form[key]}>
                  {form[key]} · {english ? "Saved font" : "អក្សរដែលបានរក្សាទុក"}
                </option>
              )}
              {fonts.map((font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div
        className="studio-font-pairings"
        role="group"
        aria-label={english ? "Curated Khmer and Latin font pairings" : "គូអក្សរខ្មែរ និងឡាតាំងដែលបានជ្រើសរើស"}
      >
        {CURATED_PAIRINGS.map((pair) => {
          const isMatch = form.fontKhmer === pair.khmer && form.fontLatin === pair.latin;
          return (
            <button
              key={pair.id}
              type="button"
              className="studio-font-pairing-btn"
              aria-pressed={isMatch}
              onClick={() => {
                update("fontKhmer", pair.khmer);
                update("fontLatin", pair.latin);
              }}
            >
              <span>{english ? pair.en : pair.km}</span>
              <small style={{ opacity: 0.72 }}>
                ({pair.khmer} · {pair.latin})
              </small>
            </button>
          );
        })}
      </div>

      <figure
        className="studio-font-specimen-card"
        data-scale={scale}
        aria-label={english ? "Font preview" : "មើលអក្សរជាមុន"}
      >
        <div className="studio-font-specimen-toolbar">
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ui-theme-muted)" }}>
            {activeKhmer} × {activeLatin}
          </span>
          <div className="studio-font-scale-pills" role="group" aria-label={english ? "Specimen size" : "ទំហំគំរូអក្សរ"}>
            {[
              ["body", english ? "Body" : "តួអត្ថបទ"],
              ["heading", english ? "Heading" : "ចំណងជើង"],
              ["display", english ? "Hero" : "ធំពិសេស"],
            ].map(([key, text]) => (
              <button
                key={key}
                type="button"
                aria-pressed={scale === key}
                onClick={() => setScale(key)}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        <p lang="km" className="studio-font-kicker" style={{ fontFamily: celestialFont(activeKhmer) }}>
          សិរីសួស្តីអាពាហ៍ពិពាហ៍
        </p>
        <p lang="km" className="studio-font-couple" style={{ fontFamily: celestialFont(activeKhmer) }}>
          {customSample.trim() || `${form.groomName || "សុវណ្ណ វិសាល"} និង ${form.brideName || "សុភ័ក្រ ស្រីពេជ្រ"}`}
        </p>
        <p
          lang="en"
          className="studio-font-latin"
          style={{ fontFamily: `${JSON.stringify(activeLatin)}, Georgia, serif` }}
        >
          Together with our families · ១២ / 12 · ព្រះរាជពិធី
        </p>
        <label className="pe-label studio-font-sample-input">
          <span>{english ? "Custom glyph preview (unsaved)" : "សាកល្បងអក្សរខ្មែរ / ឡាតាំង"}</span>
          <input
            type="text"
            className="pe-input"
            value={customSample}
            maxLength={120}
            onChange={(event) => setCustomSample(event.target.value)}
            placeholder={english ? "Type Khmer subscript & Latin words…" : "វាយឈ្មោះ ឬឃ្លាសាកល្បង…"}
          />
        </label>
        <figcaption>
          {english
            ? "Your saved choice stays intact if a font is unavailable. A local Khmer font provides the fallback."
            : "ជម្រើសអក្សរដែលរក្សាទុកនៅដដែល ទោះមិនអាចផ្ទុកអក្សរបានក៏ដោយ។"}
        </figcaption>
      </figure>

      <details className="studio-font-gallery-details">
        <summary>
          <span>{english ? "Browse Khmer & Latin specimen cards" : "មើលកាតគំរូពុម្ពអក្សរខ្មែរ និងឡាតាំង"}</span>
          <span style={{ fontSize: 12, color: "var(--ui-theme-muted)" }}>
            {KHMER.length} {english ? "Khmer" : "ខ្មែរ"} · {LATIN.length} {english ? "Latin" : "ឡាតាំង"}
          </span>
        </summary>
        <div className="studio-font-gallery-grid">
          {KHMER.map((font) => (
            <button
              key={font}
              type="button"
              className="studio-font-swatch"
              aria-pressed={form.fontKhmer === font}
              onClick={() => update("fontKhmer", font)}
            >
              <strong lang="km" style={{ fontFamily: celestialFont(font) }}>
                សិរីមង្គល ១៦៨
              </strong>
              <small>{font}</small>
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
