import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import PhoneFrame from "../../../shared/ui/PhoneFrame";
import { PHONE_PREVIEW } from "../../../shared/preview/previewDevices";
import { usePrefersReducedMotion } from "../../../shared/hooks/usePrefersReducedMotion";
import LandingPhoto from "./LandingPhoto";
import "./InvitationDemo.css";

function SamplePoster({ copy }) {
  return (
    <div className="public-demo-poster">
      <LandingPhoto
        src="/templates/khmer-floral-gold/phone-preview-440.webp"
        srcSet="/templates/khmer-floral-gold/phone-preview-440.webp 440w, /templates/khmer-floral-gold/phone-preview-880.webp 880w"
        sizes="(max-width: 767px) 300px, 360px"
        priority
        alt={copy("ក្របសន្លឹកការគំរូផ្កាមាសខ្មែរ", "Khmer Floral Gold invitation cover")}
      />
    </div>
  );
}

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
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const element = viewport.current;
    if (!element) return undefined;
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

  return (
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
    </div>
  );
}
