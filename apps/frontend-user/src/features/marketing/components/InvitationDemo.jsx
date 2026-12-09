import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Maximize2, Play, X } from "lucide-react";
import PhoneFrame from "../../../shared/ui/PhoneFrame";
import Modal from "../../../shared/ui/Modal";
import { PHONE_PREVIEW } from "../../../shared/preview/previewDevices";
import { usePrefersReducedMotion } from "../../../shared/hooks/usePrefersReducedMotion";
import { useLanguageStore } from "../../../stores/useLanguageStore";
import TemplateFirstPageStage from "../../templates/components/TemplateFirstPageStage";
import "./InvitationDemo.css";

const HERO_SHOWCASE_TEMPLATES = [
  {
    id: "khmer-floral-gold",
    labelKm: "ផ្កាមាសខ្មែរ",
    labelEn: "Khmer Floral Gold",
  },
  {
    id: "silk-heritage",
    labelKm: "សូត្រមង្គល",
    labelEn: "Silk Heritage",
  },
  {
    id: "royal-garden-cinematic",
    labelKm: "រាជឧទ្យាន",
    labelEn: "Royal Garden",
  },
  {
    id: "khmer-celestial",
    labelKm: "ខ្មែរចន្ទតារា",
    labelEn: "Khmer Celestial",
  },
];

function DemoDevice({
  copy,
  lang,
  selected,
  onSelectTemplate,
  interactive = false,
  live = true,
  autoPlay = false,
  onToggleInteractive,
  onClose,
  deviceName,
  large = false,
  openerRef,
  ariaControls,
  ariaHaspopup,
}) {
  const viewport = useRef(null), stage = useRef(null), root = useRef(null);
  const tiltFrame = useRef(0);
  const [scale, setScale] = useState(560 / PHONE_PREVIEW.height);
  const [straight, setStraight] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState("");
  const reduced = usePrefersReducedMotion();

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const fit = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) setScale(Math.min(width / PHONE_PREVIEW.width, height / PHONE_PREVIEW.height, 1));
    };
    fit();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", fit);
      return () => window.removeEventListener("resize", fit);
    }
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(tiltFrame.current), []);

  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch {
      setFullscreenNotice(copy("សូមបើកគំរូពេញលេញ ដើម្បីមើលនៅលើផ្ទៃធំ។", "Open the full demo for a larger view."));
    }
  };

  const handlePointerMove = (event) => {
    if (reduced || straight || interactive || large || event.pointerType !== "mouse") return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(tiltFrame.current);
    tiltFrame.current = requestAnimationFrame(() => {
      const rect = viewport.current?.getBoundingClientRect();
      if (!rect?.width || !rect.height || !stage.current) return;
      const x = Math.max(-1, Math.min(1, (clientX - rect.left) / rect.width * 2 - 1));
      const y = Math.max(-1, Math.min(1, (clientY - rect.top) / rect.height * 2 - 1));
      stage.current.style.setProperty("--demo-tilt-x", `${-y * 4.5}deg`);
      stage.current.style.setProperty("--demo-tilt-y", `${x * 5.5}deg`);
    });
  };

  const handlePointerLeave = () => {
    cancelAnimationFrame(tiltFrame.current);
    stage.current?.style.removeProperty("--demo-tilt-x");
    stage.current?.style.removeProperty("--demo-tilt-y");
  };

  return (
    <figure
      ref={root}
      className={`public-demo-device${large ? " public-demo-device--large" : ""}`}
      data-interactive={interactive}
      data-straight={straight || reduced || interactive}
      aria-label={deviceName}
    >
      <div className="public-demo-backdrop" aria-hidden="true">
        <span className="public-demo-backdrop-ring" />
        <svg className="public-demo-kbach public-demo-kbach--tl" width="44" height="44" viewBox="0 0 44 44" fill="none">
          <path d="M4 34V16C4 9.373 9.373 4 16 4H34" stroke="currentColor" strokeWidth="1.2" />
          <path d="M10 26V16C10 12.686 12.686 10 16 10H26" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="10" cy="10" r="2" fill="currentColor" />
        </svg>
        <svg className="public-demo-kbach public-demo-kbach--br" width="44" height="44" viewBox="0 0 44 44" fill="none">
          <path d="M40 10V28C40 34.627 34.627 40 28 40H10" stroke="currentColor" strokeWidth="1.2" />
          <path d="M34 18V28C34 31.314 31.314 34 28 34H18" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="34" cy="34" r="2" fill="currentColor" />
        </svg>
      </div>

      {!large && (
        <div className="public-demo-switcher" role="group" aria-label={copy("ជ្រើសរើសគំរូធៀបអញ្ជើញ", "Switch hero invitation preview")}>
          {HERO_SHOWCASE_TEMPLATES.map((item) => {
            const activeItem = item.id === selected.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`public-demo-switch-pill${activeItem ? " is-active" : ""}`}
                aria-pressed={activeItem}
                onClick={() => onSelectTemplate(item)}
              >
                {activeItem && (
                  reduced ? (
                    <span className="public-demo-switch-bg" aria-hidden="true" />
                  ) : (
                    <motion.span
                      layoutId="kp-hero-demo-pill"
                      className="public-demo-switch-bg"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      aria-hidden="true"
                    />
                  )
                )}
                <span className="public-demo-switch-label">{copy(item.labelKm, item.labelEn)}</span>
              </button>
            );
          })}
        </div>
      )}

      <div
        ref={viewport}
        className="public-demo-viewport"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div
          ref={stage}
          className="public-demo-stage"
          style={{ width: PHONE_PREVIEW.width * scale, height: PHONE_PREVIEW.height * scale }}
        >
          <PhoneFrame logicalViewport style={{ transform: `scale(${scale})` }}>
            <TemplateFirstPageStage
              template={selected.id}
              lang={lang}
              live={live}
              interactive={interactive}
              autoPlay={autoPlay}
              deferLoad={!interactive}
              framed={false}
              priority
              className="public-demo-first-page"
              iframeClassName={interactive ? "public-demo-iframe" : undefined}
              label={copy(selected.labelKm, selected.labelEn)}
              onExitInteractive={onClose}
            />
          </PhoneFrame>
        </div>

      </div>

      <figcaption className="public-demo-caption">
        <div className="public-demo-dock">
          {!large && onToggleInteractive && (
            <button
              ref={openerRef}
              className="public-demo-launch public-demo-launch-btn"
              type="button"
              aria-expanded={interactive}
              aria-controls={ariaControls}
              aria-haspopup={ariaHaspopup}
              onClick={onToggleInteractive}
            >
              {interactive ? <X size={15} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              <span>{interactive ? copy("បិទគំរូ", "Close demo") : copy("សាកបើកមើលធៀបគំរូ", "Try the invitation")}</span>
            </button>
          )}
          <Link to={`/templates/${encodeURIComponent(selected.id)}`} className="public-demo-dock-link">
            <span>{copy("មើលគំរូពេញលេញ", "View the full demo")}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          {!interactive && !reduced && (
            <button type="button" className="public-demo-dock-link" aria-pressed={!straight} onClick={() => setStraight((value) => !value)}>
              {straight ? copy("មើលបែបផ្អៀង", "Angle view") : copy("មើលត្រង់", "Straight view")}
            </button>
          )}
          {interactive && !large && document.fullscreenEnabled && (
            <button type="button" className="public-demo-dock-link" onClick={fullscreen}>
              <Maximize2 size={15} aria-hidden="true" />
              <span>{copy("ពេញអេក្រង់", "Fullscreen")}</span>
            </button>
          )}
          {interactive && (
            <button type="button" className="public-demo-fullscreen-close" onClick={onClose}>
              <X size={16} aria-hidden="true" />
              <span>{copy("បិទគំរូ", "Close demo")}</span>
            </button>
          )}
        </div>
        {fullscreenNotice && <p role="status">{fullscreenNotice}</p>}
      </figcaption>
    </figure>
  );
}

