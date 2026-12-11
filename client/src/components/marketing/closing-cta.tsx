import Link from "next/link";
import { paths } from "@/config/paths";
import { cn } from "@/lib/utils";
import { container, sectionTitle, sectionTop } from "./styles";

function Rings({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      width={520}
      height={520}
      viewBox="0 0 520 520"
      fill="none"
      stroke="rgba(255,255,255,0.14)"
      strokeWidth={1.5}
      className={className}
    >
      <circle cx={260} cy={260} r={90} />
      <circle cx={260} cy={260} r={160} />
      <circle cx={260} cy={260} r={230} />
    </svg>
  );
}

export function ClosingCta() {
  return (
    <section className={cn(container, sectionTop)}>
      {/* Fixed red in both themes: dark mode's brand red is too bright for white text. */}
      <div className="relative overflow-hidden rounded-[26px] bg-[#d62e1c] px-[22px] py-[60px] text-center md:rounded-[34px] md:px-12 md:py-24">
        <Rings className="absolute -top-[200px] -left-[180px]" />
        <Rings className="absolute -right-[200px] -bottom-[240px]" />

        <div className="relative">
          <h2 className={cn(sectionTitle, "mt-0 text-white")}>
            Your next post,
            <br />
            everywhere at once.
          </h2>
          <p className="mx-auto mt-[18px] max-w-[460px] text-[17px] leading-[1.55] text-pretty text-white">
            Start cross-posting in under a minute.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            <Link
              href={paths.auth.register.getHref()}
              className="inline-flex h-[50px] items-center rounded-[12px] bg-white px-6 text-[15.5px] font-semibold text-[#0a0a0a] hover:opacity-90"
            >
              Create your account
            </Link>
            <Link
              href={paths.auth.login.getHref()}
              className="inline-flex h-[50px] items-center rounded-[12px] border border-white/70 px-6 text-[15.5px] font-semibold text-white hover:bg-white/10"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
