import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import InvitationDemo from "./InvitationDemo";
import "./LandingHero.css";

export default function LandingHero({ copy }) {
  return (
    <section className="kp-hero kp-hero--live" aria-labelledby="kp-hero-title">
      <div className="kp-hero-atelier-aura" aria-hidden="true">
        <svg className="kp-hero-arch-ornament" viewBox="0 0 640 640" fill="none">
          <path d="M96 580V290C96 164 196 64 320 64C444 64 544 164 544 290V580" stroke="currentColor" strokeWidth="1" />
          <path d="M124 580V296C124 185 212 96 320 96C428 96 516 185 516 296V580" stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 7" />
          <path d="M320 34L333 56L358 64L333 72L320 94L307 72L282 64L307 56L320 34Z" stroke="currentColor" strokeWidth="1" />
        </svg>
      </div>
      <div className="kp-hero-copy">
        <p className="kp-hero-kicker">
          <svg className="kp-hero-kicker-ornament" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M9 1.5L11.8 6.2L16.5 9L11.8 11.8L9 16.5L6.2 11.8L1.5 9L6.2 6.2L9 1.5Z" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="9" cy="9" r="2" fill="currentColor" />
          </svg>
          <span>{copy("ស្ទូឌីយ៉ូសំបុត្រអញ្ជើញឌីជីថលខ្មែរ", "Cambodian Digital Invitation Atelier")}</span>
        </p>

        <h1 id="kp-hero-title">
          <span>{copy("សំបុត្រអញ្ជើញបែបខ្មែរ", "Khmer invitations")}</span>{" "}
          <span>{copy("សម្រាប់ថ្ងៃពិសេសរបស់អ្នក", "for your celebration.")}</span>
        </h1>

        <p className="kp-hero-lead">
          {copy(
<<<<<<< HEAD
            "រចនាសំបុត្រអញ្ជើញ ផ្ញើជូនភ្ញៀវ និងតាមដានការឆ្លើយតប។",
            "Design your invitation, send it to guests, and track their replies."
=======
            "ជ្រើសរើសគំរូប្រណិត បញ្ចូលព័ត៌មានមង្គលការ និងផ្ញើតំណភ្ជាប់ទៅកាន់ភ្ញៀវដោយទំនុកចិត្ត។ គ្រប់គ្រងការឆ្លើយតបយ៉ាងងាយស្រួលនៅកន្លែងតែមួយ។",
            "Select an editorial Cambodian invitation, tailor your couple story and ceremony schedule, and follow guest RSVPs in one calm workspace."
>>>>>>> d3a162e8 (Update user interface/UI)
          )}
        </p>

        <div className="kp-actions">
          <Link to="/app/events/new" className="kp-button">
            {copy("បង្កើតសន្លឹកការ", "Create invitation")}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          <Link to="/templates" className="kp-text-link">
            {copy("មើលគំរូសំបុត្រអញ្ជើញ", "Explore templates")}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="kp-hero-live-art">
        <InvitationDemo copy={copy} />
      </div>

      <dl className="kp-hero-ledger" aria-label={copy("លក្ខណៈពិសេសចម្បង", "Core capabilities")}>
        <div className="kp-hero-ledger-item">
          <dt>{copy("ភាសា", "Bilingual")}</dt>
          <dd>{copy("ខ្មែរ និងអង់គ្លេស", "Khmer & English")}</dd>
        </div>
        <div className="kp-hero-ledger-item">
          <dt>{copy("ការអញ្ជើញ", "Delivery")}</dt>
          <dd>{copy("Telegram & Web", "Telegram & Web")}</dd>
        </div>
        <div className="kp-hero-ledger-item">
          <dt>{copy("ការតាមដាន", "Guest RSVP")}</dt>
          <dd>{copy("ចម្លើយភ្ញៀវផ្ទាល់", "Real-time replies")}</dd>
        </div>
      </dl>
    </section>
  );
}
