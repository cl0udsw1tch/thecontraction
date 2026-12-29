import { connection } from "next/server";
import { appLinks } from "@/apps";
import { Cobweb } from "./cobweb";

export default async function HomePage() {
  await connection(); // The addresses are read when the page is asked for, not when it is built
  const links = appLinks(process.env);

  return (
    <main className="mx-auto grid min-h-svh max-w-[90rem] content-start items-center gap-7 px-[max(6vw,1.25rem)] py-11 lg:grid-cols-[1fr_1.05fr] lg:content-center lg:gap-[clamp(1.5rem,5vw,5rem)] lg:py-8">
      <div>
        <h1 className="font-title text-[clamp(2.6rem,6vw,4.75rem)] leading-[1.02] font-semibold tracking-tight">The Contraction</h1>
        <p className="mt-4 max-w-[42ch] text-[17px] text-fg-muted">Writing, papers and trading research, in one place.</p>
        <nav aria-label="Apps" className="mt-[clamp(1.75rem,5vh,3.25rem)] border-t border-border">
          {links.map(({ name, description, url }) => (
            <a
              key={name}
              href={url}
              className="group flex items-center gap-5 border-b border-border py-[18px] transition-[padding] duration-200 hover:pl-2.5 focus-visible:pl-2.5 motion-reduce:transition-none"
            >
              <span className="flex-1">
                <span className="block text-[22px] leading-snug font-semibold group-hover:text-accent group-focus-visible:text-accent">{name}</span>
                <span className="text-fg-muted">{description}</span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="w-[22px] shrink-0 fill-none stroke-current stroke-[1.8] text-fg-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-accent group-focus-visible:text-accent motion-reduce:transition-none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 12h16M14 6l6 6-6 6" />
              </svg>
            </a>
          ))}
        </nav>
      </div>
      <Cobweb className="max-w-[440px] lg:max-w-none" />
    </main>
  );
}
