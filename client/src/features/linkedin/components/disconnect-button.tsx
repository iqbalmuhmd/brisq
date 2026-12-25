"use client";

import { Button } from "@/components/ui/button";
import { useDisconnectLinkedIn } from "@/features/linkedin/api/disconnect";
import { cn } from "@/lib/utils";

export function DisconnectButton({ className }: { className?: string }) {
  const { mutate, isPending, isSuccess } = useDisconnectLinkedIn();

  // Stays busy after success until the refreshed card replaces this button.
  const isBusy = isPending || isSuccess;

  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => mutate()}
      disabled={isBusy}
      className={cn("bg-card text-foreground dark:bg-card", className)}
    >
      {isBusy ? "Disconnecting…" : "Disconnect"}
    </Button>
  );
}
