import { buttonVariants } from "@thecontraction/ui-components/button";
import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex max-w-lg flex-1 flex-col items-start justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">There is nothing here</h1>
      <p className="text-fg-muted">The paper may have been deleted.</p>
      <Link href="/" className={buttonVariants()}>
        Go to the library
      </Link>
    </main>
  );
}
