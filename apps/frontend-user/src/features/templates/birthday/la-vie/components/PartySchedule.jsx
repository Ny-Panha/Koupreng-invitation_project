import { scrollReveal } from "../animations/scrollReveal";
import Venue from "./Venue";
import { motion } from "framer-motion";
import { CalendarDays, Utensils, Cake, Music, Sparkles } from "lucide-react";
import { GoldOrnamentDivider } from "../assets/decorations/RoyalDecorations";

const ICONS = {
  utensils: Utensils,
  cake: Cake,
  music: Music,
  sparkles: Sparkles,
};

const WEEKDAYS_KM = ["អា", "ច", "អ", "ព", "ព្រ", "សុ", "ស"];
const WEEKDAYS_EN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function PartySchedule({ event, lang, copy }) {
  const { year, monthIndex, dayOfMonth } = event.date;
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const weekdays = lang === "en" ? WEEKDAYS_EN : WEEKDAYS_KM;

  return (
    <>
      {/* Calendar & Location */}
      <section id="lv-calendar" className="lv-section">
        <motion.div
          className="lv-block"
          {...scrollReveal}
        >
          <p className="lv-section-kicker">{copy("កាលបរិច្ឆេទ និងទីតាំង", "DATE & VENUE")}</p>
          <h2 className="lv-section-title">{copy(event.date.monthLabelKm, event.date.monthLabelEn)}</h2>

          <div className="lv-calendar-card">
            <div className="lv-cal-grid lv-cal-weekdays">
              {weekdays.map((day, idx) => (
                <span key={idx}>{day}</span>
              ))}
            </div>
            <div className="lv-cal-grid lv-cal-days">
              {cells.map((day, idx) => (
                <span
                  key={idx}
                  className={`lv-cal-day${day === dayOfMonth ? " is-target" : ""}${day === null ? " is-empty" : ""}`}
                >
                  {day ?? ""}
                </span>
              ))}
            </div>
          </div>

          <Venue event={event} copy={copy} />

          <GoldOrnamentDivider />
        </motion.div>
      </section>

      {/* Schedule Timeline (S-Curve inspired alternating rhythm) */}
      <section id="lv-schedule" className="lv-section">
        <motion.div
          className="lv-block"
          {...scrollReveal}
        >
          <p className="lv-section-kicker">{copy("កម្មវិធីរាត្រី", "THE EVENING")}</p>
          <h2 className="lv-section-title">{copy("លំហូរកម្មវិធី", "Event Schedule")}</h2>

          <div className="lv-date-pill">
            <CalendarDays size={15} aria-hidden="true" />
            <span>{copy(`${event.date.pillDayKm} · ${event.date.pillDateKm}`, `${event.date.pillDayEn} · ${event.date.pillDateEn}`)}</span>
          </div>

          <ol className="lv-timeline">
            {event.schedule.map((item, idx) => {
              const Icon = ICONS[item.icon] || Sparkles;
              const isRight = idx % 2 === 1;
              return (
                <motion.li
                  key={item.id}
                  className={`lv-timeline-item${isRight ? " is-right" : ""}`}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                >
                  <div className="lv-timeline-badge" aria-hidden="true">
                    <Icon size={18} strokeWidth={1.6} />
                  </div>
                  <div className="lv-timeline-copy">
                    <time>{copy(item.timeKm, item.timeEn)}</time>
                    <h3>{copy(item.titleKm, item.titleEn)}</h3>
                  </div>
                </motion.li>
              );
            })}
          </ol>

          <GoldOrnamentDivider />
        </motion.div>
      </section>
    </>
  );
}
