/**
 * React Bits BlurText & word-segmentation helper (adapted for Koupreng E-Invitation)
 * Upstream Source: https://github.com/DavidHDev/react-bits/blob/main/src/content/TextAnimations/BlurText/BlurText.jsx
 * License: MIT + Commons Clause (Copyright (c) David Haz)
 * Usage: Restricted to Koupreng SaaS marketing application; NOT distributed into user-generated invitations.
 * Adapted for React 19, Khmer Unicode cluster safety, mount/inView modes, and prefers-reduced-motion.
 */

import { Fragment } from "react";
import { motion, useReducedMotion } from "framer-motion";
import PropTypes from "prop-types";
import "./ReactBits.css";

function segmentLine(line) {
  if (!line) return [];
  // Split on spaces while preserving Khmer syllables/subscripts intact.
  return line.split(/(\s+)/).filter((part) => part.length > 0);
}

export function BlurText({
  text,
  delay = 45,
  className = "",
  direction = "top",
  trigger = "inView",
  duration = 0.45,
}) {
  const shouldReduceMotion = useReducedMotion();
  const lines = String(text ?? "").split("\n");

  if (shouldReduceMotion) {
    return (
      <span className={`rb-blur-text ${className}`}>
        {lines.map((line, lineIdx) => (
          <Fragment key={lineIdx}>
            {lineIdx > 0 && <br />}
            {line}
          </Fragment>
        ))}
      </span>
    );
  }

  const yOffset = direction === "top" ? -10 : 12;
  let wordCounter = 0;

  return (
    <span className={`rb-blur-text ${className}`}>
      {lines.map((line, lineIdx) => {
        const parts = segmentLine(line);
        return (
          <Fragment key={lineIdx}>
            {lineIdx > 0 && <br />}
            {parts.map((part, partIdx) => {
              if (/^\s+$/.test(part)) {
                return <Fragment key={`sp-${lineIdx}-${partIdx}`}>{part}</Fragment>;
              }
              const idx = wordCounter++;
              const animateTarget = { opacity: 1, filter: "blur(0px)", y: 0 };
              const motionProps =
                trigger === "mount"
                  ? { animate: animateTarget }
                  : {
                      whileInView: animateTarget,
                      viewport: { once: true, amount: 0.25 },
                    };

              return (
                <motion.span
                  key={`w-${lineIdx}-${partIdx}`}
                  className="rb-word-span"
                  initial={{ opacity: 0, filter: "blur(6px)", y: yOffset }}
                  transition={{
                    duration,
                    delay: Math.min(idx * (delay / 1000), 0.36),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  {...motionProps}
                >
                  {part}
                </motion.span>
              );
            })}
          </Fragment>
        );
      })}
    </span>
  );
}

BlurText.propTypes = {
  text: PropTypes.string.isRequired,
  delay: PropTypes.number,
  className: PropTypes.string,
  direction: PropTypes.oneOf(["top", "bottom"]),
  trigger: PropTypes.oneOf(["mount", "inView"]),
  duration: PropTypes.number,
};
