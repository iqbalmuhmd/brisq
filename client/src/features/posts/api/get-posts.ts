import { queryOptions, useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { Post } from "@/types/api";

const FAST_POLL_MS = 3000;
const SLOW_POLL_MS = 15_000;
const FAST_WINDOW_MS = 60 * 1000;
const POLL_WINDOW_MS = 10 * 60 * 1000;

export function getPosts(): Promise<Post[]> {
  return apiFetch<Post[]>("/posts");
}

export function getPostsQueryOptions() {
  return queryOptions({
    queryKey: ["posts"],
    queryFn: getPosts,
  });
}

export function usePosts() {
  return useQuery({
    ...getPostsQueryOptions(),
    refetchInterval: (query) => {
      const posts = query.state.data;
      if (!posts) return false;

      const now = Date.now();
      const pendingAges = posts
        .filter((post) =>
          post.platformStatuses.some((s) => s.status === "PENDING"),
        )
        .map((post) => now - new Date(post.createdAt).getTime());

      if (pendingAges.length === 0) return false;

      const youngest = Math.min(...pendingAges);
      if (youngest < FAST_WINDOW_MS) return FAST_POLL_MS;
      if (youngest < POLL_WINDOW_MS) return SLOW_POLL_MS;
      return false;
    },
  });
}
