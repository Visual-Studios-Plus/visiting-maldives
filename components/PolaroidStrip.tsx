"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { P, photo } from "@/lib/data";

/*
 * A row of pictures as postage stamps (perforated cream paper), leaning every which way and cut off
 * along the bottom, as if tucked behind what follows. Meant for a white ground. They slide up one
 * after another when the row scrolls into view, and a stamp lifts when you point at it. Only
 * transforms move.
 */

/**
 * Where each stamp sits: left and width in % of the row, how far it sinks below the row's foot (in %
 * of the row's width, so every one is cut off), and its lean. `phone` is its place on small screens
 * (none: hidden there).
 */
const SHOTS: { src: string; alt: string; shape: string; l: number; w: number; sink: number; r: number; phone?: { l: number; w: number; sink: number } }[] = [
  { src: P.felidhoo, alt: "A village island from the water", shape: "aspect-square", l: 3.5, w: 17, sink: 3.5, r: 4, phone: { l: 0, w: 31, sink: 8 } },
  { src: P.dhoniHuvahenhoo, alt: "A dhoni moored off a local island", shape: "aspect-[4/3]", l: 16.5, w: 16, sink: 4.5, r: -17 },
  { src: P.hukuru, alt: "The old Friday mosque in Malé", shape: "aspect-square", l: 31.5, w: 16.5, sink: 2, r: 2, phone: { l: 25, w: 32, sink: 6 } },
  { src: P.sandbankSunset, alt: "A sandbank at sunset", shape: "aspect-[4/3]", l: 47, w: 18, sink: 3.5, r: -5 },
  { src: P.diver, alt: "A diver beside a school of fish", shape: "aspect-[9/16]", l: 63.5, w: 17.5, sink: 3, r: 0, phone: { l: 50, w: 30, sink: 4 } },
  { src: P.maleAerial, alt: "Malé from the air", shape: "aspect-[4/5]", l: 79.5, w: 18, sink: 3, r: 11, phone: { l: 76, w: 30, sink: 7 } },
];

const DOT = "[background-image:radial-gradient(circle,#fff_0_4px,transparent_4.6px)] [background-repeat:round]";
const EDGES = [
  `-top-[5px] inset-x-0 h-[10px] [background-size:14px_10px] ${DOT}`,
  `-bottom-[5px] inset-x-0 h-[10px] [background-size:14px_10px] ${DOT}`,
  `-left-[5px] inset-y-0 w-[10px] [background-size:10px_14px] ${DOT}`,
  `-right-[5px] inset-y-0 w-[10px] [background-size:10px_14px] ${DOT}`,
];

export default function PolaroidStrip() {
  const ref = useRef<HTMLDivElement>(null);
  // "still" until the script runs, so the snapshots show without it
  const [state, setState] = useState<"still" | "down" | "up">("still");

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setState(e.isIntersecting ? "up" : "down"), { threshold: 0.25 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  return (
    // on wide screens the row stops growing with the width, so it never takes over the screen's height
    <div ref={ref} className="mx-auto [container-type:inline-size] sm:max-w-[calc(100svh/var(--z)*1.6)]">
      <div className="relative h-[52cqw] overflow-hidden sm:h-[29cqw]">
        {SHOTS.map((s, i) => (
          <div
            key={s.alt}
            className={`absolute bottom-[var(--pb)] left-[var(--pl)] w-[var(--pw)] transition-[translate] duration-[900ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:translate-y-0! motion-reduce:transition-none sm:bottom-[var(--b)] sm:left-[var(--l)] sm:w-[var(--w)] ${s.phone ? "" : "max-sm:hidden"} ${state === "down" ? "translate-y-[70%]" : "translate-y-0"}`}
            style={
              {
                "--l": `${s.l}%`,
                "--w": `${s.w}%`,
                "--b": `${-s.sink}cqw`,
                "--pl": `${s.phone?.l ?? 0}%`,
                "--pw": `${s.phone?.w ?? 0}%`,
                "--pb": `${-(s.phone?.sink ?? 0)}cqw`,
                transitionDelay: state === "up" ? `${i * 130}ms` : "0ms",
              } as CSSProperties
            }
          >
            <div style={{ rotate: `${s.r}deg` }} className="relative bg-[#efe6d2] p-[7%] transition-[translate] duration-300 hover:-translate-y-3 motion-reduce:hover:translate-y-0">
              <div className={`relative overflow-hidden bg-ink ${s.shape}`}>
                <Image src={photo(s.src, 700)} alt={s.alt} fill sizes="(min-width:600px) 18vw, 36vw" className="object-cover" />
              </div>
              {/* perforations: bites in the page's white along all four edges, spaced to fit each side */}
              {EDGES.map((edge) => (
                <span key={edge} aria-hidden className={`pointer-events-none absolute ${edge}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
