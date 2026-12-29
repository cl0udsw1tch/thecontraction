# @thecontraction/paper-editor-ui

A React editor for papers: the document defined by `@thecontraction/paper-contracts`. A paper is edited as boxes (sections, paragraphs, theorems, equations, ...) beside a preview drawn by [`paper-reader`](../paper-reader/README.md). It knows nothing about any app or API: the app loads, saves and stores images.

## Use it in an app

1. Set up [`ui-components`](../ui-components/README.md) and [`paper-reader`](../paper-reader/README.md).
2. Add the dependency `"@thecontraction/paper-editor-ui": "*"`, and add it to `transpilePackages` in `next.config.ts`.
3. In the app's global CSS, after `paper-reader`: `@import "@thecontraction/paper-editor-ui/paper-editor.css";`
4. In a client component, inside an element that has a height:

   ```tsx
   <PaperEditor
     initialPaper={paper}
     onChange={save}
     imageUrl={(file) => `/papers/${id}/files/${file}`}
     uploadImage={async (file) => (await upload(id, file)).name}
   />
   ```

- `initialPaper` must be valid (`paperSchema.parse`) and is read once. Give the editor a new `key` to load another paper.
- `onChange` gets a valid paper after every change, also while typing, so the app should wait for a pause before saving. `Autosave` does that: it saves one version at a time, tries again after a failure, and stops when `save` throws `SaveConflict`.
- `uploadImage` stores an image and gives back the name to keep in the paper. If it throws, its message is shown. Without it, images can't be chosen.

`FormattedTextInput` is the text box by itself, for text that isn't in a paper: paragraphs with bold, italic and maths.

## How it is built

```
src/document/     operations on a paper: pure functions, no React
src/state/        the current paper, undo, what is open, minimized and shown
src/text-field/   formatted text with maths and reference boxes in it (ProseMirror)
src/boxes/        the boxes, the menu between them, dragging
src/outline/      the sidebar
src/preview/      paper-reader, with a click opening a box
src/autosave.ts   when to save; how is up to the app
dev/              a page with a sample paper, and one that saves through paper-editor-api
```

- **The paper is the state.** Every operation in `document/` takes a paper and gives back a valid one, or the reason it can't be done. Undo is a list of past papers.
- Operations that move or add boxes work on the paper as a flat list of rows (`rows.ts`), because where a box belongs follows from what is above it. The list never leaves the operation.
- **ProseMirror only edits text.** One small editor per field; its schema allows exactly what the paper allows there. Boxes, nesting, Enter and Backspace at the edge of a box are ours. Nothing outside `text-field/` imports it.
- What is unfinished (a blank author, a half-typed tag) stays in its field and never reaches the paper.
- Styles are plain CSS with the prefix `pe-`, using the tokens of `ui-components`.

## Develop

From this folder, after `npm run build -w @thecontraction/paper-contracts` in the repo root:

- `npm run dev`: the sample paper on http://localhost:5120
- http://localhost:5120/papers.html: papers kept in [paper-editor-api](../../apps/paper-editor/README.md), which must be running
- `npm test`: the operations, including random sequences of them, and `Autosave`
- `npm run test:browser`: the editor in Chromium, Firefox and WebKit. First `npx playwright install`. Where WebKit's system libraries are missing, run the tests in Playwright's Docker image: `npm run test:webkit:docker`
