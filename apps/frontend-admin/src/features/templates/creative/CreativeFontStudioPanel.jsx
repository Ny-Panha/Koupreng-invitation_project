import { Check, Sparkles } from "lucide-react";

const FONT_SHOWCASE = [
  {
    contractKey: "khmer",
    name: "Moul & Battambang",
    family: "'Battambang', 'Noto Sans Khmer', sans-serif",
    script: "Khmer Ceremonial",
    license: "SIL OFL 1.1 (Self-Hosted)",
    sampleKm: "សិរីមង្គលសុភមង្គល · ក្បាច់រចនាអាពាហ៍ពិពាហ៍",
    sampleEn: "Paired with Kantumruy Pro / Cormorant Garamond",
    notes: "Use line-height ≥ 1.65 and 0 letter-spacing so stacked subscripts render cleanly.",
  },
  {
    contractKey: "serif",
    name: "Cormorant Garamond & Playfair Display",
    family: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
    script: "Latin Editorial",
    license: "SIL OFL 1.1 (Self-Hosted)",
    sampleKm: "សិរីសួរស្តីមង្គលការ · ភ្នំពេញ",
    sampleEn: "An Evening in the Garden Pavilion",
    notes: "High-contrast serif display for couple monograms and ceremonial headings.",
  },
  {
    contractKey: "sans",
    name: "Noto Sans Khmer & Kantumruy Pro",
    family: "'Noto Sans Khmer', 'Kantumruy Pro', system-ui, sans-serif",
    script: "Khmer + Latin UI",
    license: "SIL OFL 1.1 (Self-Hosted)",
    sampleKm: "សូមគោរពអញ្ជើញភ្ញៀវកិត្តិយសចូលរួមក្នុងពិធី",
    sampleEn: "Schedule, venue directions, and RSVP instructions",
    notes: "Crisp modern legibility for guest schedules, tabular dates, and mobile viewports.",
  },
  {
    contractKey: null,
    name: "Cinzel & Koulen Display",
    family: "'Cinzel', 'Koulen', Georgia, serif",
    script: "Monumental Headers",
    license: "SIL OFL 1.1 (Self-Hosted)",
    sampleKm: "សិរីមង្គល · មហាឧត្តម",
    sampleEn: "ROYAL KHMER PAVILION · MMXXVIII",
    notes: "Bundled locally in /fonts/atelier/ for admin & exhibition typography specimens.",
  },
];

export default function CreativeFontStudioPanel({ document, update, copy }) {
  const activeFont = document?.theme?.font || "serif";

  return (
    <div className="cs-property-fields">
      <p className="cs-muted">
        {copy(
          "Self-hosted OFL typography pairings tuned for Khmer vowel stack diacritics and editorial hierarchy.",
          "ពុម្ពអក្សរ OFL ដែលបង្ហោះក្នុងម៉ាស៊ីនផ្ទាល់ សម្រាប់អក្សរខ្មែរ និងចំណងជើងប្រណិត។"
        )}
      </p>

      <div className="space-y-2.5">
        {FONT_SHOWCASE.map((item) => {
          const isApplied = item.contractKey && activeFont === item.contractKey;
          return (
            <div
              key={item.name}
              className="rounded-md border p-2.5 space-y-1.5"
              style={{
                borderColor: isApplied ? "var(--cs-brass)" : "var(--cs-line)",
                background: isApplied ? "var(--cs-active)" : "var(--cs-raised)",
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <strong className="text-xs block">{item.name}</strong>
                  <span className="text-[11px]" style={{ color: "var(--cs-muted)" }}>
                    {item.script} · {item.license}
                  </span>
                </div>
                {item.contractKey && (
                  <button
                    type="button"
                    aria-pressed={isApplied}
                    onClick={() =>
                      update((current) => ({
                        ...current,
                        theme: { ...current.theme, font: item.contractKey },
                      }))
                    }
                    className={isApplied ? "cs-primary" : ""}
                    style={{ minHeight: 28, fontSize: "0.72rem", padding: "0.2rem 0.5rem" }}
                  >
                    {isApplied ? (
                      <>
                        <Check size={12} />
                        <span>{copy("Active", "កំពុងប្រើ")}</span>
                      </>
                    ) : (
                      <span>{copy("Apply role", "ប្រើពុម្ពនេះ")}</span>
                    )}
                  </button>
                )}
              </div>

              <div
                className="rounded border px-2.5 py-2 text-xs leading-relaxed"
                style={{
                  borderColor: "var(--cs-line)",
                  background: "var(--cs-panel)",
                  fontFamily: item.family,
                }}
              >
                <div style={{ lineHeight: 1.75 }}>{item.sampleKm}</div>
                <div className="mt-1 opacity-85">{item.sampleEn}</div>
              </div>

              <p className="text-[11px]" style={{ color: "var(--cs-muted)", lineHeight: 1.45 }}>
                {item.notes}
              </p>
            </div>
          );
        })}
      </div>

      <div
        className="rounded-md border p-2.5 text-[11px] flex items-start gap-2"
        style={{ borderColor: "var(--cs-line)", background: "var(--cs-raised)" }}
      >
        <Sparkles size={14} className="shrink-0 mt-0.5" style={{ color: "var(--cs-brass)" }} />
        <span>
          {copy(
            "Tip: Select Long Khmer Names in the canvas bar to stress-test multi-line Khmer subscript wrapping.",
            "គន្លឹះ៖ ជ្រើស 'Long Khmer Names' ក្នុងរបារផ្ទាំងដើម្បីសាកល្បងការចុះបន្ទាត់អក្សរខ្មែរ។"
          )}
        </span>
      </div>
    </div>
  );
}
