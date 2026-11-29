"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { gsap, reduced } from "@/lib/gsap";

/*
 * A row of cards on the inside of a curve: the middle one faces you and those to the sides turn
 * towards you, five across a wide screen. It loops round without end.
 * - Moves on by itself every few seconds; it waits while you point at a card, use the keyboard on
 *   it or can't see it.
 * - The mouse wheel turns it while the pointer is over the cards; after a full round (or at the
 *   start, going up) the wheel scrolls the page again, so you're never stuck.
 * - Drag or swipe: the cards follow your hand and settle in place. Arrows and ← → keys too.
 * One number (the position) places every card; a move writes only transforms, with no re-rendering.
 * The width of a card is --w, which follows the width and the height of the screen.
 */

const REST = 2800; // ms between moves
const WHEEL_STEP = 40; // wheel distance that counts as one card
const WHEEL_GAP = 220; // ms between cards while the wheel keeps turning

/** A card 0 to 5 places from the middle: distance across (in card widths), size, and how far it turns. */
const X = [0, 1.05, 2.08, 3.08, 4.05, 5];
const SIZE = [1, 1.01, 1.06, 1.1, 1.12, 1.12];
const TURN = [0, 12, 26, 36, 42, 44];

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
  const far = Math.min(Math.abs(d), 5);
  const side = Math.sign(d);
  return {
    // turned so that each card's outer edge is the nearer one
    transform: `translate3d(calc(var(--w) * ${(side * between(X, far)).toFixed(3)}), 0, 0) scale(${between(SIZE, far).toFixed(3)}) perspective(calc(var(--w) * 3.4)) rotateY(${(-side * between(TURN, far)).toFixed(2)}deg)`,
    // hidden before it crosses from one end of the loop to the other
    visibility: Math.abs(d) < 4.5 ? "visible" : "hidden",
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
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const api = useRef({ step: (_dir: 1 | -1) => {} });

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
      if (still || !seen || hover || focus || dragging) return;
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
    api.current = { step: (dir) => go(target + dir) };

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
      const width = cards[0].offsetWidth * 0.8; // hand travel for one card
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

  if (!n) return null;
  const arrow = "grid size-11 shrink-0 place-items-center rounded-control border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white";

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
        onDragStart={(e) => e.preventDefault()}
        className="grid h-[calc(var(--w)*1.58)] cursor-grab touch-pan-y place-items-center overflow-hidden select-none [--w:68cqw] active:cursor-grabbing sm:[--w:clamp(210px,min(19cqw,calc((100svh/var(--z)_-_325px)*0.65)),360px)]"
      >
        {loop.map((item, i) => (
          <div
            key={`${itemKey(item)}-${i}`}
            data-card
            aria-hidden={i >= n}
            className="w-[var(--w)] will-change-transform [grid-area:1/1]"
            style={place(i, 0, total)}
          >
            {render(item, i >= n)}
          </div>
        ))}
      </div>

      <div data-land className="container-vm mt-1 flex items-center justify-center gap-3">
        <button type="button" aria-label="Previous" onClick={() => api.current.step(-1)} className={arrow}>
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        {children}
        <button type="button" aria-label="Next" onClick={() => api.current.step(1)} className={arrow}>
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  );
}
