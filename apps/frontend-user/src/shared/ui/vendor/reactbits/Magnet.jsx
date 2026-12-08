/**
 * React Bits Magnet Component (adapted for Koupreng E-Invitation)
 * Upstream Source: https://github.com/DavidHDev/react-bits/blob/main/src/content/Animations/Magnet/Magnet.jsx
 * License: MIT + Commons Clause (Copyright (c) David Haz)
 * Usage: Restricted to Koupreng SaaS marketing application; NOT distributed into user-generated invitations.
 * Adapted for React 19, spring physics via framer-motion, mouse-only pointer guard, and reduced motion.
 */

import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import PropTypes from "prop-types";
import "./ReactBits.css";

const MAGNET_SPRING = { damping: 20, stiffness: 260, mass: 0.45 };

export function Magnet({
  children,
  className = "",
  strength = 0.22,
  maxOffset = 10,
  disabled = false,
}) {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const x = useSpring(useMotionValue(0), MAGNET_SPRING);
  const y = useSpring(useMotionValue(0), MAGNET_SPRING);

  if (disabled || shouldReduceMotion) {
    return <span className={`rb-magnet ${className}`}>{children}</span>;
  }

  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = Math.max(-maxOffset, Math.min(maxOffset, (event.clientX - (rect.left + rect.width / 2)) * strength));
    const dy = Math.max(-maxOffset, Math.min(maxOffset, (event.clientY - (rect.top + rect.height / 2)) * strength));
    x.set(dx);
    y.set(dy);
  };

  const handlePointerLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <span
      ref={ref}
      className={`rb-magnet ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <motion.span className="rb-magnet__inner" style={{ x, y }}>
        {children}
      </motion.span>
    </span>
  );
}

Magnet.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  strength: PropTypes.number,
  maxOffset: PropTypes.number,
  disabled: PropTypes.bool,
};
