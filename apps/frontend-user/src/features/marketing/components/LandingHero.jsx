import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import InvitationDemo from "./InvitationDemo";
import "./LandingHero.css";

export default function LandingHero({ copy }) {
  return (
    <section className="kp-hero kp-hero--live" aria-labelledby="kp-hero-title">
      <div className="kp-hero-copy">
        <p className="kp-hero-kicker">
          <span className="kp-hero-kicker-rule" aria-hidden="true" />
          <span>{copy("គូព្រេង · សិល្បៈសំបុត្រអញ្ជើញខ្មែរ", "Koupreng · Khmer Wedding Atelier")}</span>
        </p>
        <h1 id="kp-hero-title">
          <span>{copy("សំបុត្រអញ្ជើញដែលបង្ហាញ", "Invitations crafted")}</span>{" "}
          <span>{copy("រឿងរ៉ាវរបស់អ្នក។", "around your story.")}</span>
        </h1>
        <p className="kp-hero-lead">
          {copy(
            "ជ្រើសរើសគំរូប្រណិត បញ្ចូលព័ត៌មានមង្គលការ និងផ្ញើតំណភ្ជាប់ទៅកាន់ភ្ញៀវដោយទំនុកចិត្ត។ គ្រប់គ្រងការឆ្លើយតបយ៉ាងងាយស្រួលនៅកន្លែងតែមួយ។",
            "Select an editorial Cambodian invitation, tailor your couple story and ceremony schedule, and follow guest RSVPs in one calm workspace."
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
    </section>
  );
}
