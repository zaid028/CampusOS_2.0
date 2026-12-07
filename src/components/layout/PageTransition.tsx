"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAppPreferences } from "@/providers/AppPreferencesProvider";

gsap.registerPlugin(ScrollTrigger);

/**
 * Route-change curtain wipe (#0D0D0D) matching Preloader aesthetic.
 * Skipped on initial mount (handled by Preloader) and when Animations OFF.
 */
export function PageTransition() {
  const pathname = usePathname();
  const { animationsEnabled } = useAppPreferences();
  const curtainRef = useRef<HTMLDivElement>(null);
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    ScrollTrigger.refresh();

    if (!animationsEnabled || !curtainRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        curtainRef.current,
        { yPercent: 0, autoAlpha: 1 },
        {
          yPercent: -100,
          autoAlpha: 0,
          duration: 0.42,
          ease: "power3.inOut",
        }
      );
    });

    return () => ctx.revert();
  }, [pathname, animationsEnabled]);

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      style={{ willChange: "transform, opacity" }}
      className="pointer-events-none invisible fixed inset-0 z-50 bg-[#0D0D0D] opacity-0"
    />
  );
}
