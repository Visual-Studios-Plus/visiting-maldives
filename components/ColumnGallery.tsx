"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { X } from "lucide-react";
import { gsap, useGSAP, reduced } from "@/lib/gsap";
import { photo, isCommons } from "@/lib/data";

/*
 * A page split into columns, one per item (rows on phones).
 * - Every photo is a full-size picture from the start; its column only decides how much shows.
 * - Hovering (or focusing) a column raises that strip of its photo from the bottom edge, leaning
 *   towards the side the pointer came from. The text is repeated in white on each photo and cut
 *   by the same edge, so words turn white exactly where the photo passes under them.
 * - Clicking opens the strip across the whole section, with the title, a line of copy, a round
 *   detail photo and a link. Close with the button or Esc.
 * - Without a mouse the strips are already raised, and a tap opens one.
 * - On phones the rows wipe in from the left one by one as you scroll to them.
 * Nothing moves with scrolling and nothing runs until you point at it.
 */
export type GalleryColumn = {
  title: string;
  /** short line under the title in the closed column */
  hint: string;
  text: string;
  note: string;
  image: string;
  detail: string;
  href: string;
  cta: string;
};

/** The visible part of a photo, in % of the section: its sides, bottom, and the two top corners. */
type Cut = { l: number; r: number; b: number; tl: number; tr: number };

const PHONE = "(max-width: 599px)";
const MOUSE = "(hover: hover) and (pointer: fine)";

