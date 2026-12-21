import { useEffect, useMemo, useRef, useState } from "react";
import { ImageOff, RotateCcw } from "lucide-react";
import { CANONICAL_TEMPLATE_PREVIEWS, resolveFirstPagePreview } from "../model/templateFirstPagePreviews";
import { readCreativeDocument } from "../creative/creativeDocument";
import "./TemplateFirstPageStage.css";

const LOGICAL_WIDTH = 390;
const LOGICAL_HEIGHT = 844;
const COVER_OPEN_SELECTORS = [
  ".kfg-open",
  ".sh-button.sh-button-light",
  ".rg-open",
  ".kc-opening button:not(.kc-opening__skip)",
  '[data-testid="golden-residence-open-btn"]',
  '[data-testid="khmer-grand-hall-open-btn"]',
  '[data-testid="angkor-sunrise-open-btn"]',
].join(", ");

function findScrollTarget(doc) {
  const root = doc.scrollingElement || doc.documentElement;
  if (root && root.scrollHeight > root.clientHeight + 24) {
    return root;
  }
  const candidates = doc.querySelectorAll("main, section, div");
  for (const el of candidates) {
    if (el.scrollHeight > el.clientHeight + 48) {
      const overflowY = doc.defaultView?.getComputedStyle(el)?.overflowY;
      if (overflowY === "auto" || overflowY === "scroll") {
        return el;
      }
    }
  }
  return root;
}

function safeFallbackPoster(template) {
  const candidate = template?.thumbnailUrl || template?.image;
  if (typeof candidate !== "string") return null;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.includes("\\") || trimmed.startsWith("//")) return null;
  if (/^\/(creative-assets|uploads|images|templates|invitations|facebook)\/[a-z0-9/_\-.]+$/i.test(trimmed) || /^https:\/\//i.test(trimmed)) {
    return { src: trimmed };
  }
  return null;
}

export default function TemplateFirstPageStage({
  template,
  lang = "km",
  interactive = false,
  live = interactive,
  autoPlay = false,
  onAutoCycleComplete,
  deferLoad = false,
  priority = false,
  compact = false,
  framed = true,
  className = "",
  iframeClassName = "",
  onExitInteractive,
  label,
}) {
  const preview = useMemo(() => {
    const resolved = resolveFirstPagePreview(template, lang, compact);
    const isCreative = template?.creativeVersionId != null || template?.creativeDocument != null;
    const native = isCreative && readCreativeDocument(template.creativeDocument)?.nativeRenderer;
    if (!resolved.poster) {
      const fallbackPoster = safeFallbackPoster(template);
      if (fallbackPoster || isCreative) {
        return {
          ...resolved,
          poster: fallbackPoster,
          isRealRendererPreview: isCreative || resolved.isRealRendererPreview,
          readySelector: native ? CANONICAL_TEMPLATE_PREVIEWS[native].readySelector
            : isCreative ? ".creative-invitation, [data-template-renderer]" : resolved.readySelector,
        };
      }
    }
    return resolved;
  }, [template, lang, compact]);
  return <FirstPageViewport
    key={`${preview.embedUrl}:${interactive}`}
    preview={preview}
    lang={lang}
    interactive={interactive}
    live={live}
    autoPlay={autoPlay}
    onAutoCycleComplete={onAutoCycleComplete}
    deferLoad={deferLoad}
    priority={priority}
    framed={framed}
    className={className}
    iframeClassName={iframeClassName}
    onExitInteractive={onExitInteractive}
    label={label || template?.name || template?.style}
  />;
}

