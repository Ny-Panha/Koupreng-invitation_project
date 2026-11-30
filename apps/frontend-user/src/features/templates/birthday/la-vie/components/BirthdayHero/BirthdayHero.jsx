import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import { GoldOrnamentDivider } from "../../assets/RoyalDecorations";

function computeRemaining(targetIso) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export default function BirthdayHero({ event, copy }) {
  const [timeLeft, setTimeLeft] = useState(() => computeRemaining(event.date.iso));

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft(computeRemaining(event.date.iso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [event.date.iso]);

  const units = [
    [timeLeft.days, copy("ថ្ងៃ", "Days")],
    [timeLeft.hours, copy("ម៉ោង", "Hours")],
    [timeLeft.minutes, copy("នាទី", "Mins")],
    [timeLeft.seconds, copy("វិនាទី", "Secs")],
  ];

  return (
    <section id="lv-hero" className="lv-section lv-hero">
      <motion.div
        className="lv-hero-inner"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="lv-hero-kicker">
          <Crown size={15} aria-hidden="true" />
          <span>{copy("រាត្រីខួបកំណើតដ៏ប្រណិត", "ROYAL CELEBRATION · LA VIE")}</span>
        </p>

        <h1 className="lv-hero-headline">
          {copy("រីករាយថ្ងៃខួបកំណើត", "BIRTHDAY PARTY")}
        </h1>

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

        <p className="lv-hero-welcome">
          {copy(event.celebrant.welcomeKm, event.celebrant.welcomeEn)}
        </p>

        <div className="lv-countdown" role="timer" aria-label={copy("រាប់ថយក្រោយដល់ថ្ងៃពិធី", "Countdown to celebration")}>
          {units.map(([val, label]) => (
            <div className="lv-countdown-cell" key={label}>
              <strong>{String(val).padStart(2, "0")}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>

        <GoldOrnamentDivider />
      </motion.div>
    </section>
  );
}
