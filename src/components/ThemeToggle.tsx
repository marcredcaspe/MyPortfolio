import { LuMoon, LuSun } from "react-icons/lu";
import { cn } from "../lib/cn";
import { useTheme } from "../lib/theme";

/** `className` adds to the default round button; `square` replaces its shape and size entirely. */
export function ThemeToggle({ className, square }: { className?: string; square?: string }) {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className={
        square ??
        cn("flex size-10 shrink-0 items-center justify-center rounded-full text-fg transition-colors hover:bg-pill pointer-coarse:size-11", className)
      }
    >
      {theme === "dark" ? <LuSun className="size-[18px]" aria-hidden="true" /> : <LuMoon className="size-[18px]" aria-hidden="true" />}
    </button>
  );
}
