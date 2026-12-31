"use client";

import { cn } from "@thecontraction/ui-components/cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

export function SiteHeader({ canWrite }: { canWrite: boolean }) {
  const path = usePathname();
  const isArticles = path === "/" || path.startsWith("/articles");
  const places = [
    { href: "/", name: "Articles", isCurrent: isArticles },
    { href: "/leetcode", name: "Leetcode", isCurrent: path.startsWith("/leetcode") },
    ...(canWrite ? [{ href: "/write", name: "Your writing", isCurrent: path.startsWith("/write") || path.startsWith("/edit") }] : []),
  ];
  return (
    <header className="border-b border-border">
      <div className={cn("flex min-h-13 items-center gap-x-6", isArticles ? "px-reading" : "px-tool")}>
        <Link href="/" className="font-serif text-2xl leading-none font-semibold">
          {SITE.name}
        </Link>
        <nav aria-label="Main" className="flex flex-1 gap-4 sm:gap-5">
          {places.map(({ href, name, isCurrent }) => (
            <Link
              key={href}
              href={href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn("flex min-h-13 items-center whitespace-nowrap text-fg-muted hover:text-fg", isCurrent && "text-fg shadow-[inset_0_-2px_var(--color-accent)]")}
            >
              {name}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
