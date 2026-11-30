"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLogout } from "@/features/auth/api/logout";

export function SignOutButton() {
  const logoutMutation = useLogout();

  return (
    <Button
      type="button"
      variant="outline"
      disabled={logoutMutation.isPending}
      onClick={() => logoutMutation.mutate()}
      className="h-9 gap-2 bg-card px-3.5 text-[13px] font-medium text-foreground hover:bg-accent dark:bg-card dark:hover:bg-accent"
    >
      <LogOut strokeWidth={1.8} className="size-[15px]" />
      {logoutMutation.isPending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
