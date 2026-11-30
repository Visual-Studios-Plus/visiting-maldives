import Image from "next/image";
import { photo } from "@/lib/data";

/*
 * A picture as a postage stamp: cream paper with perforated edges.
 * The perforations are bites in the colour of whatever the stamp lies on: set --bite to it (white
 * unless said). --tooth is the size of one bite (10px unless said).
 */

const DOT =
  "[background-image:radial-gradient(circle,var(--bite,#fff)_0_calc(var(--tooth,10px)*0.4),transparent_calc(var(--tooth,10px)*0.46))] [background-repeat:round]";
const ACROSS = `inset-x-0 h-[var(--tooth,10px)] [background-size:calc(var(--tooth,10px)*1.4)_var(--tooth,10px)] ${DOT}`;
const DOWN = `inset-y-0 w-[var(--tooth,10px)] [background-size:var(--tooth,10px)_calc(var(--tooth,10px)*1.4)] ${DOT}`;
const EDGES = [
  `top-[calc(var(--tooth,10px)/-2)] ${ACROSS}`,
  `bottom-[calc(var(--tooth,10px)/-2)] ${ACROSS}`,
  `left-[calc(var(--tooth,10px)/-2)] ${DOWN}`,
  `right-[calc(var(--tooth,10px)/-2)] ${DOWN}`,
];

export default function Stamp({
  src,
  alt = "",
  shape = "aspect-square",
  sizes,
  width = 700,
  className = "",
}: {
  src: string;
  alt?: string;
  /** the picture's aspect class */
  shape?: string;
  sizes: string;
  /** pixels to ask the photo host for */
  width?: number;
  className?: string;
}) {
  return (
    <span className={`relative block bg-[#efe6d2] p-[7%] ${className}`}>
      <span className={`relative block overflow-hidden bg-ink ${shape}`}>
        <Image src={photo(src, width)} alt={alt} fill sizes={sizes} draggable={false} className="object-cover" />
      </span>
      {EDGES.map((edge) => (
        <span key={edge} aria-hidden className={`pointer-events-none absolute ${edge}`} />
      ))}
    </span>
  );
}