/** The headings and hairlines, drawn once in ink on white and again in white on every photo. */
function Face({ items, title, accent, onPhoto }: { items: GalleryColumn[]; title: string; accent: string; onPhoto?: boolean }) {
  return (
    <div data-face aria-hidden className={`pointer-events-none absolute inset-0 ${onPhoto ? "text-white" : "text-ink"}`}>
      <div className="grid h-full grid-rows-4 sm:grid-cols-4 sm:grid-rows-1">
        {items.map((it, i) => (
          <div key={it.title} className={`flex flex-col justify-end p-5 lg:p-8 ${i ? "border-t sm:border-t-0 sm:border-l" : ""} ${onPhoto ? "border-white/25" : "border-line"}`}>
            <p className="text-[22px] leading-tight font-semibold tracking-[-0.02em] lg:text-[28px]">{it.title}</p>
            <p className={`mt-1 font-mono text-[12px] tracking-wide uppercase ${onPhoto ? "text-white/80" : "text-driftwood"}`}>{it.hint}</p>
          </div>
        ))}
      </div>
      <p className="absolute top-8 left-8 hidden text-[48px] leading-[1.02] font-semibold tracking-[-0.035em] sm:block lg:text-[68px]">
        {[title, accent].map((line, i) => (
          <span key={line} className="block overflow-hidden pb-[0.08em]">
            <span data-rise className={`block ${i ? (onPhoto ? "text-white/70" : "text-driftwood") : ""}`}>
              {line}
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}

export default function ColumnGallery({ items, title, accent }: { items: GalleryColumn[]; title: string; accent: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const api = useRef({
    point: (_i: number, _on: boolean, _fromLeft: boolean) => {},
    open: (_i: number) => {},
    close: (_i: number) => {},
  });

  useGSAP(
    () => {
      const root = ref.current!;
      const layers = gsap.utils.toArray<HTMLElement>("[data-layer]", root);
      const n = layers.length;
      const share = 100 / n;
      const phone = window.matchMedia(PHONE);
      const mouse = window.matchMedia(MOUSE);
      let opened: number | null = null;
      // columns still folding back, and where the pointer or focus is
      const closing = new Set<number>();
      const wanted = layers.map(() => false);

      // phone rows still waiting to be scrolled to
      const waiting = new Set<number>(phone.matches && !reduced() ? layers.map((_, i) => i) : []);

      /** Where a photo sits when closed: its column (or row), raised or tucked under the edge. */
      const closed = (i: number, raised: boolean): Cut => {
        if (phone.matches) return { l: 0, r: waiting.has(i) ? 0 : 100, tl: i * share, tr: i * share, b: (i + 1) * share };
        const top = raised || !mouse.matches ? 0 : 100;
        return { l: i * share, r: (i + 1) * share, tl: top, tr: top, b: 100 };
      };
      const cuts = layers.map((_, i) => closed(i, false));
      const draw = (i: number) => {
        const c = cuts[i];
        layers[i].style.clipPath = `polygon(${c.l}% ${c.tl}%, ${c.r}% ${c.tr}%, ${c.r}% ${c.b}%, ${c.l}% ${c.b}%)`;
      };
      layers.forEach((_, i) => draw(i));

      const move = (i: number, to: Partial<Cut>, vars: gsap.TweenVars = {}) =>
        gsap.to(cuts[i], { ...to, duration: reduced() ? 0 : 0.7, ease: "expo.out", overwrite: "auto", onUpdate: () => draw(i), ...vars });

      const lean = (i: number, on: boolean, fromLeft: boolean) => {
        const asked = wanted[i];
        wanted[i] = on;
        // already up (or on its way): moving about inside the column changes nothing
        if (on && asked && cuts[i].tl + cuts[i].tr < 200) return;
        // a hover that lands on a closing column waits its turn, so it can't cut the close short
        if (opened !== null || closing.has(i) || phone.matches || !mouse.matches) return;
        const to = closed(i, on);
        // one corner starts a moment before the other, so the edge leans with the pointer
        const lag = reduced() ? 0 : 0.09;
        const first = fromLeft === on;
        gsap.killTweensOf(cuts[i]);
        gsap.to(cuts[i], { tl: to.tl, duration: reduced() ? 0 : 0.6, ease: "expo.out", delay: first ? 0 : lag, onUpdate: () => draw(i) });
        gsap.to(cuts[i], { tr: to.tr, duration: reduced() ? 0 : 0.6, ease: "expo.out", delay: first ? lag : 0, onUpdate: () => draw(i) });
      };
      api.current.point = lean;
      api.current.open = (i) => {
        opened = i;
        closing.delete(i);
        gsap.killTweensOf(cuts[i]);
        gsap.set(layers[i], { zIndex: 20 });
        move(i, { l: 0, r: 100, tl: 0, tr: 0, b: 100 }, { duration: reduced() ? 0 : 0.9, ease: "expo.inOut" });
      };
      api.current.close = (i) => {
        opened = null;
        closing.add(i);
        // the other columns rest again while they're still hidden under the closing one
        layers.forEach((_, j) => {
          if (j === i) return;
          wanted[j] = false;
          gsap.killTweensOf(cuts[j]);
          Object.assign(cuts[j], closed(j, false));
          draw(j);
        });
        wanted[i] = false;
        gsap.killTweensOf(cuts[i]);
        move(i, closed(i, false), {
          duration: reduced() ? 0 : 0.7,
          ease: "expo.inOut",
          onComplete: () => {
            closing.delete(i);
            gsap.set(layers[i], { zIndex: i + 1 });
            if (wanted[i]) lean(i, true, true);
          },
        });
      };

      const arrive = new IntersectionObserver(
        (entries) =>
          entries
            .filter((e) => e.isIntersecting)
            .forEach((e, k) => {
              const i = Number((e.target as HTMLElement).dataset.hit);
              arrive.unobserve(e.target);
              if (!waiting.delete(i) || opened === i) return;
              gsap.to(cuts[i], { r: 100, duration: 0.9, ease: "expo.inOut", delay: k * 0.18, overwrite: "auto", onUpdate: () => draw(i) });
            }),
        { rootMargin: "0px 0px -15% 0px", threshold: 0.35 },
      );
      // each row's button covers just that row, so it tells when the row is reached
      if (waiting.size) root.querySelectorAll("[data-hit]").forEach((b) => arrive.observe(b));

      const relayout = () =>
        layers.forEach((_, i) => {
          if (i === opened) return;
          gsap.killTweensOf(cuts[i]);
          Object.assign(cuts[i], closed(i, false));
          draw(i);
        });
      phone.addEventListener("change", relayout);
      mouse.addEventListener("change", relayout);
      return () => {
        arrive.disconnect();
        phone.removeEventListener("change", relayout);
        mouse.removeEventListener("change", relayout);
      };
    },
    { scope: ref },
  );

  /** A mouse (or pen) arriving on or leaving a column; the edge leans from the side it's on. */
  const point = (i: number, on: boolean, e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const box = e.currentTarget.getBoundingClientRect();
    api.current.point(i, on, e.clientX < box.left + box.width / 2);
  };

  const show = (i: number) => {
    setOpen(i);
    api.current.open(i);
    ref.current?.scrollIntoView({ block: "end", behavior: reduced() ? "auto" : "smooth" });
    // once the close button is usable
    window.setTimeout(() => ref.current?.querySelector<HTMLElement>(`[data-layer="${i}"] [data-close]`)?.focus({ preventScroll: true }), 50);
  };
  const hide = () => {
    if (open === null) return;
    api.current.close(open);
    const was = open;
    setOpen(null);
    window.setTimeout(() => ref.current?.querySelector<HTMLElement>(`[data-hit="${was}"]`)?.focus({ preventScroll: true }), 50);
  };

  return (
    <div
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") hide();
      }}
      className="relative isolate h-[calc(100svh/var(--z)_-_68px)] min-h-[560px] overflow-hidden bg-white"
    >
      <Face items={items} title={title} accent={accent} />

      {items.map((it, i) => {
        const on = open === i;
        return (
          <div
            key={it.title}
            data-layer={i}
            inert={!on}
            className={`absolute inset-0 bg-ink text-white [clip-path:inset(100%_0_0_0)] ${on ? "" : "pointer-events-none"}`}
            style={{ zIndex: i + 1 }}
          >
            <Image src={photo(it.image, 2000)} unoptimized={isCommons(it.image)} alt="" fill sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/15 to-ink/35" />
            <div className={`transition-opacity duration-300 ${on ? "opacity-0" : ""}`}>
              <Face items={items} title={title} accent={accent} onPhoto />
            </div>

            <div
              className={`absolute inset-0 flex flex-col justify-end gap-6 p-6 transition-[opacity,translate] duration-500 sm:flex-row sm:items-end sm:justify-between sm:p-10 lg:p-14 motion-reduce:transition-none ${
                on ? "translate-y-0 opacity-100 delay-500" : "translate-y-6 opacity-0"
              }`}
            >
              <button
                type="button"
                data-close
                aria-label="Close"
                onClick={hide}
                className="absolute top-5 right-5 grid size-12 place-items-center rounded-full bg-white text-ink transition-colors hover:bg-red hover:text-white sm:top-8 sm:right-8"
              >
                <X aria-hidden className="size-5" />
              </button>
              <div className="max-w-xl">
                <h3 className="text-[48px] leading-none font-semibold tracking-[-0.04em] sm:text-[72px] lg:text-[104px]">{it.title}</h3>
                <p className="mt-4 max-w-md text-[17px] leading-snug text-white/90">{it.text}</p>
                <p className="mt-3 max-w-md font-mono text-[12px] tracking-wide text-white/70 uppercase">{it.note}</p>
              </div>
              <div className="flex shrink-0 items-center gap-5 sm:flex-col sm:items-end">
                <div className="relative size-24 shrink-0 overflow-hidden rounded-full border-4 border-white sm:size-40 lg:size-56">
                  <Image src={photo(it.detail, 600)} unoptimized={isCommons(it.detail)} alt="" fill sizes="224px" className="object-cover" />
                </div>
                <Link href={it.href} className="inline-flex items-center gap-2 rounded-control bg-white px-5 py-3 font-semibold text-ink transition-colors hover:bg-red hover:text-white">
                  {it.cta}
                  <span aria-hidden data-arrow className="inline-block">
                    →
                  </span>
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      {/* one button over each column */}
      <div className={`absolute inset-0 z-10 grid grid-rows-4 sm:grid-cols-4 sm:grid-rows-1 ${open === null ? "" : "pointer-events-none invisible"}`}>
        {items.map((it, i) => (
          <button
            key={it.title}
            type="button"
            data-hit={i}
            aria-label={`${it.title}: ${it.hint}. Open`}
            // move as well as enter: a pointer already resting on a column (after a close, or when
            // the page arrives under it) raises it with the first movement
            onPointerEnter={(e) => point(i, true, e)}
            onPointerMove={(e) => point(i, true, e)}
            onPointerLeave={(e) => point(i, false, e)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && api.current.point(i, true, true)}
            onBlur={() => api.current.point(i, false, true)}
            onClick={() => show(i)}
            className="cursor-pointer focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-red"
          />
        ))}
      </div>
    </div>
  );
}
