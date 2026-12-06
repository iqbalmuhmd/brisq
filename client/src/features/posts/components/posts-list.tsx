"use client";

import Link from "next/link";
import { CircleAlert, History as HistoryIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { paths } from "@/config/paths";
import { usePosts } from "@/features/posts/api/get-posts";
import { PostRow } from "@/features/posts/components/post-row";
import { cn } from "@/lib/utils";

const skeletonRows = [
  { first: "w-[92%]", second: "w-[58%]" },
  { first: "w-[84%]", second: "w-[40%]" },
  { first: "w-[88%]", second: "w-[66%]" },
];

export function PostsList() {
  return (
    <div className="border-t-2 border-rule-strong">
      <div className="hidden grid-cols-[72px_minmax(0,1fr)_168px_104px_32px] gap-6 border-b py-3 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase min-[1100px]:grid">
        <span className="col-span-2">Post</span>
        <span>Channels</span>
        <span>When</span>
        <span />
      </div>

      <PostsListBody />
    </div>
  );
}

function PostsListBody() {
  const { data, isLoading, error, refetch } = usePosts();

  if (isLoading) {
    return (
      <div aria-busy="true" aria-label="Loading history">
        {skeletonRows.map((row) => (
          <div
            key={row.first}
            className="grid grid-cols-[56px_minmax(0,1fr)_28px] items-start gap-3.5 border-b py-4 min-[1100px]:grid-cols-[72px_minmax(0,1fr)_168px_104px_32px] min-[1100px]:gap-6 min-[1100px]:py-5"
          >
            <Skeleton className="size-14 min-[1100px]:size-[72px]" />
            <div className="flex min-w-0 flex-col gap-[9px] pt-[3px]">
              <Skeleton className={cn("h-3 rounded-[4px]", row.first)} />
              <Skeleton className={cn("h-3 rounded-[4px]", row.second)} />
              <Skeleton className="mt-[5px] h-2.5 w-24 rounded-[4px]" />
            </div>
            <div className="hidden flex-col gap-[9px] pt-[3px] min-[1100px]:flex">
              <Skeleton className="h-3 w-28 rounded-[4px]" />
              <Skeleton className="h-3 w-24 rounded-[4px]" />
            </div>
            <div className="hidden pt-[3px] min-[1100px]:block">
              <Skeleton className="h-3 w-16 rounded-[4px]" />
            </div>
            <div />
          </div>
        ))}
      </div>
    );
  }

  // A failed background poll keeps the last data, so only show the error
  // when there is nothing to show.
  if (error && !data) {
    return (
      <ListMessage
        icon={CircleAlert}
        title="Couldn't load your posts."
        description="Check your connection and try again."
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="h-8 bg-card px-3 text-[13px] dark:bg-card"
        >
          Try again
        </Button>
      </ListMessage>
    );
  }

  if (!data || data.length === 0) {
    return (
      <ListMessage
        icon={HistoryIcon}
        title="Nothing published yet."
        description="Posts you publish will show up here, with their status on every channel."
      >
        <Link
          href={paths.app.compose.getHref()}
          className="text-sm font-medium text-brand hover:text-brand-hover"
        >
          Write a post →
        </Link>
      </ListMessage>
    );
  }

  return (
    <>
      {data.map((post) => (
        <PostRow key={post.id} post={post} />
      ))}
    </>
  );
}

type ListMessageProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
};

function ListMessage({
  icon: Icon,
  title,
  description,
  children,
}: ListMessageProps) {
  return (
    <div className="flex items-start gap-5 border-b py-12">
      <Icon
        aria-hidden="true"
        size={22}
        strokeWidth={1.6}
        className="mt-[3px] shrink-0 text-faint"
      />
      <div>
        <p className="mb-1 text-lg font-medium tracking-[-0.015em] text-foreground">
          {title}
        </p>
        <p className="mb-3.5 text-sm text-muted-foreground">{description}</p>
        {children}
      </div>
    </div>
  );
}
