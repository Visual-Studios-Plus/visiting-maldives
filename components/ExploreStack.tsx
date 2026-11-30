import ColumnGallery, { type GalleryColumn } from "@/components/ColumnGallery";
import SectionHeading from "@/components/SectionHeading";
import { P } from "@/lib/data";

/*
 * "Ways to see the Maldives" on the homepage: four ways as a column gallery.
 */
const WAYS: GalleryColumn[] = [
  {
    title: "Marine life",
    hint: "Best Jun–Nov",
    note: "Mantas peak in August; reefs are good all year",
    text: "Mantas in Baa, whale sharks off South Ari and house reefs you can swim to.",
    image: P.diver,
    detail: P.coral,
    href: "/things-to-do?c=Marine%20life",
    cta: "Explore marine life",
  },
  {
    title: "Heritage",
    hint: "All year",
    note: "Mornings, before the heat; mosques close for Friday prayers",
    text: "Coral-stone mosques, Sultan Park and the fish market in Malé.",
    image: P.hukuru,
    detail: P.sultanPark,
    href: "/things-to-do?c=Heritage",
    cta: "Explore heritage",
  },
  {
    title: "Local islands",
    hint: "Best Dec–Apr",
    note: "Dry season: calm seas and reliable ferries",
    text: "Guesthouses, public ferries and village life beyond the resorts.",
    image: P.felidhoo,
    detail: P.dhoni,
    href: "/things-to-do?c=Islands",
    cta: "Explore local islands",
  },
  {
    title: "Adventure",
    hint: "Best Mar–Oct",
    note: "Southwest swell for surf; sandbanks best at low tide",
    text: "Surf breaks, seaplanes and sandbanks at low tide.",
    image: P.wave,
    detail: P.seaplane,
    href: "/things-to-do?c=Adventure",
    cta: "Explore adventure",
  },
];

const HEADING = {
  eyebrow: "Experiences",
  title: "Ways to see the Maldives",
  text: "Four ways in, each with the best time to go.",
};

export default function ExploreStack() {
  return (
    <section aria-labelledby="ways-title" className="bg-white">
      <h2 id="ways-title" data-no-split className="sr-only">
        {HEADING.title}
      </h2>
      {/* on phones the title sits above the rows */}
      <div aria-hidden className="py-8 sm:hidden">
        <SectionHeading {...HEADING} as="p" />
      </div>
      <ColumnGallery items={WAYS} heading={HEADING} />
    </section>
  );
}
