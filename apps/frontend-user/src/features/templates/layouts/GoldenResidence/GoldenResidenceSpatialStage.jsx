import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { Compass } from "lucide-react";

const ROOM_STOP_DEFS = [
  { key: "hero", km: "បរិវេណផ្ទះ", en: "Courtyard" },
  { key: "invitation", km: "ខ្លោងទ្វារចូល", en: "Foyer" },
  { key: "gallery", km: "បន្ទប់ទទួលភ្ញៀវ", en: "Living Tour" },
  { key: "hosts", km: "កន្លែងប្រារព្ធពិធី", en: "Blessing Hall" },
  { key: "countdown", km: "នាឡិកាគេហដ្ឋាន", en: "Parlor Clock" },
  { key: "schedule", km: "កម្មវិធីពិធី", en: "Agenda" },
  { key: "rsvp", km: "សាលអាហារ និង RSVP", en: "Dining & RSVP" },
  { key: "map", km: "ផ្លូវមកផ្ទះ", en: "Directions" },
  { key: "wishes", km: "សួនច្បារ និងពរជ័យ", en: "Garden Wishes" },
  { key: "gift", km: "ចំណងដៃ", en: "Gift Console" },
  { key: "closing", km: "ផ្ទះពេលរាត្រី", en: "Night Exit" },
];

/**
 * Continuous Scroll-Driven 3D/2.5D Architectural Walkthrough Stage.
 * Updates CSS custom properties on its root & each `[data-section-key]` room node at 60fps
 * without forcing React re-renders:
 *   --gr-scroll: global 0..1 tour depth through the residence
 *   --gr-room-p: per-room -1..+1 relative offset from viewport center (-1 below, 0 centered, +1 passed)
 *   --gr-room-in: 0..1 proximity peak (1 when room fills viewport)
 *   --gr-ptr-x / --gr-ptr-y: subtle -1..1 ambient camera pointer drift on desktop
 */
