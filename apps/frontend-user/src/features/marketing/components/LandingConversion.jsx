import { Link } from "react-router-dom";
import { ArrowUpRight, MessageSquare, Plus } from "lucide-react";
import { Aurora, BlurText, Magnet } from "@/shared/ui/vendor";
import LandingPackagePreview from "./LandingPackagePreview";

export default function LandingConversion({ copy }) {
  const questions = [
    [copy("អាចមើលគំរូដោយមិនចូលគណនីបានទេ?", "Can I preview a design without an account?"), copy("បាន។ មើលគំរូបង្ហាញសាធារណៈដោយមិនចូលគណនី។ អ្នកត្រូវចូលគណនីពេលបង្កើតសន្លឹកការរបស់អ្នក។", "Yes. Public demos are available without signing in. You will need an account to create your own invitation.")],
    [copy("តើអាចកែសម្រួលអ្វីខ្លះ?", "What can I personalize?"), copy("បញ្ចូលឈ្មោះ រូបភាព កាលបរិច្ឆេទ ព័ត៌មានគ្រួសារ កម្មវិធី និងទីតាំង។ ជម្រើសអាស្រ័យលើគំរូដែលអ្នកជ្រើសរើស។", "Add your names, photographs, date, family details, program and venue. Available options depend on the design you choose.")],
    [copy("ភ្ញៀវឆ្លើយតបនៅឯណា?", "Where do my guests RSVP?"), copy("ភ្ញៀវឆ្លើយតបនៅលើសន្លឹកការដែលបានផ្សព្វផ្សាយ តាមតំណភ្ជាប់ដែលអ្នកផ្ញើ។ គំរូបង្ហាញមិនផ្ញើ ឬរក្សាទុកការឆ្លើយតបទេ។", "Guests respond on the published invitation through the link you share. Demo forms do not send or save a real response.")],
    [copy("ការមើលគំរូបើកសិទ្ធិប្រើគំរូប្រណិតទេ?", "Does previewing unlock a premium design?"), copy("ការមើលគំរូអនុញ្ញាតឱ្យអ្នកស្វែងយល់ពីរចនាបទ។ គំរូប្រណិតតម្រូវឱ្យមានសិទ្ធិប្រើប្រាស់ និងការបញ្ជាក់ការទូទាត់។ មើលព័ត៌មានបច្ចុប្បន្នមុនជ្រើសរើស។", "A preview lets you explore the design. Premium templates require access and confirmed payment. Check current details before choosing.")],
    [copy("តើការទូទាត់ត្រូវបានបញ្ជាក់ដោយរបៀបណា?", "How is payment confirmed?"), copy("ធ្វើតាមការណែនាំនៅទំព័រទូទាត់។ ប្រព័ន្ធត្រូវពិនិត្យ និងបញ្ជាក់ការទូទាត់ មុនបើកសិទ្ធិប្រើប្រាស់។ ការផ្ញើព័ត៌មានទូទាត់មិនមែនជាការបញ្ជាក់ភ្លាមៗទេ។", "Follow the checkout instructions. Payment must be verified before premium access is activated; submitting payment details is not instant approval.")],
  ];
  return (
    <>
      <section className="kp-pricing-preview kp-section" aria-labelledby="kp-pricing-title">
        <div className="kp-section-heading">
          <div>
            <p className="kp-showcase-label">{copy("កញ្ចប់សេវាកម្ម", "Packages & access")}</p>
            <h2 id="kp-pricing-title">
              <BlurText
                text={copy("គំរូដែលអ្នកពេញចិត្ត។\nកញ្ចប់ដែលអ្នកត្រូវការ។", "The design you love.\nThe package you need.")}
                trigger="inView"
              />
            </h2>
          </div>
          <p>{copy("ស្វែងយល់ពីគំរូ និងកញ្ចប់សេវាកម្ម។ ពិនិត្យព័ត៌មានកញ្ចប់បច្ចុប្បន្ន និងសិទ្ធិរបស់អ្នកមុនបញ្ជាក់។", "Compare transparent packages and guest limits before checkout. Previewing a design never locks you in.")}</p>
        </div>

        <LandingPackagePreview copy={copy} />

        <div className="kp-pricing-preview-actions">
          <p>{copy("ជ្រើសរើសគំរូ ចូលគណនី រួចពិនិត្យតម្លៃ និងសិទ្ធិមុនបង្កើត។ ការមើលគំរូមិនបើកសិទ្ធិប្រណិតទេ។", "Choose a design, sign in, then review its price and your access before creating. A preview does not unlock premium access.")}</p>
          <div className="kp-actions">
            <Link to="/pricing" className="kp-button">
              {copy("ស្វែងយល់ពីកញ្ចប់ និងសិទ្ធិ", "Compare all packages")}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/contact" className="kp-text-link">{copy("សួរអំពីកញ្ចប់", "Ask about packages")}</Link>
          </div>
        </div>
      </section>

      <section className="kp-faq kp-section" aria-labelledby="kp-faq-title">
        <div>
          <p className="kp-showcase-label">{copy("សំណួរញឹកញាប់", "Clarity & trust")}</p>
          <h2 id="kp-faq-title">
            <BlurText
              text={copy("សំណួររបស់អ្នក។\nចម្លើយច្បាស់លាស់។", "Your questions,\nclearly answered.")}
              trigger="inView"
            />
          </h2>
        </div>
        <div className="kp-faq-list">
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<Plus size={18} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="kp-help-preview kp-section" aria-labelledby="kp-help-title">
        <div className="kp-help-mark" aria-hidden="true"><MessageSquare size={24} strokeWidth={1.5} /></div>
        <div>
          <h2 id="kp-help-title">{copy("ចង់បានការណែនាំបន្ថែម?", "A little guidance goes a long way.")}</h2>
          <p>{copy("សួរអំពីគំរូ កញ្ចប់ ឬរបៀបរៀបចំសន្លឹកការរបស់អ្នក។ ក្រុមការងាររីករាយស្វែងយល់ពីតម្រូវការរបស់អ្នក។", "Ask about designs, packages or setting up your invitation. Tell our team what you’re planning.")}</p>
        </div>
        <Link to="/contact" className="kp-button kp-button--outline">
          {copy("ទាក់ទងក្រុមការងារ", "Contact the team")}
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </section>

      <section className="kp-final" aria-labelledby="kp-final-title">
        <Aurora variant="emerald" opacity={0.78} />
        <div className="kp-final-inner">
          <h2 id="kp-final-title">
            <BlurText
              text={copy("ចាប់ផ្តើមថ្ងៃពិសេសរបស់អ្នក\nដោយការអញ្ជើញដ៏មានន័យ។", "Begin your celebration\nwith a thoughtful invitation.")}
              trigger="inView"
            />
          </h2>
          <p>{copy("ជ្រើសរើសគំរូដែលអ្នកពេញចិត្ត ហើយបញ្ចូលរឿងរ៉ាវរបស់អ្នក។", "Choose a design you love and make it part of your story.")}</p>
          <div className="kp-actions">
            <Magnet strength={0.18} maxOffset={7}>
              <Link to="/templates" className="kp-button kp-button--light">
                {copy("មើលគំរូសន្លឹកការ", "Explore templates")}
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </Magnet>
            <Link to="/app/events/new" className="kp-text-link">
              {copy("ចាប់ផ្តើមបង្កើត", "Start creating")}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
