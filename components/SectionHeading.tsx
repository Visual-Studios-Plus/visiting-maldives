/*
 * The centred heading over a homepage section: a short red label, the title and one line under it.
 * The parts are direct children of [data-head], for sections that reveal them in turn; the two
 * smaller lines are also marked [data-land].
 */
export type Heading = { eyebrow: string; title: string; text: string };

export default function SectionHeading({
  eyebrow,
  title,
  text,
  as: Title = "h2",
  onPhoto = false,
}: Heading & {
  /** "p" where the page already has the heading elsewhere */
  as?: "h2" | "p";
  /** all white, for a copy lying on a photo */
  onPhoto?: boolean;
}) {
  return (
    <div data-head className="container-vm flex flex-col items-center text-center">
      <p data-land className={`text-[16px] font-semibold ${onPhoto ? "text-white" : "text-red"}`}>
        {eyebrow}
      </p>
      <Title className="mt-2 max-w-2xl text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-[44px]">{title}</Title>
      <p data-land className={`mt-2 text-[15px] ${onPhoto ? "text-white/85" : "text-driftwood"}`}>
        {text}
      </p>
    </div>
  );
}
