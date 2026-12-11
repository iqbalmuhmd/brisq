import { cn } from "@/lib/utils";
import { Pill } from "./pill";
import { container, sectionTitle } from "./styles";

const steps = [
  {
    number: "01",
    title: "Connect your channels",
    text: "Link LinkedIn, Facebook and Instagram once. Disconnect any of them whenever you like.",
  },
  {
    number: "02",
    title: "Write your post",
    text: "One text for every channel, with your own version for any channel that needs it.",
  },
  {
    number: "03",
    title: "Publish or schedule",
    text: "Send it now, or pick a time. Every channel goes out together.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how"
      className="mt-[88px] scroll-mt-[84px] bg-foreground md:mt-[136px]"
    >
      <div className={cn(container, "py-16 md:py-[104px]")}>
        <div className="mb-9 flex flex-col gap-[18px] md:mb-14 md:flex-row md:items-end md:justify-between md:gap-10">
          <div>
            <Pill variant="solid">How it works</Pill>
            <h2 className={cn(sectionTitle, "text-background")}>
              Three steps.
              <br />
              Then you&apos;re everywhere.
            </h2>
          </div>
          <p className="max-w-[380px] text-[16.5px] leading-[1.55] text-pretty text-faint">
            No more opening three tabs and pasting the same post into each one.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.number}
              className="rounded-[22px] border border-background/15 p-7"
            >
              <div className="text-[46px] leading-none font-semibold tracking-[-0.05em] text-brand">
                {step.number}
              </div>
              <h3 className="mt-9 text-xl font-semibold tracking-[-0.02em] text-background">
                {step.title}
              </h3>
              <p className="mt-2.5 text-[15px] leading-[1.55] text-pretty text-faint">
                {step.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
