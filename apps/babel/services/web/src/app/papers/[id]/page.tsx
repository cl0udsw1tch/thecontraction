import { PaperView } from "@thecontraction/paper-reader";
import { buttonVariants } from "@thecontraction/ui-components/button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { LibraryLink } from "@/components/library-link";
import { PaperTitle } from "@/components/paper-title";
import { TopBar } from "@/components/top-bar";
import { imageUrl } from "@/lib/image-url";
import { getPaper } from "@/lib/server-api";
import { plainTitle } from "@/lib/titles";

type Props = { params: Promise<{ id: string }> };
const paperOf = cache(getPaper);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const paper = await paperOf((await params).id);
  return paper ? { title: plainTitle(paper.title) } : {};
}

export default async function ReadPaperPage({ params }: Props) {
  const { id } = await params;
  const paper = await paperOf(id);
  if (!paper) notFound();
  return (
    <>
      <TopBar>
        <LibraryLink className={buttonVariants({ variant: "secondary" })}>Library</LibraryLink>
        <span className="min-w-0 flex-1 truncate">
          <PaperTitle title={paper.title} />
        </span>
        <Link href={`/papers/${id}/edit`} className={buttonVariants()}>
          Edit
        </Link>
      </TopBar>
      <main className="flex-1 [--paper-view-height:calc(100dvh-3.625rem)]">
        <PaperView paper={paper} imageUrl={(file) => imageUrl(id, file)} contents />
      </main>
    </>
  );
}
