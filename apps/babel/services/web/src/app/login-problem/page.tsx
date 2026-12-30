import { buttonVariants } from "@thecontraction/ui-components/button";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Log in" };

const PROBLEMS = {
  failed: ["Logging in didn't work", "Try again. If it keeps failing, Auth0 may be down or its settings may be wrong."],
  not_allowed: ["This account can't open Babel", "Log out to use another one."],
  not_set_up: ["Logging in isn't set up", "Fill in the Auth0 settings in apps/babel/.env, then restart Babel."],
} as const;

export default async function LoginProblemPage({ searchParams }: PageProps<"/login-problem">) {
  const { reason } = await searchParams;
  const known = reason === "not_allowed" || reason === "not_set_up" ? reason : "failed";
  const [title, note] = PROBLEMS[known];
  return (
    <main className="mx-auto flex max-w-lg flex-1 flex-col items-start justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-fg-muted">{note}</p>
      {known !== "not_set_up" && (
        <a href={known === "not_allowed" ? "/auth/logout" : "/auth/login"} className={buttonVariants()}>
          {known === "not_allowed" ? "Log out" : "Try again"}
        </a>
      )}
    </main>
  );
}
