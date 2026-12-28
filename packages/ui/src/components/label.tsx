import { cn } from "../lib/cn";

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-xs font-medium text-fg-muted", className)} {...props} />;
}
