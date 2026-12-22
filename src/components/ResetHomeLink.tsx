"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Semantic Link to "/" that clears query parameters reliably when already on "/".
 */
export function ResetHomeLink({
  className,
  onNavigate,
  children,
}: {
  className?: string;
  onNavigate?: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <Link
      href="/"
      onClick={(e) => {
        onNavigate?.();
        if (pathname === "/") {
          e.preventDefault();
          window.location.assign("/");
        }
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
