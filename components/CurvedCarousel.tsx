"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { gsap, reduced } from "@/lib/gsap";

/*
 * A row of cards on the inside of a curve: smallest in the middle, growing and turning towards you
 * at both sides. It loops round without end.
 * - Moves on by itself every few seconds; it waits while you point at a card, use the keyboard on
 *   it or can't see it, and the pause button stops it.
 * - The mouse wheel turns it while the pointer is over the cards; after a full round (or at the
 *   start, going up) the wheel scrolls the page again, so you're never stuck.
 * - Drag or swipe: the cards follow your hand and settle in place. Arrows and ← → keys too.
 * One number (the position) places every card; a move writes only transforms, with no re-rendering.
 * Sizes are in one unit, --u, which follows the width and the height of the screen.
 */

const REST = 2800; // ms between moves
const WHEEL_STEP = 40; // wheel distance that counts as one card
const WHEEL_GAP = 220; // ms between cards while the wheel keeps turning

/** A card 0 to 7 places from the middle (enough to reach the screen edges on a short, wide screen): distance across (in --u), size, and how far it turns. */
const X = [0, 10.8, 23.2, 39, 57.5, 76, 95, 114];
const SIZE = [1, 1.09, 1.36, 2.02, 2.5, 2.7, 2.75, 2.8];
const TURN = [0, 14, 28, 40, 46, 50, 52, 54];

const between = (list: number[], at: number) => {
  const i = Math.min(Math.floor(at), list.length - 2);
  return list[i] + (list[i + 1] - list[i]) * Math.min(at - i, 1);
};

/** Distance from the middle the short way round a loop of `n`: negative is to the left. */
function offset(i: number, pos: number, n: number) {
  const d = (((i - pos) % n) + n) % n;
  return d > n / 2 ? d - n : d;
}

function place(i: number, pos: number, n: number): CSSProperties {
  const d = offset(i, pos, n);
  const far = Math.min(Math.abs(d), 7);
  const side = Math.sign(d);
  return {
    // turned so that each card's outer edge is the nearer one
    transform: `translate3d(calc(var(--u) * ${(side * between(X, far)).toFixed(3)}), 0, 0) scale(${between(SIZE, far).toFixed(3)}) perspective(calc(var(--u) * 26)) rotateY(${(-side * between(TURN, far)).toFixed(2)}deg)`,
    // hidden before it crosses from one end of the loop to the other
    visibility: Math.abs(d) < 7 ? "visible" : "hidden",
  };
}

