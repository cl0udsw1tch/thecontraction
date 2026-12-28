import { cn } from "../lib/cn";
import { controlStyles } from "./input";

export function Textarea({ className, rows = 4, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea rows={rows} className={cn(controlStyles, "resize-y px-3 py-2", className)} {...props} />
  );
}
