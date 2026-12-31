"use client";

import { cn } from "@thecontraction/ui-components/cn";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

const LINK = "flex min-h-11 cursor-pointer items-center hover:text-fg";

export function SiteFooter({ canWrite }: { canWrite: boolean }) {
  const path = usePathname();
  return (
    <footer className="mt-5 border-t border-border text-sm text-fg-muted">
      <div className={cn("flex min-h-13 flex-wrap items-center gap-x-5.5", path === "/" || path.startsWith("/articles") ? "px-reading" : "px-tool")}>
        <span className="flex-1">{SITE.author}</span>
        <a href={`mailto:${SITE.email}`} className={LINK}>
          Email
        </a>
        {/* Not a Link: these lead to Auth0 */}
        <a href={canWrite ? "/auth/logout" : "/auth/login"} className={LINK}>
          {canWrite ? "Log out" : "Log in"}
        </a>
      </div>
    </footer>
  );
}
