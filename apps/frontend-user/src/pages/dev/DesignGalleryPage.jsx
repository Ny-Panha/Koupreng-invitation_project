import { useState } from "react";
import { USER_ICON_MAP } from "@/shared/icons/iconConstants";
import { AppIcon } from "@/shared/icons/iconRegistry";
import {
  CeremonialDivider,
  KbachCornerOrnament,
  KouprengCrestMark,
} from "@/shared/ui/KouprengOrnaments";
import { EmptyState, ErrorState, LoadingButton, Modal, SearchInput } from "@/shared/ui";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { useAppearanceStore } from "@/stores/useAppearanceStore";
import "./DesignGalleryPage.css";

const DIRECTION_SPECS = [
  {
    id: "ivory-silk",
    badge: "SELECTED DIRECTION A",
    name: "Ivory Editorial Silk",
    tagline: "Warm ivory paper (#f7f5f0), hairline jade (#1c3a32) & burnished Khmer gold (#8c6628).",
    reasons: [
      "Neutral linen surfaces keep 100% focus on each wedding template's own color story.",
      "Micro-elevation hairline cards reduce mobile 390px visual fatigue across deep event hubs.",
      "Paired 5-slot docked bottom bar mirrors native iOS/Android PWAs with single-tap thumb reach.",
    ],
  },
  {
    id: "pavilion-contrast",
    badge: "ALTERNATIVE DIRECTION B",
    name: "Khmer Pavilion High-Contrast",
    tagline: "Stark architectural ivory (#ffffff), deep ink (#1a1d24), sharp 6px geometry & crimson accent (#9f1239).",
    reasons: [
      "Strong architectural presence, but heavy crimson primary chrome competes with rose/botanical invitations.",
      "High-contrast thick borders increase visual weight inside dense guest and ledger tables on 390px viewports.",
    ],
  },
];

