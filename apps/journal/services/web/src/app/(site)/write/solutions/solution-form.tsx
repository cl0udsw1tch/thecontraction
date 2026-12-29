"use client";

import { DIFFICULTIES, LANGUAGES, type Language, type Solution } from "@thecontraction/journal-contracts";
import { FormattedTextInput } from "@thecontraction/paper-editor-ui";
import { Button, buttonVariants } from "@thecontraction/ui-components/button";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { Select } from "@thecontraction/ui-components/select";
import { Textarea } from "@thecontraction/ui-components/textarea";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PageTitle } from "@/components/page-title";
import { changeSolution, createSolution, deleteSolution } from "@/lib/browser-api";
import { today } from "@/lib/dates";

/** Writes a new solution, or changes the one given. */
export function SolutionForm({ solution }: { solution?: Solution }) {
  const router = useRouter();
  const [title, setTitle] = useState(solution?.title ?? "");
  const [difficulty, setDifficulty] = useState<Solution["difficulty"]>(solution?.difficulty ?? "Medium");
  const [url, setUrl] = useState(solution?.url ?? "");
  const [topics, setTopics] = useState(solution?.topics.join(", ") ?? "");
  const [description, setDescription] = useState(solution?.description ?? "");
  const [explanation, setExplanation] = useState(solution?.explanation ?? []);
  const [sources, setSources] = useState<Partial<Record<Language, string>>>(Object.fromEntries(solution?.code.map(({ language, source }) => [language, source]) ?? []));
  const [problem, setProblem] = useState<string>();
  const [isBusy, setBusy] = useState(false);
  const [isDeleting, setDeleting] = useState(false);

  const save = async () => {
    const code = LANGUAGES.map((language) => ({ language, source: sources[language] ?? "" })).filter(({ source }) => source.trim() !== "");
    if (code.length === 0) return setProblem("Add the code, in Python or C++.");
    setBusy(true);
    const input = {
      title,
      difficulty,
      url,
      topics: [...new Set(topics.split(",").map((topic) => topic.trim()).filter(Boolean))],
      description,
      explanation,
      code,
      solvedOn: solution?.solvedOn ?? today(),
    };
    try {
      const { slug } = solution ? await changeSolution(solution.id, input) : await createSolution(input);
      router.push(`/leetcode/${slug}`);
      router.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  };

  const field = "h-10 text-base";
  return (
    <main className="px-tool py-5">
      <PageTitle note={`Readers see it as soon as you ${solution ? "save" : "publish"} it.`}>{solution ? "Edit solution" : "New solution"}</PageTitle>
      <form
        className="mt-4 flex max-w-165 flex-col gap-5.5"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px]">
          <Field label="Title" htmlFor="title">
            <Input id="title" required autoComplete="off" maxLength={300} value={title} onChange={(event) => setTitle(event.target.value)} className={field} />
          </Field>
          <Field label="Difficulty" htmlFor="difficulty">
            <Select id="difficulty" className="[&>select]:h-10 [&>select]:text-base" value={difficulty} onChange={(event) => setDifficulty(event.target.value as Solution["difficulty"])}>
              {DIFFICULTIES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Link on Leetcode" htmlFor="url">
          <Input id="url" type="url" required autoComplete="off" maxLength={500} value={url} onChange={(event) => setUrl(event.target.value)} className={field} />
        </Field>
        <Field label="Topics" htmlFor="topics" hint="Separate several with commas.">
          <Input id="topics" autoComplete="off" aria-describedby="topics-message" value={topics} onChange={(event) => setTopics(event.target.value)} className={field} />
        </Field>
        <Field label="In one line" htmlFor="description">
          <Input id="description" autoComplete="off" maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} className={field} />
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-fg-muted">Explanation</span>
          <FormattedTextInput label="Explanation" value={explanation} onChange={setExplanation} />
          <p className="text-xs text-fg-subtle">Optional.</p>
        </div>
        {LANGUAGES.map((language) => (
          <Field key={language} label={`Code, in ${language}`} htmlFor={language}>
            <Textarea
              id={language}
              rows={sources[language] ? 12 : 4}
              spellCheck={false}
              autoCapitalize="off"
              value={sources[language] ?? ""}
              onChange={(event) => setSources({ ...sources, [language]: event.target.value })}
              className="font-mono leading-[1.6]"
            />
          </Field>
        ))}
        {problem !== undefined && (
          <p role="alert" className="text-sm text-negative">
            {problem}
          </p>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" loading={isBusy}>
            {solution ? "Save" : "Publish"}
          </Button>
          <Link href={solution ? `/leetcode/${solution.slug}` : "/write"} className={buttonVariants({ variant: "secondary" })}>
            Cancel
          </Link>
          {solution && (
            <Button variant="danger" className="ml-auto" onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
        </div>
      </form>
      {solution && isDeleting && (
        <ConfirmDialog
          title="Delete this solution?"
          text="It is deleted for good."
          action="Delete"
          isDanger
          onConfirm={async () => {
            await deleteSolution(solution.id);
            router.replace("/leetcode");
            router.refresh();
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </main>
  );
}
