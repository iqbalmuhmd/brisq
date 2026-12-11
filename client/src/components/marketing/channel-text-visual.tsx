import { cn } from "@/lib/utils";
import { PlatformCircle, type MarketingPlatform } from "./platform-circle";

const card =
  "rounded-[20px] bg-card p-[18px] shadow-[0_18px_40px_-22px_rgba(10,10,10,0.35)]";

function CardHeader({
  platform,
  nameWidth,
  className,
}: {
  platform: MarketingPlatform;
  nameWidth: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-3.5 flex items-center gap-2.5", className)}>
      <PlatformCircle
        platform={platform}
        className={cn(
          "size-[30px] text-[11px]",
          platform === "facebook" && "text-[12px]",
        )}
      />
      <span className={cn("h-2 rounded-full bg-foreground/75", nameWidth)} />
    </div>
  );
}

function TextLines({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-[7px]">
      {widths.map((width, index) => (
        <span
          key={index}
          className={cn("h-[7px] rounded-full bg-border", width)}
        />
      ))}
    </div>
  );
}

const tags = ["#brisq", "#buildinpublic"];

export function ChannelTextVisual() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col rounded-[32px] bg-brand-soft px-[18px] py-6 md:px-9 md:py-10"
    >
      <div className={cn(card, "w-[82%] -rotate-2 self-start")}>
        <CardHeader platform="linkedin" nameWidth="w-[34%]" />
        <TextLines
          widths={["w-full", "w-[96%]", "w-[92%]", "w-[98%]", "w-[64%]"]}
        />
      </div>

      <div className={cn(card, "-mt-2.5 w-[70%] rotate-2 self-end")}>
        <CardHeader platform="facebook" nameWidth="w-[38%]" />
        <TextLines widths={["w-full", "w-[58%]"]} />
      </div>

      <div className={cn(card, "-mt-1.5 w-[72%] -rotate-1 self-center")}>
        <CardHeader platform="instagram" nameWidth="w-[30%]" className="mb-3" />
        <div className="h-[84px] rounded-xl bg-[#e9e4da]" />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex h-6 items-center rounded-full bg-brand-soft px-2.5 text-[11.5px] font-semibold text-brand-hover"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
