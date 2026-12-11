import { cn } from "@/lib/utils";

export type MarketingPlatform = "linkedin" | "facebook" | "instagram";

export const marketingPlatforms: { id: MarketingPlatform; name: string }[] = [
  { id: "linkedin", name: "LinkedIn" },
  { id: "facebook", name: "Facebook" },
  { id: "instagram", name: "Instagram" },
];

const circles: Record<MarketingPlatform, { letters: string; color: string }> = {
  linkedin: { letters: "in", color: "bg-linkedin" },
  facebook: { letters: "f", color: "bg-facebook" },
  instagram: { letters: "ig", color: "bg-instagram" },
};

type PlatformCircleProps = {
  platform: MarketingPlatform;
  className?: string;
};

export function PlatformCircle({ platform, className }: PlatformCircleProps) {
  const circle = circles[platform];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold text-white",
        circle.color,
        className,
      )}
    >
      {circle.letters}
    </span>
  );
}
