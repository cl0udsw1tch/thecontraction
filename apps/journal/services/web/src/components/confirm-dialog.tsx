"use client";

import { Button } from "@thecontraction/ui-components/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@thecontraction/ui-components/dialog";
import { useState } from "react";

type ConfirmDialogProps = {
  title: string;
  text: string;
  action: string;
  cancel?: string;
  isDanger?: boolean;
  /** The dialog closes when it is done. When it fails, the message is shown and it stays open. */
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
};

/** Asks before doing something. Shown for as long as it is rendered. */
export function ConfirmDialog({ title, text, action, cancel = "Cancel", isDanger = false, onConfirm, onClose }: ConfirmDialogProps) {
  const [isBusy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()} aria-label={title}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{text}</DialogDescription>
      </DialogHeader>
      {problem !== undefined && (
        <p role="alert" className="text-sm text-negative">
          {problem}
        </p>
      )}
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          {cancel}
        </Button>
        <Button variant={isDanger ? "danger" : "primary"} loading={isBusy} onClick={() => void confirm()}>
          {action}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
