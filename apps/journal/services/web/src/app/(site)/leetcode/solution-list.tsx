"use client";

import { DIFFICULTIES, foldText, searchWords, type SolutionListing } from "@thecontraction/journal-contracts";
import { Button } from "@thecontraction/ui-components/button";
import { Input } from "@thecontraction/ui-components/input";
import { TogglePill } from "@thecontraction/ui-components/toggle-pill";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Difficulty } from "@/components/difficulty";
import { PageTitle } from "@/components/page-title";
import { showDay } from "@/lib/dates";
import { useFilter } from "@/lib/use-filter";

const FIRST_TOPICS = 10;
const FIRST_SOLUTIONS = 40;

export function SolutionList({ solutions }: { solutions: SolutionListing[] }) {
  const { query, tags: topics, level, setQuery, toggleTag, toggleLevel } = useFilter();
  const [showsAllTopics, setShowsAllTopics] = useState(false);
  const [showsAll, setShowsAll] = useState(false);
  /** Most used first. */
  const counts = useMemo(() => {
    const found = new Map<string, number>();
    for (const topic of solutions.flatMap((solution) => solution.topics)) found.set(topic, (found.get(topic) ?? 0) + 1);
    return [...found].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b));
  }, [solutions]);
  const texts = useMemo(() => new Map(solutions.map(({ slug, title, description }) => [slug, foldText(`${title} ${description}`)])), [solutions]);
  const words = searchWords(query);
  const listed = solutions.filter(
    (solution) =>
      (level === null || solution.difficulty === level) &&
      (topics.length === 0 || solution.topics.some((topic) => topics.includes(topic))) &&
      words.every((word) => texts.get(solution.slug)!.includes(word)),
  );
  const shown = showsAll ? listed : listed.slice(0, FIRST_SOLUTIONS);
  const hiddenTopics = counts.length - FIRST_TOPICS;

  return (
    <main className="px-tool py-5">
      <PageTitle note={`${solutions.length} ${solutions.length === 1 ? "problem" : "problems"} solved.`}>Leetcode</PageTitle>
      <div className="mt-3.5 grid items-start gap-3.5 md:grid-cols-[minmax(0,1fr)_300px]">
        <div role="group" aria-label="Filter by difficulty" className="flex flex-wrap gap-2">
          {DIFFICULTIES.map((name) => (
            <TogglePill key={name} pressed={level === name} onPressedChange={() => toggleLevel(name)}>
              {name}
            </TogglePill>
          ))}
        </div>
        <Input type="search" aria-label="Search problems" placeholder="Search problems" maxLength={200} value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 text-base" />
      </div>
      <div role="group" aria-label="Filter by topics" className="my-3 flex flex-wrap gap-2">
        {counts
          .filter(([topic], index) => showsAllTopics || index < FIRST_TOPICS || topics.includes(topic))
          .map(([topic, count]) => (
            <TogglePill key={topic} pressed={topics.includes(topic)} onPressedChange={() => toggleTag(topic)}>
              {topic} {count}
            </TogglePill>
          ))}
        {hiddenTopics > 0 && (
          <Button variant="ghost" className="rounded-full" aria-expanded={showsAllTopics} onClick={() => setShowsAllTopics(!showsAllTopics)}>
            {showsAllTopics ? "Fewer topics" : `${hiddenTopics} more topics`}
          </Button>
        )}
      </div>

      <p role="status" className="text-sm text-fg-muted">
        {listed.length === 0 ? "No problems match." : listed.length < solutions.length && <span className="block pb-2">{`${listed.length} of ${solutions.length} problems`}</span>}
      </p>
      {shown.map((solution) => (
        <Link
          key={solution.slug}
          href={`/leetcode/${solution.slug}`}
          className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-0.5 border-t border-border py-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_70px_160px_100px]"
        >
          <span className="text-[17px] font-medium group-hover:text-accent">{solution.title}</span>
          <span className="text-sm text-fg-muted max-lg:order-last max-lg:col-span-2">{solution.description}</span>
          <Difficulty level={solution.difficulty} />
          <span className="text-sm text-fg-muted max-lg:hidden">{solution.topics.join(", ")}</span>
          <span className="text-right text-sm text-fg-muted tabular-nums max-lg:hidden">{showDay(solution.solvedOn)}</span>
        </Link>
      ))}
      {shown.length < listed.length && (
        <Button variant="secondary" className="mt-4.5" onClick={() => setShowsAll(true)}>
          Show all {listed.length}
        </Button>
      )}
    </main>
  );
}
