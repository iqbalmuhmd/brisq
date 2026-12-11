import Link from "next/link";
import { paths } from "@/config/paths";
import { cn } from "@/lib/utils";
import { container } from "./styles";

const linkClasses = "text-[14.5px] text-muted-foreground hover:text-foreground";

const columns = [
  {
    title: "Product",
    links: [
      { href: "#how", label: "How it works" },
      { href: "#features", label: "Features" },
      { href: "#faq", label: "FAQ" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: paths.auth.login.getHref(), label: "Sign in" },
      { href: paths.auth.register.getHref(), label: "Create account" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-[88px] border-t md:mt-32">
      <div
        className={cn(
          container,
          "grid grid-cols-2 gap-x-6 gap-y-8 pt-12 pb-9 md:grid-cols-[2fr_1fr_1fr] md:gap-8",
        )}
      >
        <div className="col-span-2 md:col-span-1">
          <Link
            href={paths.home.getHref()}
            aria-label="Brisq home"
            className="text-[24px] font-semibold tracking-[-0.045em] text-foreground"
          >
            Brisq<span className="text-brand">.</span>
          </Link>
          <p className="mt-3 max-w-[300px] text-[14.5px] leading-[1.55] text-muted-foreground">
            Write once and publish to LinkedIn, Facebook and Instagram at the
            same minute.
          </p>
        </div>

        {columns.map((column) => (
          <div key={column.title} className="flex flex-col items-start gap-3">
            <h3 className="mb-1 text-[13.5px] font-semibold text-foreground">
              {column.title}
            </h3>
            {column.links.map((link) =>
              link.href.startsWith("#") ? (
                <a key={link.label} href={link.href} className={linkClasses}>
                  {link.label}
                </a>
              ) : (
                <Link key={link.label} href={link.href} className={linkClasses}>
                  {link.label}
                </Link>
              ),
            )}
          </div>
        ))}
      </div>

      <div className={cn(container, "pb-8")}>
        <div className="border-t pt-5 text-[13px] text-muted-foreground">
          © {new Date().getFullYear()} Brisq
        </div>
      </div>
    </footer>
  );
}
