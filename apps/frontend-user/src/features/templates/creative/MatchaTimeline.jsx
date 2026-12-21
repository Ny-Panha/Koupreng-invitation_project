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
    const left = root.querySelector(".ams-curtain-left");
    const right = root.querySelector(".ams-curtain-right");
    timeline
      .set([left, right], { willChange: "transform" }, 0)
      .to(stationery, { opacity: 0, duration: t * .12, ease: "sine.inOut" }, 0)
      .fromTo([left, right], { scaleX: 1 }, { scaleX: .17, duration: t * .48, ease: "sine.inOut" }, t * .12)
      .fromTo(".ams-reveal-wording", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: t * .17, ease: "sine.out" }, t * .43)
      .to(".ams-reveal-frame", { opacity: 1, duration: t * .2, ease: "sine.out" }, t * .42)
      .set([left, right], { clearProps: "willChange" }, t);
    if (editor && Number.isFinite(seek)) timeline.time(Math.min(t, Math.max(0, seek / 1000)));
    const syncVisibility = () => { if (!editor) timeline.paused(document.hidden); };
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, { scope, dependencies: [duration, seek, editor, onFinish], revertOnUpdate: true });
  return null;
}
