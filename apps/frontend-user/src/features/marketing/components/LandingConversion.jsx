import { Link } from "react-router-dom";
import { ArrowUpRight, MessageSquare, Plus } from "lucide-react";
import { BlurText, Magnet, SpotlightCard } from "@/shared/ui/vendor";
import { CeremonialDivider, KbachCornerOrnament, KouprengCrestMark } from "@/shared/ui/KouprengOrnaments";
import AtelierBackdrop from "./AtelierBackdrop";
import LandingPackagePreview from "./LandingPackagePreview";

export default function LandingConversion({ copy }) {
  const questions = [
    [copy("តើខ្ញុំអាចចុចមើលគំរូធៀបជាមុន ដោយមិនទាន់ចូលគណនីបានទេ?", "Can I preview a design without an account?"), copy("បាន។ អ្នកអាចមើលគំរូធៀបការជាមុនបានដោយសេរី គ្រាន់តែពេលចាប់ផ្ដើមបង្កើតធៀបផ្ទាល់ខ្លួនទើបត្រូវចូលគណនី។", "Yes. Public demos are available without signing in. You will need an account to create your own invitation.")],
    [copy("តើខ្ញុំអាចកែអ្វីខ្លះនៅលើធៀបអញ្ជើញ?", "What can I personalize?"), copy("អ្នកអាចកែឈ្មោះកូនកំលោះ-កូនក្រមុំ ឈ្មោះលោកមេបា រូបថតអនុស្សាវរីយ៍ កាលបរិច្ឆេទ តារាងម៉ោងពិធី និងទីតាំងផែនទី ទៅតាមគំរូដែលអ្នកបានជ្រើសរើស។", "Add your names, photographs, date, family details, program and venue. Available options depend on the design you choose.")],
    [copy("ភ្ញៀវចូលឆ្លើយតប RSVP នៅត្រង់ណា?", "Where do my guests RSVP?"), copy("ភ្ញៀវអាចចុចបញ្ជាក់ការចូលរួមដោយផ្ទាល់នៅលើធៀបដែលអ្នកបានផ្ញើតំណភ្ជាប់ជូន។ ចំណែកគំរូសាកល្បងនៅលើទំព័រដើម គឺសម្រាប់មើលសាកប៉ុណ្ណោះ។", "Guests respond on the published invitation through the link you share. Demo forms do not send or save a real response.")],
    [copy("តើមើលគំរូប្រណីតជាមុន បានន័យថាអាចប្រើភ្លាមឬ?", "Does previewing unlock a premium design?"), copy("ការមើលគំរូជួយឱ្យអ្នកពិនិត្យមើលរចនាបទ និងពណ៌សម្បុរសិន។ គំរូប្រណីតតម្រូវឱ្យមានកញ្ចប់ ឬការទិញសិទ្ធិប្រើប្រាស់ និងការផ្ទៀងផ្ទាត់ការទូទាត់ជាមុន។", "A preview lets you explore the design. Premium templates require access and confirmed payment. Check current details before choosing.")],
    [copy("តើការបង់ប្រាក់ត្រូវបានផ្ទៀងផ្ទាត់យ៉ាងដូចម្ដេច?", "How is payment confirmed?"), copy("សូមធ្វើតាមជំហានទូទាត់នៅក្នុងគណនីរបស់អ្នក។ ក្រោយធនាគារ ឬប្រព័ន្ធផ្ទៀងផ្ទាត់រួចរាល់ កញ្ចប់របស់អ្នកនឹងដំណើរការជូនភ្លាម មិនមែនគ្រាន់តែផ្ញើរូបភាពវិក្កយបត្រហើយបើកស្វ័យប្រវត្តិទេ។", "Follow the checkout instructions. Payment must be verified before premium access is activated; submitting payment details is not instant approval.")],
  ];
  return (
    <>
      <section className="kp-pricing-preview kp-section" aria-labelledby="kp-pricing-title">
        <div className="kp-section-heading">
          <div>
            <p className="kp-showcase-label">{copy("តម្លៃ និងកញ្ចប់សេវាកម្ម", "Packages & access")}</p>
            <h2 id="kp-pricing-title">
              <BlurText
                text={copy("គំរូធៀបដែលអ្នកពេញចិត្ត\nជាមួយកញ្ចប់ដែលត្រូវនឹងតម្រូវការ។", "The design you love.\nThe package you need.")}
                trigger="inView"
              />
            </h2>
          </div>
          <p>{copy("ប្រៀបធៀបកញ្ចប់សេវាកម្ម និងចំនួនភ្ញៀវឱ្យច្បាស់មុនជ្រើសរើស។ ការមើលគំរូជាមុនមិនគិតថ្លៃអ្វីឡើយ។", "Compare transparent packages and guest limits before checkout. Previewing a design never locks you in.")}</p>
        </div>

        <LandingPackagePreview copy={copy} />

        <div className="kp-pricing-preview-actions">
          <p>{copy("ជ្រើសរើសគំរូ ចូលគណនី រួចពិនិត្យតម្លៃ និងសិទ្ធិប្រើប្រាស់មុនចាប់ផ្ដើម។", "Choose a design, sign in, then review its price and your access before creating. A preview does not unlock premium access.")}</p>
          <div className="kp-actions">
            <Link to="/pricing" className="kp-button">
              {copy("ប្រៀបធៀបកញ្ចប់ទាំងអស់", "Compare all packages")}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/contact" className="kp-text-link">{copy("សាកសួរអំពីកញ្ចប់", "Ask about packages")}</Link>
          </div>
        </div>
      </section>

      <section className="kp-faq kp-section" aria-labelledby="kp-faq-title">
        <div>
          <p className="kp-showcase-label">{copy("សំណួរដែលគេសួរញឹកញាប់", "Clarity & trust")}</p>
          <h2 id="kp-faq-title">
            <BlurText
              text={copy("ចម្ងល់របស់អ្នក\nមានចម្លើយច្បាស់លាស់។", "Your questions,\nclearly answered.")}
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

      <section className="kp-section kp-help-section" aria-labelledby="kp-help-title">
        <SpotlightCard className="kp-help-preview kp-help-preview--elevated">
          <div className="kp-help-mark" aria-hidden="true"><MessageSquare size={22} strokeWidth={1.6} /></div>
          <div>
            <h2 id="kp-help-title">{copy("ត្រូវការការណែនាំបន្ថែមមែនទេ?", "A little guidance goes a long way.")}</h2>
            <p>{copy("អាចសួរមកក្រុមការងារគូព្រេងបាន ប្រសិនបើអ្នកចង់ដឹងអំពីគំរូធៀប តម្លៃកញ្ចប់ ឬរបៀបរៀបចំពិធីរបស់អ្នក។", "Ask about designs, packages or setting up your invitation. Tell our team what you’re planning.")}</p>
          </div>
          <Link to="/contact" className="kp-button kp-button--outline">
            {copy("ទាក់ទងក្រុមការងារ", "Contact the team")}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </SpotlightCard>
      </section>

      <section className="kp-final" aria-labelledby="kp-final-title">
        <AtelierBackdrop variant="emerald" />
        <KbachCornerOrnament corner="top-left" size={44} className="kp-final-corner kp-final-corner--tl" />
        <KbachCornerOrnament corner="top-right" size={44} className="kp-final-corner kp-final-corner--tr" />
        <KbachCornerOrnament corner="bottom-left" size={44} className="kp-final-corner kp-final-corner--bl" />
        <KbachCornerOrnament corner="bottom-right" size={44} className="kp-final-corner kp-final-corner--br" />

        <div className="kp-final-inner">
          <span className="kp-final-crest" aria-hidden="true">
            <KouprengCrestMark size={40} />
          </span>
          <CeremonialDivider className="kp-final-divider" />
          <h2 id="kp-final-title">
            <BlurText
              text={copy("ចាប់ផ្ដើមរៀបចំថ្ងៃពិសេស\nជាមួយធៀបការឌីជីថលដ៏មានន័យ។", "Begin your celebration\nwith a thoughtful invitation.")}
              trigger="inView"
            />
          </h2>
          <p>{copy("ជ្រើសរើសគំរូធៀបដែលអ្នកពេញចិត្ត រួចសរសេររឿងរ៉ាវស្នេហារបស់អ្នកនៅថ្ងៃនេះ។", "Choose a design you love and make it part of your story.")}</p>
          <div className="kp-actions">
            <Magnet strength={0.18} maxOffset={7}>
              <Link to="/templates" className="kp-button kp-button--light">
                {copy("មើលគំរូធៀបអញ្ជើញ", "Explore templates")}
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </Magnet>
            <Link to="/app/events/new" className="kp-text-link">
              {copy("បង្កើតធៀបអញ្ជើញ", "Start creating")}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
