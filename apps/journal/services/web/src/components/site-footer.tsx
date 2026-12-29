"use client";

import { cn } from "@thecontraction/ui-components/cn";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logOut } from "@/lib/browser-api";
import { SITE } from "@/lib/site";

const LINK = "flex min-h-11 cursor-pointer items-center hover:text-fg";

export function SiteFooter({ isOwner }: { isOwner: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const leave = async () => {
    await logOut();
    router.push("/");
    router.refresh();
  };
  return (
    <footer className="mt-5 border-t border-border text-sm text-fg-muted">
      <div className={cn("flex min-h-13 flex-wrap items-center gap-x-5.5", path === "/" || path.startsWith("/articles") ? "px-reading" : "px-tool")}>
        <span className="flex-1">{SITE.author}</span>
        <a href={`mailto:${SITE.email}`} className={LINK}>
          Email
        </a>
        {isOwner ? (
          <button type="button" className={LINK} onClick={() => void leave()}>
            Log out
          </button>
        ) : (
          <Link href="/login" className={LINK}>
            Log in
          </Link>
        )}
      </div>
    </footer>
  );
}
