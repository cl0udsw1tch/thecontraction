import { connection } from "next/server";
import { getLibrary } from "@/lib/server-api";
import { Library } from "./_library/library";

export default async function LibraryPage() {
  await connection(); // The papers are read on every request
  return <Library {...await getLibrary()} />;
}
