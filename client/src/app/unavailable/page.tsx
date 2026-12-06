import Link from "next/link";
import { Button } from "@/components/ui/button";
import { safeNext } from "@/features/auth/utils/safe-next";

export default async function UnavailablePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const retryHref = safeNext(next);

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 text-[30px] leading-[normal] font-semibold tracking-[-0.045em] text-foreground">
          Brisq<span className="text-brand">.</span>
        </div>
        <div className="border-t-2 border-rule-strong pt-5">
          <h1 className="mb-3 text-[26px] leading-[1.15] font-medium tracking-[-0.03em] text-foreground">
            Something went wrong on our side
          </h1>
          <p className="mb-7 text-[13px] leading-[1.5] text-muted-foreground">
            Brisq can&apos;t reach its servers right now. You&apos;re still
            signed in, so try again in a moment.
          </p>
          <Button
            asChild
            className="h-10 w-full hover:bg-primary hover:opacity-88"
          >
            <Link href={retryHref} prefetch={false}>
              Try again
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
