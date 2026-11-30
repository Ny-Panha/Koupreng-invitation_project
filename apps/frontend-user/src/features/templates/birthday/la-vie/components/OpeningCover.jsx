import { openingTiming } from "../animations/opening";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CONFETTI_PIECES } from "../animations/particles";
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
    setStage("glow");
    timers.current.push(
      setTimeout(() => setStage("opening"), openingTiming.unfold),
      setTimeout(() => setStage("saveTheDate"), openingTiming.portrait),
      setTimeout(() => setStage("confetti"), openingTiming.confetti),
      setTimeout(onOpened, openingTiming.enter)
    );
  };

  return (
    <motion.section
      className="lv-cover" data-stage={stage}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } }}
      aria-label={copy("ក្របសំបុត្រអញ្ជើញខួបកំណើត", "Birthday invitation envelope cover")}
    >
      {/* Envelope diagonal seam lines */}
      <div className={`lv-envelope-seams${["opening","saveTheDate","confetti"].includes(stage) ? " is-open" : ""}`} aria-hidden="true">
        <div className="lv-flap-top" />
        <svg className="lv-bottom-seams" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M-2 90 L48 49 Q50 47 52 49 L102 90" fill="none" stroke="#524746" strokeWidth=".9" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      <AnimatePresence mode="wait">
        {stage !== "saveTheDate" && stage !== "confetti" ? (
          <motion.div
            key="envelope"
            className="lv-cover-inner"
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.4 } }}
          >

            <div className={`lv-cover-top${stage === "opening" ? " is-lifting" : ""}`}>
              <svg className="lv-arched-svg" viewBox="0 0 340 86" aria-hidden="true">
                <defs>
                  <path id="lvArchPath" d="M 20,84 Q 170,-18 320,84" />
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
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <img className="lv-save-photo" src={event.celebrant.portrait} alt={copy(event.celebrant.nameKm, event.celebrant.nameEn)} />
            <div className="lv-poster-text">
              <h1>Save <i>the</i> Date</h1>
              <p>{copy(event.date.displayKm, event.date.displayEn)}</p>
            </div>
            <button type="button" className="lv-skip-btn" onClick={onOpened}>{copy("បន្ត", "Continue")}</button>
          </motion.div>
        )}
      </AnimatePresence>
      {(stage === "saveTheDate" || stage === "confetti") && <div className="lv-opening-shower" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: ((i * 37) % 100) + "%", backgroundColor: CONFETTI_PIECES[i % CONFETTI_PIECES.length].color, animationDelay: -((i * 71) % 103) / 31 + "s", animationDuration: 2 + ((i * 13) % 17) / 12 + "s" }} />)}
      </div>}
    </motion.section>
  );
}
