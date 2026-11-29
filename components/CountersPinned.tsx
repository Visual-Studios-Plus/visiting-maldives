"use client";
import { useRef } from "react";
import { gsap, useGSAP, reduced } from "@/lib/gsap";

/*
 * "The Maldives in numbers", one screen: three ruled columns, each headed by a coloured block that
 * hangs from the top edge, longer from left to right, with a cut lower corner. The figure sits at
 * the foot of its block with its rank and label; the title is under the first block and the source
 * under the second. On phones the title leads and the blocks stack. They drop in on scroll.
 *
 * Arriving: the section rises over the one before it a column at a time, left first, in the same
 * staircase as the blocks, and the columns are level by the time it fills the screen.
 */
const STATS = [
  { value: "1,192", label: ["coral islands", "about 187 lived on"], tone: "bg-ink text-white", height: "sm:h-[50%]" },
  { value: "26", label: ["natural atolls", "20 administrative"], tone: "bg-lagoon text-white", height: "sm:h-[65%]" },
  { value: "99", unit: "%", label: ["ocean", "the rest is island"], tone: "bg-red text-white", height: "sm:h-[79%]" },
];

const TITLE = "99% sea, 1% island: the Maldives";
const SOURCE = "Source: Maldives Bureau of Statistics, checked 3 Nov 2026.";

export default function CountersPinned() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (reduced()) return;
      const q = gsap.utils.selector(ref);
      // columns side by side only: stacked on phones, they would open gaps between the blocks
      gsap.matchMedia().add("(min-width: 600px)", () => {
        gsap.fromTo(
          q("[data-column]"),
          { yPercent: (i: number) => i * 28 },
          { yPercent: 0, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "top 12%", scrub: 0.3 } },
        );
      });
      gsap.from(q("[data-block]"), {
        yPercent: -100,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ref.current, start: "top 60%", once: true },
      });
    },
    { scope: ref },
  );

  return (
    // no background of its own on wide screens: each column carries it, so the gaps show what's behind
    <section ref={ref} aria-label="The Maldives in numbers" className="relative z-20 overflow-y-clip bg-shell sm:bg-transparent">
      <div className="flex flex-col px-3 sm:grid sm:h-[calc(100svh/var(--z)_-_68px)] sm:min-h-[560px] sm:grid-cols-3 sm:px-0">
        {/* phones: the title leads */}
        <p className="border-x border-line px-5 py-8 text-[38px] leading-[1.08] font-medium tracking-[-0.03em] text-balance text-ink sm:hidden">
          {TITLE}
        </p>

        {STATS.map((s, i) => (
          // the outer columns include the page margin, so the background reaches the screen edges
          <div key={s.value} data-column className={`flex min-h-0 min-w-0 flex-col bg-shell ${i === 0 ? "sm:pl-6 lg:pl-8" : ""} ${i === STATS.length - 1 ? "sm:pr-6 lg:pr-8" : ""}`}>
            <div className={`flex h-full min-h-0 flex-col border-x border-line sm:border-x-0 sm:border-l ${i === STATS.length - 1 ? "sm:border-r" : ""}`}>
              <div className={`shrink-0 overflow-hidden ${s.height}`}>
                <div
                  data-block
                  className={`${s.tone} @container flex h-full flex-col justify-end px-6 pt-8 pb-9 [clip-path:polygon(0_0,100%_0,100%_100%,36px_100%,0_calc(100%-36px))] lg:px-12 lg:pb-12`}
                >
                  <p className="flex items-start">
                    <span className="text-[36cqw] leading-[0.8] font-normal tracking-[-0.05em] whitespace-nowrap">{s.value}</span>
                    {s.unit ? <span className="ml-3 text-[clamp(16px,5cqw,28px)] leading-none">({s.unit})</span> : null}
                  </p>
                  <div className="mt-8 grid grid-cols-[36%_1fr] text-[14px] leading-snug lg:text-[16px]">
                    <span>rank {String(i + 1).padStart(2, "0")}/</span>
                    <span>
                      /{s.label[0]}
                      <br />
                      {s.label[1]}
                    </span>
                  </div>
                </div>
              </div>

              {/* under the first block: the title; under the second: where the figures come from */}
              {i === 0 ? (
                <div className="hidden flex-1 items-end px-6 pb-8 sm:flex lg:px-8 lg:pb-10">
                  <h2 data-no-split className="max-w-[8.5em] text-[32px] leading-[1.1] font-medium tracking-[-0.03em] text-ink lg:text-[50px]">
                    {TITLE}
                  </h2>
                </div>
              ) : null}
              {i === 1 ? (
                <div className="hidden flex-1 items-end px-6 sm:flex sm:pb-8 lg:px-12 lg:pb-10">
                  <p className="max-w-[240px] text-[14px] leading-snug text-ink lg:text-[16px]">{SOURCE}</p>
                </div>
              ) : null}
            </div>
          </div>
        ))}

        {/* phones: the source comes after all the figures */}
        <p className="border-x border-line px-5 py-6 text-[14px] leading-snug text-ink sm:hidden">{SOURCE}</p>
      </div>
    </section>
  );
}
