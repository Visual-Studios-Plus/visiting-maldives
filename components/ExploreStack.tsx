import CardExpand from "@/components/CardExpand";
import ColumnGallery, { type GalleryColumn } from "@/components/ColumnGallery";
import { P } from "@/lib/data";

/*
 * "Ways to see the Maldives" on the homepage: four ways as a column gallery, which rises over
 * the guides as a card and opens to full width.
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

export default function ExploreStack() {
  return (
    <CardExpand className="relative z-10">
      <section aria-labelledby="ways-title" className="border-b border-line bg-white">
        <h2 id="ways-title" data-no-split className="sr-only">
          Ways to see the Maldives
        </h2>
        {/* on phones the title sits above the rows */}
        <p aria-hidden className="container-vm py-8 text-[36px] leading-[1.05] font-semibold tracking-[-0.03em] sm:hidden">
          Ways to see
          <br />
          <span className="text-driftwood">the Maldives</span>
        </p>
        <ColumnGallery items={WAYS} title="Ways to see" accent="the Maldives" />
      </section>
    </CardExpand>
  );
}
