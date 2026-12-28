import { cn } from "../lib/cn";
import { Label } from "./label";

type FieldProps = {
  label: string;
  /** Must match the `id` of the control passed as children. */
  htmlFor: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * Label + control + hint/error. The message renders with id `${htmlFor}-message`,
 * so point the control's `aria-describedby` at it.
 */
export function Field({ label, htmlFor, hint, error, className, children }: FieldProps) {
  const message = error ?? hint;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {message && (
        <p id={`${htmlFor}-message`} className={cn("text-xs", error ? "text-negative" : "text-fg-subtle")}>
          {message}
        </p>
      )}
    </div>
  );
}
