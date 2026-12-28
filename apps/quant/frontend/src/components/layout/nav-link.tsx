"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/cn";

type NavLinkProps = { href: string; children: React.ReactNode };

export function NavLink({ href, children }: NavLinkProps) {
  // On routes with dynamic params the pathname isn't known while the static shell
  // prerenders, so only the highlight waits for it; the link itself is in the shell.
  return (
    <Suspense
      fallback={
        <NavAnchor href={href} active={false}>
          {children}
        </NavAnchor>
      }
    >
      <ActiveNavLink href={href}>{children}</ActiveNavLink>
    </Suspense>
  );
}

function ActiveNavLink({ href, children }: NavLinkProps) {
  const pathname = usePathname();
  // Sections stay highlighted on their nested pages (/algorithms/kalman_filter).
  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <NavAnchor href={href} active={active}>
      {children}
    </NavAnchor>
  );
}

function NavAnchor({ href, active, children }: NavLinkProps & { active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "shrink-0 rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors",
        active ? "bg-surface-2 text-fg" : "text-fg-muted hover:text-fg",
      )}
    >
      {children}
    </Link>
  );
}
