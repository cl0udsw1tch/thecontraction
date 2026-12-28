import { type HTMLAttributes, forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const cardVariants = cva(
    "rounded-xl border border-border-a0 bg-surface-elevated-a0",
    {
        variants: {
            padding: {
                none: "p-0",
                sm: "p-4",
                md: "p-6",
                lg: "p-8",
            },
            width: {
                auto: "w-auto",
                sm: "w-full max-w-sm",
                md: "w-full max-w-md",
                lg: "w-full max-w-lg",
                full: "w-full",
            },
        },
        defaultVariants: {
            padding: "md",
            width: "auto",
        },
    }
);

export interface CardProps
    extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> { }

export const Card = forwardRef<HTMLDivElement, CardProps>(
    ({ className, padding, width, children, ...props }, ref) => {
        return (
            <div
                ref={ref}
                className={cn(cardVariants({ padding, width }), className)}
                {...props}
            >
                {children}
            </div>
        );
    }
);

Card.displayName = "Card";
