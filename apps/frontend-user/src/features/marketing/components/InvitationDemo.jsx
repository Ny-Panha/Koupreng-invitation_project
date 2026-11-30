<<<<<<< HEAD
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Maximize2, Play, X } from "lucide-react";
=======
import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
>>>>>>> d3a162e8 (Update user interface/UI)
import PhoneFrame from "../../../shared/ui/PhoneFrame";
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

<<<<<<< HEAD
function DemoDevice({
  copy,
  lang,
  selected,
  onSelectTemplate,
  interactive = false,
  live = true,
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
=======
const COVER_HOLD_MS = 1000;
const WELCOME_HOLD_MS = 1200;
const SCROLL_SPEED_PX_PER_SEC = 208;
const BOTTOM_HOLD_MS = 1200;

export default function InvitationDemo({ copy, deviceName = PHONE_PREVIEW.name }) {
  const viewport = useRef(null);
  const iframe = useRef(null);
  const pausedRef = useRef(false);
  const [scale, setScale] = useState(0.65);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
>>>>>>> d3a162e8 (Update user interface/UI)
  const reduced = usePrefersReducedMotion();

  useLayoutEffect(() => {
    const element = viewport.current;
<<<<<<< HEAD
    if (!element) return;
=======
    if (!element) return undefined;
>>>>>>> d3a162e8 (Update user interface/UI)
    const fit = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setScale(Math.min(width / PHONE_PREVIEW.width, height / PHONE_PREVIEW.height, 1));
      }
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

<<<<<<< HEAD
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
        <div className="public-demo-switcher" role="group" aria-label={copy("ជ្រើសរើសគំរូសំបុត្រអញ្ជើញ", "Switch hero invitation preview")}>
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
                {activeItem && <span className="public-demo-switch-bg" aria-hidden="true" />}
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
              <span>{interactive ? copy("បិទគំរូ", "Close demo") : copy("សាកប្រើសំបុត្រអញ្ជើញគំរូ", "Try the invitation")}</span>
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
  const [selectedId, setSelectedId] = useState(HERO_SHOWCASE_TEMPLATES[0].id);
  const [active, setActive] = useState(false);
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  const opener = useRef(null);
  const regionId = useId();

  const selected = useMemo(
    () => HERO_SHOWCASE_TEMPLATES.find((item) => item.id === selectedId) || HERO_SHOWCASE_TEMPLATES[0],
    [selectedId]
  );

=======
  useEffect(() => {
    setReady(false);
    setFailed(false);
    let stopped = false;

    const timeout = window.setTimeout(() => {
      if (!stopped) {
        stopped = true;
        setFailed(true);
      }
    }, 20000);

    const poll = window.setInterval(() => {
      if (stopped) return;
      try {
        const doc = iframe.current?.contentDocument;
        if (doc?.querySelector('.kfg-invitation[data-template-renderer="khmer-floral-gold"]')) {
          stopped = true;
          window.clearTimeout(timeout);
          window.clearInterval(poll);
          setReady(true);
        }
        if (doc?.querySelector(".template-unavailable")) {
          stopped = true;
          window.clearTimeout(timeout);
          window.clearInterval(poll);
          setFailed(true);
        }
      } catch {
        /* Cross-origin/error navigation keeps poster fallback visible. */
      }
    }, 150);

    return () => {
      stopped = true;
      window.clearTimeout(timeout);
      window.clearInterval(poll);
    };
  }, [attempt]);

  // Auto-open cover, smoothly scroll through the invitation, then loop continuously
>>>>>>> d3a162e8 (Update user interface/UI)
  useEffect(() => {
    if (!ready || failed || reduced) return undefined;

    let cancelled = false;
    let rafId = 0;
    let openTimer = 0;
    let waitOpenPoll = 0;
    let restartTimer = 0;

    const startAutoScroll = () => {
      if (cancelled) return;
      let lastTime = 0;
      let currentY = 0;

      const step = (now) => {
        if (cancelled) return;
        const win = iframe.current?.contentWindow;
        const doc = iframe.current?.contentDocument;
        if (!win || !doc) return;

        if (!lastTime) {
          lastTime = now;
          currentY = win.scrollY || 0;
        }
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (!pausedRef.current) {
          const maxScroll = Math.max(0, (doc.documentElement?.scrollHeight || 0) - win.innerHeight);
          if (maxScroll > 20) {
            currentY = Math.min(maxScroll, (win.scrollY || currentY) + SCROLL_SPEED_PX_PER_SEC * dt);
            win.scrollTo({ top: currentY, behavior: "auto" });

            if (currentY >= maxScroll - 2) {
              restartTimer = window.setTimeout(() => {
                if (!cancelled) {
                  setAttempt((prev) => prev + 1);
                }
              }, BOTTOM_HOLD_MS);
              return;
            }
          }
        }
        rafId = window.requestAnimationFrame(step);
      };

      rafId = window.requestAnimationFrame(step);
    };

    let welcomeSkipTimer = 0;
    let welcomeSeen = false;

    const waitForContentAndScroll = () => {
      waitOpenPoll = window.setInterval(() => {
        if (cancelled) return;
        try {
          const doc = iframe.current?.contentDocument;
          if (!doc) return;

          if (doc.querySelector(".kfg-content")) {
            window.clearInterval(waitOpenPoll);
            window.clearTimeout(welcomeSkipTimer);
            startAutoScroll();
            return;
          }

          // Home Page demo only: auto-skip the welcome/calendar gate after a brief hold
          if (!welcomeSeen && doc.querySelector(".kfg-welcome-scene")) {
            welcomeSeen = true;
            welcomeSkipTimer = window.setTimeout(() => {
              if (cancelled) return;
              try {
                const currentDoc = iframe.current?.contentDocument;
                const skipBtn =
                  currentDoc?.querySelector(".kfg-skip-welcome") ||
                  currentDoc?.querySelector(".kfg-continue") ||
                  currentDoc?.querySelector(".kfg-skip-opening");
                skipBtn?.click();
              } catch {
                /* Ignore if iframe navigated away */
              }
            }, WELCOME_HOLD_MS);
          }
        } catch {
          window.clearInterval(waitOpenPoll);
        }
      }, 200);
    };

    openTimer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const doc = iframe.current?.contentDocument;
        const openBtn = doc?.querySelector(".kfg-open");
        if (openBtn && !openBtn.disabled) {
          openBtn.click();
        }
        waitForContentAndScroll();
      } catch {
        /* Ignore if iframe navigated away */
      }
    }, COVER_HOLD_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(openTimer);
      window.clearTimeout(welcomeSkipTimer);
      window.clearInterval(waitOpenPoll);
      window.clearTimeout(restartTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [ready, failed, reduced, attempt]);

  const handleSelectTemplate = useCallback((item) => {
    setSelectedId(item.id);
    setActive(false);
  }, []);

  return (
<<<<<<< HEAD
    <div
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
          onToggleInteractive={() => (active ? close() : setActive(true))}
          onClose={close}
          openerRef={opener}
          ariaControls={!compact ? regionId : undefined}
          ariaHaspopup={compact ? "dialog" : undefined}
        />
      </div>
      <p className="public-demo-note">
        {copy("គំរូបង្ហាញ មិនបង្កើតកម្មវិធី ឬផ្ញើទៅភ្ញៀវទេ។", "Sample event. Exploring it does not create an event or send invitations.")}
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
=======
    <div className="public-invitation-demo">
      <figure
        className="public-demo-device"
        data-interactive={true}
        data-straight={true}
        aria-label={deviceName}
      >
        <div className="public-demo-backdrop" aria-hidden="true" />

        <div ref={viewport} className="public-demo-viewport">
          <div
            className="public-demo-stage"
            style={{ width: PHONE_PREVIEW.width * scale, height: PHONE_PREVIEW.height * scale }}
            onMouseEnter={() => { pausedRef.current = true; }}
            onMouseLeave={() => { pausedRef.current = false; }}
            onTouchStart={() => { pausedRef.current = true; }}
            onTouchEnd={() => { pausedRef.current = false; }}
          >
            <PhoneFrame logicalViewport style={{ transform: `scale(${scale})` }}>
              {(!ready || failed) && <SamplePoster copy={copy} />}
              {!failed && (
                <iframe
                  key={attempt}
                  ref={iframe}
                  src={`/templates/khmer-floral-gold?embed=demo&lang=${copy("km", "en")}`}
                  title={copy("គំរូផ្កាមាសខ្មែរដែលអាចសាកប្រើបាន", "Interactive Khmer Floral Gold invitation sample")}
                  width={PHONE_PREVIEW.contentWidth}
                  height={PHONE_PREVIEW.contentHeight}
                  className={`public-demo-iframe${ready ? " is-ready" : ""}`}
                  aria-hidden={!ready}
                  tabIndex={ready ? 0 : -1}
                  onError={() => setFailed(true)}
                />
              )}
              {failed && (
                <div className="public-demo-state public-demo-state--error" role="alert">
                  <p>{copy("មិនអាចបើកគំរូនៅទីនេះបានទេ។", "The sample could not open here.")}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setFailed(false);
                      setAttempt((value) => value + 1);
                    }}
                  >
                    <RotateCcw size={18} aria-hidden="true" />
                    {copy("សាកម្ដងទៀត", "Try again")}
                  </button>
                </div>
              )}
            </PhoneFrame>
          </div>
        </div>
      </figure>
>>>>>>> d3a162e8 (Update user interface/UI)
    </div>
  );
}
