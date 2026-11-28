import type { PostStatus } from "@/types/api";

export const PENDING_TIMEOUT_MS = 10 * 60 * 1000;

export type StatusDisplay = {
  label: string;
  tone: "success" | "destructive" | "warning" | "muted";
  detail?: string;
};

export function getStatusDisplay(
  status: PostStatus,
  createdAt: string,
  now: Date = new Date(),
): StatusDisplay {
  if (status === "SUCCEEDED") return { label: "Published", tone: "success" };
  if (status === "FAILED") return { label: "Failed", tone: "destructive" };

  const age = now.getTime() - new Date(createdAt).getTime();
  if (age > PENDING_TIMEOUT_MS) {
    return {
      label: "Taking longer than usual",
      tone: "muted",
      detail: "Still not confirmed. Check back in a few minutes.",
    };
  }
  return {
    label: "Pending",
    tone: "warning",
    detail: "Publishing… this usually takes a few seconds.",
  };
}
