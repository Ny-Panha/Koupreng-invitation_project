import { motion, useReducedMotion } from "framer-motion";

const SILK_EASE = [0.22, 1, 0.36, 1];

/**
 * Route-level compositor-only transition for User PWA workspaces.
 * Uses transform + opacity (never scale(0) or layout properties) and short-circuits
 * automatically under prefers-reduced-motion.
 */
export function PageTransition({ children, className = "", yOffset = 6 }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0.9, y: yOffset }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: SILK_EASE }}
    >
      {children}
    </motion.div>
  );
}

export default PageTransition;
