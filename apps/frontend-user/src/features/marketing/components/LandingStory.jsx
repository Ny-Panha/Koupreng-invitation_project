import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, LayoutTemplate, PencilLine, Send } from "lucide-react";
import { BlurText, FadeContent, SpotlightCard } from "@/shared/ui/vendor";
import { usePrefersReducedMotion } from "../../../shared/hooks/usePrefersReducedMotion";

export default function LandingStory({ copy }) {
  const timeline = useRef(null);
  const [active, setActive] = useState(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((entry) => entry.isIntersecting);
        if (current) setActive(Number(current.target.dataset.step));
      },
      { rootMargin: "-25% 0px -35%", threshold: 0.2 }
    );
    timeline.current?.querySelectorAll("[data-step]").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [reduced]);

  const steps = [
    [
      LayoutTemplate,
      copy("ជ្រើសរើសគំរូធៀប", "Choose a design"),
      copy("មើលគំរូធៀបការជាមុន រួចជ្រើសរើសស្ទីលដែលស័ក្ដិសមនឹងថ្ងៃមង្គលរបស់អ្នក។", "Explore complete interactive demos and choose the design that fits your ceremony."),
      "/templates",
    ],
    [
      PencilLine,
      copy("បំពេញព័ត៌មានពិធី", "Make it yours"),
      copy("បញ្ចូលឈ្មោះគូស្វាមី រូបភាព តារាងម៉ោងពិធី និងទីតាំងផែនទីក្នុងគណនីរបស់អ្នក។", "Add your couple names, photographs, bilingual schedule, and venue in Invitation Studio."),
      "/templates/browse",
    ],
    [
      Send,
      copy("ផ្ញើជូនភ្ញៀវ និងតាមដាន", "Share & follow replies"),
      copy("ផ្ញើតំណភ្ជាប់ជូនភ្ញៀវតាម Telegram ឬបណ្ដាញសង្គម រួចតាមដានចំនួនភ្ញៀវចូលរួមបានភ្លាមៗ។", "Publish personal guest links via Telegram or web and track every RSVP in real time."),
      "/templates/browse",
    ],
  ];

  return (
    <section className="kp-steps kp-section" aria-labelledby="kp-steps-title">
      <div className="kp-section-heading">
        <div>
          <p className="kp-showcase-label">{copy("ដំណើរការ ៣ ជំហានងាយៗ", "The creation flow")}</p>
          <h2 id="kp-steps-title">
            <BlurText
              text={copy("រៀបចំធៀបអញ្ជើញបានរហ័ស\nស្រស់ស្អាត និងមានរបៀបរៀបរយ។", "Three calm stages.\nOne unforgettable day.")}
              trigger="inView"
            />
          </h2>
        </div>
        <p>{copy("ចាប់ផ្ដើមពីគំរូដែលអ្នកស្រឡាញ់ បំពេញព័ត៌មានគ្រួសារ រួចចែករំលែកជូនភ្ញៀវបានភ្លាម។", "Start with a curated template, personalize every detail, and welcome your guests with clarity.")}</p>
      </div>

      <div className="kp-journey-wrap">
        <div className="kp-journey-rail" aria-hidden="true" />
        <ol ref={timeline} className="kp-journey">
          {steps.map(([Icon, title, text, path], index) => (
            <li key={title} data-step={index} data-active={!reduced && active === index}>
              <FadeContent delay={index * 0.08} blur={false}>
                <SpotlightCard className="kp-journey-card">
                  <div className="kp-journey-top">
                    <span className="kp-journey-badge">
                      <Icon size={20} strokeWidth={1.65} aria-hidden="true" />
                    </span>
                    <span className="kp-journey-index" aria-hidden="true">
                      {copy(`ជំហាន ${index + 1}`, `Step ${String(index + 1).padStart(2, "0")}`)}
                    </span>
                  </div>
                  <h3>
                    <Link to={path}>
                      <span>{title}</span>
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </Link>
                  </h3>
                  <p>{text}</p>
                </SpotlightCard>
              </FadeContent>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
