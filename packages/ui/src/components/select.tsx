import { cn } from "../lib/cn";
import { controlStyles } from "./input";

// Native <select> for zero-JS, accessible behavior; only the closed control is restyled.
// `className` lands on the wrapper so callers can size it (e.g. `w-40`).
export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select className={cn(controlStyles, "h-9 cursor-pointer appearance-none pr-9 pl-3")} {...props}>
        {children}
      </select>
      <svg
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-fg-subtle"
      >
        <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
