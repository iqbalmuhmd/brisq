import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { paths } from "@/config/paths";
import { cn } from "@/lib/utils";
import { container } from "./styles";

const navLinks = [
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className={cn(container, "flex h-[68px] items-center gap-2.5")}>
        <Link
          href={paths.home.getHref()}
          aria-label="Brisq home"
          className="text-[25px] font-semibold tracking-[-0.045em] text-foreground"
        >
          Brisq<span className="text-brand">.</span>
        </Link>

        <nav
          aria-label="Homepage"
          className="ml-11 hidden items-center gap-[30px] md:flex"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[14.5px] font-medium text-foreground-2 hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex-1" />

        <ThemeToggle variant="header" />

        <Link
          href={paths.auth.login.getHref()}
          className="inline-flex h-10 items-center rounded-[10px] px-3.5 text-[14.5px] font-medium text-foreground hover:bg-accent"
        >
          Sign in
        </Link>
        <Link
          href={paths.auth.register.getHref()}
          className="inline-flex h-10 items-center rounded-[10px] bg-brand px-4 text-[14.5px] font-semibold whitespace-nowrap text-white hover:bg-brand-hover"
        >
          Get started
        </Link>
      </div>
    </header>
  );
}
