/**
 * React Bits TiltedCard Component (adapted for Koupreng E-Invitation)
 * Upstream Source: https://github.com/DavidHDev/react-bits/blob/main/src/content/Components/TiltedCard/TiltedCard.jsx
 * License: MIT + Commons Clause (Copyright (c) David Haz)
 * Usage: Restricted to Koupreng SaaS marketing application; NOT distributed into user-generated invitations.
 * Adapted for React 19, spring-interpolated tilt, fine-pointer guard, and prefers-reduced-motion.
 */

import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import PropTypes from "prop-types";
import "./ReactBits.css";

const SPRING_CONFIG = { damping: 24, stiffness: 220, mass: 0.7 };

export function TiltedCard({
  children,
  className = "",
  rotateAmplitude = 7,
  scaleOnHover = 1.015,
  disabled = false,
}) {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const off = disabled || shouldReduceMotion;

  const rotateX = useSpring(useMotionValue(0), SPRING_CONFIG);
  const rotateY = useSpring(useMotionValue(0), SPRING_CONFIG);
  const scale = useSpring(1, SPRING_CONFIG);

  if (off) {
    return <div className={`rb-tilted-card ${className}`}>{children}</div>;
  }

  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const offsetX = (event.clientX - rect.left) / rect.width - 0.5;
    const offsetY = (event.clientY - rect.top) / rect.height - 0.5;
    rotateX.set(-offsetY * rotateAmplitude * 2);
    rotateY.set(offsetX * rotateAmplitude * 2);
    ref.current.style.setProperty("--rb-glare-x", `${(offsetX + 0.5) * 100}%`);
    ref.current.style.setProperty("--rb-glare-y", `${(offsetY + 0.5) * 100}%`);
  };

  const handlePointerEnter = (event) => {
    if (event.pointerType !== "mouse") return;
    scale.set(scaleOnHover);
  };

  const handlePointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    scale.set(1);
  };

  return (
    <div
      ref={ref}
      className={`rb-tilted-card ${className}`}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <motion.div className="rb-tilted-card__inner" style={{ rotateX, rotateY, scale }}>
        {children}
        <span className="rb-tilted-card__glare" aria-hidden="true" />
      </motion.div>
    </div>
  );
}

TiltedCard.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  rotateAmplitude: PropTypes.number,
  scaleOnHover: PropTypes.number,
  disabled: PropTypes.bool,
};
