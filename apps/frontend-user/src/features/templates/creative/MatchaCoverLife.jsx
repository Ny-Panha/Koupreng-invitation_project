import { MATCHA_MEDIA } from "./matchaDemo";
import "./matcha-cover-motion.css";

// Small flights link the canopy, title and corner bouquets. All routes stay
// above the portrait or along the bottom flowers.
const birds = [
  { x: 9, y: 7, dx: 32, dy: 9, delay: 1.8, duration: 25, size: 11 },
  { x: 86, y: 9, dx: -28, dy: 9, delay: 2.9, duration: 28, size: 8 },
  { x: 10, y: 88, dx: 13, dy: 4, delay: 4.1, duration: 29, size: 10 },
  { x: 88, y: 88, dx: -12, dy: 4, delay: 5.4, duration: 28, size: 8 },
  { x: 43, y: 13, dx: -28, dy: -6, delay: 7.8, duration: 29, size: 9 },
  { x: 65, y: 12, dx: 22, dy: -5, delay: 9.2, duration: 32, size: 8 },
  { x: 15, y: 91, dx: 13, dy: -5, delay: 12.6, duration: 31, size: 9 },
  { x: 83, y: 93, dx: -10, dy: -6, delay: 14.1, duration: 34, size: 7.5 },
  { x: 13, y: 12, dx: 29, dy: 5, delay: 17.5, duration: 34, size: 10 },
  { x: 84, y: 13, dx: -27, dy: 3, delay: 19.3, duration: 36, size: 8 },
  { x: 86, y: 86, dx: -12, dy: 6, delay: 22.6, duration: 37, size: 9 },
  { x: 17, y: 8, dx: 23, dy: 7, delay: 24.1, duration: 38, size: 8 },
];

// Each butterfly returns to a blossom after a small, irregular circuit.
const butterflies = [
  { x: 16, y: 9, dx: 22, dy: 13, size: 6.5, delay: 1.4, duration: 24 },
  { x: 83, y: 12, dx: -25, dy: 10, size: 5.5, delay: 2.8, duration: 27 },
  { x: 11, y: 90, dx: 12, dy: -6, size: 7, delay: 1.1, duration: 29 },
  { x: 87, y: 91, dx: -10, dy: -6, size: 6.2, delay: 4.3, duration: 25 },
  { x: 23, y: 94, dx: 7, dy: -5, size: 4.8, delay: 6.5, duration: 28 },
  { x: 74, y: 8, dx: -39, dy: 9, size: 4.6, delay: 5.1, duration: 23 },
  { x: 12, y: 88, dx: 5, dy: -5, size: 5.5, delay: 9.2, duration: 30 },
  { x: 88, y: 90, dx: -7, dy: -6, size: 5.2, delay: 7.8, duration: 32 },
];

const birdArt = ["cinematic-rainbow-lorikeet.webp", "cinematic-kingfisher.webp", "cinematic-parakeet-poses.webp"];
const butterflyArt = ["cinematic-blue-morpho.webp", "cinematic-monarch.webp", "cinematic-live-butterfly.webp"];

export function MatchaCoverLife() {
  return <div className="ams-cover-life" aria-hidden="true">
    {birds.map(({ x, y, dx, dy, delay, duration, size }, index) => <span key={`${x}-${y}-${delay}`} className="ams-cover-bird"
      data-return={dx < 0 || undefined} style={{ left: `${x}%`, top: `${y}%`, "--life-x": `${dx}cqw`, "--life-y": `${dy}cqh`,
        "--life-delay": `${delay}s`, "--life-duration": `${duration}s`, "--life-size": `${size}cqw`,
        "--bird-art": `url("${MATCHA_MEDIA}/${birdArt[index % birdArt.length]}")` }}>
      <span className="ams-bird-poses" />
    </span>)}
    {butterflies.map(({ x, y, dx, dy, size, delay, duration }, index) => <span key={`${x}-${y}`} className="ams-cover-butterfly"
      style={{ left: `${x}%`, top: `${y}%`, "--life-x": `${dx}cqw`, "--life-y": `${dy}cqh`,
        "--life-size": `${size}cqw`, "--life-delay": `${delay}s`, "--life-duration": `${duration}s` }}>
      <span className="ams-butterfly-body">
        <img src={`${MATCHA_MEDIA}/${butterflyArt[index % butterflyArt.length]}`} alt="" className="ams-butterfly-wing ams-butterfly-wing-left" />
        <img src={`${MATCHA_MEDIA}/${butterflyArt[index % butterflyArt.length]}`} alt="" className="ams-butterfly-wing ams-butterfly-wing-right" />
        <img src={`${MATCHA_MEDIA}/${butterflyArt[index % butterflyArt.length]}`} alt="" className="ams-butterfly-torso" />
      </span>
    </span>)}
  </div>;
}
