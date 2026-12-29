const icon = (path: string, size = 18) =>
  function Icon() {
    return (
      <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <path d={path} />
      </svg>
    );
  };

export const UpIcon = icon("M9 15V4M4 8l5-5 5 5");
export const DownIcon = icon("M9 3v11M4 10l5 5 5-5");
export const DuplicateIcon = icon("M6 6h9v9H6zM12 3H3v9");
export const DeleteIcon = icon("M3 5h12M7 5V3h4v2M5 5l1 10h6l1-10");
export const ChevronIcon = icon("M7 4l5 5-5 5");
export const UndoIcon = icon("M7 3 3 7l4 4M3 7h8a4 4 0 0 1 0 8H7");
export const RedoIcon = icon("m11 3 4 4-4 4M15 7H7a4 4 0 0 0 0 8h4");
export const OutlineIcon = icon("M3 4.5h12M6 9h9M6 13.5h9");
export function GripIcon() {
  return (
    <svg width="16" height="16" fill="currentColor" aria-hidden>
      <path d="M4 2h3v3H4zM9 2h3v3H9zM4 7h3v3H4zM9 7h3v3H9zM4 12h3v3H4zM9 12h3v3H9z" />
    </svg>
  );
}
