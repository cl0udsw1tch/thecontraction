import { Button } from "@thecontraction/ui-components/button";
import { BOX_GROUPS, BOX_NAMES } from "../document/box-types";
import { addBox, canAdd, type Place } from "../document/structure";
import { useEditor } from "../state/editor-context";

/**
 * The space between two boxes: click it to add a box there, or drop a box on it. `text` makes it a visible button.
 * `isAboveSection`: anything but a section would end up in the section before, which isn't shown.
 */
export function AddBox({ place, text, isAboveSection = false, className = "" }: { place: Place; text?: string; isAboveSection?: boolean; className?: string }) {
  const { state, dispatch, rows } = useEditor();
  const { index, inside } = place;
  const isOpen = state.addingAt?.index === index && state.addingAt.inside === inside;
  return (
    <>
      <div className={`pe-gap ${className}`} data-gap-index={index} data-gap-inside={inside || undefined}>
        <button type="button" aria-label={text ? undefined : "Add a box here"} aria-expanded={isOpen} onClick={() => dispatch({ type: "addAt", place: isOpen ? null : place })}>
          {text ?? "+"}
        </button>
      </div>
      {isOpen && (
        <div className="pe-menu" role="group" aria-label="Type of box">
          {BOX_GROUPS.map(({ name, types }) => {
            const allowed = types.filter((type) => (!isAboveSection || type === "section") && canAdd(rows, state.paper, type, place));
            return (
              allowed.length > 0 && (
                <div key={name}>
                  <span>{name}</span>
                  {allowed.map((type) => (
                    <Button key={type} variant="secondary" onClick={() => dispatch({ type: "change", operation: (paper) => addBox(paper, type, place) })}>
                      {BOX_NAMES[type]}
                    </Button>
                  ))}
                </div>
              )
            );
          })}
        </div>
      )}
    </>
  );
}
