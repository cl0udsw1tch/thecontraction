"use client";

import { type ButtonHTMLAttributes, forwardRef, useState } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const toggleVariants = cva(
    "inline-flex items-center justify-center gap-2 rounded-md font-heading font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-a0 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-a0 disabled:opacity-50 disabled:pointer-events-none",
    {
        variants: {
            size: {
                sm: "h-8 px-3 text-xs",
                md: "h-10 px-5 text-sm",
            },
            pressed: {
                true: "bg-primary-a0 text-on-primary-a0 hover:bg-primary-a10 active:bg-primary-a20",
                false:
                    "bg-transparent text-text-a0 border border-surface-tonal-a20 hover:bg-surface-tonal-a10",
            },
        },
        defaultVariants: {
            size: "md",
            pressed: false,
        },
    }
);

export interface ToggleProps
    extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange">,
    Omit<VariantProps<typeof toggleVariants>, "pressed"> {
    /** Controlled pressed state. Omit for uncontrolled usage. */
    pressed?: boolean;
    /** Initial pressed state when uncontrolled. */
    defaultPressed?: boolean;
    /** Called with the next pressed state whenever the toggle is clicked. */
    onPressedChange?: (pressed: boolean) => void;
}

export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(
    (
        {
            className,
            size,
            pressed,
            defaultPressed = false,
            onPressedChange,
            onClick,
            children,
            ...props
        },
        ref
    ) => {
        const isControlled = pressed !== undefined;
        const [internalPressed, setInternalPressed] = useState(defaultPressed);
        const isPressed = isControlled ? pressed : internalPressed;

        return (
            <button
                ref={ref}
                type="button"
                aria-pressed={isPressed}
                className={cn(toggleVariants({ size, pressed: isPressed }), className)}
                onClick={(e) => {
                    onClick?.(e);
                    if (!isControlled) setInternalPressed((prev) => !prev);
                    onPressedChange?.(!isPressed);
                }}
                {...props}
            >
                {children}
            </button>
        );
    }
);

Toggle.displayName = "Toggle";
