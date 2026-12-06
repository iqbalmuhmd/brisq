import type { StatusDisplay } from "@/features/posts/utils/post-status";

export const toneClasses: Record<
  StatusDisplay["tone"],
  { text: string; dot: string }
> = {
  success: { text: "text-success", dot: "bg-success" },
  destructive: { text: "text-destructive", dot: "bg-destructive" },
  warning: { text: "text-warning", dot: "bg-warning" },
  muted: { text: "text-muted-foreground", dot: "bg-faint" },
};
