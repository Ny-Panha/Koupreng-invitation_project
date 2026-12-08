import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, CalendarDays, MapPin, Heart, Check, Sparkles, Smartphone, Languages } from "lucide-react";
import { BlurText, TiltedCard } from "@/shared/ui/vendor";
import { SILK_HERITAGE_TEMPLATE as silk } from "../../templates/data/templatesData";
import { useLanguageStore } from "../../../stores/useLanguageStore";
import TemplateFirstPageStage from "../../templates/components/TemplateFirstPageStage";

export default function InvitationShowcase({ copy }) {
  const lang = useLanguageStore((state) => state.lang);
  const reduced = useReducedMotion();
  const [stage, setStage] = useState("details");
  const choices = [
    [
      "closed",
      copy("ឈុតបើកធៀប", "The arrival"),
      copy("ក្របធៀបការប្រពៃណី ដ៏ថ្លៃថ្នូរ។", "A ceremonial cover before the reveal."),
      copy("ផ្ទាំងក្របសូត្រពណ៌ក្រហមទុំ រំលេចដោយពណ៌មាស និងក្រដាសភ្លុក ផ្តល់ភាពទាក់ទាញភ្លាមៗមុនពេលភ្ញៀវចុចបើកមើល។", "A burgundy folio and warm ivory paper set the tone before your guest unseals the celebration."),
    ],
    [
      "open",
      copy("រឿងរ៉ាវគូស្វាមី", "Your story"),
      copy("ឈ្មោះគូស្វាមី រូបថត និងថ្ងៃមង្គល។", "Your names, portraits, and ceremony date."),
      copy("បញ្ចូលឈ្មោះកូនកំលោះ កូនក្រមុំ លោកមេបា រូបថតអនុស្សាវរីយ៍ និងពេលវេលាពិធី ឱ្យត្រូវតាមគ្រួសារទាំងសងខាង។", "Personalize couple portraits, Khmer & English family titles, and your full schedule in the studio."),
    ],
    [
      "details",
      copy("សម្រាប់ភ្ញៀវកិត្តិយស", "Guest experience"),
      copy("កម្មវិធី ផែនទី និងការឆ្លើយតប RSVP។", "Everything your guests need, in one scroll."),
      copy("ភ្ញៀវអាចមើលម៉ោងពិធីពេលព្រឹក-ល្ងាច បើក Google Maps ទៅដល់ទីតាំង និងបញ្ជាក់ការចូលរួមបានភ្លាមៗ។", "Guests read the morning & evening ceremony schedule, open directions, and confirm attendance effortlessly."),
    ],
  ];
  const current = choices.find(([key]) => key === stage);

  return (
    <section id="invitation-story" className="kp-showcase kp-section" aria-labelledby="kp-showcase-title">
      <div className="kp-showcase-visual" role="group" aria-label={copy("គំរូបង្ហាញសូត្រមង្គល", "Silk Heritage interactive anatomy")}>
        <div className="kp-anatomy-stage">
          <TiltedCard rotateAmplitude={4.5} scaleOnHover={1.015}>
            <div className="kp-showcase-frame" data-stage={stage}>
              <AnimatePresence mode="wait">
                {stage === "closed" ? (
                  <motion.div
                    key="closed"
                    className="kp-showcase-cover-wrap"
                    initial={reduced ? false : { opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <TemplateFirstPageStage
                      template={silk}
                      lang={lang}
                      compact
                      framed={false}
                      label={copy("ក្របធៀបការសូត្រមង្គល", "The Silk Heritage invitation cover")}
                    />
                    <span className="kp-showcase-seal" aria-hidden="true">
                      <Sparkles size={14} />
                      <span>{copy("បើកធៀបអញ្ជើញ", "Open invitation")}</span>
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key={stage}
                    className="kp-mini-invitation"
                    initial={reduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <p className="kp-mini-kicker">{copy("សូត្រមង្គល · SILK HERITAGE", "Silk Heritage")}</p>
                    {stage === "open" ? (
                      <>
                        <img
                          src={silk.mainImage}
                          width="960"
                          height="1440"
                          loading="lazy"
                          alt={copy("រូបថតគូស្នេហ៍គំរូ", "Sample couple portrait")}
                        />
                        <p className="kp-mini-names">{copy(silk.groom, silk.groomEn)} &amp; {copy(silk.bride, silk.brideEn)}</p>
                        <p className="kp-mini-date">{copy(silk.dateText, silk.dateTextEn)}</p>
                      </>
                    ) : (
                      <>
                        <p className="kp-mini-names">{copy("ដោយក្តីរីករាយ", "With joy, we invite you")}</p>
                        <div className="kp-mini-detail">
                          <CalendarDays aria-hidden="true" size={18} />
                          <div>
                            <strong>{copy("កម្មវិធីពិធី", "The celebration")}</strong>
                            <p>{copy(silk.dateText, silk.dateTextEn)}</p>
                            <p>{copy("១៧:០០ — ពិធីជប់លៀង", "17:00 — Evening reception")}</p>
                          </div>
                        </div>
                        <div className="kp-mini-detail">
                          <MapPin aria-hidden="true" size={18} />
                          <div>
                            <strong>{copy("ទីតាំងគំរូ", "Ceremony venue")}</strong>
                            <p>{copy(silk.venueName, silk.venueNameEn || silk.venueName)}</p>
                          </div>
                        </div>
                        <div className="kp-mini-detail">
                          <Heart aria-hidden="true" size={18} />
                          <div>
                            <strong>{copy("ការឆ្លើយតប RSVP", "RSVP")}</strong>
                            <p>{copy("ភ្ញៀវបញ្ជាក់ការចូលរួមផ្ទាល់តាមតំណភ្ជាប់", "Direct guest confirmation")}</p>
                          </div>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </TiltedCard>

          <dl className="kp-anatomy-specs" aria-label={copy("បទពិសោធន៍ភ្ញៀវ", "Guest experience")}>
            <div className="kp-anatomy-spec">
              <dt><Languages size={14} aria-hidden="true" /><span>{copy("ភាសា", "Language")}</span></dt>
              <dd>{copy("ខ្មែរ និងអង់គ្លេស", "Khmer and English")}</dd>
            </div>
            <div className="kp-anatomy-spec">
              <dt><Smartphone size={14} aria-hidden="true" /><span>{copy("ធៀបអញ្ជើញ", "Invitation")}</span></dt>
              <dd>{copy("បើកមើលងាយៗលើទូរស័ព្ទ", "Open on your phone")}</dd>
            </div>
            <div className="kp-anatomy-spec">
              <dt><Check size={14} aria-hidden="true" /><span>{copy("តំណភ្ជាប់ភ្ញៀវ", "Guest link")}</span></dt>
              <dd>{copy("ឆ្លើយតប RSVP + ផែនទីទីតាំង", "RSVP + Map directions")}</dd>
            </div>
          </dl>
        </div>
        <p className="kp-visual-note">{copy("រូបភាពគំរូ · អាចចុចមើលគំរូពេញលេញខាងស្ដាំ", "Sample illustration · Explore the working design in the full demo")}</p>
      </div>

      <div className="kp-showcase-copy">
        <p className="kp-showcase-label">{copy("ពីការអញ្ជើញ ដល់ថ្ងៃជួបជុំ", "From a link to a gathering")}</p>
        <h2 id="kp-showcase-title">
          <BlurText
            text={copy("ព័ត៌មានពិធីច្បាស់លាស់\nសម្រាប់ភ្ញៀវកិត្តិយស។", "The details they need.\nThe welcome you imagined.")}
            trigger="inView"
          />
        </h2>
        <div className="kp-stage-controls" role="group" aria-label={copy("ជ្រើសរើសផ្នែកគំរូ", "Choose a preview stage")}>
          {choices.map(([key, label]) => {
            const active = stage === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                aria-controls="kp-stage-copy"
                onClick={() => setStage(key)}
              >
                {active && !reduced && (
                  <motion.span
                    layoutId="kp-stage-tab-pill"
                    className="kp-stage-tab-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    aria-hidden="true"
                  />
                )}
                <span className="kp-stage-tab-text">{label}</span>
                {active && <Check size={15} className="kp-stage-tab-check" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <div id="kp-stage-copy" className="kp-stage-copy" aria-live="polite">
          <h3>{current[2]}</h3>
          <p>{current[3]}</p>
        </div>
        <Link to="/templates/silk-heritage" className="kp-text-link">
          {copy("មើលគំរូពេញលេញ", "View full interactive demo")}
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
