import { cn } from "@/lib/utils";

type PillProps = {
  variant?: "soft" | "solid";
  children: React.ReactNode;
};

export function Pill({ variant = "soft", children }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full px-3 text-[12.5px] font-semibold",
        variant === "soft"
          ? "bg-brand-soft text-brand-hover"
          : "bg-brand text-white",
      )}
    >
      {children}
    </span>
  );
}
