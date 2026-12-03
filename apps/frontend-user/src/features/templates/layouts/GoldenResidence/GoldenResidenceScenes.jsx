import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Award, CheckCircle2, Compass, Expand, Flame, Home, Sparkles, UtensilsCrossed } from "lucide-react";

/**
 * Architectural Section 03 — Cambodian Housewarming Blessing Ceremonial Altar & 3 Sacred Rites.
 */
export function BlessingAltarDecor({ english = false }) {
  const rituals = english
    ? [
        {
          step: "01",
          title: "Monk Chanting & Prayers",
          desc: "Invoking peace, harmony, and longevity across every room.",
        },
        {
          step: "02",
          title: "Sacred Lustral Water Rite",
          desc: "Blessing the residence threshold to welcome good fortune.",
        },
        {
          step: "03",
          title: "Golden Thread & Fellowship",
          desc: "Tying sacred blessings and sharing a warm family meal.",
        },
      ]
    : [
        {
          step: "01",
          title: "ពិធីសូត្រមន្តចម្រើនព្រះបរិត្ត",
          desc: "និមន្តព្រះសង្ឃសូត្រមន្តជ័យន្តោ ដើម្បីសេចក្តីសុខសាន្តក្នុងផ្ទះថ្មី។",
        },
        {
          step: "02",
          title: "ពិធីប្រោះព្រំទឹកមន្តសិរីសួស្តី",
          desc: "ប្រសិទ្ធពរជ័យមង្គល លាភសំណាង និងភាពត្រជាក់ត្រជំដល់ម្ចាស់ផ្ទះ។",
        },
        {
          step: "03",
          title: "ពិធីចងដៃ និងពិសាភោជនាហារ",
          desc: "ជួបជុំញាតិមិត្តចងដៃពរជ័យ និងទទួលទានអាហាររួមគ្នាដោយក្តីកក់ក្តៅ។",
        },
      ];

  return (
    <div className="gr-blessing-altar" aria-hidden="false">
      <div className="gr-altar-stage">
        {/* Left candle with warm flame & glow */}
        <div className="gr-candle" aria-hidden="true">
          <span className="gr-candle-halo" />
          <span className="gr-candle-flame" />
          <span className="gr-candle-wax" />
          <span className="gr-candle-holder" />
        </div>

        {/* Central Khmer lotus incense urn + rising smoke wisps */}
        <div className="gr-incense-urn" aria-hidden="true">
          <span className="gr-incense-smoke gr-incense-smoke--1" />
          <span className="gr-incense-smoke gr-incense-smoke--2" />
          <span className="gr-incense-smoke gr-incense-smoke--3" />
          <span className="gr-incense-stick gr-incense-stick--l" />
          <span className="gr-incense-stick gr-incense-stick--c" />
          <span className="gr-incense-stick gr-incense-stick--r" />
          <svg viewBox="0 0 120 72" className="gr-urn-svg" fill="none">
            <path d="M22 26h76l-10 24H32L22 26Z" fill="#D4AF37" fillOpacity="0.92" />
            <path d="M16 22c0-3 4-5 10-5h68c6 0 10 2 10 5s-4 5-10 5H26c-6 0-10-2-10-5Z" fill="#F4DC8B" />
            <path d="M40 50h40l8 12H32l8-12Z" fill="#B5891F" />
            <path d="M60 8c-7 9-12 13-18 14h36c-6-1-11-5-18-14Z" fill="#F4DC8B" fillOpacity="0.7" />
          </svg>
        </div>

        {/* Right candle */}
        <div className="gr-candle" aria-hidden="true">
          <span className="gr-candle-halo" />
          <span className="gr-candle-flame gr-candle-flame--alt" />
          <span className="gr-candle-wax" />
          <span className="gr-candle-holder" />
        </div>
      </div>

      <ol className="gr-ritual-list">
        {rituals.map((item) => (
          <li key={item.step} className="gr-ritual-row">
            <span className="gr-ritual-num" aria-hidden="true">{item.step}</span>
            <div className="gr-ritual-copy">
              <strong>
                <Flame size={14} aria-hidden="true" />
                <span>{item.title}</span>
              </strong>
              <p>{item.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

BlessingAltarDecor.propTypes = {
  english: PropTypes.bool,
};

/**
 * Scene 04 — Decorative Live Animated Golden Wall Clock + Swinging Pendulum.
 */
export function GoldenWallClock({ english = false, reducedMotion = false }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (reducedMotion) return undefined;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;

  return (
    <div className="gr-wall-clock-showcase" data-testid="gr-golden-clock">
      <div className="gr-wall-clock-frame">
        <div className="gr-wall-clock-dial">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <span
              key={deg}
              className={`gr-clock-tick${deg % 90 === 0 ? " is-major" : ""}`}
              style={{ transform: `rotate(${deg}deg)` }}
              aria-hidden="true"
            />
          ))}
          <span className="gr-clock-emblem" aria-hidden="true">
            {english ? "GR" : "វិមានមាស"}
          </span>
          <span
            className="gr-clock-hand gr-clock-hand--hour"
            style={{ transform: `rotate(${hours * 30}deg)` }}
            aria-hidden="true"
          />
          <span
            className="gr-clock-hand gr-clock-hand--minute"
            style={{ transform: `rotate(${minutes * 6}deg)` }}
            aria-hidden="true"
          />
          <span
            className="gr-clock-hand gr-clock-hand--second"
            style={{ transform: `rotate(${seconds * 6}deg)` }}
            aria-hidden="true"
          />
          <span className="gr-clock-cap" aria-hidden="true" />
        </div>
        <div className="gr-clock-pendulum-bay" aria-hidden="true">
          <div className="gr-clock-pendulum">
            <span className="gr-pendulum-rod" />
            <span className="gr-pendulum-bob" />
          </div>
        </div>
      </div>
    </div>
  );
}

GoldenWallClock.propTypes = {
  english: PropTypes.bool,
  reducedMotion: PropTypes.bool,
};

/**
 * Interactive Virtual House Tour with Room Category Tabs + Spotlight + Masonry Lightbox.
 */
export function VirtualHouseTour({ gallery = [], english = false, onOpenLightbox }) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const categories = useMemo(
    () => [
      { id: "all", label: english ? "All Rooms" : "គ្រប់ទិដ្ឋភាព" },
      { id: "exterior", label: english ? "Exterior" : "ផ្នែកខាងមុខ" },
      { id: "living", label: english ? "Living Hall" : "បន្ទប់ទទួលភ្ញៀវ" },
      { id: "dining", label: english ? "Dining" : "សាលពិសាអាហារ" },
      { id: "garden", label: english ? "Garden & Night" : "សួន និងរាត្រី" },
    ],
    [english]
  );

  const indexedGallery = useMemo(
    () => gallery.map((photo, originalIndex) => ({ ...photo, originalIndex })),
    [gallery]
  );

  const filtered = useMemo(() => {
    if (activeCategory === "all") return indexedGallery;
    const matched = indexedGallery.filter((p) => p.category === activeCategory);
    return matched.length > 0 ? matched : indexedGallery;
  }, [activeCategory, indexedGallery]);

  const safeSpot = filtered[activePhotoIndex % Math.max(1, filtered.length)] || filtered[0];

  const handleCategory = (id) => {
    setActiveCategory(id);
    setActivePhotoIndex(0);
  };

  return (
    <div className="gr-house-tour" data-testid="gr-virtual-house-tour">
      <div className="gr-tour-tabs" role="tablist" aria-label={english ? "House rooms" : "បន្ទប់គេហដ្ឋាន"}>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat.id}
            className={`gr-tour-tab${activeCategory === cat.id ? " is-active" : ""}`}
            onClick={() => handleCategory(cat.id)}
          >
            <Compass size={14} aria-hidden="true" />
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      <div className="gr-tour-spatial-grid">
        {safeSpot && (
          <div className="gr-tour-spotlight">
            <img
              key={safeSpot.src}
              src={safeSpot.src}
              alt={safeSpot.alt}
              className="gr-tour-spotlight-img"
              loading="lazy"
            />
            <div className="gr-tour-spotlight-scrim" aria-hidden="true" />
            <div className="gr-tour-spotlight-bar">
              <div className="gr-tour-spotlight-info">
                <span className="gr-tour-room-badge">
                  {categories.find((c) => c.id === safeSpot.category)?.label || ""}
                </span>
                <p>{safeSpot.caption || safeSpot.alt}</p>
              </div>
              <button
                type="button"
                className="gr-btn gr-btn--gold gr-tour-expand-btn"
                onClick={() => onOpenLightbox(safeSpot.originalIndex)}
              >
                <Expand size={15} aria-hidden="true" />
                <span>{english ? "Fullscreen" : "ពេញអេក្រង់"}</span>
              </button>
            </div>
          </div>
        )}

        <div className="gr-masonry">
          {filtered.map((photo, idx) => (
            <button
              key={`${photo.src}-${photo.originalIndex}`}
              type="button"
              className={`gr-masonry-item gr-masonry-item--${photo.span || "small"}${
                safeSpot?.originalIndex === photo.originalIndex ? " is-selected" : ""
              }`}
              onMouseEnter={() => setActivePhotoIndex(idx)}
              onClick={() => {
                setActivePhotoIndex(idx);
                onOpenLightbox(photo.originalIndex);
              }}
              aria-label={photo.caption || photo.alt}
            >
              <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
              {photo.caption && <span className="gr-masonry-caption">{photo.caption}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

VirtualHouseTour.propTypes = {
  gallery: PropTypes.array,
  english: PropTypes.bool,
  onOpenLightbox: PropTypes.func.isRequired,
};

/**
 * Scene 07 — Dining-Table Guest Place Card (only displays physical table/seat when backend supplies it).
 */
export function DiningPlaceCard({ guestName, guest, english = false, confirmed = false }) {
  const hasRealTable = Boolean(guest?.tableName || guest?.seatLabel);
  return (
    <div className="gr-dining-place-card" data-testid="gr-dining-place-card">
      <div className="gr-charger-plate" aria-hidden="true">
        <UtensilsCrossed size={22} />
      </div>
      <div className="gr-place-card-body">
        <span className="gr-place-card-kicker">
          {english ? "Honored Guest Place Card" : "កាតស្វាគមន៍ភ្ញៀវកិត្តិយស"}
        </span>
        <strong className="gr-place-card-name">{guestName}</strong>
        {hasRealTable ? (
          <p className="gr-place-card-seat">
            {[guest.tableName, guest.seatLabel].filter(Boolean).join(" · ")}
          </p>
        ) : guest?.seatCount ? (
          <p className="gr-place-card-seat">
            {english ? `Reserved for ${guest.seatCount} guest(s)` : `ចំនួនភ្ញៀវអញ្ជើញ៖ ${guest.seatCount} នាក់`}
          </p>
        ) : null}
      </div>
      {confirmed && (
        <div className="gr-rsvp-stamp" data-testid="gr-rsvp-stamp">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{english ? "Confirmed" : "បានបញ្ជាក់"}</span>
        </div>
      )}
    </div>
  );
}

DiningPlaceCard.propTypes = {
  guestName: PropTypes.string,
  guest: PropTypes.object,
  english: PropTypes.bool,
  confirmed: PropTypes.bool,
};

/**
 * Decorative Housewarming Architectural Guestbook Crest above Residence Blessings.
 */
export function GoldenBlessingTreeCanopy({ english = false }) {
  return (
    <div className="gr-guestbook-crest" aria-hidden="true">
      <span className="gr-guestbook-rule" />
      <div className="gr-tree-badge">
        <Home size={14} />
        <Award size={14} />
        <Sparkles size={13} />
        <span>{english ? "Residence Guestbook & Blessings" : "សៀវភៅពរជ័យគេហដ្ឋានថ្មី"}</span>
      </div>
      <span className="gr-guestbook-rule" />
    </div>
  );
}

GoldenBlessingTreeCanopy.propTypes = {
  english: PropTypes.bool,
};
