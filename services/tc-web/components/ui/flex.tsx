import { type ElementType, type HTMLAttributes, forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const flexVariants = cva("flex", {
    variants: {
        direction: {
            row: "flex-row",
            column: "flex-col",
        },
        justify: {
            start: "justify-start",
            center: "justify-center",
            end: "justify-end",
            between: "justify-between",
            around: "justify-around",
            evenly: "justify-evenly",
        },
        align: {
            start: "items-start",
            center: "items-center",
            end: "items-end",
            stretch: "items-stretch",
            baseline: "items-baseline",
        },
        gap: {
            none: "gap-0",
            sm: "gap-2",
            md: "gap-4",
            lg: "gap-6",
        },
        wrap: {
            true: "flex-wrap",
            false: "flex-nowrap",
        },
    },
    defaultVariants: {
        direction: "row",
        justify: "around",
        align: "center",
        gap: "none",
        wrap: false,
    },
});

export interface FlexProps
    extends HTMLAttributes<HTMLElement>,
    VariantProps<typeof flexVariants> {
    as?: ElementType;
}

export const Flex = forwardRef<HTMLElement, FlexProps>(
    ({ as: Component = "div", className, direction, justify, align, gap, wrap, children, ...props }, ref) => {
        return (
            <Component
                ref={ref}
                className={cn(flexVariants({ direction, justify, align, gap, wrap }), className)}
                {...props}
            >
                {children}
            </Component>
        );
    }
);

Flex.displayName = "Flex";
