import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

gsap.registerPlugin(useGSAP);

export default function MatchaTimeline({ scope, duration, seek, editor, onFinish }) {
  useGSAP(() => {
    const root = scope.current;
    if (!root) return;
    const t = duration / 1000;
    const timeline = gsap.timeline({ paused: editor && Number.isFinite(seek), onComplete: editor ? undefined : onFinish });
    const seal = root.querySelector(".ams-seal");
    const stationery = root.querySelector(".ams-stationery");
    const curtains = root.querySelector(".ams-curtains");
    timeline
      .set([seal, stationery, curtains], { willChange: "transform, opacity" }, 0)
      .to(seal, { y: -115, x: 29, scale: 1.18, rotation: -21, duration: t * .21, ease: "power2.out" }, 0)
      .to(seal, { y: -215, x: 111, scale: .62, opacity: 0, duration: t * .18, ease: "power2.inOut" }, t * .16)
      .to(stationery, { opacity: 0, scale: .97, duration: t * .21, ease: "power2.inOut" }, t * .13)
      .fromTo(".ams-curtain-left", { xPercent: 0 }, { xPercent: -107, skewY: -5, duration: t * .48, ease: "power3.inOut" }, t * .29)
      .fromTo(".ams-curtain-right", { xPercent: 0 }, { xPercent: 107, skewY: 5, duration: t * .48, ease: "power3.inOut" }, t * .29)
      .to(".ams-valance", { yPercent: -102, duration: t * .39, ease: "power2.inOut" }, t * .48)
      .fromTo(".ams-opening-photo", { scale: 1.07 }, { scale: 1.01, duration: t * .7, ease: "sine.out" }, t * .28)
      .fromTo(".ams-reveal-wording", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: t * .2, ease: "power2.out" }, t * .76)
      .set([seal, stationery, curtains], { clearProps: "willChange" }, t);
    if (editor && Number.isFinite(seek)) timeline.time(Math.min(t, Math.max(0, seek / 1000)));
    const syncVisibility = () => { if (!editor) timeline.paused(document.hidden); };
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, { scope, dependencies: [duration, seek, editor, onFinish], revertOnUpdate: true });
  return null;
}