export default function GoldenResidenceSpatialStage({
  activeSection,
  visibleSections = [],
  english = false,
  reducedMotion = false,
  assets = {},
  onNavigate,
  portalEntered = false,
  children,
}) {
  const stageRef = useRef(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof window === "undefined") return undefined;

    if (reducedMotion) {
      el.style.setProperty("--gr-scroll", "0");
      el.style.setProperty("--gr-ptr-x", "0");
      el.style.setProperty("--gr-ptr-y", "0");
      const rooms = el.querySelectorAll("[data-section-key]");
      rooms.forEach((node) => {
        node.style.setProperty("--gr-room-p", "0");
        node.style.setProperty("--gr-room-in", "1");
      });
      return undefined;
    }

    let rafId = 0;
    let ptrTargetX = 0;
    let ptrTargetY = 0;
    let ptrX = 0;
    let ptrY = 0;

    const updateSpatialDepth = () => {
      rafId = 0;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollRatio = Math.max(0, Math.min(1, window.scrollY / docHeight));
      el.style.setProperty("--gr-scroll", scrollRatio.toFixed(4));

      // Gentle damped camera pan toward pointer
      ptrX += (ptrTargetX - ptrX) * 0.14;
      ptrY += (ptrTargetY - ptrY) * 0.14;
      el.style.setProperty("--gr-ptr-x", ptrX.toFixed(3));
      el.style.setProperty("--gr-ptr-y", ptrY.toFixed(3));

      const vh = Math.max(1, window.innerHeight);
      const rooms = el.querySelectorAll("[data-section-key]");
      rooms.forEach((node) => {
        const rect = node.getBoundingClientRect();
        const center = rect.top + rect.height * 0.5;
        const normOffset = Math.max(-1.2, Math.min(1.2, (vh * 0.5 - center) / vh));
        const inView = Math.max(0, 1 - Math.abs(normOffset) * 1.15);
        node.style.setProperty("--gr-room-p", normOffset.toFixed(4));
        node.style.setProperty("--gr-room-in", inView.toFixed(4));
      });
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateSpatialDepth);
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType === "touch") return;
      ptrTargetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      ptrTargetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      scheduleTick();
    };

    updateSpatialDepth();
    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", scheduleTick, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleTick);
      window.removeEventListener("resize", scheduleTick);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [reducedMotion, visibleSections]);

  const wayfinderStops = ROOM_STOP_DEFS.filter((stop) => visibleSections.includes(stop.key));
  const activeIdx = Math.max(
    0,
    wayfinderStops.findIndex((stop) => stop.key === activeSection)
  );
  const activeStop = wayfinderStops[activeIdx] || wayfinderStops[0];

  return (
    <div
      ref={stageRef}
      className={`gr-spatial-shell${portalEntered ? " is-portal-entered" : ""}${reducedMotion ? " is-reduced-motion" : ""}`}
      data-active-room={activeSection || "hero"}
    >
      {/* Persistent Continuous 3D/2.5D Architectural Frame & Depth Atmosphere */}
      <div className="gr-spatial-backdrop" aria-hidden="true">
        <div className="gr-spatial-sky-layer" />
        <div className="gr-spatial-warm-rays" />

        {/* Independent Foreground Architectural Framing Pillars & Canopy Parallax */}
        <div className="gr-foreground-corridor">
          <span className="gr-corridor-pilaster gr-corridor-pilaster--left" />
          <span className="gr-corridor-pilaster gr-corridor-pilaster--right" />
          {assets.flowers && (
            <>
              <img src={assets.flowers} alt="" className="gr-fg-botanical gr-fg-botanical--left" loading="eager" />
              <img src={assets.flowers} alt="" className="gr-fg-botanical gr-fg-botanical--right" loading="eager" />
            </>
          )}
          {assets.lantern && (
            <>
              <img src={assets.lantern} alt="" className="gr-fg-lantern gr-fg-lantern--left" loading="eager" />
              <img src={assets.lantern} alt="" className="gr-fg-lantern gr-fg-lantern--right" loading="eager" />
            </>
          )}
        </div>

        {/* Floating Golden Interior Embers / Dust Motes */}
        <div className="gr-spatial-motes">
          <span className="gr-mote gr-mote--1" />
          <span className="gr-mote gr-mote--2" />
          <span className="gr-mote gr-mote--3" />
          <span className="gr-mote gr-mote--4" />
          <span className="gr-mote gr-mote--5" />
          <span className="gr-mote gr-mote--6" />
        </div>
      </div>

      {/* Subtle Spatial Architectural Room Telemetry Pill */}
      {activeStop && (
        <div className="gr-room-hud" aria-live="polite">
          <Compass size={13} aria-hidden="true" />
          <span className="gr-room-hud-step">
            {String(activeIdx + 1).padStart(2, "0")}/{String(wayfinderStops.length).padStart(2, "0")}
          </span>
          <span className="gr-room-hud-name">{english ? activeStop.en : activeStop.km}</span>
        </div>
      )}

      {/* Desktop Architectural Side Wayfinder Rail */}
      {wayfinderStops.length > 1 && (
        <nav
          className="gr-room-wayfinder"
          aria-label={english ? "Architectural house rooms" : "បន្ទប់តាមលំដាប់គេហដ្ឋាន"}
        >
          {wayfinderStops.map((stop, idx) => {
            const isCurrent = stop.key === activeSection;
            return (
              <button
                key={stop.key}
                type="button"
                className={`gr-wayfinder-node${isCurrent ? " is-active" : ""}`}
                onClick={() => onNavigate?.(stop.key)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={english ? stop.en : stop.km}
              >
                <span className="gr-wayfinder-pip" aria-hidden="true" />
                <span className="gr-wayfinder-label">
                  <em>{String(idx + 1).padStart(2, "0")}</em>
                  <span>{english ? stop.en : stop.km}</span>
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <main className="gr-main gr-walkthrough-stream">{children}</main>
    </div>
  );
}

GoldenResidenceSpatialStage.propTypes = {
  activeSection: PropTypes.string,
  visibleSections: PropTypes.arrayOf(PropTypes.string),
  english: PropTypes.bool,
  reducedMotion: PropTypes.bool,
  assets: PropTypes.object,
  onNavigate: PropTypes.func,
  portalEntered: PropTypes.bool,
  children: PropTypes.node,
};
