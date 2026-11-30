import { Volume2, VolumeX } from "lucide-react";

export default function MusicControl({ musicPlaying, toggleMusic, copy }) {
  return (
          <button
            type="button"
            className="lv-icon-pill"
            onClick={toggleMusic}
            aria-pressed={musicPlaying}
            aria-label={musicPlaying ? copy("បិទតន្ត្រី", "Mute music") : copy("បើកតន្ត្រី", "Play music")}
          >
            {musicPlaying ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          </button>
  );
}
