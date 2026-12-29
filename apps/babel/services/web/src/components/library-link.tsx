"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

const KEY = "babel-library";

/** So that going back to the library shows it as it was left, with its folder, tags and search. */
export const rememberLibrary = (address: string) => sessionStorage.setItem(KEY, address);

type LibraryLinkProps = { className?: string; children: React.ReactNode; /** Leaves only when this resolves to true. */ beforeLeaving?: () => Promise<boolean> };

export function LibraryLink({ beforeLeaving, ...props }: LibraryLinkProps) {
  const router = useRouter();
  return (
    <Link
      href="/"
      onClick={async (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; // opens elsewhere
        event.preventDefault();
        if (beforeLeaving && !(await beforeLeaving())) return;
        router.push(`/${sessionStorage.getItem(KEY) ?? ""}`);
      }}
      {...props}
    />
  );
}
