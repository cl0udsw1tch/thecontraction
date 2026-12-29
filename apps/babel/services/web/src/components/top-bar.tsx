/** The bar at the top of every page. */
export function TopBar({ children }: { children: React.ReactNode }) {
  return <header className="flex h-14.5 shrink-0 items-center gap-3 border-b border-border px-3 sm:px-5">{children}</header>;
}
