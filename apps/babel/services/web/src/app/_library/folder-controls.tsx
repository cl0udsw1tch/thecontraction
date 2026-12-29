import { Button } from "@thecontraction/ui-components/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@thecontraction/ui-components/dialog";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { Popover } from "@thecontraction/ui-components/popover";
import { Select } from "@thecontraction/ui-components/select";
import { useState } from "react";
import { changeFolder, createFolder, deleteFolder } from "@/lib/browser-api";
import { withFoldersInside, type FolderRow } from "@/lib/folders";

type FolderDialogProps = {
  rows: FolderRow[];
  /** The folder to change. Without it, a new one is made. */
  folder?: FolderRow;
  /** Where a new folder goes unless something else is chosen. */
  inside: string | null;
  onClose: () => void;
  onSaved: () => void;
};

export function FolderDialog({ rows, folder, inside, onClose, onSaved }: FolderDialogProps) {
  const [name, setName] = useState(folder?.name ?? "");
  const [parentId, setParentId] = useState(folder ? folder.parentId : inside);
  const [error, setError] = useState<string>();
  const [isSaving, setSaving] = useState(false);
  const own = folder ? withFoldersInside(rows, folder.id) : new Set<string>();

  const save = async () => {
    if (name.trim() === "") return setError("Give the folder a name.");
    setSaving(true);
    try {
      await (folder ? changeFolder(folder.id, { name, parentId }) : createFolder({ name, parentId }));
      onSaved();
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose} aria-label={folder ? "Folder" : "New folder"}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <DialogTitle>{folder ? "Rename or move folder" : "New folder"}</DialogTitle>
        <Field label="Name" htmlFor="folder-name" error={error}>
          <Input id="folder-name" autoFocus autoComplete="off" maxLength={100} value={name} aria-invalid={error !== undefined} aria-describedby={error ? "folder-name-message" : undefined} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Inside" htmlFor="folder-parent">
          <Select id="folder-parent" value={parentId ?? ""} onChange={(event) => setParentId(event.target.value || null)}>
            <option value="">No other folder</option>
            {rows
              .filter(({ id }) => !own.has(id))
              .map(({ id, path }) => (
                <option key={id} value={id}>
                  {path}
                </option>
              ))}
          </Select>
        </Field>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSaving}>
            {folder ? "Save" : "Add folder"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

type FolderMenuProps = { folder: FolderRow; rows: FolderRow[]; run: (action: () => Promise<unknown>) => Promise<void>; onDeleted: () => void };

export function FolderMenu({ folder, rows, run, onDeleted }: FolderMenuProps) {
  const [asking, setAsking] = useState<"change" | "delete" | null>(null);
  const stop = () => setAsking(null);
  return (
    <>
      <Popover label={`More for the folder ${folder.name}`} trigger={<span className="text-xl leading-none">⋯</span>} className="right-auto left-0 max-sm:right-0 max-sm:left-auto">
        {(close) => (
          <>
            <Button
              variant="secondary"
              onClick={() => {
                close();
                setAsking("change");
              }}
            >
              Rename or move…
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                close();
                setAsking("delete");
              }}
            >
              Delete…
            </Button>
          </>
        )}
      </Popover>
      {asking === "change" && <FolderDialog rows={rows} folder={folder} inside={null} onClose={stop} onSaved={() => void run(async () => {})} />}
      <Dialog open={asking === "delete"} onOpenChange={stop} aria-label="Delete folder">
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">Delete the folder “{folder.name}”?</DialogTitle>
          <DialogDescription>Its papers are kept: they move to “Not in a folder”. Folders inside it move up.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" onClick={stop}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              stop();
              void run(async () => {
                await deleteFolder(folder.id);
                onDeleted();
              });
            }}
          >
            Delete folder
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
