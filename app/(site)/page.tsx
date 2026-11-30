import SkyHero from "@/components/SkyHero";
import ExploreStack from "@/components/ExploreStack";
import CountersPinned from "@/components/CountersPinned";
import GuideCarousel from "@/components/GuideCarousel";
import { guideSummary } from "@/lib/data";
import { getGuides } from "@/server/content/store";

// Where a section holds still while the next rises over it: screens tall enough to show it whole.
// (Written out in full: Tailwind only makes the classes it can read as they are.)
const HOLD = "[@media(min-width:600px)_and_(min-height:700px)]:sticky [@media(min-width:600px)_and_(min-height:700px)]:top-[68px]";
// the clear space between the guides and the next section
const GAP = "sm:mt-[calc(28svh/var(--z))]";
// the scrolling that passes, with the held section whole on screen, before the next one starts up
const PAUSE = "[@media(min-width:600px)_and_(min-height:700px)]:mt-[calc(60svh/var(--z))]";

// Homepage: sky hero → most-read guides → ways to see the Maldives → key numbers → footer.
export default async function Home() {
  const guides = await getGuides();
  return (
    <>
      <SkyHero />

      <div>
        <GuideCarousel guides={guides.map(guideSummary)} />

        {/* well clear of the guides; scrolls straight on, then holds while the numbers rise over it */}
        <div className={`relative z-10 mt-10 ${HOLD} ${GAP}`}>
          <ExploreStack />
        </div>

        <div className={`relative z-20 ${PAUSE}`}>
          <CountersPinned />
        </div>
      </div>
    </>
  );
}
