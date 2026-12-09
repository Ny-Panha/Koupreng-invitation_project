/**
 * React Bits SpotlightCard Component (adapted for Koupreng E-Invitation)
 * Upstream Source: https://github.com/DavidHDev/react-bits/blob/main/src/content/Components/SpotlightCard/SpotlightCard.jsx
 * License: MIT + Commons Clause (Copyright (c) David Haz)
 * Usage: Restricted to Koupreng SaaS marketing application; NOT distributed into user-generated invitations.
 * Adapted for React 19, CSS custom-property tracking, rAF batching, and prefers-reduced-motion.
 */

import { useCallback, useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import PropTypes from "prop-types";
import "./ReactBits.css";

export function SpotlightCard({
  as = "div",
  children,
  className = "",
  spotlightColor,
  style,
  ...props
}) {
  const ref = useRef(null);
  const frame = useRef(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const handlePointerMove = useCallback(
    (event) => {
      if (shouldReduceMotion || event.pointerType !== "mouse") return;
      const { clientX, clientY } = event;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const node = ref.current;
        if (!node) return;
        const rect = node.getBoundingClientRect();
        node.style.setProperty("--rb-spotlight-x", `${clientX - rect.left}px`);
        node.style.setProperty("--rb-spotlight-y", `${clientY - rect.top}px`);
      });
    },
    [shouldReduceMotion]
  );

  const Tag = as;
  const mergedStyle = spotlightColor
    ? { "--rb-spotlight-color": spotlightColor, ...style }
    : style;

  return (
    <Tag
      ref={ref}
      className={`rb-spotlight-card ${className}`}
      onPointerMove={handlePointerMove}
      style={mergedStyle}
      {...props}
    >
      {children}
    </Tag>
  );
}

SpotlightCard.propTypes = {
  as: PropTypes.elementType,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  spotlightColor: PropTypes.string,
  style: PropTypes.object,
};