function FirstPageViewport({
  preview, lang, interactive, live, autoPlay, onAutoCycleComplete, deferLoad, priority, framed, className, iframeClassName, onExitInteractive, label,
}) {
  const viewportRef = useRef(null);
  const iframeRef = useRef(null);
  const [scale, setScale] = useState(0.75);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [posterBroken, setPosterBroken] = useState(false);
  const [frameSrcReady, setFrameSrcReady] = useState(() => !deferLoad || interactive);

  const copy = (km, en) => (lang === "en" ? en : km);
  const templateName = label || copy("គំរូធៀបអញ្ជើញ", "Invitation design");
  const canLoad = live && Boolean(preview.embedUrl);

  useEffect(() => {
    if (!canLoad || failed) return undefined;
    if (!deferLoad || interactive) {
      setFrameSrcReady(true);
      return undefined;
    }
    setFrameSrcReady(false);
    let cancelled = false;
    let idleId;
    let fallbackTimer;
    const rafId = window.requestAnimationFrame(() => {
      const activate = () => {
        if (!cancelled) setFrameSrcReady(true);
      };
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(activate, { timeout: 180 });
      } else {
        fallbackTimer = window.setTimeout(activate, 120);
      }
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (idleId !== undefined && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
    };
  }, [canLoad, failed, deferLoad, interactive]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const fit = () => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (width > 0 && height > 0) {
        setScale(Math.min(width / LOGICAL_WIDTH, height / LOGICAL_HEIGHT, 1.25));
      }
    };
    fit();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", fit);
      return () => window.removeEventListener("resize", fit);
    }
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!canLoad || failed || !frameSrcReady) {
      setReady(false);
      return;
    }

    setReady(false);
    let previewDocument;
    const imageFailed = (event) => {
      if (event.target?.tagName === "IMG") setFailed(true);
    };
    const timeout = window.setTimeout(() => setFailed(true), 18000);
    const poll = window.setInterval(() => {
      try {
        const doc = iframeRef.current?.contentDocument;
        if (!doc || doc.readyState === "loading") return;
        if (previewDocument !== doc) {
          previewDocument?.removeEventListener("error", imageFailed, true);
          previewDocument = doc;
          doc.addEventListener("error", imageFailed, true);
        }
        if (doc.querySelector(".kp-template-unavailable, main.public-state")) {
          setFailed(true);
          return;
        }
        const matched = doc.querySelector(preview.readySelector);
        if (!matched?.firstElementChild || matched.querySelector(".k-loading-region")) return;
        if (matched.querySelector('[role="alert"]')) {
          setFailed(true);
          return;
        }
        const images = [...matched.querySelectorAll("img")];
        if (images.some((img) => img.complete && img.naturalWidth === 0)) {
          setFailed(true);
          return;
        }
        if (images.some((img) => img.loading !== "lazy" && !img.complete) || doc.fonts?.status === "loading") return;
        window.clearTimeout(timeout);
        window.clearInterval(poll);
        setReady(true);
      } catch {
        // The timeout retains the fallback if the demo is inaccessible.
      }
    }, 150);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(poll);
      previewDocument?.removeEventListener("error", imageFailed, true);
    };
  }, [canLoad, failed, frameSrcReady, preview.readySelector, attempt]);

  const onAutoCycleCompleteRef = useRef(onAutoCycleComplete);
  useEffect(() => {
    onAutoCycleCompleteRef.current = onAutoCycleComplete;
  }, [onAutoCycleComplete]);

  // Auto-open cover and gently auto-scroll the opened invitation for showcase demos
  useEffect(() => {
    if (!autoPlay || interactive || !ready || failed) return undefined;
    let cancelled = false;
    let scrollRafId = 0;
    let scrollStartTimer;
    let pauseUntil = 0;
    let boundDoc = null;

    const pauseAutoScroll = () => {
      pauseUntil = performance.now() + 3000;
    };

    const bindUserScrollPause = (doc) => {
      if (!doc || boundDoc === doc) return;
      if (boundDoc) {
        boundDoc.removeEventListener("wheel", pauseAutoScroll, { passive: true });
        boundDoc.removeEventListener("touchstart", pauseAutoScroll, { passive: true });
        boundDoc.removeEventListener("pointerdown", pauseAutoScroll, { passive: true });
      }
      boundDoc = doc;
      doc.addEventListener("wheel", pauseAutoScroll, { passive: true });
      doc.addEventListener("touchstart", pauseAutoScroll, { passive: true });
      doc.addEventListener("pointerdown", pauseAutoScroll, { passive: true });
    };

    const muteFrameMedia = (doc) => {
      doc.querySelectorAll("audio, video").forEach((media) => {
        media.muted = true;
      });
    };

    try {
      bindUserScrollPause(iframeRef.current?.contentDocument);
    } catch {
      // Ignore inaccessible iframe
    }

    const openTimer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const doc = iframeRef.current?.contentDocument;
        if (!doc) return;
        bindUserScrollPause(doc);
        muteFrameMedia(doc);
        const openBtn = doc.querySelector(COVER_OPEN_SELECTORS);
        if (openBtn && !openBtn.disabled) {
          openBtn.click();
        }
      } catch {
        // Ignore inaccessible iframe
      }

      // After opening animation completes, gently loop-scroll through the selected invitation
      scrollStartTimer = window.setTimeout(() => {
        if (cancelled) return;
        let lastTime = performance.now();
        let direction = 1;

        const stepScroll = (now) => {
          if (cancelled) return;
          const dt = Math.min(50, now - lastTime) / 1000;
          lastTime = now;

          try {
            const doc = iframeRef.current?.contentDocument;
            if (doc) {
              bindUserScrollPause(doc);
              muteFrameMedia(doc);
              const vh = doc.defaultView?.innerHeight || LOGICAL_HEIGHT;
              doc.querySelectorAll('[data-scroll-reveal="pending"]').forEach((el) => {
                const rect = el.getBoundingClientRect();
                if (rect.top < vh * 1.1 && rect.bottom > 0) {
                  el.dataset.scrollReveal = "visible";
                }
              });

              if (now >= pauseUntil) {
                const target = findScrollTarget(doc);
                if (target) {
                  const maxScroll = Math.max(0, target.scrollHeight - target.clientHeight);
                  if (maxScroll > 0) {
                    const speed = direction === 1 ? 58 : 220;
                    const nextTop = target.scrollTop + direction * speed * dt;
                    if (direction === 1 && nextTop >= maxScroll) {
                      target.scrollTop = maxScroll;
                      direction = -1;
                      pauseUntil = now + 1500;
                      onAutoCycleCompleteRef.current?.();
                    } else if (direction === -1 && nextTop <= 0) {
                      target.scrollTop = 0;
                      direction = 1;
                      pauseUntil = now + 1200;
                    } else {
                      target.scrollTop = Math.max(0, Math.min(maxScroll, nextTop));
                    }
                  }
                }
              }
            }
          } catch {
            return;
          }

          scrollRafId = window.requestAnimationFrame(stepScroll);
        };

        scrollRafId = window.requestAnimationFrame(stepScroll);
      }, 2200);
    }, 1600);

    return () => {
      cancelled = true;
      window.clearTimeout(openTimer);
      window.clearTimeout(scrollStartTimer);
      if (scrollRafId) window.cancelAnimationFrame(scrollRafId);
      if (boundDoc) {
        boundDoc.removeEventListener("wheel", pauseAutoScroll, { passive: true });
        boundDoc.removeEventListener("touchstart", pauseAutoScroll, { passive: true });
        boundDoc.removeEventListener("pointerdown", pauseAutoScroll, { passive: true });
      }
    };
  }, [autoPlay, interactive, ready, failed]);

  useEffect(() => {
    if (!interactive || !ready) return;
    const frame = iframeRef.current;
    const doc = frame?.contentDocument;
    if (!doc) return;
    const handleEscape = (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        onExitInteractive?.();
      }
    };
    doc.addEventListener("keydown", handleEscape);
    return () => doc.removeEventListener("keydown", handleEscape);
  }, [interactive, ready, onExitInteractive]);

  return (
    <div
      className={`kp-first-page-stage${framed ? " is-framed" : ""}${interactive ? " is-interactive" : ""} ${className}`.trim()}
      data-template-canonical={preview.canonical || undefined}
      data-renderer-backed={preview.isRealRendererPreview ? "true" : "false"}
    >
      <div ref={viewportRef} className="kp-first-page-viewport">
        <div
          className="kp-first-page-canvas"
          style={{
            width: `${LOGICAL_WIDTH}px`,
            height: `${LOGICAL_HEIGHT}px`,
            transform: `translate(-50%, -50%) scale(${scale})`,
          }}
        >
          {(!ready || failed || !canLoad) && (
            preview.poster && !posterBroken ? (
              <img
                className="kp-first-page-poster"
                src={preview.poster.src}
                srcSet={preview.poster.srcSet}
                sizes={preview.poster.sizes}
                width={LOGICAL_WIDTH}
                height={LOGICAL_HEIGHT}
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : undefined}
                decoding="async"
                alt={templateName}
                onError={() => setPosterBroken(true)}
              />
            ) : (
              <div className="kp-first-page-unavailable">
                <ImageOff size={28} aria-hidden="true" />
                <span>{copy("រូបភាពគំរូមិនទាន់មាន", "Preview unavailable")}</span>
              </div>
            )
          )}

          {canLoad && !failed && (
            <iframe
              key={`${preview.embedUrl}:${attempt}`}
              ref={iframeRef}
              src={frameSrcReady ? preview.embedUrl : undefined}
              title={`${templateName} · ${copy("គំរូផ្ទាល់", "Live preview")}`}
              width={LOGICAL_WIDTH}
              height={LOGICAL_HEIGHT}
              className={`kp-first-page-iframe${ready ? " is-ready" : ""} ${iframeClassName}`.trim()}
              aria-hidden={!(interactive || autoPlay) || !ready}
              tabIndex={(interactive || autoPlay) && ready ? 0 : -1}
              inert={!(interactive || autoPlay) || !ready}
              sandbox="allow-scripts allow-same-origin"
              allow="autoplay 'none'"
              onError={() => setFailed(true)}
            />
          )}
        </div>
        {interactive && canLoad && !ready && !failed && (
            <div className="kp-first-page-overlay" role="status">
              <span className="kp-first-page-pill">{copy("កំពុងបើកគំរូផ្ទាល់…", "Loading live preview…")}</span>
            </div>
        )}

        {interactive && (failed || !canLoad) && (
            <div className="kp-first-page-overlay is-error" role="alert">
              <p>{copy("មិនអាចផ្ទុកគំរូផ្ទាល់បានទេ។", "Live preview could not load.")}</p>
              {canLoad && <button
                type="button"
                className="kp-first-page-retry"
                onClick={() => {
                  setFailed(false);
                  setAttempt((n) => n + 1);
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>{copy("សាកម្ដងទៀត", "Retry")}</span>
              </button>}
            </div>
        )}
      </div>
    </div>
  );
}
