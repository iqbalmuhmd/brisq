import type { Metadata } from "next";
import { ChannelTextVisual } from "@/components/marketing/channel-text-visual";
import { ClosingCta } from "@/components/marketing/closing-cta";
import { Faq } from "@/components/marketing/faq";
import { FeatureGrid } from "@/components/marketing/feature-grid";
import { Hero } from "@/components/marketing/hero";
import { HeroIllustration } from "@/components/marketing/hero-illustration";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { ScheduleVisual } from "@/components/marketing/schedule-visual";
import { Spotlight } from "@/components/marketing/spotlight";

export const metadata: Metadata = {
  title: "Brisq — Publish once. Everywhere at once.",
  description:
    "Write once and publish to LinkedIn, Facebook and Instagram at the same minute.",
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <HeroIllustration />
      <HowItWorks />
      <Spotlight
        id="features"
        pill="Per-channel text"
        title="Say it differently where it matters."
        body="Keep one version for everyone, or give LinkedIn the long story and Instagram the hashtags. Channels you don't touch stay in sync with your main text."
        checks={[
          "Edit once, update everywhere",
          "Your own text for any channel",
          "Back to the main text in one click",
        ]}
        visual={<ChannelTextVisual />}
      />
      <Spotlight
        reversed
        pill="Scheduling"
        title="Plan the week. Post on the minute."
        body="Pick a date and time in your own timezone and Brisq takes it from there. Every channel goes out together, exactly when you said."
        checks={[
          "Any date, in 15-minute steps",
          "Edit or cancel until it goes out",
          "Your upcoming posts, always in view",
        ]}
        visual={<ScheduleVisual />}
      />
      <FeatureGrid />
      <Faq />
      <ClosingCta />
    </>
  );
}
