import { Globe2, Layers, Send, ShieldCheck } from "lucide-react";
import { BlurText, FadeContent, ShinyText, SpotlightCard } from "@/shared/ui/vendor";
import { KbachCornerOrnament, KouprengCrestMark } from "@/shared/ui/KouprengOrnaments";

export default function LandingPillars({ copy }) {
  const pillars = [
    {
      index: "០១",
      indexEn: "01",
      icon: Globe2,
      tag: copy("អក្សរខ្មែរ & អង់គ្លេស", "Bilingual Typography"),
      title: copy("អក្សរខ្មែរ និងអង់គ្លេសស្អាតច្បាស់", "Crafted for Khmer & English equally"),
      description: copy(
        "ពុម្ពអក្សរខ្មែរ និងអង់គ្លេសត្រូវបានរៀបចំយ៉ាងយកចិត្តទុកដាក់ ឱ្យអានស្រួល និងស្រស់ស្អាតនៅលើគ្រប់អេក្រង់ទូរស័ព្ទ។",
        "Measured Khmer vowel spacing, line height, and Cormorant Editorial typography calibrated across every viewport."
      ),
    },
    {
      index: "០២",
      indexEn: "02",
      icon: Layers,
      tag: copy("ឈុតបើកធៀបការ", "Ceremonial Openings"),
      title: copy("បើកធៀបដោយភាពទាក់ទាញ", "Memorable folio & 3D reveals"),
      description: copy(
        "ពីក្របស្រោមធៀប ត្រាប្រណីត រហូតដល់រឿងរ៉ាវស្នេហា និងភ្លេងអមដំណើរដ៏កក់ក្ដៅ ដែលផ្តល់អារម្មណ៍ពិសេសដល់ភ្ញៀវកិត្តិយស។",
        "From wax-sealed folios to choreographed garden scenes with synchronized soundtrack and reduced-motion fallbacks."
      ),
    },
    {
      index: "០៣",
      indexEn: "03",
      icon: Send,
      tag: copy("Telegram & តំណភ្ជាប់ផ្ទាល់", "Direct Guest Delivery"),
      title: copy("ផ្ញើតាម Telegram និងដឹងចម្លើយភ្ញៀវភ្លាមៗ", "Share links & track replies live"),
      description: copy(
        "បង្កើតតំណភ្ជាប់ផ្ទាល់ខ្លួនសម្រាប់ភ្ញៀវម្នាក់ៗ ជួយឱ្យភ្ញៀវឆ្លើយតបបានរហ័ស និងងាយស្រួលដល់អ្នករៀបចំតុទទួលភ្ញៀវ។",
        "Deliver personalized guest links through Telegram or web, then follow confirmations, party counts, and seating."
      ),
    },
    {
      index: "០៤",
      indexEn: "04",
      icon: ShieldCheck,
      tag: copy("បញ្ជី USD & KHR", "Clear Event Accounting"),
      title: copy("កត់ត្រាថវិកា និងចំណងដៃ USD / KHR ដាច់ដោយឡែក", "Separate USD & KHR tracking"),
      description: copy(
        "បែងចែកបញ្ជីចំណងដៃ និងការចំណាយជាប្រាក់ដុល្លារ និងប្រាក់រៀលយ៉ាងត្រឹមត្រូវ ព្រមទាំងអាចទាញជារបាយការណ៍ PDF ទុកបាន។",
        "Keep guest gifts and wedding expenses cleanly separated by USD and KHR with printable A4 financial summaries."
      ),
    },
  ];

  return (
    <section className="kp-pillars kp-section" aria-labelledby="kp-pillars-title">
      <div className="kp-section-heading">
        <div>
          <p className="kp-showcase-label">{copy("ហេតុអ្វីគូស្វាមីភរិយាជ្រើសរើសគូព្រេង", "Why Koupreng")}</p>
          <h2 id="kp-pillars-title">
            <BlurText
              text={copy("រក្សាប្រពៃណីខ្មែរ\nជាមួយភាពងាយស្រួលសម័យថ្មី។", "Ceremonial heritage,\nengineered for calm.")}
              trigger="inView"
            />
          </h2>
        </div>
        <p>
          {copy(
            "គ្រប់ជំហានត្រូវបានគិតគូរយ៉ាងល្អិតល្អន់ ដើម្បីជួយឱ្យការអញ្ជើញ និងការទទួលភ្ញៀវកិត្តិយសរបស់អ្នករលូន និងមានសណ្ដាប់ធ្នាប់។",
            "Every layer—from the guest's first tap to your seating chart—is built as one cohesive studio."
          )}
        </p>
      </div>

      <div className="kp-pillars-showcase">
        <aside className="kp-pillars-manifesto" aria-label={copy("គុណតម្លៃគូព្រេង", "Koupreng craft promise")}>
          <KbachCornerOrnament corner="top-left" size={34} className="kp-manifesto-corner kp-manifesto-corner--tl" />
          <KbachCornerOrnament corner="bottom-right" size={34} className="kp-manifesto-corner kp-manifesto-corner--br" />
          <span className="kp-manifesto-crest" aria-hidden="true">
            <KouprengCrestMark size={38} />
          </span>
          <p className="kp-manifesto-eyebrow">
            <ShinyText text={copy("សិល្បៈ និងបច្ចេកវិទ្យា", "Culture meets craft")} speed={6} />
          </p>
          <h3>
            {copy(
              "ធៀបការប្រពៃណីខ្មែរ ដែលភ្ញៀវបើកមើលហើយចងចាំ",
              "Invitations your families are proud to send"
            )}
          </h3>
          <p className="kp-manifesto-copy">
            {copy(
              "មិនមែនគ្រាន់តែជាតំណភ្ជាប់ផ្ញើទៅភ្ញៀវនោះទេ ប៉ុន្តែជាផ្ទាំងសិល្បៈបង្ហាញពីការគោរព រាប់អាន និងភាពកក់ក្ដៅនៃពិធីមង្គលការរបស់អ្នក។",
              "Thoughtful Khmer honorifics, ceremonial timing, and refined motion come together so every guest feels genuinely welcomed."
            )}
          </p>
          <ul className="kp-manifesto-marks">
            <li>{copy("រក្សាទម្រង់គោរពអញ្ជើញតាមប្រពៃណី", "Authentic Cambodian wedding etiquette")}</li>
            <li>{copy("ស្អាតទាំង Light & Obsidian Dark Mode", "Calibrated for both Ivory & Dark viewing")}</li>
            <li>{copy("គាំទ្រការឆ្លើយតប និងផែនទីភ្ញៀវ", "Direct RSVP & venue directions")}</li>
          </ul>
        </aside>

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
                    <span className="kp-pillar-tag">
                      <span className="kp-pillar-num" aria-hidden="true">{copy(pillar.index, pillar.indexEn)}</span>
                      <span>{pillar.tag}</span>
                    </span>
                  </div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </SpotlightCard>
              </FadeContent>
            );
          })}
        </div>
      </div>
    </section>
  );
}
