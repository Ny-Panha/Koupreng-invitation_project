import { GoldBuntingGarland, LuxuryBalloonCluster } from "../assets/decorations/RoyalDecorations";

import { CONFETTI_PIECES } from "./particles";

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
