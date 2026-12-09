import { useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { Smartphone, BookOpen, RotateCcw, ArrowUpRight, Play } from "lucide-react";
import { SILK_HERITAGE_TEMPLATE } from "../data/templatesData";
import { templateUsePath } from "../model/templateIdentity";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import TemplateFirstPageStage from "./TemplateFirstPageStage";
import "./PublicTemplateDevicePreview.css";

export default function PublicTemplateDevicePreview({
  template = SILK_HERITAGE_TEMPLATE,
  lang = "km",
  enableTilt = true,
  initialMode = "phone",
  showModeSwitch = true,
  showActionFooter = true,
  interactive = false,
  onToggleInteractive,
}) {
  const [mode, setMode] = useState(initialMode); // "phone" | "flat"
  const [localInteractive, setLocalInteractive] = useState(interactive);
  const [tilt, setTilt] = useState({ x: 0, y: 0, isHovered: false });
  const containerRef = useRef(null);
  const { isAuthenticated } = useAuth();
  const prefersReducedMotion = usePrefersReducedMotion();
  const isLive = onToggleInteractive ? interactive : localInteractive;

  const copy = useCallback((km, en) => (lang === "en" ? en : km), [lang]);

  const handlePointerMove = (e) => {
    if (!enableTilt || prefersReducedMotion || mode === "flat" || isLive) return;
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const normX = Math.max(-1, Math.min(1, (e.clientX - centerX) / (rect.width / 2)));
    const normY = Math.max(-1, Math.min(1, (e.clientY - centerY) / (rect.height / 2)));

    const maxTilt = 5.5;
    setTilt({
      x: -normY * maxTilt,
      y: normX * maxTilt,
      isHovered: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0, isHovered: false });
  };

  const resetView = () => {
    setTilt({ x: 0, y: 0, isHovered: false });
  };

  const toggleLive = () => {
    if (onToggleInteractive) {
      onToggleInteractive(!isLive);
    } else {
      setLocalInteractive((prev) => !prev);
    }
    resetView();
  };

  const slug = template.code || template.slug || template.id || "silk-heritage";
  const demoPath = `/templates/${encodeURIComponent(slug)}`;
  const usePath = templateUsePath(slug, isAuthenticated);

  const transformStyle = prefersReducedMotion || !enableTilt || mode === "flat" || isLive
    ? undefined
    : {
        transform: `perspective(1100px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale3d(1, 1, 1)`,
        transition: tilt.isHovered ? "transform 0.12s ease-out" : "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
      };

  return (
    <div
      ref={containerRef}
      className="kp-stage-wrapper"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {showModeSwitch && (
        <div className="kp-stage-switcher" role="group" aria-label={copy("ជ្រើសរើសរបៀបមើល", "Select view mode")}>
          <button
            type="button"
            className="kp-stage-switch-btn"
            aria-pressed={mode === "phone"}
            onClick={() => setMode("phone")}
          >
            <Smartphone size={15} aria-hidden="true" />
            <span>{copy("ទូរស័ព្ទដៃ", "Phone view")}</span>
          </button>
          <button
            type="button"
            className="kp-stage-switch-btn"
            aria-pressed={mode === "flat"}
            onClick={() => {
              setMode("flat");
              resetView();
            }}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>{copy("ក្រដាសធៀបលាត", "Flat folio")}</span>
          </button>
          <button
            type="button"
            className="kp-stage-switch-btn"
            aria-pressed={isLive}
            onClick={toggleLive}
          >
            <Play size={14} aria-hidden="true" />
            <span>{isLive ? copy("បិទការសាកល្បង", "Static cover") : copy("សាកល្បងផ្ទាល់", "Interactive")}</span>
          </button>
        </div>
      )}

      <div
        className="kp-stage-canvas"
        style={transformStyle}
        data-animating={!tilt.isHovered}
        aria-label={copy(`គំរូធៀបអញ្ជើញ ${template.name}`, `${template.name} invitation preview`)}
      >
        {mode === "phone" ? (
          <div className="kp-phone-shell">
            <div className="kp-phone-btn-power" aria-hidden="true" />
            <div className="kp-phone-btn-volume" aria-hidden="true" />
            <div className="kp-phone-island" aria-hidden="true">
              <div className="kp-phone-camera-lens" />
            </div>

            <div className="kp-phone-screen">
              <TemplateFirstPageStage
                template={template}
                lang={lang}
                interactive={isLive}
                framed={false}
                priority
                onExitInteractive={() => (onToggleInteractive ? onToggleInteractive(false) : setLocalInteractive(false))}
              />
            </div>
          </div>
        ) : (
          <div className="kp-flat-folio kp-flat-folio--renderer">
            <TemplateFirstPageStage
              template={template}
              lang={lang}
              interactive={isLive}
              framed
              priority
              onExitInteractive={() => (onToggleInteractive ? onToggleInteractive(false) : setLocalInteractive(false))}
            />
          </div>
        )}
      </div>

      {showActionFooter && (
        <div className="kp-stage-footer">
          {enableTilt && !prefersReducedMotion && mode === "phone" && !isLive ? (
            <button
              type="button"
              className="kp-stage-reset-btn"
              onClick={resetView}
              title={copy("កំណត់ទិដ្ឋភាព 3D ឡើងវិញ", "Reset 3D perspective tilt")}
              aria-label={copy("កំណត់ទិដ្ឋភាព 3D ឡើងវិញ", "Reset 3D perspective tilt")}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>{copy("កំណត់ទិដ្ឋភាពឡើងវិញ", "Reset 3D view")}</span>
            </button>
          ) : <div />}

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Link to={usePath} className="kp-button" style={{ minHeight: "38px", padding: "6px 16px", fontSize: "13px" }}>
              {copy("ប្រើគំរូនេះ", "Use design")}
            </Link>
            <Link to={demoPath} className="kp-stage-demo-link">
              <span>{copy("មើលគំរូពេញលេញ", "View full demo")}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
