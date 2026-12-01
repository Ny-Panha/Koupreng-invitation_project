import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import InvitationDemo from "./InvitationDemo";
import "./LandingHero.css";

export default function LandingHero({ copy }) {
  return (
    <section className="kp-hero kp-hero--live" aria-labelledby="kp-hero-title">
      <div className="kp-hero-copy">
        <h1 id="kp-hero-title">
          <span>{copy("សំបុត្រអញ្ជើញបែបខ្មែរ", "Khmer invitations")}</span>{" "}
          <span>{copy("សម្រាប់ថ្ងៃពិសេសរបស់អ្នក", "for your celebration.")}</span>
        </h1>
        <p className="kp-hero-lead">
          {copy(
            "រចនាសំបុត្រអញ្ជើញ ផ្ញើជូនភ្ញៀវ និងតាមដានការឆ្លើយតប។",
            "Design your invitation, send it to guests, and track their replies."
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
