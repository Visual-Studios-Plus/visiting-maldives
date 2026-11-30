"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { gsap, reduced } from "@/lib/gsap";

/*
 * A row of cards on the inside of a curve: the middle one faces you and those to the sides turn
 * towards you, five across a wide screen. It loops round without end.
 * - Glides along by itself without stopping. It eases to a rest while you point at a card or use
 *   the keyboard on it, and picks up again afterwards; it only runs while it can be seen.
 * - Drag or swipe: the cards follow your hand, and a flick carries on and slows into the glide.
 * - Arrows and ← → keys move one card. The mouse wheel is left to scroll the page.
 * One number (the position) places every card; a move writes only transforms, with no re-rendering.
 * The width of a card is --w, which follows the width and the height of the screen.
 */

const GLIDE = 0.22; // cards a second
const EASE = 600; // ms for the speed to settle after a pause, a flick or a drag

/** A card 0 to 5 places from the middle: distance across (in card widths), size, and how far it turns. */
const X = [0, 1.05, 2.08, 3.08, 4.05, 5];
const SIZE = [1, 1.01, 1.06, 1.1, 1.12, 1.12];
const TURN = [0, 12, 26, 36, 42, 44];

// a smooth curve through the points (Catmull-Rom), so a card's path has no corners as it passes them
const between = (list: number[], at: number) => {
  const i = Math.min(Math.floor(at), list.length - 2);
  const t = Math.min(at - i, 1);
  const a = list[i - 1] ?? 2 * list[i] - list[i + 1];
  const b = list[i];
  const c = list[i + 1];
  const d = list[i + 2] ?? 2 * c - b;
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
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
  // size and turn ease through the middle (the same both ways), so nothing jerks as a card crosses it
  const soft = Math.min(far, 1);
  const turn = far < 1 ? TURN[1] * soft : between(TURN, far);
  const size = far < 1 ? 1 + (SIZE[1] - 1) * soft * soft : between(SIZE, far);
  return {
    // turned so that each card's outer edge is the nearer one
    transform: `translate3d(calc(var(--w) * ${(side * far * (far < 1 ? X[1] : between(X, far) / far)).toFixed(4)}), 0, 0) scale(${size.toFixed(4)}) perspective(calc(var(--w) * 3.4)) rotateY(${(-side * turn).toFixed(3)}deg)`,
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
    let speed = 0; // cards a second, easing towards the glide (or to rest)
    let target = 0; // where an arrow or the keyboard is taking it
    let moving: gsap.core.Tween | null = null;
    let hover = false;
    let focus = false;
    let dragging = false;
    let covered = false;
    let sinceLook = 0;

    const draw = () =>
      cards.forEach((c, i) => {
        const s = place(i, at.pos, total);
        c.style.visibility = s.visibility as string;
        if (s.visibility !== "hidden") c.style.transform = s.transform as string;
      });

    // every frame while the row is on screen
    const tick = (_time: number, dt: number) => {
      // another section may have risen over the row while it still counts as on screen
      sinceLook += dt;
      if (sinceLook > 400) {
        sinceLook = 0;
        const box = el.getBoundingClientRect();
        const seen = document.elementFromPoint(box.left + box.width / 2, Math.max(box.top, 0) + Math.min(box.height, window.innerHeight) * 0.35);
        covered = !!seen && !el.contains(seen);
      }
      if (dragging || moving || covered) return;
      const goal = still || hover || focus ? 0 : GLIDE;
      speed += (goal - speed) * (1 - Math.exp(-dt / (EASE / 3)));
      if (Math.abs(speed) < 0.001) return;
      at.pos += (speed * dt) / 1000;
      draw();
    };
    let running = false;
    const run = (on: boolean) => {
      if (on === running) return;
      running = on;
      if (on) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    };
    const io = new IntersectionObserver(([e]) => run(e.isIntersecting));
    io.observe(el);

    const go = (to: number) => {
      target = to;
      speed = 0;
      moving?.kill();
      moving = gsap.to(at, {
        pos: to,
        duration: still ? 0 : 0.9,
        ease: "power3.inOut",
        onUpdate: draw,
        onComplete: () => (moving = null),
      });
    };
    api.current = { step: (dir) => go((moving ? target : Math.round(at.pos)) + dir) };

    // Drag or swipe
    let startX = 0;
    let startPos = 0;
    let flick = 0; // cards a second under the hand
    let lastX = 0;
    let lastT = 0;
    let moved = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      moving?.kill();
      moving = null;
      startX = lastX = e.clientX;
      startPos = at.pos;
      lastT = e.timeStamp;
      flick = moved = 0;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const width = cards[0].offsetWidth * 1.05; // hand travel for one card
      moved = Math.max(moved, Math.abs(e.clientX - startX));
      const now = ((lastX - e.clientX) / width / Math.max(1, e.timeStamp - lastT)) * 1000;
      flick = flick * 0.6 + now * 0.4;
      lastX = e.clientX;
      lastT = e.timeStamp;
      if (moved <= 6) return;
      if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      at.pos = startPos + (startX - e.clientX) / width;
      draw();
    };
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      // let go while moving: carry on at that speed and slow into the glide
      speed = moved > 6 && e.timeStamp - lastT < 80 ? Math.max(-5, Math.min(5, flick)) : 0;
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
      hover = e.pointerType === "mouse" && !!(e.target as Element).closest("[data-card]");
    };
    const leave = () => {
      hover = false;
      if (moved <= 6) dragging = false; // let go outside the row before it became a drag
    };
    // a card reached by keyboard comes to the middle
    const focusIn = (e: FocusEvent) => {
      focus = (e.target as Element).matches(":focus-visible");
      const i = cards.indexOf((e.target as Element).closest<HTMLElement>("[data-card]")!);
      if (focus && i >= 0) go(Math.round(at.pos + offset(i, at.pos, total)));
    };
    const focusOut = () => (focus = false);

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
      run(false);
      moving?.kill();
      io.disconnect();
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
            className="w-[var(--w)] [backface-visibility:hidden] [grid-area:1/1] will-change-transform"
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
