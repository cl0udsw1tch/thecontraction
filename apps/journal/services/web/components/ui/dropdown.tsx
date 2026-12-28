"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export interface DropdownProps {
    trigger: ReactNode;
    children: ReactNode;
    align?: "start" | "end";
}

export function Dropdown({ trigger, children, align = "end" }: DropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        function handleClick(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        }
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") setIsOpen(false);
        }
        document.addEventListener("mousedown", handleClick);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClick);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    return (
        <div ref={containerRef} className="relative inline-block">
            <div onClick={() => setIsOpen((v) => !v)}>{trigger}</div>
            {isOpen && (
                <div
                    role="menu"
                    className={cn(
                        "absolute top-full z-50 mt-2 min-w-40 rounded-md border border-border-a0 bg-surface-elevated-a0 p-1 shadow-lg",
                        align === "end" ? "right-0" : "left-0"
                    )}
                >
                    {children}
                </div>
            )}
        </div>
    );
}

export function DropdownItem({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
    return (
        <button
            type="button"
            role="menuitem"
            onClick={onClick}
            className="w-full rounded-sm px-3 py-2 text-left font-body text-sm text-text-a0 hover:bg-surface-tonal-a10"
        >
            {children}
        </button>
    );
}
