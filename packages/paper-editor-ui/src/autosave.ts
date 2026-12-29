export type SaveStatus = "saved" | "unsaved" | "saving" | "failed" | "conflict";

/** Thrown by `save` when someone else saved first. */
export class SaveConflict extends Error {}

/**
 * Saves the latest value after a pause in changes, one save at a time. A failed save is tried again; after a
 * conflict nothing more is saved, because this copy started from an old one.
 */
export class Autosave<T> {
  private pending: { value: T } | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: Promise<void> | null = null;
  status: SaveStatus = "saved";

  constructor(
    private readonly save: (value: T) => Promise<void>,
    private readonly onStatus: (status: SaveStatus) => void,
    private readonly pause = 1_000,
    private readonly retryAfter = 5_000,
  ) {}

  change(value: T) {
    if (this.status === "conflict") return;
    this.pending = { value };
    if (this.running) return;
    this.set("unsaved");
    this.schedule(this.pause);
  }

  /** Saves now what is not saved yet. Resolves when nothing is left to save, or a save failed. */
  async flush(): Promise<void> {
    clearTimeout(this.timer);
    this.running ??= this.run().finally(() => (this.running = null));
    await this.running;
  }

  private async run() {
    while (this.pending) {
      const saving = this.pending;
      this.pending = null;
      this.set("saving");
      try {
        await this.save(saving.value);
      } catch (error) {
        if (error instanceof SaveConflict) {
          this.pending = null;
          this.set("conflict");
          return;
        }
        this.pending ??= saving;
        this.set("failed");
        this.schedule(this.retryAfter);
        return;
      }
    }
    if (this.status !== "conflict") this.set("saved");
  }

  private schedule(delay: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  private set(status: SaveStatus) {
    if (this.status === status) return;
    this.status = status;
    this.onStatus(status);
  }
}
