import { useEffect, type RefObject } from "react";
import type { Place } from "../document/structure";

export interface DragActions {
  /** Whether the box may go inside a statement. */
  fitsInside: (id: string) => boolean;
  /** The box and everything that moves with it. */
  group: (id: string) => ReadonlySet<string>;
  dropAt: (id: string, place: Place) => void;
  dropOnOutline: (id: string, targetId: string) => void;
}

const EDGE = 60;
/** Pixels per millisecond. */
const SPEED = 0.6;

/**
 * Dragging a box by its grip, to a space between boxes or onto something in the outline. Works on the elements directly:
 * nothing about the paper changes until the box is dropped. `data-drop` marks where it would go.
 */
export function useBoxDrag(root: RefObject<HTMLElement | null>, actions: RefObject<DragActions>) {
  useEffect(() => {
    const element = root.current!;
    let stop: (() => void) | null = null;

    const onPointerDown = (event: PointerEvent) => {
      const grip = (event.target as Element).closest<HTMLElement>("[data-grip]");
      const pane = grip?.closest<HTMLElement>(".pe-write");
      const id = grip?.closest<HTMLElement>("[data-box-id]")?.dataset.boxId;
      if (!grip || !pane || !id || event.button !== 0 || stop) return;
      event.preventDefault();
      grip.setPointerCapture(event.pointerId);

      const group = actions.current.group(id);
      const fitsInside = actions.current.fitsInside(id);
      const moving = [...pane.querySelectorAll<HTMLElement>("[data-box-id]")].filter((box) => group.has(box.dataset.boxId!));
      moving.forEach((box) => (box.dataset.dragging = ""));
      let target: HTMLElement | null = null;
      let pointer = { x: event.clientX, y: event.clientY };
      let hasMoved = false;

      const mark = (next: HTMLElement | null) => {
        if (next === target) return;
        delete target?.dataset.drop;
        target = next;
        if (target) target.dataset.drop = "";
      };
      const aim = () => {
        const row = document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLElement>("[data-outline-id]");
        if (row && element.contains(row)) return mark(group.has(row.dataset.outlineId!) ? null : row);
        if (pointer.x < pane.getBoundingClientRect().left) return mark(null);
        let nearest: HTMLElement | null = null;
        let distance = Infinity;
        for (const gap of pane.querySelectorAll<HTMLElement>("[data-gap-index]")) {
          if (gap.dataset.gapInside && !fitsInside) continue;
          const { top, height } = gap.getBoundingClientRect();
          const away = Math.abs(pointer.y - top - height / 2);
          if (away < distance) [nearest, distance] = [gap, away];
        }
        mark(nearest);
      };
      const onMove = (move: PointerEvent) => {
        pointer = { x: move.clientX, y: move.clientY };
        hasMoved ||= Math.hypot(pointer.x - event.clientX, pointer.y - event.clientY) > 4;
        if (hasMoved) aim();
      };
      let frame = 0;
      let lastFrame = performance.now();
      const scroll = (now: number) => {
        const distance = SPEED * Math.min(50, Math.max(0, now - lastFrame));
        lastFrame = now;
        const { top, bottom } = pane.getBoundingClientRect();
        const step = pointer.y < top + EDGE ? -distance : pointer.y > bottom - EDGE ? distance : 0;
        if (hasMoved && step !== 0 && !target?.dataset.outlineId) {
          pane.scrollTop += step;
          aim();
        }
        frame = requestAnimationFrame(scroll);
      };
      frame = requestAnimationFrame(scroll);

      const finish = (drop: boolean) => {
        cancelAnimationFrame(frame);
        grip.removeEventListener("pointermove", onMove);
        grip.removeEventListener("pointerup", onUp);
        grip.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey, true);
        moving.forEach((box) => delete box.dataset.dragging);
        const { outlineId, gapIndex, gapInside } = target?.dataset ?? {};
        mark(null);
        stop = null;
        if (!drop) return;
        if (outlineId !== undefined) actions.current.dropOnOutline(id, outlineId);
        else if (gapIndex !== undefined) actions.current.dropAt(id, { index: Number(gapIndex), inside: gapInside !== undefined });
      };
      const onUp = () => finish(hasMoved);
      const onCancel = () => finish(false);
      const onKey = (key: KeyboardEvent) => {
        if (key.key !== "Escape") return;
        key.stopPropagation();
        finish(false);
      };
      grip.addEventListener("pointermove", onMove);
      grip.addEventListener("pointerup", onUp);
      grip.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKey, true);
      stop = onCancel;
    };

    element.addEventListener("pointerdown", onPointerDown);
    return () => {
      element.removeEventListener("pointerdown", onPointerDown);
      stop?.();
    };
  }, [root, actions]);
}
