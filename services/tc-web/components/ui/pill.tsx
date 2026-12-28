import { type HTMLAttributes, forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const pillVariants = cva(
    "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 font-heading text-xs font-semibold",
    {
        variants: {
            color: {
                neutral: "bg-surface-tonal-a20 text-text-a0",
                success: "bg-success-a0 text-on-success-a0",
                warning: "bg-warning-a0 text-on-warning-a0",
                danger: "bg-danger-a0 text-on-danger-a0",
                info: "bg-info-a0 text-on-info-a0",
            },
        },
        defaultVariants: {
            color: "neutral",
        },
    }
);

export interface PillProps
    extends Omit<HTMLAttributes<HTMLSpanElement>, "color">,
    VariantProps<typeof pillVariants> { }

export const Pill = forwardRef<HTMLSpanElement, PillProps>(
    ({ className, color, children, ...props }, ref) => {
        return (
            <span
                ref={ref}
                className={cn(pillVariants({ color }), className)}
                {...props}
            >
                {children}
            </span>
        );
    }
);

Pill.displayName = "Pill";
