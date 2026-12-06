import { PlatformTile, platformNames } from "@/components/platform-tile";
import { getStatusDisplay } from "@/features/posts/utils/post-status";
import { toneClasses } from "@/features/posts/utils/status-tone";
import { cn } from "@/lib/utils";
import type { Post } from "@/types/api";

export function PostRowDetails({ post }: { post: Post }) {
  return (
    <div className="pb-5 md:pb-6 md:max-[1099px]:pl-[70px] min-[1100px]:pl-24">
      {post.imageUrl && (
        <div className="mb-4 flex flex-wrap gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- presigned S3 URLs, not optimizable by next/image */}
          <img
            src={post.imageUrl}
            alt="Post image"
            className="size-[72px] rounded-md border object-cover md:size-[88px]"
          />
        </div>
      )}

      {post.platformStatuses.map((platformStatus) => {
        const display = getStatusDisplay(platformStatus.status, post.createdAt);
        const tone = toneClasses[display.tone];

        return (
          <div
            key={platformStatus.id}
            className="grid grid-cols-1 gap-2.5 border-t py-3.5 min-[1100px]:grid-cols-[148px_minmax(0,1fr)_200px] min-[1100px]:items-start min-[1100px]:gap-6 min-[1100px]:py-4"
          >
            <div className="flex items-start gap-2.5">
              <PlatformTile
                platform={platformStatus.platform}
                className="size-[22px] rounded-[5px] text-[10px]"
              />
              <p className="text-[13px] leading-[1.3] font-medium text-foreground">
                {platformNames[platformStatus.platform]}
              </p>
            </div>

            <div className="min-w-0">
              {post.content ? (
                <p className="text-sm leading-[1.55] whitespace-pre-wrap text-pretty text-foreground">
                  {post.content}
                </p>
              ) : (
                <p className="text-sm leading-[1.55] text-faint">
                  No text — image only
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn("size-[7px] shrink-0 rounded-full", tone.dot)}
                />
                <span className={cn("text-[13px] font-medium", tone.text)}>
                  {display.label}
                </span>
              </div>
              {platformStatus.status === "FAILED" ? (
                <p
                  role="alert"
                  className="mt-1.5 text-[12.5px] leading-[1.45] text-pretty text-destructive"
                >
                  {platformStatus.errorMessage ?? "Publishing failed."}
                </p>
              ) : (
                display.detail && (
                  <p className="mt-1.5 text-[12.5px] leading-[1.45] text-muted-foreground">
                    {display.detail}
                  </p>
                )
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
