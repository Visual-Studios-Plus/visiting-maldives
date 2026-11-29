"use client";
import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, useGSAP, reduced } from "@/lib/gsap";

/*
 * A section that rises over the page as an inset card and grows to the full width as you scroll,
 * its top corners squaring off. Only the edges move, so everything inside holds still: the card is
 * narrowed with a transform and its content stretched back by the same amount. Both are moves the
 * graphics card can do by itself, so scrolling repaints nothing.
 * Elements marked [data-rise] wait until the card is nearly open, then rise in; scrolling back
 * drops them away again, faster. Put it after a sticky section to have it rise over that one.
 */
export default function CardExpand({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (reduced()) return;
      // phones keep the section still: its rows reveal themselves one by one
      if (window.matchMedia("(max-width: 599px)").matches) return;
      const card = ref.current!;
      const inner = card.firstElementChild as HTMLElement;

      let radius = -1;
      const draw = (p: number) => {
        const full = p >= 0.999;
        const inset = 0.09;
        const s = 1 - 2 * inset * (1 - p);
        card.style.transform = full ? "" : `scaleX(${s})`;
        inner.style.transform = full ? "" : `scaleX(${1 / s})`;
        // layers only while it is moving
        card.style.willChange = inner.style.willChange = full || p <= 0 ? "" : "transform";
        // rounding is the one thing that repaints, so it changes in a few steps, not every frame
        const r = full ? 0 : Math.ceil((1 - p) * 5) * 8;
        if (r !== radius) {
          radius = r;
          card.style.borderRadius = `${r}px ${r}px 0 0`;
        }
      };

      const open = { p: 0 };
      draw(0);
      gsap.to(open, {
        p: 1,
        ease: "none",
        onUpdate: () => draw(open.p),
        scrollTrigger: { trigger: card, start: "top bottom", end: "top 12%", scrub: 0.3, onRefresh: () => draw(open.p) },
      });

      const rise = gsap.utils.toArray<HTMLElement>("[data-rise]", card);
      if (!rise.length) return;
      gsap.set(rise, { yPercent: 110 });
      const move = (yPercent: number, duration: number) => gsap.to(rise, { yPercent, duration, ease: "expo.out", overwrite: true });
      ScrollTrigger.create({
        trigger: card,
        start: "top 30%",
        onEnter: () => move(0, 0.9),
        onLeaveBack: () => move(110, 0.35),
      });
    },
    { scope: ref },
  );

  return (
    // one child only: it is stretched back while the card is narrowed
    <div ref={ref} className={`overflow-hidden ${className}`}>
      {children}
    </div>
  );
}
