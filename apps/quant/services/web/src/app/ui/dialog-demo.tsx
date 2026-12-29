"use client";

import { useState } from "react";
import { Button } from "@thecontraction/ui-components/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@thecontraction/ui-components/dialog";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";

export function DialogDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog open={open} onOpenChange={setOpen} aria-labelledby="demo-dialog-title">
        <DialogHeader>
          <DialogTitle id="demo-dialog-title">New backtest</DialogTitle>
          <DialogDescription>Name the run so you can find it in results later.</DialogDescription>
        </DialogHeader>
        <Field label="Run name" htmlFor="run-name">
          <Input id="run-name" placeholder="spy-iron-condor-45dte" autoFocus />
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="accent" onClick={() => setOpen(false)}>
            Create
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
