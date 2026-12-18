import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

gsap.registerPlugin(useGSAP);

export default function MatchaTimeline({ scope, duration, seek, editor, onFinish }) {
  useGSAP(() => {
    const root = scope.current;
    if (!root) return;
    const t = duration / 1000;
    const timeline = gsap.timeline({ paused: editor && Number.isFinite(seek), onComplete: editor ? undefined : onFinish });
    const stationery = root.querySelector(".ams-stationery");
    const curtains = root.querySelector(".ams-curtains");
    const left = root.querySelector(".ams-curtain-left");
    const right = root.querySelector(".ams-curtain-right");
    const full = "polygon(0 0, 100% 0, 100% 25%, 100% 55%, 100% 80%, 100% 100%, 0 100%)";
    const gathered = "polygon(0 0, 72% 0, 48% 25%, 11% 55%, 29% 80%, 42% 100%, 0 100%)";
    const rightFull = "polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 80%, 0 55%, 0 25%)";
    const rightGathered = "polygon(28% 0, 100% 0, 100% 100%, 58% 100%, 71% 80%, 89% 55%, 52% 25%)";
    timeline
      .set([stationery, curtains], { willChange: "transform, opacity" }, 0)
      .set([left, right], { willChange: "clip-path, transform" }, 0)
      .set(".ams-light-bloom", { opacity: 0 }, 0)
      .set([".ams-drape-left", ".ams-drape-right"], { opacity: 0 }, 0)
      .fromTo(".ams-light-bloom", { opacity: 0 }, { opacity: .45, duration: t * .055, ease: "sine.out" }, 0)
      .to(stationery, { opacity: 0, scale: 1.015, duration: t * .09, ease: "sine.inOut" }, t * .035)
      .to(".ams-light-bloom", { opacity: 0, duration: t * .09, ease: "sine.out" }, t * .055)
      .fromTo(left, { clipPath: full, xPercent: 0 }, { clipPath: gathered, xPercent: -7, duration: t * .32, ease: "sine.inOut" }, t * .14)
      .fromTo(right, { clipPath: rightFull, xPercent: 0 }, { clipPath: rightGathered, xPercent: 7, duration: t * .32, ease: "sine.inOut" }, t * .14)
      .to([".ams-drape-left", ".ams-drape-right"], { opacity: 1, duration: t * .14, ease: "sine.inOut" }, t * .31)
      .to([left, right], { opacity: 0, duration: t * .16, ease: "sine.inOut" }, t * .32)
      .fromTo(".ams-reveal-wording", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: t * .18, ease: "power2.out" }, t * .30)
      .fromTo(".ams-opening-photo", { scale: 1.045 }, { scale: 1, duration: t * .57, ease: "sine.out" }, t * .25)
      .to([".ams-drape-left", ".ams-drape-right", ".ams-valance"], { opacity: 0, duration: t * .17, ease: "sine.inOut" }, t * .48)
      .to(".ams-reveal-frame", { opacity: 1, duration: t * .15, ease: "sine.out" }, t * .47)
      .to([".ams-opening-photo", ".ams-reveal-wording"], { opacity: 0, duration: t * .17, ease: "sine.inOut" }, t * .83)
      .set([stationery, curtains, left, right], { clearProps: "willChange" }, t);
    if (editor && Number.isFinite(seek)) timeline.time(Math.min(t, Math.max(0, seek / 1000)));
    const syncVisibility = () => { if (!editor) timeline.paused(document.hidden); };
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, { scope, dependencies: [duration, seek, editor, onFinish], revertOnUpdate: true });
  return null;
}
