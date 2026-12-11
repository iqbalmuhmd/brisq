import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MarketingPlatform } from "./platform-circle";

type Chip = MarketingPlatform[] | "highlight";

type Day = {
  label: string;
  chips: Chip[];
  highlighted?: boolean;
};

const days: Day[] = [
  { label: "Mon", chips: [["linkedin", "facebook"]] },
  { label: "Tue", chips: [] },
  { label: "Wed", chips: ["highlight", ["instagram"]], highlighted: true },
  { label: "Thu", chips: [] },
  { label: "Fri", chips: [["linkedin"]] },
  { label: "Sat", chips: [["facebook", "instagram"]] },
  { label: "Sun", chips: [] },
];

const dotColors: Record<MarketingPlatform, string> = {
  linkedin: "bg-linkedin",
  facebook: "bg-facebook",
  instagram: "bg-instagram",
};

function PostChip({ chip }: { chip: Chip }) {
  const highlight = chip === "highlight";
  const dots = highlight
    ? ["bg-white", "bg-white", "bg-white"]
    : chip.map((p) => dotColors[p]);

  return (
    <div
      className={cn(
        "flex min-h-6 w-full flex-wrap items-center justify-center gap-[3px] rounded-lg border bg-card px-0.5 py-1 md:min-h-[30px] md:rounded-[10px]",
        highlight && "border-brand bg-brand",
      )}
    >
      {dots.map((color, index) => (
        <span key={index} className={cn("size-[7px] rounded-full", color)} />
      ))}
    </div>
  );
}

export function ScheduleVisual() {
  return (
    <div
      aria-hidden="true"
      className="rounded-[32px] border bg-card px-[18px] py-6 md:px-9 md:py-10"
    >
      <div className="grid grid-cols-7 gap-1.5 md:gap-2.5">
        {days.map((day) => (
          <div key={day.label} className="flex flex-col items-center gap-2.5">
            <span
              className={cn(
                "text-xs font-semibold text-muted-foreground",
                day.highlighted && "text-brand",
              )}
            >
              {day.label}
            </span>
            <div
              className={cn(
                "flex h-[132px] w-full flex-col items-center gap-1.5 rounded-xl border bg-background px-[3px] py-2 md:h-[188px] md:rounded-2xl md:px-1.5 md:py-2.5",
                day.highlighted && "border-[1.5px] border-brand",
              )}
            >
              {day.chips.map((chip, index) => (
                <PostChip key={index} chip={chip} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-[22px] flex justify-center">
        <span className="inline-flex h-[38px] items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background tabular-nums">
          <Clock className="size-[15px]" />
          Wednesday · 9:00 AM
        </span>
      </div>
    </div>
  );
}
