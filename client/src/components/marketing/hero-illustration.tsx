import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { marketingPlatforms, PlatformCircle } from "./platform-circle";
import { container } from "./styles";

const dotGrid =
  "bg-card bg-[radial-gradient(var(--border)_1.2px,transparent_1.2px)]";

const connectors = [
  "M352 190 C 470 190, 450 80, 560 80",
  "M352 190 C 450 190, 470 190, 560 190",
  "M352 190 C 470 190, 450 300, 560 300",
];

const wideTileTops = ["top-[46px]", "top-[156px]", "top-[266px]"];

function SuccessCheck({
  className,
  iconClassName,
}: {
  className: string;
  iconClassName: string;
}) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-success",
        className,
      )}
    >
      <Check strokeWidth={3} className={cn("text-background", iconClassName)} />
    </span>
  );
}

function WideIllustration() {
  return (
    <div
      className={cn(
        dotGrid,
        "relative mx-auto hidden h-[380px] max-w-[980px] overflow-hidden rounded-[32px] border bg-[size:22px_22px] min-[820px]:block",
      )}
    >
      <svg
        className="absolute inset-0"
        width="100%"
        height={380}
        viewBox="0 0 900 380"
        preserveAspectRatio="none"
      >
        {connectors.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke="var(--brand)"
            strokeWidth={2}
            strokeDasharray="6 6"
            vectorEffect="non-scaling-stroke"
            className="animate-dash-flow"
          />
        ))}
      </svg>

      <div className="absolute top-[108px] left-[9%] flex h-[164px] w-[30%] flex-col rounded-[22px] bg-foreground p-5 shadow-[0_24px_48px_-20px_rgba(10,10,10,0.45)]">
        <div className="flex items-center gap-2.5">
          <span className="size-[30px] shrink-0 rounded-full bg-brand" />
          <span className="h-[9px] w-[42%] rounded-full bg-background/55" />
        </div>
        <div className="mt-[18px] flex flex-col gap-2">
          <span className="h-2 w-full rounded-full bg-background/30" />
          <span className="h-2 w-[88%] rounded-full bg-background/30" />
          <span className="h-2 w-[56%] rounded-full bg-background/30" />
        </div>
        <div className="mt-auto flex justify-end">
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-brand px-3 text-xs font-semibold text-white">
            Publish
            <ArrowRight strokeWidth={2.4} className="size-3" />
          </span>
        </div>
      </div>

      {marketingPlatforms.map((platform, index) => (
        <div
          key={platform.id}
          className={cn(
            "absolute left-[62%] flex h-[68px] w-[29%] items-center gap-3 rounded-[18px] border bg-card px-4 shadow-[0_14px_32px_-18px_rgba(10,10,10,0.3)]",
            wideTileTops[index],
          )}
        >
          <PlatformCircle
            platform={platform.id}
            className={cn(
              "size-[38px] text-[13px]",
              platform.id === "facebook" && "text-[15px]",
            )}
          />
          <span className="min-w-0 flex-1 text-[15px] font-semibold text-foreground">
            {platform.name}
          </span>
          <SuccessCheck className="size-[26px]" iconClassName="size-[13px]" />
        </div>
      ))}
    </div>
  );
}

function NarrowIllustration() {
  return (
    <div
      className={cn(
        dotGrid,
        "flex flex-col items-center rounded-[26px] border bg-[size:20px_20px] p-[22px] min-[820px]:hidden",
      )}
    >
      <div className="w-full max-w-[340px] rounded-[20px] bg-foreground p-[18px]">
        <div className="flex items-center gap-2.5">
          <span className="size-7 shrink-0 rounded-full bg-brand" />
          <span className="h-2 w-[42%] rounded-full bg-background/55" />
        </div>
        <div className="mt-4 flex flex-col gap-[7px]">
          <span className="h-[7px] w-full rounded-full bg-background/30" />
          <span className="h-[7px] w-[70%] rounded-full bg-background/30" />
        </div>
      </div>

      <span className="h-[30px] border-l-2 border-dashed border-brand" />

      <div className="flex w-full max-w-[340px] flex-col gap-2.5">
        {marketingPlatforms.map((platform) => (
          <div
            key={platform.id}
            className="flex h-[58px] items-center gap-3 rounded-2xl border bg-card px-3.5"
          >
            <PlatformCircle
              platform={platform.id}
              className={cn(
                "size-[34px] text-[12px]",
                platform.id === "facebook" && "text-[14px]",
              )}
            />
            <span className="min-w-0 flex-1 text-[14.5px] font-semibold text-foreground">
              {platform.name}
            </span>
            <SuccessCheck className="size-6" iconClassName="size-3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function HeroIllustration() {
  return (
    <div aria-hidden="true" className={cn(container, "pt-12 md:pt-[72px]")}>
      <WideIllustration />
      <NarrowIllustration />
    </div>
  );
}
