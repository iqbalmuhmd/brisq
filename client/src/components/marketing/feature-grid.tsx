import {
  CalendarClock,
  Flame,
  PenLine,
  RotateCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Pill } from "./pill";
import { container, sectionTitle, sectionTop } from "./styles";

const features = [
  {
    icon: Send,
    title: "One post, every channel",
    text: "Write it once and send it to LinkedIn, Facebook and Instagram together.",
  },
  {
    icon: PenLine,
    title: "Text that fits each channel",
    text: "Use one version everywhere, or tailor any channel. The rest stay in sync.",
  },
  {
    icon: CalendarClock,
    title: "Scheduled posts",
    text: "Queue posts for later, then edit or cancel them any time before they go out.",
  },
  {
    icon: ShieldCheck,
    title: "Checks before you publish",
    text: "Brisq flags a caption that's too long or an Instagram post with no photo before anything goes out.",
  },
  {
    icon: RotateCw,
    title: "Status and one-click retry",
    text: "See what's published, sending or failed on every channel, and retry just the one that failed.",
  },
  {
    icon: Flame,
    title: "Posting streaks",
    text: "Keep track of how many days in a row you've posted, and beat your best run.",
  },
];

export function FeatureGrid() {
  return (
    <section className={cn(container, sectionTop)}>
      <div className="mx-auto max-w-[680px] text-center">
        <Pill>Everything else</Pill>
        <h2 className={sectionTitle}>The details, handled.</h2>
        <p className="mx-auto mt-[18px] max-w-[520px] text-[17px] leading-[1.55] text-muted-foreground">
          The small things that add up when you post every day.
        </p>
      </div>

      <div className="mt-[52px] grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4">
        {features.map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="rounded-[22px] border bg-card p-7 transition-colors hover:border-faint"
          >
            <span
              aria-hidden="true"
              className="grid size-[46px] place-items-center rounded-[14px] bg-brand-soft"
            >
              <Icon strokeWidth={1.9} className="size-[21px] text-brand" />
            </span>
            <h3 className="mt-[22px] text-lg font-semibold tracking-[-0.015em] text-foreground">
              {title}
            </h3>
            <p className="mt-2 text-[15px] leading-[1.55] text-pretty text-muted-foreground">
              {text}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
