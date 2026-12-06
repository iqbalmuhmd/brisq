import { useState } from "react";
import { ChevronDown, TextAlignStart } from "lucide-react";

import { PlatformTile, platformNames } from "@/components/platform-tile";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { PostRowDetails } from "@/features/posts/components/post-row-details";
import {
  formatAbsoluteTime,
  formatRelativeTime,
} from "@/features/posts/utils/format-time";
import { getStatusDisplay } from "@/features/posts/utils/post-status";
import { toneClasses } from "@/features/posts/utils/status-tone";
import { cn } from "@/lib/utils";
import type { Post, PostPlatformStatus } from "@/types/api";

type ChannelStatusProps = {
  platformStatus: PostPlatformStatus;
  createdAt: string;
};

function ChannelStatus({ platformStatus, createdAt }: ChannelStatusProps) {
  const display = getStatusDisplay(platformStatus.status, createdAt);
  const tone = toneClasses[display.tone];

  return (
    <div className="flex min-w-0 items-center gap-2">
      <PlatformTile
        platform={platformStatus.platform}
        className="size-[18px] rounded-[4px] text-[9px]"
      />
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", tone.dot)}
      />
      <span className={cn("text-[12.5px] font-medium", tone.text)}>
        <span className="sr-only">
          {platformNames[platformStatus.platform]}:{" "}
        </span>
        {display.label}
      </span>
    </div>
  );
}

export function PostRow({ post }: { post: Post }) {
  const [open, setOpen] = useState(false);
  const relativeTime = formatRelativeTime(post.createdAt);
  const absoluteTime = formatAbsoluteTime(post.createdAt);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    setOpen((current) => !current);
  }

  const statuses = post.platformStatuses.map((platformStatus) => (
    <ChannelStatus
      key={platformStatus.id}
      platformStatus={platformStatus}
      createdAt={post.createdAt}
    />
  ));

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="border-b">
      <CollapsibleTrigger asChild>
        <div
          role="button"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="group/row grid cursor-pointer grid-cols-[56px_minmax(0,1fr)_28px] items-start gap-3.5 py-4 outline-offset-2 min-[1100px]:grid-cols-[72px_minmax(0,1fr)_168px_104px_32px] min-[1100px]:gap-6 min-[1100px]:py-5"
        >
          {post.imageUrl ? (
            <div className="size-14 min-[1100px]:size-[72px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- presigned S3 URLs, not optimizable by next/image */}
              <img
                src={post.imageUrl}
                alt="Post image"
                className="size-full rounded-md border object-cover"
              />
            </div>
          ) : (
            <div className="flex size-14 items-center justify-center rounded-md border min-[1100px]:size-[72px]">
              <TextAlignStart
                aria-hidden="true"
                size={18}
                strokeWidth={1.7}
                className="text-faint"
              />
            </div>
          )}

          <div className="min-w-0">
            {post.content ? (
              <p className="line-clamp-2 text-sm leading-normal text-pretty text-foreground">
                {post.content}
              </p>
            ) : (
              <p className="text-sm leading-normal text-faint">No text</p>
            )}

            {post.imageUrl && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1">
                <span className="font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
                  1 photo
                </span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 min-[1100px]:hidden">
              {statuses}
            </div>
            <p className="mt-2.5 font-mono text-[11.5px] text-muted-foreground tabular-nums min-[1100px]:hidden">
              {relativeTime} · {absoluteTime}
            </p>
          </div>

          <div className="hidden flex-col gap-2 pt-0.5 min-[1100px]:flex">
            {statuses}
          </div>

          <div className="hidden pt-px font-mono text-xs leading-normal tabular-nums min-[1100px]:block">
            <p className="text-foreground">{relativeTime}</p>
            <p className="text-muted-foreground">{absoluteTime}</p>
          </div>

          <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-md border text-foreground"
          >
            <ChevronDown
              size={14}
              strokeWidth={1.8}
              className="transition-transform duration-150 group-data-[state=open]/row:rotate-180"
            />
          </span>
        </div>
      </CollapsibleTrigger>

      <CollapsibleContent>
        <PostRowDetails post={post} />
      </CollapsibleContent>
    </Collapsible>
  );
}
