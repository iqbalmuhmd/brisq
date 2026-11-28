import { cn } from "@/lib/utils";
import type { Platform } from "@/types/api";

const tiles: Record<Platform, { letters: string; className: string }> = {
  LINKEDIN: { letters: "in", className: "bg-linkedin" },
};

export const platformNames: Record<Platform, string> = {
  LINKEDIN: "LinkedIn",
};

type PlatformTileProps = {
  platform: Platform;
  className?: string;
};

export function PlatformTile({ platform, className }: PlatformTileProps) {
  const tile = tiles[platform];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center font-semibold text-white",
        tile.className,
        className,
      )}
    >
      {tile.letters}
    </span>
  );
}
