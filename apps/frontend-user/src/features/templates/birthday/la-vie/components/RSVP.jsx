import { scrollReveal } from "../animations/scrollReveal";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Minus, Plus, Send } from "lucide-react";
import { GoldOrnamentDivider } from "../assets/decorations/RoyalDecorations";

export default function RSVP({ copy }) {
  const [name, setName] = useState("");
  const [attending, setAttending] = useState("YES");
  const [guests, setGuests] = useState(1);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [pending, setPending] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setInvalid(true);
      return;
    }
    setPending(true);
    timer.current = setTimeout(() => {
      setPending(false);
      setSubmitted(true);
    }, 350);
  };

  return (
    <section id="lv-rsvp" className="lv-section">
      <motion.div
        className="lv-block"
        {...scrollReveal}
      >
        <p className="lv-section-kicker">{copy("បញ្ជាក់ការចូលរួម", "RSVP")}</p>
        <h2 className="lv-section-title">{copy("សូមឆ្លើយតបការអញ្ជើញ", "Will You Join Us?")}</h2>

        <p className="lv-section-sub">{copy("សាកល្បងប៉ុណ្ណោះ។ ចម្លើយរបស់អ្នកបង្ហាញតែក្នុងទំព័រនេះ។", "Preview only. Your response stays on this page.")}</p>
        {submitted ? (
          <div className="lv-rsvp-done" role="status" aria-live="polite">
            <CheckCircle2 size={36} strokeWidth={1.5} aria-hidden="true" />
            <h3>{copy("សូមអរគុណសម្រាប់ការឆ្លើយតប!", "Thank you for your RSVP!")}</h3>
            <p>
              {attending === "YES"
                ? copy(
                    `យើងខ្ញុំទន្ទឹងរង់ចាំទទួលស្វាគមន៍ ${name} (${guests} នាក់) ក្នុងរាត្រីពិសេសនេះ។`,
                    `We look forward to celebrating with ${name} (${guests} ${guests > 1 ? "guests" : "guest"}).`
                  )
                : copy(
                    `សូមអរគុណ ${name} ដែលបានជូនដំណឹង។ យើងខ្ញុំនឹងនឹកដល់អ្នក។`,
                    `Thank you for letting us know, ${name}. You will be missed.`
                  )}
            </p>
            <button type="button" className="lv-gold-outline-btn" onClick={() => setSubmitted(false)}>
              {copy("កែប្រែចម្លើយ", "Update response")}
            </button>
          </div>
        ) : (
          <details className="lv-entry-form"><summary>{copy("ឆ្លើយតប", "Respond")}</summary>
          <form className="lv-form-card" onSubmit={handleSubmit}>
            <div className="lv-field">
              <label htmlFor="lv-rsvp-name">{copy("ឈ្មោះរបស់អ្នក", "Your name")} *</label>
              <input
                id="lv-rsvp-name"
                type="text"
                required
                value={name}
                onChange={(e) => { setName(e.target.value); setInvalid(false); }}
                placeholder={copy("បញ្ចូលឈ្មោះភ្ញៀវ…", "Enter your full name…")}
              />
            </div>

            <div className="lv-field">
              <span className="lv-field-label">{copy("ការចូលរួម", "Attendance")}</span>
              <div className="lv-radio-row" role="group" aria-label={copy("ការចូលរួម", "Attendance")}>
                <button
                  type="button"
                  aria-pressed={attending === "YES"}
                  className={`lv-choice-pill${attending === "YES" ? " is-active" : ""}`}
                  onClick={() => setAttending("YES")}
                >
                  {copy("ចូលរួមដោយរីករាយ", "Joyfully attending")}
                </button>
                <button
                  type="button"
                  aria-pressed={attending === "NO"}
                  className={`lv-choice-pill${attending === "NO" ? " is-active" : ""}`}
                  onClick={() => setAttending("NO")}
                >
                  {copy("សុំអភ័យទោស មិនអាចចូលរួម", "Unable to attend")}
                </button>
              </div>
            </div>

            {attending === "YES" && (
              <div className="lv-field">
                <span className="lv-field-label">{copy("ចំនួនអ្នកចូលរួម", "Number of guests")}</span>
                <div className="lv-stepper">
                  <button
                    type="button"
                    onClick={() => setGuests((g) => Math.max(1, g - 1))}
                    aria-label={copy("បន្ថយចំនួនភ្ញៀវ", "Decrease guests")}
                  >
                    <Minus size={16} />
                  </button>
                  <strong>{guests}</strong>
                  <button
                    type="button"
                    onClick={() => setGuests((g) => Math.min(6, g + 1))}
                    aria-label={copy("បន្ថែមចំនួនភ្ញៀវ", "Increase guests")}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            )}

            <div className="lv-field">
              <label htmlFor="lv-rsvp-note">{copy("កំណត់ចំណាំ (មិនចាំបាច់)", "Note / Dietary request (optional)")}</label>
              <input
                id="lv-rsvp-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={copy("ឧ. ម្ហូបបួស ឬសារផ្សេងៗ…", "e.g. Vegetarian meal or arrival note…")}
              />
            </div>

            {invalid && <p role="alert">{copy("សូមបញ្ចូលឈ្មោះរបស់អ្នក។", "Please enter your name.")}</p>}
            <button type="submit" disabled={pending} className="lv-gold-solid-btn">
              <Send size={16} aria-hidden="true" />
              <span>{pending ? copy("កំពុងបញ្ជាក់…", "Confirming…") : copy("ផ្ញើការបញ្ជាក់", "Confirm RSVP")}</span>
            </button>
          </form></details>
        )}

        <GoldOrnamentDivider />
      </motion.div>
    </section>
  );
}
