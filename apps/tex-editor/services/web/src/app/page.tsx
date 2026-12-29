export default function HomePage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-2xl font-semibold">TeX editor</h1>
      <p className="mt-2 text-fg-muted">
        Other apps embed <code className="font-mono text-fg">/embed</code> in an iframe and send it files to render. See
        apps/tex-editor/README.md for the message protocol.
      </p>
    </div>
  );
}
