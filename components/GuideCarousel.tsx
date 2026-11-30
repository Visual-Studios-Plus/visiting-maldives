"use client";
import Link from "next/link";
import { useRef } from "react";
import { gsap, useGSAP, reduced, splitReveal } from "@/lib/gsap";
import type { GuideSummary } from "@/lib/data";
import CurvedCarousel from "./CurvedCarousel";
import JournalCover from "./JournalCover";
import SectionHeading from "./SectionHeading";

/*
 * "Start with our most-read guides": a centred heading over the guides, as journal covers on a curved row
 * (CurvedCarousel), with "See all guides" between its arrows. The title lines rise in as it
 * scrolls into view.
 */
export default function GuideCarousel({ guides }: { guides: GuideSummary[] }) {
  const wrap = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      splitReveal(wrap.current);
      if (reduced()) return;
      gsap.from("[data-land]", { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.1, scrollTrigger: { trigger: wrap.current, start: "top 60%", once: true, refreshPriority: -1 } });
    },
    { scope: wrap },
  );

  return (
    <section ref={wrap} className="overflow-x-clip py-6">
      <SectionHeading eyebrow="Travel guides" title="Start with our most-read guides" text="Reefs, islands and heritage, written up with checked facts." />

      <CurvedCarousel
        items={guides}
        itemKey={(g) => g.slug}
        label="Most-read guides"
        render={(g, copy) => {
          const i = guides.indexOf(g);
          // the next guides' pictures fill out the stamp collage
          const stamps = [1, 2, 3, 4].map((k) => guides[(i + k) % guides.length].image);
          return <JournalCover guide={g} stamps={stamps} volume={i + 1} copy={copy} />;
        }}
      >
        <Link
          href="/things-to-do"
          className="inline-flex h-11 items-center gap-2 rounded-control border border-line px-4 text-[15px] font-medium whitespace-nowrap transition-colors hover:border-red hover:bg-red hover:text-white"
        >
          See all guides
          <span aria-hidden data-arrow className="inline-block">
            →
          </span>
        </Link>
      </CurvedCarousel>
    </section>
  );
}
