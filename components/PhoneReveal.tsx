"use client";
import { useEffect, useRef, type ReactNode } from "react";

/*
 * On phones, brings each [data-appear] inside it in as you scroll to it, one after another:
 * "side" slides in from the left, anything else rises. Wider screens are left alone, as is anyone
 * who asked for less motion. It watches what's really on screen, so it still works after a page
 * change moves things about.
 */
export default function PhoneReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(max-width: 599px)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = Array.from(ref.current!.querySelectorAll<HTMLElement>("[data-appear]"));
    items.forEach((el) => {
      el.style.opacity = "0";
      el.style.translate = el.dataset.appear === "side" ? "-35% 0" : "0 36px";
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            const el = e.target as HTMLElement;
            const wait = `${i * 160}ms`;
            el.style.transition = `opacity 0.6s ease ${wait}, translate 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) ${wait}`;
            el.style.opacity = "";
            el.style.translate = "";
            io.unobserve(el);
          });
      },
      // a little way up from the foot of the screen, so the arrival is seen
      { rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
    );
    items.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      items.forEach((el) => el.removeAttribute("style"));
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
