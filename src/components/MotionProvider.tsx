"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig, useReducedMotion } from "motion/react";
import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";

/**
 * Provides global Motion reduced-motion preferences and Lenis smooth scrolling on public routes.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const isDashboard = pathname.startsWith("/dashboard");

  if (isDashboard) {
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
  }

  return (
    <MotionConfig reducedMotion="user">
      <ReactLenis
        root
        options={{
          lerp: 0.1,
          duration: 1.1,
          smoothWheel: !shouldReduceMotion,
          anchors: !shouldReduceMotion,
          allowNestedScroll: true,
        }}
      >
        {children}
      </ReactLenis>
    </MotionConfig>
  );
}
