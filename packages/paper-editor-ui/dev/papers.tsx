import type { Paper } from "@thecontraction/paper-contracts";
import { Button } from "@thecontraction/ui-components/button";
import { StrictMode, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { toPlainText } from "../src/document/text";
import { PaperEditor } from "../src/index";
import { Autosave, type SaveStatus } from "./autosave";
import "./main.css";
import { createPaper, deletePaper, imageUrl, listPapers, openPaper, savePaper, setApps, uploadImage, type PaperListing } from "./papers-api";

/** Stands in for an app that keeps its papers in paper-editor-api. The address holds the id of the open paper. */
const APPS = ["babel", "journal"];

const STATUS: Record<SaveStatus, string> = {
  saved: "Saved",
  unsaved: "Not saved yet",
  saving: "Saving…",
  failed: "Could not save. Trying again…",
  conflict: "This paper was changed elsewhere. Reload to get that version; your changes since then are not saved.",
};

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

function PaperList() {
  const [papers, setPapers] = useState<PaperListing[]>();
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string>();
  const run = useCallback((action: () => Promise<unknown>) => {
    action()
      .then(listPapers)
      .then((list) => {
        setPapers(list);
        setError("");
      })
      .catch((reason) => setError(errorText(reason)));
  }, []);
  useEffect(() => run(async () => {}), [run]);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Papers</h1>
        <Button onClick={() => run(async () => void (location.hash = await createPaper(["babel"])))}>New paper</Button>
      </div>
      {error && <p role="alert">{error}. Is paper-editor-api running?</p>}
      {papers?.length === 0 && <p className="text-fg-muted">No papers yet.</p>}
      <ul className="flex flex-col gap-3">
        {papers?.map(({ id, title, apps, updatedAt }) => (
          <li key={id} className="flex flex-wrap items-center gap-4 border-b border-border pb-3">
            <a href={`#${id}`} className="min-w-0 flex-1 font-semibold underline-offset-4 hover:underline">
              {toPlainText(title, new Map()) || "Untitled"}
              <span className="block text-sm font-normal text-fg-muted">{new Date(updatedAt).toLocaleString()}</span>
            </a>
            {APPS.map((app) => (
              <label key={app} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={apps.includes(app)}
                  onChange={(event) => run(() => setApps(id, event.target.checked ? [...apps, app] : apps.filter((other) => other !== app)))}
                />
                {app}
              </label>
            ))}
            <Button variant="secondary" onClick={() => (deleting === id ? run(() => deletePaper(id)) : setDeleting(id))} onBlur={() => setDeleting(undefined)}>
              {deleting === id ? "Delete for good?" : "Delete"}
            </Button>
          </li>
        ))}
      </ul>
    </main>
  );
}

function OpenPaper({ id }: { id: string }) {
  const [opened, setOpened] = useState<{ revision: number; paper: Paper }>();
  const [error, setError] = useState("");
  useEffect(() => {
    let isCurrent = true;
    openPaper(id).then(
      (found) => isCurrent && setOpened(found),
      (reason) => isCurrent && setError(errorText(reason)),
    );
    return () => {
      isCurrent = false;
    };
  }, [id]);
  if (error) return <p className="p-6" role="alert">{error}. <a href="#" className="underline">All papers</a></p>;
  return opened ? <Editing id={id} {...opened} /> : <p className="p-6">Opening…</p>;
}

function Editing({ id, revision, paper }: { id: string; revision: number; paper: Paper }) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const autosave = useMemo(() => {
    let current = revision;
    return new Autosave<Paper>(async (latest) => {
      current = await savePaper(id, current, latest);
    }, setStatus);
  }, [id, revision]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (autosave.status !== "saved") event.preventDefault();
    };
    addEventListener("beforeunload", warn);
    return () => {
      removeEventListener("beforeunload", warn);
      void autosave.flush();
    };
  }, [autosave]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex gap-4 border-b border-border px-4 py-2 text-sm">
        <a href="#" className="underline underline-offset-4">All papers</a>
        <span role={status === "conflict" ? "alert" : "status"} data-save={status}>{STATUS[status]}</span>
      </div>
      <PaperEditor
        className="min-h-0 flex-1"
        initialPaper={paper}
        onChange={(latest) => autosave.change(latest)}
        imageUrl={(file) => imageUrl(id, file)}
        uploadImage={(image) => uploadImage(id, image)}
      />
    </div>
  );
}

function App() {
  const [id, setId] = useState(location.hash.slice(1));
  useEffect(() => {
    const follow = () => setId(location.hash.slice(1));
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);
  return id ? <OpenPaper key={id} id={id} /> : <PaperList />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
