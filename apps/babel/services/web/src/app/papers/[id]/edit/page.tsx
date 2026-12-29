import type { Metadata } from "next";
import { EditPaper } from "./edit-paper";

export const metadata: Metadata = { title: "Edit" };

/** The paper is opened in the browser, so that editing never starts from a page the browser kept from earlier. */
export default async function EditPaperPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditPaper key={id} id={id} />;
}
