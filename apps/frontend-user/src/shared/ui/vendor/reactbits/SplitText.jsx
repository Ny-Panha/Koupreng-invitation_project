/**
 * React Bits SplitText Component (adapted for Koupreng E-Invitation)
 * Upstream Source: https://github.com/DavidHDev/react-bits/blob/main/src/content/TextAnimations/SplitText/SplitText.jsx
 * License: MIT + Commons Clause (Copyright (c) David Haz)
 * Usage: Restricted to Koupreng SaaS marketing application; NOT distributed into user-generated invitations.
 * Adapted for React 19, masked editorial word reveal, Khmer Unicode cluster safety, and prefers-reduced-motion.
 */

import { Fragment } from "react";
import { motion, useReducedMotion } from "framer-motion";
import PropTypes from "prop-types";
import "./ReactBits.css";

export function SplitText({
  text,
  delay = 38,
  duration = 0.55,
  className = "",
  trigger = "mount",
}) {
  const shouldReduceMotion = useReducedMotion();
  const lines = String(text ?? "").split("\n");

  if (shouldReduceMotion) {
    return (
      <span className={`rb-split-text ${className}`}>
        {lines.map((line, lineIdx) => (
          <span key={lineIdx} className="rb-split-line">
            {line}
          </span>
        ))}
      </span>
    );
  }

  let wordCounter = 0;

  return (
    <span className={`rb-split-text ${className}`}>
      {lines.map((line, lineIdx) => {
        const parts = line.split(/(\s+)/).filter((part) => part.length > 0);
        return (
          <span key={lineIdx} className="rb-split-line">
            {parts.map((part, partIdx) => {
              if (/^\s+$/.test(part)) {
                return <Fragment key={`sp-${lineIdx}-${partIdx}`}>{part}</Fragment>;
              }
              const idx = wordCounter++;
              const animateTarget = { opacity: 1, y: "0%" };
              const motionProps =
                trigger === "mount"
                  ? { animate: animateTarget }
                  : {
                      whileInView: animateTarget,
                      viewport: { once: true, amount: 0.25 },
                    };

              return (
                <span key={`m-${lineIdx}-${partIdx}`} className="rb-word-mask">
                  <motion.span
                    className="rb-word-span"
                    initial={{ opacity: 0, y: "105%" }}
                    transition={{
                      duration,
                      delay: Math.min(idx * (delay / 1000), 0.34),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    {...motionProps}
                  >
                    {part}
                  </motion.span>
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

SplitText.propTypes = {
  text: PropTypes.string.isRequired,
  delay: PropTypes.number,
  duration: PropTypes.number,
  className: PropTypes.string,
  trigger: PropTypes.oneOf(["mount", "inView"]),
};
