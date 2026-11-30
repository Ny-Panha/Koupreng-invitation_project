import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Gift,
  Image,
  Languages,
  MessageCircle,
  Shirt,
  UserCheck,
  Volume2,
  VolumeX,
  Clock,
} from "lucide-react";

export default function FloatingMenu({ onToggleLang, musicPlaying, onToggleMusic, activeSection, copy }) {
  const [open, setOpen] = useState(false);

  const tab = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = e => { if (e.key === "Escape") { setOpen(false); tab.current?.focus(); } };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  const navItems = [
    { id: "lv-calendar", icon: CalendarDays, label: copy("ប្រតិទិន", "Calendar") },
    { id: "lv-dresscode", icon: Shirt, label: copy("សម្លៀកបំពាក់", "Dress Code") },
    { id: "lv-rsvp", icon: UserCheck, label: "RSVP" },
    { id: "lv-schedule", icon: Clock, label: copy("កម្មវិធី", "Schedule") },
    { id: "lv-gallery", icon: Image, label: copy("រូបថត", "Gallery") },
    { id: "lv-gift", icon: Gift, label: copy("ចំណងដៃ", "Gifts") },
    { id: "lv-wishes", icon: MessageCircle, label: copy("ជូនពរ", "Wishes") },
  ];

  const jumpTo = (id) => {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  };

  return (
    <>
    {open && <button className="lv-menu-shade" aria-label={copy("បិទម៉ឺនុយ", "Close navigation")} onClick={() => setOpen(false)} />}
    <aside className="lv-float-nav" aria-label={copy("ម៉ឺនុយរហ័ស", "Quick section navigation")}>
      <AnimatePresence>
        {open && (
          <motion.div
            className="lv-float-drawer"
            initial={{ opacity: 0, x: 24, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <button type="button" className="lv-drawer-item" onClick={onToggleLang}>
              <Languages size={17} aria-hidden="true" />
              <span>{copy("ភាសា (EN)", "Language (ខ្មែរ)")}</span>
            </button>
            <button type="button" className="lv-drawer-item" onClick={onToggleMusic} aria-pressed={musicPlaying}>
              {musicPlaying ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
              <span>{musicPlaying ? copy("បិទតន្ត្រី", "Mute music") : copy("បើកតន្ត្រី", "Play music")}</span>
            </button>
            <span className="lv-drawer-sep" aria-hidden="true" />
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`lv-drawer-item${activeSection === item.id ? " is-active" : ""}`}
                  onClick={() => jumpTo(item.id)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        ref={tab}
        className="lv-float-tab"
        aria-expanded={open}
        aria-label={open ? copy("បិទម៉ឺនុយ", "Close menu") : copy("បើកម៉ឺនុយ", "Open quick menu")}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
      </button>
    </aside></>
  );
}
