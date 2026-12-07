"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SectionSurface } from "@/components/brand/SectionSurface";
import { CornerFrame } from "@/components/brand/CornerFrame";
import { SubjectCard } from "@/components/design-system/SubjectCard";
import { Button } from "@/components/ui/button";
import { useAppPreferences } from "@/providers/AppPreferencesProvider";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const DEMO_SUBJECTS = [
  {
    code: "CS501",
    name: "OPERATING SYSTEMS",
    percentage: 68,
    status: "68% — ATTEND UPCOMING CLASSES",
  },
  {
    code: "CS502",
    name: "COMPUTER NETWORKS",
    percentage: 84,
    status: "84% — SAFE ATTENDANCE MARGIN",
  },
  {
    code: "CS503",
    name: "DATABASE SYSTEMS",
    percentage: 72,
    status: "72% — BELOW 75% THRESHOLD",
  },
  {
    code: "CS504",
    name: "THEORY OF COMPUTATION",
    percentage: 91,
    status: "91% — EXCELLENT ATTENDANCE",
  },
];

export function SubjectCarousel() {
  const { animationsEnabled, t } = useAppPreferences();
  const [idx, setIdx] = useState(0);
  const current = DEMO_SUBJECTS[idx];
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!animationsEnabled) {
        gsap.set(".subject-reveal", { autoAlpha: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        ".subject-reveal",
        { y: 24, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.55,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    },
    { scope: containerRef, dependencies: [animationsEnabled], revertOnUpdate: true }
  );

  useGSAP(
    () => {
      if (!animationsEnabled) return;
      gsap.fromTo(
        ".subject-card-swap",
        { x: 16, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 0.32, ease: "power3.out" }
      );
    },
    { scope: containerRef, dependencies: [idx, animationsEnabled], revertOnUpdate: true }
  );

  return (
    <SectionSurface theme="red" withCornerStripes id="subjects" className="px-6 py-16 md:px-12 md:py-20">
      <div
        ref={containerRef}
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 md:grid-cols-12"
      >
        <div className="subject-reveal flex flex-col items-start gap-4 md:col-span-6">
          <CornerFrame color="light">
            <BookOpen className="size-6 text-white" />
          </CornerFrame>
          <span className="font-mono text-xs uppercase tracking-widest text-white/85">
            {t.subjects.eyebrow}
          </span>
          <h2 className="font-display text-4xl font-bold uppercase leading-tight md:text-5xl">
            {t.subjects.title}
          </h2>
          <p className="max-w-md text-sm text-white/90">{t.subjects.subtitle}</p>
          <Button
            asChild
            variant="outline"
            className="mt-2 border-white text-white hover:bg-[#0D0D0D] hover:border-[#0D0D0D]"
          >
            <Link href="/dashboard/student">{t.subjects.cta}</Link>
          </Button>
        </div>

        <div className="subject-reveal flex justify-center md:col-span-6">
          <div className="subject-card-swap w-full max-w-[340px]">
            <SubjectCard
              headerLabel="SUBJECT"
              subjectCode={current.code}
              subjectName={current.name}
              percentage={current.percentage}
              statusLine={current.status}
              onPrev={() => setIdx((p) => (p - 1 + DEMO_SUBJECTS.length) % DEMO_SUBJECTS.length)}
              onNext={() => setIdx((p) => (p + 1) % DEMO_SUBJECTS.length)}
            />
          </div>
        </div>
      </div>
    </SectionSurface>
  );
}
