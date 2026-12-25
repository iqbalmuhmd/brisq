import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { DisconnectResult } from "@/types/api";

export function disconnectLinkedIn(): Promise<DisconnectResult> {
  return apiFetch<DisconnectResult>("/auth/oauth/linkedin/disconnect", {
    method: "POST",
  });
}

export function useDisconnectLinkedIn() {
  const router = useRouter();

  return useMutation({
    mutationFn: disconnectLinkedIn,
    onSuccess: ({ revoked }) => {
      router.refresh();

      if (revoked) {
        toast.success("LinkedIn disconnected.");
      } else {
        toast.warning(
          "Disconnected from Brisq, but LinkedIn didn't confirm it. To be sure, remove Brisq in your LinkedIn settings.",
        );
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
}
