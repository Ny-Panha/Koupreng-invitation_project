import { Aurora } from "@/shared/ui/vendor";
import "./AtelierBackdrop.css";

/**
 * Shared atmospheric silk & Khmer geometric sanctuary backdrop for public Koupreng pages.
 * Pure external CSS + composited SVG filigree; respects prefers-reduced-motion and Light/Obsidian Dark modes.
 */
export default function AtelierBackdrop({ variant = "hero", className = "" }) {
  const auroraVariant = variant === "emerald" ? "emerald" : "silk";
  const auroraOpacity = variant === "hero" ? 0.68 : variant === "emerald" ? 0.78 : 0.46;

  return (
    <div className={`kp-atelier-backdrop kp-atelier-backdrop--${variant} ${className}`} aria-hidden="true">
      <Aurora variant={auroraVariant} opacity={auroraOpacity} />
      <div className="kp-atelier-grain" />
      {variant !== "subtle" && variant !== "hero" && (
        <svg className="kp-atelier-lattice" viewBox="0 0 1200 720" fill="none" preserveAspectRatio="xMidYMin slice">
          <defs>
            <radialGradient id={`kp-lattice-fade-${variant}`} cx="50%" cy="32%" r="62%">
              <stop offset="0%" stopColor="white" stopOpacity="0.85" />
              <stop offset="68%" stopColor="white" stopOpacity="0.24" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>
            <mask id={`kp-lattice-mask-${variant}`}>
              <rect width="1200" height="720" fill={`url(#kp-lattice-fade-${variant})`} />
            </mask>
          </defs>
          <g mask={`url(#kp-lattice-mask-${variant})`} stroke="currentColor">
            <circle cx="880" cy="240" r="248" strokeWidth="0.7" strokeDasharray="3 9" />
            <circle cx="880" cy="240" r="192" strokeWidth="0.65" />
            <path d="M880 18L896 46L924 62L896 78L880 106L864 78L836 62L864 46L880 18Z" strokeWidth="0.85" />
            <path d="M120 620V290C120 144 238 26 384 26H816C962 26 1080 144 1080 290V620" strokeWidth="0.7" strokeOpacity="0.55" />
            <line x1="60" y1="164" x2="1140" y2="164" strokeWidth="0.45" strokeOpacity="0.45" />
          </g>
        </svg>
      )}
    </div>
  );
}
