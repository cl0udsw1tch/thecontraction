import Link from "next/link";
import { NavLink } from "./nav-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-6 sm:gap-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-mono text-sm font-medium tracking-tight">
          <span aria-hidden className="size-2 rounded-full bg-accent shadow-[0_0_12px] shadow-accent/60" />
          bayes_broker
        </Link>
        <nav className="-mr-6 flex min-w-0 items-center gap-1 overflow-x-auto pr-6 [scrollbar-width:none]">
          <NavLink href="/">Overview</NavLink>
          <NavLink href="/algorithms">Algorithms</NavLink>
          <NavLink href="/history">History</NavLink>
          <NavLink href="/papers">Papers</NavLink>
          <NavLink href="/ui">Components</NavLink>
        </nav>
      </div>
    </header>
  );
}
