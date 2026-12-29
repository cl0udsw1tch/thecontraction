"use client";

import { Button, buttonVariants } from "@thecontraction/ui-components/button";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { Textarea } from "@thecontraction/ui-components/textarea";
import { TogglePill } from "@thecontraction/ui-components/toggle-pill";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageTitle } from "@/components/page-title";
import { createArticle } from "@/lib/browser-api";
import { SITE } from "@/lib/site";
import { UNTITLED } from "@/lib/titles";

const unique = (values: string[]) => [...new Set(values)];

/** `tags` are those in use. */
export function NewArticle({ tags: knownTags }: { tags: string[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [ownTags, setOwnTags] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [problem, setProblem] = useState<string>();
  const [isCreating, setCreating] = useState(false);
  const shownTags = unique([...knownTags, ...ownTags]).sort((a, b) => a.localeCompare(b));

  /** The tags with what is typed in the field, spelled as an existing one if there is one. */
  const withNewTag = () => {
    const typed = newTag.trim();
    return typed === "" ? tags : unique([...tags, shownTags.find((tag) => tag.toLowerCase() === typed.toLowerCase()) ?? typed]);
  };
  const addTag = () => {
    const next = withNewTag();
    setTags(next);
    setOwnTags(unique([...ownTags, ...next]));
    setNewTag("");
  };
  const create = async () => {
    addTag();
    setCreating(true);
    try {
      const id = await createArticle({ title, authors: [SITE.author], summary, formula: "", tags: withNewTag() });
      router.replace(`/edit/${id}`); // so that Back goes to your writing
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      setCreating(false);
    }
  };

  return (
    <main className="px-tool py-5">
      <PageTitle note="Only you see it until you publish it.">New article</PageTitle>
      <form
        className="mt-4 flex max-w-165 flex-col gap-5.5"
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <Field label="Title" htmlFor="title">
          <Input id="title" autoFocus autoComplete="off" maxLength={1000} placeholder={UNTITLED} value={title} onChange={(event) => setTitle(event.target.value)} className="h-10 text-base" />
        </Field>
        <Field label="Summary" htmlFor="summary" hint="Shown in the list. Left empty, the list shows how the article begins.">
          <Textarea id="summary" rows={2} maxLength={1000} aria-describedby="summary-message" value={summary} onChange={(event) => setSummary(event.target.value)} className="text-base" />
        </Field>
        <Field label="Tags" htmlFor="new-tag">
          {shownTags.length > 0 && (
            <div role="group" aria-label="Tags" className="mb-1 flex flex-wrap gap-2">
              {shownTags.map((tag) => (
                <TogglePill key={tag} pressed={tags.includes(tag)} onPressedChange={(isOn) => setTags(isOn ? [...tags, tag] : tags.filter((other) => other !== tag))}>
                  {tag}
                </TogglePill>
              ))}
            </div>
          )}
          <Input
            id="new-tag"
            autoComplete="off"
            maxLength={100}
            placeholder="Type a new tag and press Enter"
            value={newTag}
            onChange={(event) => setNewTag(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || newTag.trim() === "") return;
              event.preventDefault();
              addTag();
            }}
            className="h-10 text-base"
          />
        </Field>
        {problem !== undefined && (
          <p role="alert" className="text-sm text-negative">
            {problem}
          </p>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" loading={isCreating}>
            Create and start writing
          </Button>
          <Link href="/write" className={buttonVariants({ variant: "secondary" })}>
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
