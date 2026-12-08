import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Aurora, Magnet, ShinyText, SplitText } from "@/shared/ui/vendor";
import InvitationDemo from "./InvitationDemo";
import "./LandingHero.css";

export default function LandingHero({ copy }) {
  const reduced = useReducedMotion();

  return (
    <section className="kp-hero kp-hero--live" aria-labelledby="kp-hero-title">
      <Aurora variant="silk" opacity={0.62} />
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
        </svg>
      </motion.div>

      <div className="kp-hero-copy">
        <motion.p
          className="kp-hero-kicker"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <svg className="kp-hero-kicker-ornament" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M9 1.5L11.8 6.2L16.5 9L11.8 11.8L9 16.5L6.2 11.8L1.5 9L6.2 6.2L9 1.5Z" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="9" cy="9" r="2" fill="currentColor" />
          </svg>
          <ShinyText text={copy("គូព្រេង · ស្ទូឌីយ៉ូធៀបការឌីជីថលខ្មែរ", "Cambodian Digital Invitation Atelier")} speed={5.5} />
        </motion.p>

        <h1 id="kp-hero-title">
          <SplitText
            text={copy(
              "ធៀបការឌីជីថលដ៏ស្រស់ស្អាត\nសម្រាប់ថ្ងៃមង្គលរបស់អ្នក។",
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
            "ជ្រើសរើសគំរូធៀបការបែបខ្មែរ និងអង់គ្លេស បំពេញព័ត៌មានពិធី រួចផ្ញើជូនភ្ញៀវតាម Telegram ឬតំណភ្ជាប់យ៉ាងងាយស្រួល ហើយតាមដានការឆ្លើយតបបានភ្លាមៗ។",
            "Design bespoke Khmer & English invitations, deliver personal guest links, and track every RSVP in calm editorial clarity."
          )}
        </motion.p>

        <motion.div
          className="kp-actions"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.55, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
          <Magnet strength={0.2} maxOffset={8}>
            <Link to="/app/events/new" className="kp-button">
              {copy("បង្កើតធៀបអញ្ជើញ", "Create invitation")}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </Magnet>
          <Link to="/templates" className="kp-text-link">
            {copy("មើលគំរូធៀបអញ្ជើញ", "Explore templates")}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </motion.div>
      </div>

      <motion.div
        className="kp-hero-live-art"
        initial={reduced ? false : { opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.72, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
      >
        <InvitationDemo copy={copy} />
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
    </section>
  );
}
