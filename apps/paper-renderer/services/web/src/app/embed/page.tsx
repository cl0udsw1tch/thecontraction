import { connection } from "next/server";
import { parseAllowedOrigins } from "@/embed/protocol";
import { EmbeddedPaper } from "./embedded-paper";

export const metadata = { title: "Embedded paper" };

export default async function EmbedPage() {
  await connection(); // Read the allowed origins at request time, not at build time.
  return <EmbeddedPaper allowedOrigins={parseAllowedOrigins(process.env.PAPER_RENDERER_EMBED_ALLOWED_ORIGINS)} />;
}
