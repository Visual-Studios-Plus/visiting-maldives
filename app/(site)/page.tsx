import SkyHero from "@/components/SkyHero";
import ExploreStack from "@/components/ExploreStack";
import CountersPinned from "@/components/CountersPinned";
import GuideCarousel from "@/components/GuideCarousel";
import { guideSummary } from "@/lib/data";
import { getGuides } from "@/server/content/store";

// Where sections hold still while the next rises over them: screens tall enough to show them whole.
// (Written out in full: Tailwind only makes the classes it can read as they are.)
const HOLD = "[@media(min-width:600px)_and_(min-height:700px)]:sticky [@media(min-width:600px)_and_(min-height:700px)]:top-[68px]";
// the scrolling that passes, with the held section whole on screen, before the next one starts up
const PAUSE = "[@media(min-width:600px)_and_(min-height:700px)]:mt-[calc(60svh/var(--z))]";

// Homepage: sky hero → most-read guides → ways to see the Maldives → key numbers → footer.
export default async function Home() {
  const guides = await getGuides();
  return (
    <>
      <SkyHero />

      <div>
        <div className={`isolate ${HOLD}`}>
          <GuideCarousel guides={guides.map(guideSummary)} />
        </div>

        <div className={`relative z-10 ${HOLD} ${PAUSE}`}>
          <ExploreStack />
        </div>

        <div className={`relative z-20 ${PAUSE}`}>
          <CountersPinned />
        </div>
      </div>
    </>
  );
}
