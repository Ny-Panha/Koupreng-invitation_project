import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Play, SkipForward } from "lucide-react";
import { localizedCreativeText, safeCreativeAsset } from "../creativeDocument";
import { OLIVE_MEDIA, oliveMonogram, oliveQuality, oliveText } from "./oliveRoyaleModel";

function initialStage(opening, { editor, preview, forceOpen, sessionKey, motion }) {
  if (!opening.enabled || forceOpen || !motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "open";
  if (editor || preview) return "cover";
  try {
    if (sessionKey && sessionStorage.getItem(sessionKey)) return "open";
  } catch { /* Storage can be disabled by the browser. */ }
  return "ready";
}

export default function OliveOpening({ opening, content, english, sessionKey, editor, preview,
  forceOpen, stage, seek, replay, motion, heroRef }) {
  const [phase, setPhase] = useState(() => initialStage(opening, { editor, preview, forceOpen, sessionKey, motion }));
  const [version, setVersion] = useState(0);
  const [preference, setPreference] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [quality] = useState(() => oliveQuality({
    saveData: navigator.connection?.saveData || ["slow-2g", "2g", "3g"].includes(navigator.connection?.effectiveType),
    memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency,
  }));
  const visual = useRef(null);
  const timeline = useRef(null);
  const currentSeek = useRef(seek);
  const hold = editor && stage === "opening" && typeof seek === "number";
  const canPlay = opening.enabled && !forceOpen && motion && !preference && (opening.duration ?? 6500) > 0;
  const showCover = editor && stage === "cover" && canPlay;
  const active = canPlay && (hold || phase === "cover" || phase === "playing" || (editor && stage === "opening" && replay > 0));
  const playing = active && !hold && !showCover && (phase === "playing" || (editor && stage === "opening" && replay > 0));
  const copy = (en, km) => oliveText(english, en, km);
  const monogram = oliveMonogram(content, english);
  const curtain = safeCreativeAsset(opening.gateArtwork) || `${OLIVE_MEDIA}/olive-silk.webp`;
  const paper = safeCreativeAsset(opening.artwork) || `${OLIVE_MEDIA}/ivory-silk.webp`;
  const seconds = (opening.duration ?? 6500) / 1000;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setPreference(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    const copyPanel = heroRef.current?.closest(".olive-hero-copy");
    if (!active || editor || !copyPanel) return;
    const showFocusedContent = () => {
      try { if (sessionKey) sessionStorage.setItem(sessionKey, "seen"); } catch { /* Storage is optional. */ }
      setPhase("open");
    };
    copyPanel.addEventListener("focusin", showFocusedContent);
    return () => copyPanel.removeEventListener("focusin", showFocusedContent);
  }, [active, editor, heroRef, sessionKey]);

  useLayoutEffect(() => {
    const root = visual.current;
    if (!root || (!playing && !hold)) return;
    const left = root.querySelector("[data-curtain=left]");
    const right = root.querySelector("[data-curtain=right]");
    const card = root.querySelector(".olive-opening-card");
    const light = root.querySelector(".olive-opening-light");
    const wing = root.querySelector(".olive-opening-flight");
    const canvas = root.querySelector("canvas");
    const startAt = milliseconds => seconds * milliseconds / 6500;
    let alive = true;
    let frame;
    let removeButterfly;
    let assetTimer;
    let observer;
    let context;
    const finish = () => {
      if (editor) {
        // The editor retains scene controls after the sequence.
        root.dataset.finished = "";
        return;
      }
      try { if (sessionKey) sessionStorage.setItem(sessionKey, "seen"); } catch { /* Storage is optional. */ }
      setPhase("open");
    };
    const watchdog = hold ? undefined : window.setTimeout(finish, seconds * 1000 + 1200);
    const prepareTimeline = ({ gsap }) => {
      if (!alive) return;
      context = gsap.context(() => {
        const track = gsap.timeline({ paused: true, onComplete: hold ? undefined : finish });
        const prepareButterfly = () => {
          if (!canvas || quality === "low" || seconds < 3 || window.document.hidden) return;
          import("./oliveButterfly").then(async ({ mountOliveButterfly }) => {
            if (!alive) return;
            const renderer = await mountOliveButterfly(canvas, quality, () => alive);
            if (!renderer) return;
            if (!alive) { renderer.dispose(); return; }
            frame = renderer.frame;
            removeButterfly = renderer.dispose;
          }).catch(() => {}); // The flat butterfly remains available after GPU or asset failure.
        };
        track.set(card, { opacity: 0, scale: .94, rotateX: -9 }, 0)
          .fromTo([left, right], { scale: 1.035 }, { scale: 1, duration: startAt(1600), ease: "sine.inOut" }, 0)
          .to(card, { opacity: 1, scale: 1, rotateX: 0, duration: startAt(850), ease: "power2.out" }, startAt(1500))
          .fromTo(light, { opacity: 0, xPercent: -115 }, { opacity: .6, xPercent: 110, duration: startAt(1400), ease: "sine.inOut" }, startAt(1600))
          .to(left, { xPercent: -106, rotateY: -17, duration: startAt(2200), ease: "power4.inOut" }, startAt(2800))
          .to(right, { xPercent: 106, rotateY: 17, duration: startAt(2200), ease: "power4.inOut" }, startAt(2800))
          .to(card, { opacity: 0, scale: 1.08, duration: startAt(1000), ease: "power2.inOut" }, startAt(3900))
          .to(root, { backgroundColor: "transparent", duration: startAt(1600), ease: "sine.inOut" }, startAt(3300))
          .call(prepareButterfly, [], startAt(2700))
          .fromTo(wing, { xPercent: -120, yPercent: 85, scale: .7, rotation: -26, opacity: 0 },
            { xPercent: 145, yPercent: -112, scale: 1.05, rotation: 16, opacity: 1, duration: startAt(1550), ease: "sine.out",
              onUpdate() { if (!window.document.hidden) frame?.(this.progress()); } }, startAt(4550))
          .to(root, { opacity: 0, duration: startAt(450), ease: "sine.inOut" }, startAt(6050));
        timeline.current = track;
        if (hold) {
          track.time(Math.min(seconds, Math.max(0, currentSeek.current / 1000)), true);
          return;
        }
        const begin = () => {
          if (alive && !track.isActive() && track.time() === 0) track.play();
        };
        const assets = [...root.querySelectorAll("img[data-opening-textile]")];
        Promise.allSettled(assets.map(img => img.decode?.())).then(() => {
          clearTimeout(assetTimer);
          begin();
        });
        assetTimer = window.setTimeout(begin, 350);
        if (!editor && !preview && typeof IntersectionObserver !== "undefined") {
          observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting && entry.boundingClientRect.bottom <= 0) finish();
          });
          observer.observe(root);
        }
      }, root);
    };
    import("gsap").then(prepareTimeline).catch(() => { if (alive) finish(); });
    return () => {
      alive = false;
      clearTimeout(assetTimer);
      clearTimeout(watchdog);
      observer?.disconnect();
      removeButterfly?.();
      context?.revert();
      timeline.current = null;
      delete root.dataset.finished;
    };
  }, [editor, hold, playing, preview, quality, seconds, sessionKey, version, replay, curtain]);

  useLayoutEffect(() => {
    currentSeek.current = seek;
    if (hold) timeline.current?.time(Math.min(seconds, Math.max(0, seek / 1000)), true);
  }, [hold, seek, seconds, curtain, replay, version]);

  if (!canPlay) return null;
  const finishByChoice = () => {
    if (!editor) {
      try { if (sessionKey) sessionStorage.setItem(sessionKey, "seen"); } catch { /* Storage is optional. */ }
    }
    setPhase("open");
    heroRef.current?.focus({ preventScroll: true });
  };
  const start = () => {
    setVersion(value => value + 1);
    setPhase("playing");
  };
  const label = active && (playing || hold) ? copy("Skip intro", "រំលងការបើក")
    : phase === "open" ? copy("Replay intro", "ចាក់ឈុតបើកម្ដងទៀត")
      : localizedCreativeText(opening, english, "label") || copy("Play intro", "ចាក់ឈុតបើក");

  return <>
    {active && <div ref={visual} className="olive-opening" aria-hidden="true" data-olive-opening={playing ? "playing" : "cover"}>
      <div className="olive-curtain" data-curtain="left"><img data-opening-textile src={curtain} alt="" decoding="async" /></div>
      <div className="olive-curtain" data-curtain="right"><img src={curtain} alt="" decoding="async" /></div>
      <div className="olive-opening-card">
        <img data-opening-textile src={paper} alt="" decoding="async" />
        <span className="olive-opening-light" />
        {monogram && <strong>{monogram}</strong>}
        <span>{localizedCreativeText(opening, english, "title") || copy("The Royal Silk Ceremony", "ពិធីស្បៃសូត្ររាជវង្ស")}</span>
      </div>
      <div className="olive-opening-flight">
        <img src={`${OLIVE_MEDIA}/butterfly.webp`} alt="" decoding="async" />
        <canvas width="160" height="120" />
      </div>
    </div>}
    {!editor && <div className="olive-intro-tools">
      <button type="button" className="olive-control" onClick={active && playing ? finishByChoice : start}>
        {active && playing ? <SkipForward aria-hidden="true" size={15} /> : <Play aria-hidden="true" size={15} />}{label}
      </button>
      {active && !playing && <button type="button" className="olive-control" onClick={finishByChoice}>
        <SkipForward aria-hidden="true" size={15} />{copy("Skip intro", "រំលងការបើក")}
      </button>}
    </div>}
  </>;
}
