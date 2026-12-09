import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import "./vendor/reactbits/ReactBits.css";

export function ScrollProgress({ className = "" }) {
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  if (shouldReduceMotion) {
    return null;
  }

  return (
    <motion.div
      className={`kp-scroll-progress ${className}`}
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}

export default ScrollProgress;