export default function DesignGalleryPage() {
  const { lang, setLang } = useLanguageStore();
  const { mode: colorMode, setMode: setColorMode } = useAppearanceStore();
  const en = lang === "en";

  const [selectedDirection, setSelectedDirection] = useState("ivory-silk");
  const [searchTerm, setSearchTerm] = useState("សុខា");
  const [activeTab, setActiveTab] = useState("guests");
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const iconEntries = Object.entries(USER_ICON_MAP);

  return (
    <div className="kp-gallery" data-selected-direction={selectedDirection}>
      <header className="kp-gallery__header">
        <div className="kp-gallery__title-wrap">
          <span className="kp-gallery__eyebrow">KOUPRENG V8.6 · USER PWA REVIEW GALLERY (DEV-ONLY)</span>
          <h1>
            {en
              ? "Pocket Atelier: Direction Comparison & State Sheet"
              : "វិចិត្រសាលប្រៀបធៀបការរចនា V8.6 · User PWA"}
          </h1>
          <p>
            {en
              ? "Local dev-only component & state proof comparing Direction A (Ivory Editorial Silk) vs Direction B (Khmer Pavilion High-Contrast)."
              : "ទំព័រផ្ទៀងផ្ទាត់សម្រាប់អ្នកអភិវឌ្ឍន៍ បង្ហាញជម្រើសរចនា A និង B និងស្ថានភាពគ្រប់បែបយ៉ាងនៃ User PWA។"}
          </p>
        </div>

        <div className="kp-gallery__controls">
          <button
            type="button"
            className="kp-gallery__ctrl-btn"
            onClick={() => setLang(en ? "km" : "en")}
          >
            <AppIcon name="language" size="sm" />
            <span>{en ? "Switch to ខ្មែរ" : "Switch to EN"}</span>
          </button>
          <button
            type="button"
            className="kp-gallery__ctrl-btn"
            onClick={() => setColorMode(colorMode === "dark" ? "light" : "dark")}
          >
            <AppIcon name={colorMode === "dark" ? "sun" : "moon"} size="sm" />
            <span>{colorMode === "dark" ? "Light Mode" : "Dark Mode"}</span>
          </button>
        </div>
      </header>

      <section className="kp-gallery__section" aria-labelledby="gallery-directions-heading">
        <div className="kp-gallery__section-head">
          <h2 id="gallery-directions-heading">
            1. Architectural Direction Exploration (A vs B)
          </h2>
          <span>Gate 1.1 · Both directions rendered with real Khmer + English copy</span>
        </div>

        <div className="kp-gallery__directions">
          {DIRECTION_SPECS.map((dir) => {
            const isSelected = dir.id === "ivory-silk";
            return (
              <article
                key={dir.id}
                className={`kp-dir-card kp-dir-card--${dir.id}${selectedDirection === dir.id ? " is-previewing" : ""}`}
              >
                <div className="kp-dir-card__top">
                  <div>
                    <span className={`kp-dir-badge${isSelected ? " is-winner" : ""}`}>
                      {dir.badge}
                    </span>
                    <h3>{dir.name}</h3>
                    <p>{dir.tagline}</p>
                  </div>
                  <button
                    type="button"
                    className="kp-dir-preview-btn"
                    aria-pressed={selectedDirection === dir.id}
                    onClick={() => setSelectedDirection(dir.id)}
                  >
                    {selectedDirection === dir.id ? "Previewing" : "Compare"}
                  </button>
                </div>

                {/* Simulated live shell chrome specimen */}
                <div className={`kp-dir-specimen kp-dir-specimen--${dir.id}`}>
                  <div className="kp-specimen-topbar">
                    <div className="kp-specimen-brand">
                      <KouprengCrestMark size={22} />
                      <strong>គូព្រេង · Koupreng</strong>
                    </div>
                    <div className="kp-specimen-utils">
                      <span>ខ្មែរ</span>
                      <AppIcon name="bell" size={15} />
                      <span className="kp-specimen-avatar">A</span>
                    </div>
                  </div>

                  <div className="kp-specimen-event-card">
                    <KbachCornerOrnament corner="top-right" size={28} className="kp-specimen-kbach" />
                    <span className="kp-specimen-status">
                      <AppIcon name="check" size={13} /> Published · 14 Days Left
                    </span>
                    <h4>សិរីមង្គល តារា &amp; សុខា · Dara &amp; Sokha</h4>
                    <div className="kp-specimen-kpis">
                      <div>
                        <small>Guests</small>
                        <strong>248</strong>
                      </div>
                      <div>
                        <small>RSVP Confirmed</small>
                        <strong>192</strong>
                      </div>
                      <div>
                        <small>Checked-in</small>
                        <strong>84%</strong>
                      </div>
                    </div>
                    <div className="kp-specimen-actions">
                      <span className="kp-specimen-btn is-primary">
                        <AppIcon name="studio" size={14} /> Open Studio
                      </span>
                      <span className="kp-specimen-btn is-secondary">
                        <AppIcon name="qr" size={14} /> QR Pass
                      </span>
                    </div>
                  </div>

                  <div className="kp-specimen-dock" role="presentation">
                    {[
                      { icon: "home", label: "Events", active: false },
                      { icon: "analytics", label: "Overview", active: true },
                      { icon: "studio", label: "Studio", active: false },
                      { icon: "guests", label: "Guests", active: false },
                      { icon: "checkin", label: "Check-in", active: false },
                    ].map((item) => (
                      <div key={item.icon} className={`kp-specimen-dock-item${item.active ? " is-active" : ""}`}>
                        <AppIcon name={item.icon} size={15} />
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <ul className="kp-dir-reasons">
                  {dir.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      <section className="kp-gallery__section" aria-labelledby="gallery-states-heading">
        <div className="kp-gallery__section-head">
          <h2 id="gallery-states-heading">2. Complete Interaction &amp; Overlay State Matrix</h2>
          <span>Default · Hover · Focus · Pressed · Selected · Disabled · Loading · Empty · Error · Bottom Sheet</span>
        </div>

        <div className="kp-gallery__matrix">
          <div className="kp-matrix-card">
            <h3>Buttons &amp; Interactive Feedback</h3>
            <div className="kp-matrix-row">
              <LoadingButton variant="primary" onClick={() => setLoadingDemo((v) => !v)} isLoading={loadingDemo}>
                <AppIcon name="create" size="sm" /> Save &amp; Publish
              </LoadingButton>
              <LoadingButton variant="secondary" onClick={() => setSheetOpen(true)}>
                <AppIcon name="filter" size="sm" /> Open Mobile Sheet
              </LoadingButton>
              <LoadingButton variant="primary" disabled>
                <AppIcon name="lock" size="sm" /> Disabled
              </LoadingButton>
              <LoadingButton variant="danger">
                <AppIcon name="delete" size="sm" /> Remove
              </LoadingButton>
            </div>
          </div>

          <div className="kp-matrix-card">
            <h3>Search Input &amp; Segmented Tabs</h3>
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClear={() => setSearchTerm("")}
              resultCount={24}
              loading={loadingDemo}
              placeholder="ស្វែងរកឈ្មោះភ្ញៀវ ឬលេខទូរស័ព្ទ…"
            />
            <div className="kp-matrix-tabs" role="tablist" aria-label="State preview tabs">
              {[
                { id: "guests", icon: "guests", label: "Guests (248)" },
                { id: "rsvp", icon: "rsvp", label: "Confirmed (192)" },
                { id: "pending", icon: "clock", label: "Pending (56)" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === t.id}
                  className={activeTab === t.id ? "is-active" : ""}
                  onClick={() => setActiveTab(t.id)}
                >
                  <AppIcon name={t.icon} size="sm" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="kp-matrix-card">
            <h3>Status Badges &amp; Cultural Ornaments</h3>
            <div className="kp-matrix-row">
              <span className="kp-state-pill is-success"><AppIcon name="check" size={14} /> Verified Paid</span>
              <span className="kp-state-pill is-warning"><AppIcon name="warning" size={14} /> Pending Review</span>
              <span className="kp-state-pill is-danger"><AppIcon name="error" size={14} /> Declined</span>
              <span className="kp-state-pill is-info"><AppIcon name="info" size={14} /> Draft Mode</span>
            </div>
            <div className="kp-gallery__ornament-strip">
              <CeremonialDivider />
            </div>
          </div>

          <div className="kp-matrix-card kp-matrix-card--span2">
            <h3>Empty &amp; Error Recovery States</h3>
            <div className="kp-matrix-split">
              <EmptyState
                title="មិនទាន់មានភ្ញៀវនៅឡើយទេ"
                description="ចាប់ផ្ដើមដោយបន្ថែមឈ្មោះភ្ញៀវដំបូងសម្រាប់ពិធីរបស់អ្នក។"
                actionLabel="បន្ថែមភ្ញៀវថ្មី"
                onAction={() => setSheetOpen(true)}
              />
              <ErrorState
                title="មិនអាចផ្ទុកបញ្ជីភ្ញៀវបានទេ"
                message="សូមពិនិត្យការតភ្ជាប់អ៊ីនធឺណិត រួចសាកល្បងម្ដងទៀត។"
                onRetry={() => setLoadingDemo((v) => !v)}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="kp-gallery__section" aria-labelledby="gallery-icons-heading">
        <div className="kp-gallery__section-head">
          <h2 id="gallery-icons-heading">3. Unified User Icon Registry ({iconEntries.length} Semantic Actions)</h2>
          <span>1.75px uniform stroke · Tree-shaken Lucide vectors + Kbach Crest Ornaments</span>
        </div>

        <div className="kp-icon-grid">
          {iconEntries.map(([name]) => (
            <div key={name} className="kp-icon-tile">
              <AppIcon name={name} size="md" />
              <code>{name}</code>
            </div>
          ))}
        </div>
      </section>

      <Modal
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={en ? "Mobile Bottom Sheet Specimen" : "គំរូប្រអប់ទាញឡើងលើទូរស័ព្ទ"}
        subtitle={en ? "Converts smoothly between bottom sheet (<600px) and centered dialog." : "បម្លែងពី Bottom Sheet លើទូរស័ព្ទទៅប្រអប់កណ្ដាលលើអេក្រង់ធំ។"}
        size="sm"
      >
        <p style={{ margin: "0 0 12px" }}>
          {en
            ? "Drag handle cue, safe-area inset bottom clearance, and Focus-visible lock are active."
            : "បង្ហាញការតម្រឹមគែមសុវត្ថិភាព និងចលនា Silk Motion។"}
        </p>
        <LoadingButton variant="primary" onClick={() => setSheetOpen(false)}>
          Done
        </LoadingButton>
      </Modal>
    </div>
  );
}
