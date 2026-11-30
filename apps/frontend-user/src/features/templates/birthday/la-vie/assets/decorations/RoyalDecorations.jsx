// Pure decorative SVG artwork for Birthday Template 001 — Royal Celebration (La Vie).
// Kept strictly separate from interactive UI components.

export function GoldWaxSeal({ monogram = "LV" }) {
  return (
    <svg className="lv-wax-svg" viewBox="0 0 140 140" aria-hidden="true">
      <defs>
        <radialGradient id="lvWaxOuter" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#F5DD93" />
          <stop offset="45%" stopColor="#AD7442" />
          <stop offset="85%" stopColor="#8A611C" />
          <stop offset="100%" stopColor="#5C3D0E" />
        </radialGradient>
        <radialGradient id="lvWaxInner" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#D4A970" />
          <stop offset="60%" stopColor="#A27144" />
          <stop offset="100%" stopColor="#69402B" />
        </radialGradient>
      </defs>
      {/* Organic wax seal silhouette */}
      <path
        d="M70 6 C88 5, 107 14, 118 28 C131 44, 136 62, 132 82 C127 103, 113 122, 92 130 C72 137, 47 134, 30 120 C14 106, 6 86, 8 64 C11 42, 23 23, 42 13 C51 8, 61 6, 70 6 Z"
        fill="url(#lvWaxOuter)"
      />
      <circle cx="70" cy="70" r="57" fill="none" stroke="#5e371e" strokeWidth="3" />
      <circle cx="69" cy="69" r="55" fill="none" stroke="#e8c38a" strokeWidth="2" />
      {/* Raised inner rim */}
      <circle cx="70" cy="70" r="46" fill="url(#lvWaxInner)" stroke="#F6E2A1" strokeOpacity="0.55" strokeWidth="2.2" />
      <circle cx="70" cy="70" r="40" fill="none" stroke="#5E3E0F" strokeOpacity="0.45" strokeWidth="1.2" />
      {/* Embossed monogram */}
      <text
        x="70"
        y="79"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="34"
        fontStyle="italic"
        fontWeight="600"
        fill="#653c21" stroke="#edca92" strokeWidth=".65"
        letterSpacing="2"
      >
        {monogram}
      </text>
    </svg>
  );
}

export function GoldBuntingGarland() {
  const flags = Array.from({ length: 18 }, (_, i) => {
    const t = (i % 9 + 0.5) / 9;
    return { x: (i < 9 ? 0 : 215) + 215 * t, y: 5 + 78 * t * (1-t), rot: 18 * (1-2*t) };
  });
  return (
    <svg className="lv-bunting" viewBox="0 0 430 82" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="lvFlagGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5DE96" />
          <stop offset="55%" stopColor="#C99B3B" />
          <stop offset="100%" stopColor="#8E6720" />
        </linearGradient>
      </defs>
      <path d="M0 5 Q107.5 44 215 5 Q322.5 44 430 5" fill="none" stroke="#D4AF37" strokeWidth="1.6" strokeOpacity="0.85" />
      {flags.map((f, idx) => (
        <g key={idx} transform={`translate(${f.x}, ${f.y}) rotate(${f.rot})`}>
          <polygon points="0,0 20,0 19,27 10,19 2,27" fill="url(#lvFlagGold)" fillOpacity="0.92" />
        </g>
      ))}
    </svg>
  );
}

export function LuxuryBalloonCluster({ side = "left" }) {
  const flip = side === "right" ? "scale(-1, 1) translate(-120, 0)" : undefined;
  return (
    <svg className={`lv-balloons lv-balloons--${side}`} viewBox="0 0 120 220" aria-hidden="true">
      <defs>
        <radialGradient id="lvGoldBall" cx="35%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="40%" stopColor="#D8AD46" />
          <stop offset="100%" stopColor="#7A5616" />
        </radialGradient>
        <radialGradient id="lvBlackBall" cx="35%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#3B3A37" />
          <stop offset="55%" stopColor="#17171A" />
          <stop offset="100%" stopColor="#08080A" />
        </radialGradient>
      </defs>
      <g transform={flip}>
        {/* Strings */}
        <path d="M26 112 Q30 164 46 218" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" fill="none" />
        <path d="M68 142 Q60 180 50 218" stroke="#D4AF37" strokeOpacity="0.38" strokeWidth="1" fill="none" />
        <path d="M36 168 Q42 194 48 218" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" fill="none" />
        {/* Back black confetti balloon */}
        <ellipse cx="68" cy="108" rx="30" ry="36" fill="url(#lvBlackBall)" stroke="#D4AF37" strokeOpacity="0.28" strokeWidth="1" />
        <circle cx="58" cy="96" r="2.2" fill="#F3D98B" opacity="0.7" />
        <circle cx="76" cy="112" r="1.8" fill="#D4AF37" opacity="0.8" />
        <circle cx="66" cy="122" r="2" fill="#F3D98B" opacity="0.65" />
        {/* Top gold balloon */}
        <ellipse cx="26" cy="74" rx="28" ry="34" fill="url(#lvGoldBall)" />
        <ellipse cx="17" cy="60" rx="6" ry="11" fill="#FFF7D6" opacity="0.35" transform="rotate(-18 17 60)" />
        {/* Lower gold balloon */}
        <ellipse cx="36" cy="134" rx="26" ry="32" fill="url(#lvGoldBall)" />
        <ellipse cx="28" cy="121" rx="5" ry="9" fill="#FFF7D6" opacity="0.35" transform="rotate(-18 28 121)" />
      </g>
    </svg>
  );
}

export function GoldOrnamentDivider() {
  return (
    <div className="lv-divider" aria-hidden="true">
      <span className="lv-divider-line" />
      <svg width="26" height="14" viewBox="0 0 26 14">
        <path d="M13 1 L17 7 L13 13 L9 7 Z" fill="#D4AF37" />
        <circle cx="3" cy="7" r="1.6" fill="#D4AF37" opacity="0.7" />
        <circle cx="23" cy="7" r="1.6" fill="#D4AF37" opacity="0.7" />
      </svg>
      <span className="lv-divider-line" />
    </div>
  );
}

export function DressCodeSilhouette({ style }) {
  return (
    <svg className="lv-dress-svg" viewBox={style === "suit" ? "8 20 100 140" : "74 20 100 140"} aria-hidden="true">
      <g fill="none" stroke="#E2C26B" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
        {/* Gentleman Tuxedo */}
        <path d="M44 46 L58 38 L72 46 L78 88 L72 88 L68 62 L68 148 L59 148 L58 102 L57 148 L48 148 L48 62 L44 88 L38 88 Z" />
        <path d="M54 41 L58 58 L62 41" />
        <path d="M55 47 L61 47" />
        {/* Lady Evening Gown */}
        <path d="M114 46 L124 40 L134 46 L130 76 L146 148 L102 148 L118 76 Z" />
        <path d="M117 76 Q124 80 131 76" />
        <path d="M124 40 L124 54" strokeOpacity="0.6" />
      </g>
    </svg>
  );
}
