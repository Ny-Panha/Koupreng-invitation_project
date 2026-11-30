import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Eye, Languages, Volume2, VolumeX } from "lucide-react";
import { LA_VIE_MOCK_EVENT } from "./config/mockBirthdayEvent";
import AmbientCelebration from "./animations/AmbientCelebration";
import OpeningCover from "./components/OpeningCover/OpeningCover";
import BirthdayHero from "./components/BirthdayHero/BirthdayHero";
import EventSchedule from "./components/EventSchedule/EventSchedule";
import DressCode from "./components/DressCode/DressCode";
import MemoryGallery from "./components/MemoryGallery/MemoryGallery";
import GiftQR from "./components/GiftQR/GiftQR";
import RSVP from "./components/RSVP/RSVP";
import Wishes from "./components/Wishes/Wishes";
import FloatingNav from "./components/FloatingNav/FloatingNav";
import Closing from "./components/Closing/Closing";
import "./styles/la-vie.css";

const SECTION_IDS = [
  "lv-hero",
  "lv-calendar",
  "lv-schedule",
  "lv-dresscode",
  "lv-gallery",
  "lv-gift",
  "lv-rsvp",
  "lv-wishes",
];

export default function LaVieBirthdayPage() {
  const [lang, setLang] = useState("km");
  const [opened, setOpened] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [activeSection, setActiveSection] = useState("lv-hero");
  const audioRef = useRef(null);

  const copy = (km, en) => (lang === "en" ? en : km);

  const toggleMusic = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicPlaying) {
      audio.pause();
      setMusicPlaying(false);
    } else {
      try {
        await audio.play();
        setMusicPlaying(true);
      } catch {
        setMusicPlaying(false);
      }
    }
  };

  const handleOpened = () => {
    setOpened(true);
    const audio = audioRef.current;
    if (audio && !musicPlaying) {
      audio
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => {
          /* Browser autoplay policy may block until user taps music button */
        });
    }
  };

  useEffect(() => {
    if (!opened || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target?.id) setActiveSection(visible.target.id);
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: 0.1 }
    );
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [opened]);

  return (
    <div className="lv-page" lang={lang} data-template-renderer="birthday-la-vie">
      <audio ref={audioRef} src={LA_VIE_MOCK_EVENT.musicUrl} loop preload="none" />

      <AmbientCelebration showDecor={opened} />

      <div className="lv-top-bar">
        <span className="lv-preview-chip">
          <Eye size={14} aria-hidden="true" />
          <span>{copy("ធៀបគំរូ · Royal Celebration 001", "Preview · Royal Celebration 001")}</span>
        </span>
        <div className="lv-top-actions">
          <button
            type="button"
            className="lv-icon-pill"
            onClick={() => setLang((prev) => (prev === "km" ? "en" : "km"))}
            aria-label={copy("ប្តូរភាសា", "Switch language")}
          >
            <Languages size={15} aria-hidden="true" />
            <span>{lang === "km" ? "EN" : "ខ្មែរ"}</span>
          </button>
          <button
            type="button"
            className="lv-icon-pill"
            onClick={toggleMusic}
            aria-pressed={musicPlaying}
            aria-label={musicPlaying ? copy("បិទតន្ត្រី", "Mute music") : copy("បើកតន្ត្រី", "Play music")}
          >
            {musicPlaying ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {!opened && (
          <OpeningCover
            event={LA_VIE_MOCK_EVENT}
            lang={lang}
            copy={copy}
            onOpened={handleOpened}
          />
        )}
      </AnimatePresence>

      {opened && (
        <>
          <main className="lv-main">
            <BirthdayHero event={LA_VIE_MOCK_EVENT} copy={copy} />
            <EventSchedule event={LA_VIE_MOCK_EVENT} lang={lang} copy={copy} />
            <DressCode event={LA_VIE_MOCK_EVENT} copy={copy} />
            <MemoryGallery event={LA_VIE_MOCK_EVENT} copy={copy} />
            <GiftQR event={LA_VIE_MOCK_EVENT} copy={copy} />
            <RSVP copy={copy} />
            <Wishes event={LA_VIE_MOCK_EVENT} copy={copy} />
          </main>

          <Closing event={LA_VIE_MOCK_EVENT} copy={copy} />

          <FloatingNav
            lang={lang}
            onToggleLang={() => setLang((prev) => (prev === "km" ? "en" : "km"))}
            musicPlaying={musicPlaying}
            onToggleMusic={toggleMusic}
            activeSection={activeSection}
            copy={copy}
          />
        </>
      )}
    </div>
  );
}
