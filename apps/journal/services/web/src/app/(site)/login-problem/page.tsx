import { buttonVariants } from "@thecontraction/ui-components/button";
import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

const PROBLEMS = {
  failed: ["Logging in didn't work", "Try again. If it keeps failing, Auth0 may be down or its settings may be wrong."],
  not_allowed: ["This account can't write here", "Log out to use another one."],
  not_set_up: ["Logging in isn't set up", "Fill in the Auth0 settings in apps/journal/.env, then restart journal."],
} as const;

export default async function LoginProblemPage({ searchParams }: PageProps<"/login-problem">) {
  const { reason } = await searchParams;
  const known = reason === "not_allowed" || reason === "not_set_up" ? reason : "failed";
  const [title, note] = PROBLEMS[known];
  return (
    <main className="px-tool py-5">
      <PageTitle note={note}>{title}</PageTitle>
      {known !== "not_set_up" && (
        <a href={known === "not_allowed" ? "/auth/logout" : "/auth/login"} className={buttonVariants({ className: "mt-4" })}>
          {known === "not_allowed" ? "Log out" : "Try again"}
        </a>
      )}
    </main>
  );
}
