import { useEffect, useState } from "react";

function computeRemaining(targetIso) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export default function Countdown({ event, copy }) {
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
        <div className="lv-countdown" role="timer" aria-label={copy("រាប់ថយក្រោយដល់ថ្ងៃពិធី", "Countdown to celebration")}>
          {units.map(([val, label]) => (
            <div className="lv-countdown-cell" key={label}>
              <strong>{String(val).padStart(2, "0")}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
  );
}
