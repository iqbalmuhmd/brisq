"use client";

import { useEffect } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex items-start gap-5 py-12">
      <CircleAlert
        aria-hidden="true"
        size={22}
        strokeWidth={1.6}
        className="mt-[3px] shrink-0 text-faint"
      />
      <div>
        <h1 className="mb-1 text-lg font-medium tracking-[-0.015em] text-foreground">
          Something went wrong
        </h1>
        <p className="mb-3.5 text-sm text-muted-foreground">
          This page hit an unexpected error. Try again, and if it keeps
          happening, come back in a few minutes.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => unstable_retry()}
          className="h-8 bg-card px-3 text-[13px] dark:bg-card"
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
