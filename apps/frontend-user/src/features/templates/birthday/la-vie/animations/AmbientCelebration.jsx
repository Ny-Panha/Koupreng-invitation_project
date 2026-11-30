import { GoldBuntingGarland, LuxuryBalloonCluster } from "../assets/RoyalDecorations";

const CONFETTI_PIECES = [
  { left: "6%", delay: "0s", duration: "11s", color: "#D4AF37", size: "7px" },
  { left: "16%", delay: "-3.5s", duration: "13s", color: "#F3DF9E", size: "6px" },
  { left: "27%", delay: "-7s", duration: "10.5s", color: "#C89B3C", size: "8px" },
  { left: "39%", delay: "-1.5s", duration: "14s", color: "#FAF0D1", size: "5px" },
  { left: "51%", delay: "-5.2s", duration: "12s", color: "#D4AF37", size: "7px" },
  { left: "64%", delay: "-8.4s", duration: "11.5s", color: "#E8CA74", size: "6px" },
  { left: "76%", delay: "-2.1s", duration: "13.5s", color: "#B8892D", size: "8px" },
  { left: "87%", delay: "-6.3s", duration: "10s", color: "#F5E3A8", size: "6px" },
  { left: "94%", delay: "-4.1s", duration: "12.5s", color: "#D4AF37", size: "7px" },
];

export default function AmbientCelebration({ showDecor = true }) {
  return (
    <div className="lv-ambient" aria-hidden="true">
      <div className="lv-stardust" />
      <div className="lv-confetti-layer">
        {CONFETTI_PIECES.map((piece, idx) => (
          <span
            key={idx}
            className="lv-confetti-piece"
            style={{
              left: piece.left,
              animationDelay: piece.delay,
              animationDuration: piece.duration,
              backgroundColor: piece.color,
              width: piece.size,
              height: `calc(${piece.size} * 1.45)`,
            }}
          />
        ))}
      </div>
      {showDecor && (
        <>
          <GoldBuntingGarland />
          <LuxuryBalloonCluster side="left" />
          <LuxuryBalloonCluster side="right" />
        </>
      )}
    </div>
  );
}
