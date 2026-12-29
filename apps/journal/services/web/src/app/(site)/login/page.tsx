import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { isOwner } from "@/lib/server-api";
import { LogInForm } from "./log-in-form";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function LogInPage() {
  if (await isOwner()) redirect("/write");
  return (
    <main className="px-tool py-5">
      <PageTitle note="Only for the author.">Log in</PageTitle>
      <LogInForm />
    </main>
  );
}
