import Link from "next/link";
import type { CSSProperties } from "react";
import type { GuideSummary } from "@/lib/data";
import Stamp from "./Stamp";

/*
 * A guide as the cover of a travel journal: a plain coloured hardback with the title lettered at the
 * top, a postmark beside it and postage stamps stuck across the middle (the guide's own picture the
 * largest), the pages showing along the fore-edge and a ribbon marker hanging below.
 * Pointing at it (or focusing it) lifts the cover a little open.
 * Every size follows the cover's own width. No shadows, and only the cover's transform moves.
 */

/** Cover cloths, taken in turn; all dark enough for cream lettering. */
const CLOTHS = [
  { cover: "#5f6d34", ribbon: "#c4553a" },
  { cover: "#22415c", ribbon: "#d29a2e" },
  { cover: "#a2432c", ribbon: "#2f6b62" },
  { cover: "#1e655f", ribbon: "#d9663f" },
  { cover: "#855f14", ribbon: "#22415c" },
  { cover: "#5b3652", ribbon: "#7e8c46" },
];

/** Where each stamp sits, in % of the cover's width: the first is the guide's own. */
const PLACES = [
  "top-[56cqw] left-[30cqw] z-10 w-[44cqw] -rotate-3",
  "top-[46cqw] left-[12cqw] w-[28cqw] -rotate-12",
  "top-[41cqw] left-[61cqw] w-[28cqw] rotate-9",
  "top-[84cqw] left-[11cqw] w-[28cqw] rotate-7",
  "top-[77cqw] left-[63cqw] w-[28cqw] -rotate-8",
];
const SHAPES = ["aspect-[4/5]", "aspect-square", "aspect-[4/3]", "aspect-[4/3]", "aspect-square"];

/** A round cancellation mark with its wavy lines. */
function Postmark({ top, foot, className }: { top: string; foot: string; className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 140 100" fill="none" stroke="currentColor" className={`pointer-events-none absolute text-[#f3ecdc]/75 ${className}`}>
      <circle cx="90" cy="50" r="46" strokeWidth="2" />
      <circle cx="90" cy="50" r="36" strokeWidth="1" />
      {[34, 46, 58, 70].map((y) => (
        <path key={y} d={`M0 ${y}q9 -7 18 0t18 0t18 0t18 0`} strokeWidth="2" />
      ))}
      <g fill="currentColor" stroke="none" textAnchor="middle" fontWeight="600" letterSpacing="1">
        <text x="90" y="46" fontSize="11">
          {top.toUpperCase()}
        </text>
        <text x="90" y="64" fontSize="10">
          {foot.toUpperCase()}
        </text>
      </g>
    </svg>
  );
}

export default function JournalCover({
  guide,
  stamps,
  volume,
  copy = false,
}: {
  guide: GuideSummary;
  /** more pictures to stick around the guide's own, up to four */
  stamps: string[];
  volume: number;
  /** a repeat in a looping carousel: skipped by the keyboard */
  copy?: boolean;
}) {
  const cloth = CLOTHS[(volume - 1) % CLOTHS.length];
  const pictures = [guide.image, ...stamps].slice(0, PLACES.length);
  return (
    <Link href={`/guides/${guide.slug}`} tabIndex={copy ? -1 : undefined} className="@container group relative block aspect-[3/4]">
      {/* ribbon marker, from between the pages */}
      <span aria-hidden style={{ background: cloth.ribbon }} className="absolute bottom-0 left-[20%] h-[16cqw] w-[4.5cqw] [clip-path:polygon(0_0,100%_0,100%_100%,50%_86%,0_100%)]" />

      {/* the pages: a sliver shows past the cover, and more of the first one when it lifts */}
      <span
        aria-hidden
        className="absolute top-[1.2cqw] right-0 bottom-[8.2cqw] left-[4%] rounded-r-[4cqw] border border-[#d8ccb0] bg-[#f3ecdc] [background-image:repeating-linear-gradient(to_right,transparent_0_2px,rgba(20,18,26,0.14)_2px_3px)] [background-position:right] [background-repeat:no-repeat] [background-size:4cqw_100%]"
      />

      <span
        style={{ backgroundColor: cloth.cover, "--bite": cloth.cover, "--tooth": "2.4cqw" } as CSSProperties}
        className="absolute top-0 right-[2.8%] bottom-[7cqw] left-0 block origin-left overflow-hidden rounded-l-[1.6cqw] rounded-r-[5cqw] text-[#f3ecdc] transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:[transform:perspective(250cqw)_rotateY(-16deg)] group-focus-visible:[transform:perspective(250cqw)_rotateY(-16deg)] motion-reduce:transform-none! motion-reduce:transition-none"
      >
        {/* the hinge down the spine */}
        <span aria-hidden className="absolute inset-y-0 left-0 w-[10cqw] bg-[linear-gradient(to_right,rgba(0,0,0,0.18),rgba(0,0,0,0.06)_55%,rgba(0,0,0,0.28)_68%,rgba(255,255,255,0.16)_78%,transparent)]" />

        <span className="absolute top-[8cqw] left-[13cqw] block w-[55cqw] font-serif">
          <span className="block text-[clamp(8px,3.7cqw,12px)] leading-4 tracking-[0.18em] uppercase">Travel journal</span>
          <h3 className="mt-[2cqw] line-clamp-3 text-[clamp(15px,8.2cqw,28px)] leading-[1.08] font-semibold text-balance">{guide.short}</h3>
        </span>
        <Postmark top={`No. ${String(volume).padStart(2, "0")}`} foot={`${guide.read} min`} className="top-[5cqw] right-[5cqw] z-20 w-[29cqw]" />

        <span aria-hidden>
          {pictures.map((src, i) => (
            <span key={`${src}-${i}`} className={`absolute block ${PLACES[i]}`}>
              <Stamp src={src} shape={SHAPES[i]} width={i ? 300 : 500} sizes={i ? "(min-width:600px) 100px, 20vw" : "(min-width:600px) 160px, 31vw"} />
            </span>
          ))}
        </span>

        <span className="absolute right-[7cqw] bottom-[5cqw] left-[13cqw] flex items-end justify-between gap-2">
          <span className="min-w-0 font-mono text-[clamp(8px,3.4cqw,11px)] leading-4 uppercase">
            <span className="block truncate">{guide.category}</span>
            <span className="block truncate text-[#f3ecdc]/75">{guide.atoll}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-control bg-[#f3ecdc] px-[3.6cqw] py-[2.2cqw] text-[clamp(11px,4cqw,13px)] leading-4 font-semibold text-ink transition-colors duration-200 group-hover:bg-white">
            Read
            <span aria-hidden data-arrow className="inline-block">
              →
            </span>
          </span>
        </span>
      </span>
    </Link>
  );
}
