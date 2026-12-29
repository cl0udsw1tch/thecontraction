/** The heading of a page that isn't an article. */
export function PageTitle({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <>
      <h1 className="font-serif text-[clamp(28px,3vw,34px)] leading-[1.1] font-medium text-balance">{children}</h1>
      {note && <p className="mt-1 text-fg-muted">{note}</p>}
    </>
  );
}
