import { openingTiming } from "../animations/opening";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";
import { GoldWaxSeal } from "../assets/decorations/RoyalDecorations";

export default function OpeningCover({ event, lang, copy, onOpened }) {
  const [stage, setStage] = useState("sealed"); // sealed -> opening -> saveTheDate

  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const guest = new URLSearchParams(window.location.search).get("guest")?.trim();
  const handleOpen = () => {
    if (stage !== "sealed") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onOpened();
      return;
    }
    setStage("opening");
    timers.current.push(window.setTimeout(() => {
      setStage("saveTheDate");
    }, openingTiming.release));
    timers.current.push(window.setTimeout(() => {
      onOpened();
    }, openingTiming.revealComplete));
  };

  return (
    <motion.section
      className="lv-cover"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } }}
      aria-label={copy("ក្របសំបុត្រអញ្ជើញខួបកំណើត", "Birthday invitation envelope cover")}
    >
      {/* Envelope diagonal seam lines */}
      <div className={`lv-envelope-seams${stage !== "sealed" ? " is-open" : ""}`} aria-hidden="true">
        <div className="lv-flap-top" />
        <div className="lv-flap-bottom" />
      </div>

      <AnimatePresence mode="wait">
        {stage !== "saveTheDate" ? (
          <motion.div
            key="envelope"
            className="lv-cover-inner"
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.4 } }}
          >
            <span className="lv-cover-brand">La Vie</span>
            <div className={`lv-cover-top${stage === "opening" ? " is-lifting" : ""}`}>
              <svg className="lv-arched-svg" viewBox="0 0 340 86" aria-hidden="true">
                <defs>
                  <path id="lvArchPath" d="M 32,74 Q 170,12 308,74" />
                </defs>
                <text className="lv-arched-text">
                  <textPath href="#lvArchPath" startOffset="50%" textAnchor="middle">
                    {lang === "en" ? event.celebrant.titleEn : event.celebrant.titleKm}
                  </textPath>
                </text>
              </svg>
            </div>

            {/* Interactive Golden Wax Seal */}
            <div className="lv-seal-stage">
              <motion.button
                type="button"
                className="lv-wax-button"
                onClick={handleOpen}
                aria-label={copy("ចុចបើកសំបុត្រអញ្ជើញ", "Tap wax seal to open invitation")}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                animate={
                  stage === "opening"
                    ? { scale: 1.35, opacity: 0, rotate: 18 }
                    : { scale: 1 }
                }
                transition={
                  stage === "opening"
                    ? { duration: 0.55, ease: [0.16, 1, 0.3, 1] }
                    : { duration: 0.15 }
                }
              >
                <GoldWaxSeal monogram={event.monogram} />
              </motion.button>
              <span className="lv-tap-hint">
                <Sparkles size={13} aria-hidden="true" />
                <span>{copy("ចុចលើត្រាមាសដើម្បីបើកធៀប", "Tap the golden seal to open")}</span>
              </span>
            </div>

            {/* Bottom guest frame & date */}
            <div className="lv-cover-bottom">
              <p className="lv-cover-salutation">
                {copy(event.guest.salutationKm, event.guest.salutationEn)}
              </p>
              <div className="lv-guest-plaque">
                <span>{guest || copy(event.guest.nameKm, event.guest.nameEn)}</span>
              </div>
              <p className="lv-cover-date">
                {copy(event.date.displayKm, event.date.displayEn)}
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="save-the-date"
            className="lv-save-reveal"
            initial={{ opacity: 0, y: 42, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <img className="lv-save-portrait" src={event.celebrant.portrait} alt="" />
            <p className="lv-save-kicker">{copy("សូមចងចាំថ្ងៃពិសេស", "SAVE THE DATE")}</p>
            <h1 className="lv-save-date">{copy(event.date.displayKm, event.date.displayEn)}</h1>
            <p className="lv-save-name">
              {copy(event.celebrant.nameKm, event.celebrant.nameEn)}
            </p>
            <p className="lv-save-sub">
              {copy(event.celebrant.subtitleKm, event.celebrant.subtitleEn)}
            </p>
            <button type="button" className="lv-skip-btn" onClick={onOpened}>
              {copy("បន្តចូលកម្មវិធី", "Enter celebration")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
