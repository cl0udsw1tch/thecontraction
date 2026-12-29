# @thecontraction/paper-contracts

The document format of a paper: types, validation, numbering, and a check for broken references. Used by [`paper-editor-ui`](../paper-editor-ui/README.md), [`paper-reader`](../paper-reader/README.md) and paper-editor-api.

```
src/text.ts        text inside a block: text, inline maths, references, display maths
src/paper.ts       blocks, statements, sections, the paper: the source of truth for the format
src/tree.ts        walkPaper, findNode, and section / subsection / subsubsection from depth
src/numbering.ts   numberPaper: "2.1", "3"; labelPaper: "Theorem 2", "(1)"
src/check.ts       checkPaper: broken references, missing images
```

- Every app that shows or edits papers uses this package, and so does [paper-editor-api](../../apps/paper-editor/README.md). It depends only on zod and must stay free of rendering, UI and server code. The HTTP protocol of the API is not in it: each client keeps its own copy of that.
- A paper is a tree. A subsection is a section inside a section; its level is its depth and is never stored.
- Every node has an `id` and `tags`. Tags are for the importing app; nothing here gives them meaning.
- Derived, never stored: numbers, the text of a reference, pages, editor state. A figure only names a file.
- TeX appears only in maths and `rawTex`. All other text is stored as typed.
- The schema rejects what no paper may be. `checkPaper` reports what an author should fix; that never stops a save.
- Any change to the shape needs a new `schemaVersion` and an upgrade from the old one.

Development servers read its source (the `development` export). Everything else, type checks included, reads `dist/`, so build it after a change: `npm run build -w @thecontraction/paper-contracts`. Its files import each other as `./name.ts`, which Next needs; the compiler writes `.js`. Tests: `npm test -w @thecontraction/paper-contracts`.
