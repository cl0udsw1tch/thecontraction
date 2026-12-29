import { buttonVariants } from "@thecontraction/ui-components/button";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";

export default function NotFoundPage() {
  return (
    <main className="px-tool flex flex-1 flex-col items-start gap-4 py-16">
      <PageTitle note="It may have been taken down.">There is nothing here</PageTitle>
      <Link href="/" className={buttonVariants()}>
        Go to the articles
      </Link>
    </main>
  );
}
