import { scrollReveal } from "../animations/scrollReveal";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { GoldOrnamentDivider } from "../assets/decorations/RoyalDecorations";

export default function MemoryGallery({ event, copy }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [portalTarget, setPortalTarget] = useState(null);
  const closeRef = useRef(null);
  const isOpen = activeIndex !== null;
  useEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      trigger?.focus({ preventScroll: true });
    };
  }, [isOpen]);
  const photos = event.gallery;

  useEffect(() => {
    if (activeIndex === null) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") setActiveIndex((prev) => (prev + 1) % photos.length);
      if (e.key === "ArrowLeft") setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, photos.length]);

  const current = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <section id="lv-gallery" className="lv-section">
      <motion.div
        className="lv-block"
        {...scrollReveal}
      >
        <p className="lv-section-kicker">{copy("កម្រងអនុស្សាវរីយ៍", "MEMORIES")}</p>
        <h2 className="lv-section-title">{copy("រូបថតអនុស្សាវរីយ៍", "Photo Gallery")}</h2>

        <div className="lv-gallery-grid">
          {photos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              className="lv-gallery-card"
              onClick={(event) => {
                setPortalTarget(event.currentTarget.closest(".lv-page"));
                setActiveIndex(idx);
              }}
              aria-label={copy(`មើលរូបភាព ${idx + 1}`, `View photo ${idx + 1}`)}
            >
              <img
                src={photo.src}
                alt={copy(photo.captionKm, photo.captionEn)}
                loading="lazy"
                decoding="async"
                width="480"
                height="600"
              />
              <span className="lv-gallery-zoom" aria-hidden="true">
                <Maximize2 size={14} />
              </span>
            </button>
          ))}
        </div>

        <GoldOrnamentDivider />
      </motion.div>

      {portalTarget && createPortal(<AnimatePresence>
        {current && (
          <motion.div
            className="lv-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={copy("មើលរូបភាពធំ", "Photo lightbox")}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const buttons = event.currentTarget.querySelectorAll("button");
              const first = buttons[0], last = buttons[buttons.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
            onClick={() => setActiveIndex(null)}
          >
            <div className="lv-lightbox-inner" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                ref={closeRef}
                className="lv-lightbox-close"
                onClick={() => setActiveIndex(null)}
                aria-label={copy("បិទ", "Close")}
              >
                <X size={20} />
              </button>
              <motion.img
                key={current.id}
                initial={{ opacity: 0.65 }}
                animate={{ opacity: 1 }}
                src={current.src}
                alt={copy(current.captionKm, current.captionEn)}
                className="lv-lightbox-img"
              />
              <p className="lv-lightbox-caption">{copy(current.captionKm, current.captionEn)}</p>
              <div className="lv-lightbox-nav">
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex - 1 + photos.length) % photos.length)}
                  aria-label={copy("រូបមុន", "Previous photo")}
                >
                  <ChevronLeft size={20} />
                </button>
                <span>
                  {activeIndex + 1} / {photos.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex + 1) % photos.length)}
                  aria-label={copy("រូបបន្ទាប់", "Next photo")}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>, portalTarget)}
    </section>
  );
}
