import Image from "next/image";
import Link from "next/link";
import { photo, type GuideSummary } from "@/lib/data";

/*
 * A guide as a tile in the curved carousel: the photo fills it, with just the title over a fade
 * along the bottom. Text and corners are sized in the carousel's unit (--u), so they keep their
 * proportion to the tile.
 */
export default function GuideSlide({ guide, copy = false }: { guide: GuideSummary; copy?: boolean }) {
  return (
    <Link
      href={`/guides/${guide.slug}`}
      draggable={false}
      tabIndex={copy ? -1 : undefined}
      className="relative block size-full overflow-hidden rounded-[calc(var(--u)*1.1)] bg-ink text-white"
    >
      <Image
        src={photo(guide.image, 900)}
        alt={guide.title}
        fill
        loading="eager"
        decoding="async"
        sizes="(min-width:600px) 25vw, 60vw"
        draggable={false}
        className="object-cover"
      />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/85 to-transparent" />
      <h3 className="absolute inset-x-0 bottom-0 p-[calc(var(--u)*0.8)] text-[max(10px,calc(var(--u)*0.95))] leading-tight font-semibold">{guide.short}</h3>
    </Link>
  );
}
