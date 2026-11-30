import MusicControl from "./components/MusicControl";
import LoadingScreen from "./components/LoadingScreen";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { Eye, Languages } from "lucide-react";
import { demoContent } from "./config/demoContent";
import AmbientCelebration from "./animations/AmbientCelebration";
import OpeningCover from "./components/OpeningCover";
import BirthdayHero from "./components/BirthdayHero";
import PartySchedule from "./components/PartySchedule";
import DressCode from "./components/DressCode";
import MemoryGallery from "./components/MemoryGallery";
import Gift from "./components/Gift";
import RSVP from "./components/RSVP";
import Wishes from "./components/Wishes";
import FloatingMenu from "./components/FloatingMenu";
import Closing from "./components/Closing";
import "./styles/la-vie.css";
import "./styles/animations.css";
import "./styles/responsive.css";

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

export default function LaVieLayout() {
  const [lang, setLang] = useState("km");
  const [opened, setOpened] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [activeSection, setActiveSection] = useState("lv-hero");
  const audioRef = useRef(null);

  const [ready, setReady] = useState(false);
  useEffect(() => {
    const image = new Image();
    image.src = demoContent.celebrant.portrait;
    let active = true;
    const finish = () => { if (active) setReady(true); };
    const timeout = setTimeout(finish, 1800);
    Promise.all([image.decode?.()?.catch(() => {}), new Promise(resolve => setTimeout(resolve, 320))]).then(finish);
    return () => { active = false; clearTimeout(timeout); };
  }, []);
  useEffect(() => {
    if (opened) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [opened]);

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

  const handleOpened = () => setOpened(true);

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
    <MotionConfig reducedMotion="user"><div className="lv-page" lang={lang} data-template-renderer="birthday-la-vie">
      <audio ref={audioRef} src={demoContent.musicUrl} loop preload="none" />

      <AmbientCelebration showDecor={opened} />

      {opened && <div className="lv-top-bar">
        <span className="lv-preview-chip">
          <Eye size={14} aria-hidden="true" />
          <span>{copy("ធៀបគំរូ · La Vie", "Preview · La Vie")}</span>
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
          <MusicControl musicPlaying={musicPlaying} toggleMusic={toggleMusic} copy={copy} />
        </div>
      </div>}

      {!ready && <LoadingScreen copy={copy} />}
      <AnimatePresence>
        {ready && !opened && (
          <OpeningCover
            event={demoContent}
            lang={lang}
            copy={copy}
            onOpened={handleOpened}
          />
        )}
      </AnimatePresence>

      {opened && (
        <>
          <main className="lv-main">
            <BirthdayHero event={demoContent} copy={copy} />
            <PartySchedule event={demoContent} lang={lang} copy={copy} />
            <DressCode event={demoContent} copy={copy} />
            <MemoryGallery event={demoContent} copy={copy} />
            <Gift event={demoContent} copy={copy} />
            <RSVP copy={copy} />
            <Wishes event={demoContent} copy={copy} />
          </main>

          <Closing event={demoContent} copy={copy} />

          <FloatingMenu
            lang={lang}
            onToggleLang={() => setLang((prev) => (prev === "km" ? "en" : "km"))}
            musicPlaying={musicPlaying}
            onToggleMusic={toggleMusic}
            activeSection={activeSection}
            copy={copy}
          />
        </>
      )}
    </div></MotionConfig>
  );
}
