import { Globe2, Layers, Send, ShieldCheck } from "lucide-react";
import { BlurText, FadeContent, SpotlightCard } from "@/shared/ui/vendor";

export default function LandingPillars({ copy }) {
  const pillars = [
    {
      icon: Globe2,
      tag: copy("អក្សរសាស្ត្រខ្មែរ & អង់គ្លេស", "Bilingual Typography"),
      title: copy("រចនាឡើងសម្រាប់ភាសាខ្មែរ និងអង់គ្លេស", "Crafted for Khmer & English equally"),
      description: copy(
        "កំណត់គម្លាតអក្សរ កម្ពស់បន្ទាត់ និងពុម្ពអក្សរប្រណិត ដោយគ្មានការដាច់ស្រះ ឬជើងអក្សរឡើយ។",
        "Measured Khmer vowel spacing, line height, and Cormorant Editorial typography calibrated across every viewport."
      ),
    },
    {
      icon: Layers,
      tag: copy("បទពិសោធន៍បើកសន្លឹកការ", "Ceremonial Openings"),
      title: copy("ការបើកសន្លឹកការដ៏មានអារម្មណ៍", "Memorable folio & 3D reveals"),
      description: copy(
        "ពីស្រោមសំបុត្រត្រាប្រណិត ដល់ទំព័រសាច់រឿង និងតន្ត្រីផ្ទៃខាងក្រោយ ដែលគោរពការកំណត់ចលនា។",
        "From wax-sealed folios to choreographed garden scenes with synchronized soundtrack and reduced-motion fallbacks."
      ),
    },
    {
      icon: Send,
      tag: copy("Telegram & តំណភ្ញៀវផ្ទាល់", "Direct Guest Delivery"),
      title: copy("ផ្ញើតាម Telegram និងទទួល RSVP ផ្ទាល់", "Share links & track replies live"),
      description: copy(
        "បង្កើតតំណភ្ជាប់ផ្ទាល់ខ្លួនសម្រាប់ភ្ញៀវម្នាក់ៗ ព្រមទាំងពិនិត្យចំនួនកៅអី និងការរៀបចំតុ។",
        "Deliver personalized guest links through Telegram or web, then follow confirmations, party counts, and seating."
      ),
    },
    {
      icon: ShieldCheck,
      tag: copy("ការគ្រប់គ្រង USD / KHR", "Clear Event Accounting"),
      title: copy("កត់ត្រាថវិកា និងចំណងដៃច្បាស់លាស់", "Separate USD & KHR tracking"),
      description: copy(
        "រក្សាទុកចំណងដៃ ប្រាក់ដុល្លារ និងប្រាក់រៀលដោយឡែកពីគ្នា និងបោះពុម្ពរបាយការណ៍ជា PDF។",
        "Keep guest gifts and wedding expenses cleanly separated by USD and KHR with printable A4 financial summaries."
      ),
    },
  ];

  return (
    <section className="kp-pillars kp-section" aria-labelledby="kp-pillars-title">
      <div className="kp-section-heading">
        <div>
          <p className="kp-showcase-label">{copy("ហេតុអ្វីជ្រើសរើសគូព្រេង", "Why Koupreng")}</p>
          <h2 id="kp-pillars-title">
            <BlurText
              text={copy("ប្រណិតភាពនៃប្រពៃណី\nរួមជាមួយបច្ចេកវិទ្យាទំនើប។", "Ceremonial heritage,\nengineered for calm.")}
              trigger="inView"
            />
          </h2>
        </div>
        <p>
          {copy(
            "រាល់ចំណុចលម្អិតត្រូវបានរចនាឡើង ដើម្បីឱ្យម្ចាស់កម្មវិធី និងភ្ញៀវកិត្តិយសទទួលបានបទពិសោធន៍ល្អបំផុត។",
            "Every layer—from the guest's first tap to your seating chart—is built as one cohesive studio."
          )}
        </p>
      </div>

      <div className="kp-pillars-grid">
        {pillars.map((pillar, index) => {
          const Icon = pillar.icon;
          return (
            <FadeContent key={pillar.title} delay={index * 0.06} blur={false} className="kp-pillar-reveal">
              <SpotlightCard as="article" className="kp-pillar-card">
                <div className="kp-pillar-head">
                  <span className="kp-pillar-icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.65} />
                  </span>
                  <span className="kp-pillar-tag">{pillar.tag}</span>
                </div>
                <h3>{pillar.title}</h3>
                <p>{pillar.description}</p>
              </SpotlightCard>
            </FadeContent>
          );
        })}
      </div>
    </section>
  );
}
