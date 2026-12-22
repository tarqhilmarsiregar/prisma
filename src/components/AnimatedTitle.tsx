"use client";

import { Fragment, useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

type HeadingTag = "h1" | "h2" | "h3";

interface AnimatedTitleProps {
  text: string;
  as?: HeadingTag;
  id?: string;
  className?: string;
  staggerDelay?: number;
}

/**
 * Reveals a heading word-by-word cleanly while guaranteeing visibility above and below the fold.
 */
export function AnimatedTitle({
  text,
  as = "h2",
  id,
  className,
  staggerDelay = 0.04,
}: AnimatedTitleProps) {
  const shouldReduceMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isInView = useInView(headingRef, { once: true });
  const Tag = as;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const shouldReveal = as === "h1" || isInView;

  return (
    <Tag ref={headingRef} id={id} className={className}>
      {words.map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          <span className="inline-block overflow-hidden py-[0.06em] -my-[0.06em] align-bottom">
            <motion.span
              className="inline-block"
              initial={shouldReduceMotion ? false : { y: "35%", opacity: 0 }}
              animate={
                shouldReduceMotion || shouldReveal
                  ? { y: "0%", opacity: 1 }
                  : { y: "35%", opacity: 0 }
              }
              transition={{
                duration: 0.42,
                delay: shouldReduceMotion ? 0 : index * staggerDelay,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {word}
            </motion.span>
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
