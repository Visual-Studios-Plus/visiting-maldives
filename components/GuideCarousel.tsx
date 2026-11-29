"use client";
import Link from "next/link";
import { useRef } from "react";
import { gsap, useGSAP, reduced, splitReveal } from "@/lib/gsap";
import { categories, type GuideSummary } from "@/lib/data";
import CurvedCarousel from "./CurvedCarousel";
import GuideSlide from "./GuideSlide";

/*
 * "Start with our most-read guides": a centred heading and button, the guides on a curved row
 * (CurvedCarousel), and the kinds of guide numbered underneath. The title lines rise in as it
 * scrolls into view.
 */
export default function GuideCarousel({ guides }: { guides: GuideSummary[] }) {
  const wrap = useRef<HTMLElement>(null);
  // only the kinds that have guides, four at most
  const kinds = categories.filter((c) => guides.some((g) => g.category === c)).slice(0, 4);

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
      <div className="container-vm flex flex-col items-center text-center">
        <p data-land className="text-[16px] font-semibold text-red">
          Travel guides
        </p>
        <h2 className="mt-2 max-w-2xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-[44px]">Start with our most-read guides</h2>
        <p data-land className="mt-2 text-[15px] text-driftwood">
          Reefs, islands and heritage, written up with checked facts.
        </p>
        <Link
          data-land
          href="/things-to-do"
          className="group mt-3 inline-flex items-center gap-3 rounded-full border border-line py-1.5 pr-1.5 pl-5 text-[15px] font-semibold transition-colors hover:border-ink"
        >
          See all guides
          <span aria-hidden className="grid size-9 place-items-center rounded-full bg-red text-white transition-colors group-hover:bg-ink">
            →
          </span>
        </Link>
      </div>

      <CurvedCarousel items={guides} itemKey={(g) => g.slug} label="Most-read guides" render={(g, copy) => <GuideSlide guide={g} copy={copy} />}>
        <ul className="order-last flex w-full flex-wrap justify-center gap-x-8 gap-y-2 sm:order-none sm:w-auto sm:gap-x-12">
          {kinds.map((c, i) => (
            <li key={c}>
              <Link href={`/things-to-do?c=${encodeURIComponent(c)}`} className="group block text-center">
                <span className="block text-[14px] font-semibold">
                  <span className="text-red">#</span>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="block text-[14px] text-driftwood group-hover:text-red">{c}</span>
              </Link>
            </li>
          ))}
        </ul>
      </CurvedCarousel>
    </section>
  );
}
