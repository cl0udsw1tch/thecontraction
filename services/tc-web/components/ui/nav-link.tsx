"use client";

import { usePathname } from "next/navigation";
import { Link } from "./link";
import { cn } from "@/lib/cn";

export interface NavLinkProps {
    href: string;
    children: React.ReactNode;
}

export function NavLink({ href, children }: NavLinkProps) {
    const pathname = usePathname();
    const isActive = pathname === href;

    return (
        <Link
            href={href}
            tone={isActive ? "primary" : "default"}
            className={cn(isActive && "font-semibold")}
        >
            {children}
        </Link>
    );
}
