import { type InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    error?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className, error, ...props }, ref) => {
        return (
            <input
                ref={ref}
                aria-invalid={error}
                className={cn(
                    "h-10 w-full rounded-md border bg-surface-a0 px-3 font-body text-sm text-text-a0",
                    "placeholder:text-surface-a50",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-a0 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-a0",
                    "disabled:opacity-50 disabled:pointer-events-none",
                    error ? "border-danger-a0" : "border-border-a0",
                    className
                )}
                {...props}
            />
        );
    }
);

Input.displayName = "Input";
