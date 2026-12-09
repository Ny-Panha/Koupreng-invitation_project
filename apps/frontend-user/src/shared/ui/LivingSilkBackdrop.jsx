import "./LivingSilkBackdrop.css";

/**
 * Lightweight, GPU-composited Living Silk atmospheric backdrop for host workspace shells.
 * Excluded automatically in Studio, Preview, Print, and reduced-motion modes.
 */
export default function LivingSilkBackdrop({ disabled = false }) {
  if (disabled) return null;

  return (
    <div className="kp-living-silk" aria-hidden="true">
      <div className="kp-living-silk-aurora kp-living-silk-aurora--gold" />
      <div className="kp-living-silk-aurora kp-living-silk-aurora--celadon" />
    </div>
  );
}
