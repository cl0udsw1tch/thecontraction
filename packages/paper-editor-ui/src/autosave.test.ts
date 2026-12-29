import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Autosave, SaveConflict, type SaveStatus } from "./autosave";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function setup(save: (value: string) => Promise<void> = async () => {}) {
  const saves: string[] = [];
  const statuses: SaveStatus[] = [];
  const autosave = new Autosave<string>(
    async (value) => {
      saves.push(value);
      await save(value);
    },
    (status) => statuses.push(status),
  );
  return { autosave, saves, statuses };
}

it("saves the latest value once typing pauses", async () => {
  const { autosave, saves, statuses } = setup();
  autosave.change("a");
  await vi.advanceTimersByTimeAsync(900);
  autosave.change("ab");
  await vi.advanceTimersByTimeAsync(900);
  expect(saves).toEqual([]);
  await vi.advanceTimersByTimeAsync(100);
  expect(saves).toEqual(["ab"]);
  expect(statuses).toEqual(["unsaved", "saving", "saved"]);
});

it("never runs two saves at once", async () => {
  let running = 0;
  let most = 0;
  const { autosave, saves } = setup(async () => {
    most = Math.max(most, ++running);
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    running--;
  });
  autosave.change("a");
  await vi.advanceTimersByTimeAsync(1_500);
  autosave.change("b");
  autosave.change("c");
  void autosave.flush();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(saves).toEqual(["a", "c"]);
  expect(most).toBe(1);
  expect(autosave.status).toBe("saved");
});

it("tries a failed save again, with what was typed since", async () => {
  let fail = true;
  const { autosave, saves } = setup(async () => {
    if (fail) throw new Error("offline");
  });
  autosave.change("a");
  await vi.advanceTimersByTimeAsync(1_000);
  expect(autosave.status).toBe("failed");
  fail = false;
  await vi.advanceTimersByTimeAsync(5_000);
  expect(saves).toEqual(["a", "a"]);
  fail = true;
  autosave.change("b");
  await vi.advanceTimersByTimeAsync(1_000);
  autosave.change("bc");
  fail = false;
  await vi.advanceTimersByTimeAsync(1_000);
  expect(saves).toEqual(["a", "a", "b", "bc"]);
  expect(autosave.status).toBe("saved");
});

it("stops for good after a conflict", async () => {
  const { autosave, saves } = setup(async () => {
    throw new SaveConflict();
  });
  autosave.change("a");
  await vi.advanceTimersByTimeAsync(1_000);
  autosave.change("b");
  await vi.advanceTimersByTimeAsync(60_000);
  expect(saves).toEqual(["a"]);
  expect(autosave.status).toBe("conflict");
});
