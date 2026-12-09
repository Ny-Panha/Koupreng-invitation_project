/**
 * React Bits ShinyText Component (adapted for Koupreng E-Invitation)
 * Upstream Source: https://github.com/DavidHDev/react-bits/blob/main/src/content/TextAnimations/ShinyText/ShinyText.jsx
 * License: MIT + Commons Clause (Copyright (c) David Haz)
 * Usage: Restricted to Koupreng SaaS marketing application; NOT distributed into user-generated invitations.
 * Adapted for external CSS class styling, Khmer script safety, and prefers-reduced-motion.
 */

import { useReducedMotion } from "framer-motion";
import PropTypes from "prop-types";
import "./ReactBits.css";

export function ShinyText({
  text,
  disabled = false,
  speed = 5.5,
  className = "",
  children,
}) {
  const shouldReduceMotion = useReducedMotion();
  const off = disabled || shouldReduceMotion;

  return (
    <span
      className={`rb-shiny-text${off ? " rb-shiny-text--disabled" : ""} ${className}`}
      style={off ? undefined : { "--rb-shiny-speed": `${speed}s` }}
    >
      {children ?? text}
    </span>
  );
}

ShinyText.propTypes = {
  text: PropTypes.node,
  disabled: PropTypes.bool,
  speed: PropTypes.number,
  className: PropTypes.string,
  children: PropTypes.node,
};
