"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

interface MotionCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  hoverable?: boolean;
  as?: "article" | "section" | "div";
}

/**
 * Animates card entrance on scroll and provides subtle spring lift on hover.
 */
export function MotionCard({
  children,
  className,
  delay = 0,
  hoverable = false,
  as = "article",
}: MotionCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const Component =
    as === "section"
      ? motion.section
      : as === "div"
        ? motion.div
        : motion.article;

  return (
    <Component
      className={className}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 14, scale: 0.99 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.42,
        delay: shouldReduceMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={
        hoverable && !shouldReduceMotion
          ? {
              y: -4,
              transition: { type: "spring", stiffness: 380, damping: 28 },
            }
          : undefined
      }
      whileTap={
        hoverable && !shouldReduceMotion
          ? {
              scale: 0.992,
              transition: { duration: 0.12 },
            }
          : undefined
      }
    >
      {children}
    </Component>
  );
}
