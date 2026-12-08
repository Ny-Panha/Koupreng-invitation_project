import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Magnet, ShinyText, SplitText } from "@/shared/ui/vendor";
import { KbachCornerOrnament, KouprengCrestMark } from "@/shared/ui/KouprengOrnaments";
import AtelierBackdrop from "./AtelierBackdrop";
import InvitationDemo from "./InvitationDemo";
import "./LandingHero.css";

export default function LandingHero({ copy }) {
  const reduced = useReducedMotion();

  return (
    <section className="kp-hero kp-hero--live" aria-labelledby="kp-hero-title">
      <AtelierBackdrop variant="hero" />

      <motion.div
        className="kp-hero-atelier-aura"
        aria-hidden="true"
        initial={reduced ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      >
        <svg className="kp-hero-arch-ornament" viewBox="0 0 640 640" fill="none">
          <path d="M96 580V290C96 164 196 64 320 64C444 64 544 164 544 290V580" stroke="currentColor" strokeWidth="1" />
          <path d="M124 580V296C124 185 212 96 320 96C428 96 516 185 516 296V580" stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 7" />
          <path d="M320 34L333 56L358 64L333 72L320 94L307 72L282 64L307 56L320 34Z" stroke="currentColor" strokeWidth="1" />
          <circle cx="320" cy="316" r="228" stroke="currentColor" strokeWidth="0.55" strokeOpacity="0.48" strokeDasharray="2 10" />
        </svg>
      </motion.div>

      <div className="kp-hero-copy">
        <motion.div
          className="kp-hero-kicker"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="kp-hero-kicker-crest" aria-hidden="true">
            <KouprengCrestMark size={20} />
          </span>
          <ShinyText text={copy("គូព្រេង · ស្ទូឌីយ៉ូធៀបការឌីជីថលខ្មែរ", "Cambodian Digital Invitation Atelier")} speed={5.5} />
        </motion.div>

        <h1 id="kp-hero-title">
          <SplitText
            text={copy(
              "ធៀបការឌីជីថលដ៏ប្រណីត\nសម្រាប់ថ្ងៃសិរីមង្គលរបស់អ្នក។",
              "Your Story.\nBeautifully Invited."
            )}
            trigger="mount"
            delay={42}
          />
        </h1>

        <motion.p
          className="kp-hero-lead"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {copy(
            "រៀបចំធៀបការខ្មែរ និងអង់គ្លេសយ៉ាងផ្ចិតផ្ចង់ បញ្ជូនតំណភ្ជាប់ជូនភ្ញៀវតាម Telegram ហើយតាមដានការឆ្លើយតបចូលរួមបានភ្លាមៗក្នុងកន្លែងតែមួយ។",
            "Design bespoke Khmer & English invitations, deliver personal guest links through Telegram or web, and track every RSVP with calm editorial clarity."
          )}
        </motion.p>

        <motion.div
          className="kp-actions"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.55, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
          <Magnet strength={0.2} maxOffset={8}>
            <Link to="/app/events/new" className="kp-button kp-button--hero">
              <span>{copy("បង្កើតធៀបអញ្ជើញ", "Create invitation")}</span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </Magnet>
          <Link to="/templates" className="kp-button kp-button--outline kp-button--hero-secondary">
            <Sparkles size={16} aria-hidden="true" />
            <span>{copy("មើលគំរូធៀបអញ្ជើញ", "Explore templates")}</span>
          </Link>
        </motion.div>

        <dl className="kp-hero-ledger" aria-label={copy("លក្ខណៈពិសេសចម្បង", "Core capabilities")}>
          <div className="kp-hero-ledger-item">
            <dt>{copy("ភាសាគាំទ្រ", "Bilingual")}</dt>
            <dd>{copy("ខ្មែរ និងអង់គ្លេស", "Khmer & English")}</dd>
          </div>
          <div className="kp-hero-ledger-item">
            <dt>{copy("ការផ្ញើធៀប", "Delivery")}</dt>
            <dd>{copy("Telegram & តំណភ្ជាប់ផ្ទាល់", "Telegram & Web")}</dd>
          </div>
          <div className="kp-hero-ledger-item">
            <dt>{copy("តាមដានភ្ញៀវ", "Guest RSVP")}</dt>
            <dd>{copy("ដឹងចំនួនចូលរួមភ្លាមៗ", "Real-time replies")}</dd>
          </div>
        </dl>
      </div>

      <motion.div
        className="kp-hero-live-art"
        initial={reduced ? false : { opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.72, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="kp-hero-stage-card">
          <KbachCornerOrnament corner="top-left" size={30} className="kp-hero-stage-corner kp-hero-stage-corner--tl" />
          <KbachCornerOrnament corner="bottom-right" size={30} className="kp-hero-stage-corner kp-hero-stage-corner--br" />
          <InvitationDemo copy={copy} />
        </div>
      </motion.div>
    </section>
  );
}
