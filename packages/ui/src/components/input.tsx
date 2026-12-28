import { cn } from "../lib/cn";

// Shared by Input, Textarea and Select so form controls stay visually identical.
export const controlStyles =
  "w-full rounded-md border border-border bg-surface text-sm text-fg transition-colors placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-accent/70 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-negative/70";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return <input type={type} className={cn(controlStyles, "h-9 px-3", className)} {...props} />;
}
