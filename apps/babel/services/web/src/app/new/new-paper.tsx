"use client";

import { Button, buttonVariants } from "@thecontraction/ui-components/button";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { Select } from "@thecontraction/ui-components/select";
import { Switch } from "@thecontraction/ui-components/switch";
import { TogglePill } from "@thecontraction/ui-components/toggle-pill";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LibraryLink } from "@/components/library-link";
import { TopBar } from "@/components/top-bar";
import { createPaper } from "@/lib/browser-api";
import type { FolderRow } from "@/lib/folders";
import { UNTITLED } from "@/lib/titles";

const NEW_FOLDER = "new";
const unique = (values: string[]) => [...new Set(values)];

type NewPaperProps = {
  rows: FolderRow[];
  /** Every tag in use. */
  tags: string[];
  /** To start with. */
  authors: string[];
  folder: string;
};

export function NewPaper({ rows, tags: knownTags, authors: lastAuthors, folder: openFolder }: NewPaperProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState(lastAuthors.join(", "));
  const [folder, setFolder] = useState(openFolder);
  const [folderName, setFolderName] = useState("");
  const [ownTags, setOwnTags] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [inJournal, setInJournal] = useState(false);
  const [error, setError] = useState<{ field: "folder" | "form"; text: string }>();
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
    if (folder === NEW_FOLDER && folderName.trim() === "") return setError({ field: "folder", text: "Give the folder a name, or choose another one." });
    addTag();
    setCreating(true);
    try {
      const id = await createPaper({
        title,
        authors: authors.split(",").map((author) => author.trim()).filter(Boolean),
        tags: withNewTag(),
        folder: folder === NEW_FOLDER ? { name: folderName } : folder === "" ? null : { id: folder },
        inJournal,
      });
      router.replace(`/papers/${id}/edit`); // so that Back goes to the library
    } catch (reason) {
      setError({ field: "form", text: reason instanceof Error ? reason.message : String(reason) });
      setCreating(false);
    }
  };

  return (
    <>
      <TopBar>
        <span className="text-[17px] font-semibold">Babel</span>
      </TopBar>
      <main className="mx-auto w-full max-w-[640px] px-4 pt-7 pb-20 sm:pt-14">
        <h1 className="mb-6 text-[26px] leading-tight font-semibold">New paper</h1>
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            void create();
          }}
        >
          <Field label="Title" htmlFor="title">
            <Input id="title" autoFocus autoComplete="off" maxLength={1000} placeholder={UNTITLED} value={title} onChange={(event) => setTitle(event.target.value)} className="h-10 text-base" />
          </Field>
          <Field label="Authors" htmlFor="authors" hint="Separate several with commas.">
            <Input id="authors" autoComplete="off" aria-describedby="authors-message" value={authors} onChange={(event) => setAuthors(event.target.value)} className="h-10 text-base" />
          </Field>
          <Field label="Folder" htmlFor="folder" error={error?.field === "folder" ? error.text : undefined}>
            <Select id="folder" className="[&>select]:h-10 [&>select]:text-base" value={folder} onChange={(event) => setFolder(event.target.value)}>
              <option value="">Not in a folder</option>
              {rows.map(({ id, path }) => (
                <option key={id} value={id}>
                  {path}
                </option>
              ))}
              <option value={NEW_FOLDER}>New folder…</option>
            </Select>
            {folder === NEW_FOLDER && (
              <Input autoFocus autoComplete="off" maxLength={100} aria-label="New folder's name" placeholder="New folder's name" value={folderName} onChange={(event) => setFolderName(event.target.value)} className="h-10 text-base" />
            )}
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
          <label className="flex cursor-pointer items-center gap-3 self-start text-[15px]">
            <Switch checked={inJournal} onCheckedChange={setInJournal} />
            Show in journal
          </label>
          {error?.field === "form" && (
            <p role="alert" className="text-sm text-negative">
              {error.text}
            </p>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" loading={isCreating}>
              Create and start writing
            </Button>
            <LibraryLink className={buttonVariants({ variant: "secondary" })}>Cancel</LibraryLink>
          </div>
        </form>
      </main>
    </>
  );
}
