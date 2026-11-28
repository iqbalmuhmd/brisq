import { PostsList } from "@/features/posts/components/posts-list";

export default function HistoryPage() {
  return (
    <>
      <header className="mb-10">
        <p className="mb-3.5 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
          History
        </p>
        <h1 className="text-[34px] leading-[1.02] font-medium tracking-[-0.045em] text-balance text-foreground md:text-5xl">
          Everything you&apos;ve published.
        </h1>
      </header>

      <PostsList />
    </>
  );
}
