import Link from "next/link";
import { paths } from "@/config/paths";
import { cn } from "@/lib/utils";
import { PlatformCircle } from "./platform-circle";
import { container, primaryCta, secondaryCta } from "./styles";

const badgeCircle = "size-6 border-2 border-card";

export function Hero() {
  return (
    <section className={cn(container, "pt-14 text-center md:pt-24")}>
      <div className="inline-flex h-9 items-center gap-2.5 rounded-full border bg-card pr-4 pl-1.5 text-[13.5px] font-medium text-foreground-2">
        <span aria-hidden="true" className="flex pr-1">
          <PlatformCircle
            platform="linkedin"
            className={cn(badgeCircle, "-mr-1.5 text-[9px]")}
          />
          <PlatformCircle
            platform="facebook"
            className={cn(badgeCircle, "-mr-1.5 text-[10px]")}
          />
          <PlatformCircle
            platform="instagram"
            className={cn(badgeCircle, "text-[9px]")}
          />
        </span>
        For LinkedIn, Facebook &amp; Instagram
      </div>

      <h1 className="mx-auto mt-7 max-w-[960px] text-[46px] leading-[0.98] font-semibold tracking-[-0.055em] text-balance text-foreground md:text-[88px]">
        Publish once.
        <br />
        Everywhere <span className="text-brand">at once.</span>
      </h1>

      <p className="mx-auto mt-[26px] max-w-[600px] text-[17px] leading-[1.55] text-pretty text-muted-foreground md:text-[19px]">
        Write a post, tailor it for any channel if you want, and send it to
        every network at the same minute — right now or on a schedule.
      </p>

      <div className="mt-[34px] flex flex-wrap justify-center gap-2.5">
        <Link href={paths.auth.register.getHref()} className={primaryCta}>
          Create your account
        </Link>
        <Link href={paths.auth.login.getHref()} className={secondaryCta}>
          Sign in
        </Link>
      </div>
    </section>
  );
}