export default function InvitationDemo({ copy, deviceName = PHONE_PREVIEW.name }) {
  const lang = useLanguageStore((state) => state.lang);
  const reduced = usePrefersReducedMotion();
  const [selectedId, setSelectedId] = useState(HERO_SHOWCASE_TEMPLATES[0].id);
  const [active, setActive] = useState(false);
  const [inView, setInView] = useState(true);
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  const opener = useRef(null);
  const wrapperRef = useRef(null);
  const regionId = useId();

  const selected = useMemo(
    () => HERO_SHOWCASE_TEMPLATES.find((item) => item.id === selectedId) || HERO_SHOWCASE_TEMPLATES[0],
    [selectedId]
  );

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const changed = (event) => setCompact(event.matches);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);

  useEffect(() => {
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const close = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setActive(false);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }, []);

  const handleSelectTemplate = useCallback((item) => {
    setSelectedId(item.id);
    setActive(false);
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="public-invitation-demo"
      onKeyDown={(event) => {
        if (event.key === "Escape" && active) close();
      }}
    >
      <div id={regionId}>
        <DemoDevice
          copy={copy}
          lang={lang}
          selected={selected}
          onSelectTemplate={handleSelectTemplate}
          deviceName={deviceName}
          live={!compact || !active}
          interactive={active && !compact}
          autoPlay={!active && !reduced && inView}
          onToggleInteractive={() => (active ? close() : setActive(true))}
          onClose={close}
          openerRef={opener}
          ariaControls={!compact ? regionId : undefined}
          ariaHaspopup={compact ? "dialog" : undefined}
        />
      </div>
      <p className="public-demo-note">
        {copy("នេះជាគំរូសាកល្បងប៉ុណ្ណោះ — មិនទាន់បង្កើតកម្មវិធី ឬផ្ញើជូនភ្ញៀវពិតទេ។", "Sample event. Exploring it does not create an event or send invitations.")}
      </p>
      {compact && active && (
        <Modal
          isOpen
          onClose={close}
          size="full"
          title={copy(`សាកប្រើ${selected.labelKm}`, `Explore ${selected.labelEn}`)}
          closeLabel={copy("បិទគំរូ", "Close demo")}
          className="public-demo-modal"
        >
          <DemoDevice
            copy={copy}
            lang={lang}
            selected={selected}
            onSelectTemplate={handleSelectTemplate}
            deviceName={deviceName}
            interactive
            onClose={close}
            large
          />
        </Modal>
      )}
    </div>
  );
}
