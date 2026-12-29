"use client";

import type { Writing } from "@thecontraction/journal-contracts";
import { FitEquations, Maths } from "@thecontraction/paper-reader";
import { Button } from "@thecontraction/ui-components/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@thecontraction/ui-components/dialog";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { Textarea } from "@thecontraction/ui-components/textarea";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { changeDetails } from "@/lib/browser-api";

/** What the list of articles shows beside the title. */
export function DetailsDialog({ article, onClose }: { article: Writing; onClose: () => void }) {
  const router = useRouter();
  const [summary, setSummary] = useState(article.summary);
  const [formula, setFormula] = useState(article.formula);
  const [problem, setProblem] = useState<string>();
  const [isBusy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await changeDetails(article.id, { summary, formula });
      router.refresh();
      onClose();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()} aria-label="In the list of articles" className="max-w-xl">
      <DialogHeader>
        <DialogTitle>In the list of articles</DialogTitle>
        {article.isPublished && <DialogDescription>Readers see a change here as soon as you save it.</DialogDescription>}
      </DialogHeader>
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Field label="Summary" htmlFor="summary" hint={article.kind === "pdf" ? undefined : "Left empty, the list shows how the article begins."}>
          <Textarea id="summary" rows={3} maxLength={1000} aria-describedby="summary-message" value={summary} onChange={(event) => setSummary(event.target.value)} className="text-base" />
        </Field>
        <Field label="Formula, in TeX" htmlFor="formula" hint="Stands in for a picture. Left empty, the list shows the article's first figure, if it has one.">
          <Input id="formula" maxLength={500} spellCheck={false} autoComplete="off" aria-describedby="formula-message" value={formula} onChange={(event) => setFormula(event.target.value)} className="h-10 font-mono" />
        </Field>
        {formula.trim() !== "" && (
          <FitEquations className="cover text-center text-3xl">
            <Maths tex={formula} display />
          </FitEquations>
        )}
        {problem !== undefined && (
          <p role="alert" className="text-sm text-negative">
            {problem}
          </p>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isBusy}>
            Save
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
