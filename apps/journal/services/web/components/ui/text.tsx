import {
    type ElementType,
    type ComponentPropsWithoutRef,
    forwardRef,
} from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const textVariants = cva("", {
    variants: {
        font: {
            articleTitle: "font-article-title leading-tight",
            articleBody: "font-article-body leading-relaxed",
            heading: "font-heading leading-snug",
            body: "font-body leading-normal",
        },
        size: {
            xs: "text-xs",
            sm: "text-sm",
            base: "text-base",
            lg: "text-lg",
            xl: "text-xl",
            "2xl": "text-2xl",
            "3xl": "text-3xl",
            "4xl": "text-4xl",
            "5xl": "text-5xl",
            "6xl": "text-6xl",
            "7xl": "text-7xl",
        }, tone: {
            default: "text-text-a0",
            muted: "text-surface-a50",
        },
    },
    defaultVariants: {
        font: "body",
        size: "base",
        tone: "default",
    },
});

export interface TextProps
    extends Omit<ComponentPropsWithoutRef<"p">, "color">,
    VariantProps<typeof textVariants> {
    as?: ElementType;
}

export const Text = forwardRef<HTMLElement, TextProps>(
    ({ as: Component = "p", font, size, tone, className, children, ...props }, ref) => {
        return (
            <Component
                ref={ref}
                className={cn(textVariants({ font, size, tone }), className)}
                {...props}
            >
                {children}
            </Component>
        );
    }
);

Text.displayName = "Text";
