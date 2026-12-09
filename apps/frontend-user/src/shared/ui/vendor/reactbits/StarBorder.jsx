/**
 * React Bits StarBorder & Aurora Ambient Components (adapted for Koupreng E-Invitation)
 * Upstream Source: https://github.com/DavidHDev/react-bits
 * License: MIT + Commons Clause (Copyright (c) David Haz)
 * Usage: Restricted to Koupreng SaaS marketing application; NOT distributed into user-generated invitations.
 * Pure external CSS + GPU transforms; zero inline <style> tags; respects prefers-reduced-motion.
 */

import { useReducedMotion } from "framer-motion";
import PropTypes from "prop-types";
import "./ReactBits.css";

export function StarBorder({
  children,
  className = "",
  contentClassName = "",
  speed = 7,
  radius = "18px",
  active = true,
}) {
  const shouldReduceMotion = useReducedMotion();
  const showBeam = active && !shouldReduceMotion;

  return (
    <div
      className={`rb-star-border ${className}`}
      style={{ "--rb-star-speed": `${speed}s`, "--rb-star-radius": radius }}
    >
      {showBeam && <span className="rb-star-border__beam" aria-hidden="true" />}
      <div className={`rb-star-border__content ${contentClassName}`}>{children}</div>
    </div>
  );
}

StarBorder.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  contentClassName: PropTypes.string,
  speed: PropTypes.number,
  radius: PropTypes.string,
  active: PropTypes.bool,
};

export function Aurora({ className = "", variant = "silk", opacity }) {
  return (
    <div
      className={`rb-aurora${variant === "emerald" ? " rb-aurora--emerald" : ""} ${className}`}
      aria-hidden="true"
      style={opacity != null ? { "--rb-aurora-opacity": opacity } : undefined}
    >
      <span className="rb-aurora__layer" />
    </div>
  );
}

Aurora.propTypes = {
  className: PropTypes.string,
  variant: PropTypes.oneOf(["silk", "emerald"]),
  opacity: PropTypes.number,
};
