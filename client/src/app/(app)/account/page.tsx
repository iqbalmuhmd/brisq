import { ThemeSwitch } from "@/components/layout/theme-switch";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { ApiRequestError } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { cn } from "@/lib/utils";
import type { User } from "@/types/api";

const rowClasses =
  "grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-b py-[18px] leading-[normal] md:grid-cols-[140px_minmax(0,1fr)] md:gap-6";

export default async function AccountPage() {
  const user = await serverFetch<User>("/auth/me").catch((err) => {
    if (err instanceof ApiRequestError) return null;
    throw err;
  });

  return (
    <>
      <header className="mb-10">
        <p className="mb-3.5 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
          Account
        </p>
        <h1 className="text-[34px] leading-[1.02] font-medium tracking-[-0.045em] text-balance text-foreground md:text-5xl">
          Account.
        </h1>
      </header>

      <dl className="border-t-2 border-rule-strong">
        <div className={rowClasses}>
          <dt className="text-[13px] text-muted-foreground">Name</dt>
          <dd
            className={cn(
              "text-sm leading-[normal]",
              user ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {user?.name ?? "—"}
          </dd>
        </div>
        <div className={rowClasses}>
          <dt className="text-[13px] text-muted-foreground">Email</dt>
          <dd
            className={cn(
              "text-sm leading-[normal] break-all",
              user ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {user?.email ?? "—"}
          </dd>
        </div>
        <div className={rowClasses}>
          <dt className="text-[13px] text-muted-foreground">Theme</dt>
          <dd className="flex">
            <ThemeSwitch />
          </dd>
        </div>
        <div className={cn(rowClasses, "items-center")}>
          <dt className="text-[13px] text-muted-foreground">Session</dt>
          <dd>
            <SignOutButton />
          </dd>
        </div>
      </dl>
    </>
  );
}
