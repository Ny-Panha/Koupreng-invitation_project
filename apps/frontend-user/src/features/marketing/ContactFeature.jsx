import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, Send, LoaderCircle, MessageSquare, LayoutTemplate, Layers3 } from "lucide-react";
import { BlurText, ShinyText, SpotlightCard } from "@/shared/ui/vendor";
import { CeremonialDivider, KbachCornerOrnament, KouprengCrestMark } from "@/shared/ui/KouprengOrnaments";
import { api } from "../../shared/api/httpClient";
import { unwrap } from "../../shared/api/helpers";
import { useLanguageStore } from "../../stores/useLanguageStore";
import AtelierBackdrop from "./components/AtelierBackdrop";
import { initialContactForm, useContactDraft } from "./contactDraft";
import "./MarketingPages.css";

const limits = { name: 120, email: 255, phone: 30, plan: 120, message: 5000 };

export default function ContactFeature() {
  const lang = useLanguageStore((state) => state.lang);
  const copy = (km, en) => (lang === "en" ? en : km);
  const [formData, setFormData] = useContactDraft();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState(null);
  const [invalid, setInvalid] = useState({});
  const inFlight = useRef(false);
  const form = useRef(null);
  const acceptance = useRef(null);
  useEffect(() => { if (submitted) acceptance.current?.focus(); }, [submitted]);

  const labels = {
    name: copy("ឈ្មោះរបស់អ្នក", "Full name"),
    email: copy("អ៊ីមែល", "Email"),
    phone: copy("លេខទូរស័ព្ទ ឬ Telegram (បើមាន)", "Phone or Telegram (optional)"),
    plan: copy("ប្រធានបទ", "Topic"),
    message: copy("សារ ឬសំណួររបស់អ្នក", "Message"),
  };

  const fieldError = (key, code) =>
    code === "email"
      ? copy("សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។", "Enter a valid email address.")
      : code === "length"
        ? copy(`សូមសរសេរមិនឱ្យលើសពី ${limits[key]} តួអក្សរ។`, `Use no more than ${limits[key]} characters.`)
        : copy("សូមបំពេញប្រអប់នេះជាមុន។", "Please complete this field.");

  const update = (key, text) => {
    setFormData((current) => ({ ...current, [key]: text }));
    setInvalid((current) => ({ ...current, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (inFlight.current) return;
    const payload = Object.fromEntries(Object.entries(formData).map(([key, text]) => [key, text.trim()]));
    const errors = {};
    for (const key of ["name", "email", "phone", "plan", "message"]) {
      if (["name", "email", "message"].includes(key) && !payload[key]) errors[key] = "required";
      else if (payload[key].length > limits[key]) errors[key] = "length";
      else if (key === "email" && !form.current.elements.namedItem("email").validity.valid) errors[key] = "email";
    }
    setInvalid(errors);
    setFailure(null);
    if (Object.keys(errors).length) {
      form.current.elements.namedItem(Object.keys(errors)[0])?.focus();
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    try {
      const result = unwrap(await api.post("/v1/contact", payload, { skipAuth: true, suppressAuthRedirect: true }));
      if (result?.accepted !== true || result?.delivery !== "SMTP_ACCEPTED") throw new Error("Contact acceptance not acknowledged");
      setSubmitted(true);
      setFormData(initialContactForm);
    } catch (error) {
      setFailure(error?.status === 429 ? "rate" : "delivery");
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const attrs = (key) => ({
    id: `contact-${key}`,
    name: key,
    maxLength: limits[key],
    value: formData[key],
    onChange: (event) => update(key, event.target.value),
    "aria-invalid": invalid[key] ? "true" : undefined,
    "aria-describedby": invalid[key] ? `contact-${key}-error` : undefined,
  });

  const field = (key, children) => (
    <div className={`kp-contact-field${invalid[key] ? " kp-contact-field--invalid" : ""}`}>
      <label htmlFor={`contact-${key}`}>
        {labels[key]}
        {["name", "email", "message"].includes(key) && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {invalid[key] && <p id={`contact-${key}-error`} className="kp-field-error">{fieldError(key, invalid[key])}</p>}
    </div>
  );

  const guidance = (
    <section className="kp-contact-help" aria-labelledby="kp-contact-help-title">
      <h2 id="kp-contact-help-title">{copy("យើងអាចជួយណែនាំអ្វីខ្លះ?", "Where can we help?")}</h2>
      <div className="kp-contact-help-cards">
        <SpotlightCard className="kp-contact-help-card">
          <Link to="/templates">
            <span className="kp-contact-help-icon" aria-hidden="true"><LayoutTemplate size={18} /></span>
            <span>
              {copy("ស្វែងរកគំរូធៀបសម្រាប់ពិធី", "Find a design for your event")}
              <small>{copy("មើលរចនាបទ និងគំរូធៀបពេញលេញជាមុន", "Explore designs and complete demos")}</small>
            </span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </SpotlightCard>
        <SpotlightCard className="kp-contact-help-card">
          <Link to="/pricing">
            <span className="kp-contact-help-icon" aria-hidden="true"><Layers3 size={18} /></span>
            <span>
              {copy("ពិនិត្យតម្លៃ និងកញ្ចប់សេវាកម្ម", "Understand packages & access")}
              <small>{copy("ស្វែងយល់ពីចំនួនភ្ញៀវ និងមុខងារប្រើប្រាស់", "Review limits and included tools")}</small>
            </span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </SpotlightCard>
        <SpotlightCard className="kp-contact-help-card">
          <a href="#contact-form">
            <span className="kp-contact-help-icon" aria-hidden="true"><MessageSquare size={18} /></span>
            <span>
              {copy("សួរព័ត៌មានអំពីគូព្រេង", "Get help with Koupreng")}
              <small>{copy("សរសេរប្រាប់យើងពីសំណួរ ឬតម្រូវការរបស់អ្នក", "Tell us what you need a hand with")}</small>
            </span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </SpotlightCard>
      </div>
    </section>
  );

  return (
    <div className="kp-product-page kp-contact-page" lang={lang}>
      <AtelierBackdrop variant="contact" />
      <div className="kp-contact-layout">
        <section className="kp-contact-intro" aria-labelledby="kp-contact-title">
          <p className="kp-page-label kp-page-label--crest">
            <KouprengCrestMark size={18} />
            <ShinyText text={copy("ត្រៀមខ្លួនជួយអ្នកជានិច្ច", "Here for your next step")} speed={5.5} />
          </p>
          <h1 id="kp-contact-title">
            <BlurText text={copy("មានសំណួរ ឬចម្ងល់មែនទេ?\nយើងរីករាយជួយអ្នក។", "Have a question?\nWe’re happy to help.")} trigger="mount" />
          </h1>
          <p className="kp-contact-lead">
            {copy(
              "សួរព័ត៌មានអំពីគំរូធៀប កញ្ចប់សេវាកម្ម ឬរបៀបរៀបចំធៀបអញ្ជើញជាមួយគូព្រេង។ ប្រាប់យើងពីអ្វីដែលអ្នកកំពុងរៀបចំ ក្រុមការងារនឹងឆ្លើយតបតាមអ៊ីមែលដែលអ្នកបានផ្ដល់ជូន។",
              "Questions about a design, a package or your invitation? Tell us what you need a hand with and we will follow up by email."
            )}
          </p>
          <div className="kp-contact-intro-divider" aria-hidden="true">
            <CeremonialDivider />
          </div>
        </section>

        <section className="kp-contact-panel" id="contact-form" aria-labelledby="kp-contact-form-title">
          <KbachCornerOrnament corner="top-left" size={30} className="kp-contact-corner kp-contact-corner--tl" />
          <KbachCornerOrnament corner="top-right" size={30} className="kp-contact-corner kp-contact-corner--tr" />
          {submitted ? (
            <div ref={acceptance} tabIndex={-1} className="kp-contact-accepted" role="status" aria-live="polite">
              <CheckCircle2 size={44} strokeWidth={1.5} aria-hidden="true" />
              <h2 id="kp-contact-form-title">{copy("សូមអរគុណ! យើងបានទទួលសាររបស់អ្នកហើយ។", "Thank you. Message received.")}</h2>
              <p>
                {copy(
                  "សាររបស់អ្នកត្រូវបានបញ្ជូនទៅក្រុមការងារគូព្រេងរួចរាល់។ យើងនឹងប្រើប្រាស់អ៊ីមែលដែលអ្នកបានផ្ដល់ជូន ដើម្បីទាក់ទងឆ្លើយតបវិញ។",
                  "Your message has been accepted for delivery to our team. We’ll use the email you provided to respond."
                )}
              </p>
              <div className="kp-contact-accepted-actions">
                <button
                  type="button"
                  className="kp-button"
                  onClick={() => {
                    setSubmitted(false);
                    setFailure(null);
                    requestAnimationFrame(() => form.current?.elements.namedItem("name")?.focus());
                  }}
                >
                  {copy("ផ្ញើសារមួយទៀត", "Send another message")}
                </button>
                <Link to="/templates" className="kp-text-link">{copy("មើលគំរូធៀបអញ្ជើញ", "Explore invitation designs")}</Link>
              </div>
            </div>
          ) : (
            <form ref={form} onSubmit={submit} noValidate aria-busy={submitting}>
              <div className="kp-contact-form-head">
                <h2 id="kp-contact-form-title">{copy("ផ្ញើសារមកកាន់ក្រុមការងារ", "Send us a message")}</h2>
                <p className="kp-contact-form-note">
                  {copy("ព័ត៌មានដែលអ្នកបំពេញនឹងត្រូវរក្សាទុកបណ្ដោះអាសន្នរហូតដល់ការផ្ញើបានជោគជ័យ។", "Your entries stay safely preserved on this page while you compose your message.")}
                </p>
              </div>
              <fieldset disabled={submitting}>
                <legend className="sr-only">{copy("ព័ត៌មានទំនាក់ទំនង និងសាររបស់អ្នក", "Your contact information and message")}</legend>
                <div className="kp-contact-row">
                  {field("name", <input {...attrs("name")} type="text" required autoComplete="name" placeholder={copy("បញ្ចូលឈ្មោះរបស់អ្នក", "Your full name")} />)}
                  {field("email", <input {...attrs("email")} type="email" required autoComplete="email" inputMode="email" placeholder="you@example.com" />)}
                </div>
                <div className="kp-contact-row">
                  {field("phone", <input {...attrs("phone")} type="text" autoComplete="tel" placeholder={copy("លេខទូរស័ព្ទ ឬ @Telegram", "Phone number or @username")} />)}
                  {field(
                    "plan",
                    <select {...attrs("plan")}>
                      {[
                        ["General inquiry", copy("សំណួរទូទៅ", "General inquiry")],
                        ["Templates", copy("គំរូធៀបអញ្ជើញ", "Invitation designs")],
                        ["Packages", copy("តម្លៃ និងកញ្ចប់សេវាកម្ម", "Service packages")],
                        ["Technical help", copy("ជំនួយក្នុងការប្រើប្រាស់", "Help using Koupreng")],
                      ].map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  )}
                </div>
                {field("message", <textarea {...attrs("message")} rows={5} required placeholder={copy("សរសេរសំណួរ ឬរឿងដែលអ្នកចង់សួរមកកាន់យើង…", "What would you like to know?")} />)}
              </fieldset>
              {failure && (
                <p className="kp-contact-error" role="alert">
                  {failure === "rate"
                    ? copy("សូមរង់ចាំបន្តិចសិន រួចសាកផ្ញើម្ដងទៀត។ ព័ត៌មានដែលអ្នកបានសរសេរនៅរក្សាទុកដដែល។", "Please wait before sending again. Your entries are saved here.")
                    : copy("មិនអាចផ្ញើសារចេញបានទេនៅពេលនេះ។ ព័ត៌មានរបស់អ្នកនៅរក្សាទុកដដែល សូមព្យាយាមម្ដងទៀត។", "We could not send your message. Your entries are saved here; please try again.")}
                </p>
              )}
              <button type="submit" className="kp-button kp-contact-submit" disabled={submitting}>
                {submitting ? <LoaderCircle size={18} aria-hidden="true" className="kp-busy-icon" /> : <Send size={18} aria-hidden="true" />}
                {submitting ? copy("កំពុងផ្ញើ…", "Sending…") : copy("ផ្ញើសារ", "Send message")}
              </button>
            </form>
          )}
        </section>
        {guidance}
      </div>
    </div>
  );
}