export default function CurvedCarousel<T>({
  items,
  itemKey,
  label,
  render,
  children,
}: {
  items: T[];
  itemKey: (item: T) => string;
  /** what the carousel holds, for screen readers */
  label: string;
  /** `copy`: a repeat that fills out the loop; it shouldn't be tabbable or read out */
  render: (item: T, copy: boolean) => ReactNode;
  /** anything to show between the arrows */
  children?: ReactNode;
}) {
  const n = items.length;
  // enough cards that the loop's join is always off screen
  const loop = n ? Array.from({ length: Math.ceil(15 / n) }, () => items).flat() : [];
  const total = loop.length;
  const [playing, setPlaying] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const play = useRef(true);
  const api = useRef({ step: (_dir: 1 | -1) => {}, wake: () => {} });

  useEffect(() => {
    const root = wrap.current;
    const el = stage.current;
    if (!root || !el) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    const still = reduced();
    const at = { pos: 0 };
    let target = 0;
    let seen = false;
    let hover = false;
    let focus = false;
    let dragging = false;
    let timer = 0;

    /** Whether the whole row is on screen with nothing risen over it. */
    const inView = () => {
      const box = el.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight + 24) return false;
      const foot = document.elementFromPoint(box.left + box.width / 2, Math.min(box.bottom, window.innerHeight) - 4);
      return !!foot && el.contains(foot);
    };
    const draw = () =>
      cards.forEach((c, i) => {
        const s = place(i, at.pos, total);
        c.style.transform = s.transform as string;
        c.style.visibility = s.visibility as string;
      });
    // (re)start the wait before the next move
    const wake = () => {
      window.clearTimeout(timer);
      if (still || !play.current || !seen || hover || focus || dragging) return;
      timer = window.setTimeout(() => {
        if (!document.hidden && inView()) go(target + 1);
        else wake();
      }, REST);
    };
    const go = (to: number, quick = false) => {
      target = to;
      gsap.to(at, { pos: to, duration: still ? 0 : quick ? 0.7 : 1.1, ease: "expo.out", overwrite: true, onUpdate: draw });
      wake();
    };
    api.current = { step: (dir) => go(target + dir), wake };

    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        wake();
      },
      { threshold: 0.6 },
    );
    io.observe(el);

    // Wheel: turns the row for one round, then hands the scroll back
    let rolled = 0;
    let last = 0;
    let turned = 0; // cards the wheel has gone through, 0 to n - 1
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const delta = (sideways ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 16 : 1);
      if (!delta) return;
      if (!sideways && ((delta > 0 && turned >= n - 1) || (delta < 0 && turned <= 0) || !inView())) return;
      e.preventDefault();
      rolled += delta;
      if (Math.abs(rolled) < WHEEL_STEP || e.timeStamp - last < WHEEL_GAP) return;
      last = e.timeStamp;
      const dir = Math.sign(rolled);
      turned = Math.max(0, Math.min(n - 1, turned + dir));
      go(target + dir, true);
      rolled = 0;
    };

    // Drag or swipe
    let startX = 0;
    let startPos = 0;
    let speed = 0;
    let lastX = 0;
    let lastT = 0;
    let moved = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      gsap.killTweensOf(at);
      startX = lastX = e.clientX;
      startPos = at.pos;
      lastT = e.timeStamp;
      speed = moved = 0;
      wake();
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const width = el.clientWidth * 0.12; // hand travel for one card
      moved = Math.max(moved, Math.abs(e.clientX - startX));
      speed = (lastX - e.clientX) / width / Math.max(1, e.timeStamp - lastT);
      lastX = e.clientX;
      lastT = e.timeStamp;
      if (moved <= 6) return;
      if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      at.pos = startPos + (startX - e.clientX) / width;
      draw();
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      // carry a flick on a little, then settle
      const flick = moved > 6 ? Math.max(-2, Math.min(2, speed * 200)) : 0;
      go(Math.round(at.pos + flick));
    };
    // a drag is not a click: stop it on window (capture), before the page-change curtain sees it
    const click = (e: MouseEvent) => {
      if (moved > 6 && el.contains(e.target as Node)) {
        e.preventDefault();
        e.stopPropagation();
      }
      moved = 0;
    };
    const over = (e: PointerEvent) => {
      const on = e.pointerType === "mouse" && !!(e.target as Element).closest("[data-card]");
      if (on !== hover) {
        hover = on;
        wake();
      }
    };
    const leave = () => {
      hover = false;
      wake();
    };
    // a card reached by keyboard comes to the middle
    const focusIn = (e: FocusEvent) => {
      focus = (e.target as Element).matches(":focus-visible");
      const i = cards.indexOf((e.target as Element).closest<HTMLElement>("[data-card]")!);
      if (focus && i >= 0) go(Math.round(target + offset(i, target, total)));
      else wake();
    };
    const focusOut = () => {
      focus = false;
      wake();
    };

    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerover", over);
    el.addEventListener("pointerleave", leave);
    root.addEventListener("focusin", focusIn);
    root.addEventListener("focusout", focusOut);
    window.addEventListener("click", click, true);
    return () => {
      window.clearTimeout(timer);
      gsap.killTweensOf(at);
      io.disconnect();
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerover", over);
      el.removeEventListener("pointerleave", leave);
      root.removeEventListener("focusin", focusIn);
      root.removeEventListener("focusout", focusOut);
      window.removeEventListener("click", click, true);
    };
  }, [n, total]);

  const toggle = () => {
    play.current = !play.current;
    setPlaying(play.current);
    api.current.wake();
  };

  if (!n) return null;
  const round = "grid size-11 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white";

  return (
    <div
      ref={wrap}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") api.current.step(-1);
        if (e.key === "ArrowRight") api.current.step(1);
      }}
      className="[container-type:inline-size]"
    >
      <div
        ref={stage}
        className="grid h-[calc(var(--u)*24)] cursor-grab touch-pan-y place-items-center overflow-hidden select-none [--u:2.5cqw] active:cursor-grabbing sm:h-[calc(var(--u)*42)] sm:[--u:clamp(5px,calc((100svh/var(--z)_-_370px)/40),1cqw)]"
      >
        {loop.map((item, i) => (
          <div
            key={`${itemKey(item)}-${i}`}
            data-card
            aria-hidden={i >= n}
            className="h-[calc(var(--u)*14)] w-[calc(var(--u)*10)] will-change-transform [grid-area:1/1]"
            style={place(i, 0, total)}
          >
            {render(item, i >= n)}
          </div>
        ))}
      </div>

      <div data-land className="container-vm mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <button type="button" aria-label="Previous" onClick={() => api.current.step(-1)} className={round}>
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        {children}
        <div className="flex gap-3">
          <button type="button" aria-label={playing ? "Pause auto scroll" : "Start auto scroll"} onClick={toggle} className={`${round} motion-reduce:hidden`}>
            {playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
          </button>
          <button type="button" aria-label="Next" onClick={() => api.current.step(1)} className={round}>
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
