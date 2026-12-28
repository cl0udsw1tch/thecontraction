"use client";

import { cn } from "@/lib/cn";

export interface SegmentedControlOption<T extends string> {
    value: T;
    label: string;
}

export interface SegmentedControlProps<T extends string> {
    options: SegmentedControlOption<T>[];
    value: T;
    onChange: (value: T) => void;
    "aria-label": string;
    className?: string;
}

export function SegmentedControl<T extends string>({
    options,
    value,
    onChange,
    className,
    ...props
}: SegmentedControlProps<T>) {
    return (
        <div
            role="radiogroup"
            className={cn(
                "inline-flex items-center gap-1 rounded-full bg-surface-tonal-a0 p-1",
                className
            )}
            {...props}
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "rounded-full px-3 py-1 font-heading text-sm transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-a0 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-tonal-a0",
                            selected
                                ? "bg-surface-a0 text-text-a0"
                                : "text-surface-a50 hover:text-text-a0"
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
