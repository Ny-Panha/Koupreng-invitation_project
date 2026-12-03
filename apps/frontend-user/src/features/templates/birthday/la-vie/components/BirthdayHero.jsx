import Countdown from "./Countdown";
import { motion } from "framer-motion";
import { GoldOrnamentDivider } from "../assets/decorations/RoyalDecorations";

export default function BirthdayHero({ event, copy }) {
  return (
    <section id="lv-hero" className="lv-section lv-hero">
      <motion.div
        className="lv-hero-inner"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      >
        <h1 className="lv-hero-headline">BIRTHDAY PARTY</h1>
        <div className="lv-portrait-wrap">
          <div className="lv-portrait-ring">
            <img
              src={event.celebrant.portrait}
              alt={copy(event.celebrant.nameKm, event.celebrant.nameEn)}
              className="lv-portrait-img"
              width="320"
              height="320"
              loading="eager"
            />
          </div>
          <div className="lv-age-pill" aria-label={copy(event.celebrant.subtitleKm, event.celebrant.subtitleEn)}>
            <span>{copy(event.celebrant.ageKm, String(event.celebrant.age))}</span>
          </div>
          <div className="lv-name-banner">
            <strong>{copy(event.celebrant.nameKm, event.celebrant.nameEn)}</strong>
            <span>{copy(event.celebrant.subtitleKm, event.celebrant.subtitleEn)}</span>
          </div>
        </div>

        <img className="lv-feature-photo" src={event.celebrant.portrait} alt={copy(event.celebrant.nameKm, event.celebrant.nameEn)} />
        <p className="lv-hero-welcome">
          {copy(event.celebrant.welcomeKm, event.celebrant.welcomeEn)}
        </p>

        <p>{copy(event.date.displayKm, event.date.displayEn)}</p>
        <Countdown event={event} copy={copy} />

        <GoldOrnamentDivider />
      </motion.div>
    </section>
  );
}
