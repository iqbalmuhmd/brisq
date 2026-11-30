"use client";

import { useTheme } from "next-themes";

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="cursor-pointer text-sm leading-[normal] text-brand hover:text-brand-hover"
    >
      <span className="dark:hidden">Light</span>
      <span className="hidden dark:inline">Dark</span> — switch
    </button>
  );
}
