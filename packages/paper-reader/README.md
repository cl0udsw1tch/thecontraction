# @thecontraction/paper-reader

React components that display a paper: the document defined by `@thecontraction/paper-contracts`. Any app can show papers with this package alone. It knows nothing about the editor or its API.

## Use it in an app

1. Set up [`ui-components`](../ui-components/README.md) (the Previous/Next bar comes from it).
2. Add the dependency `"@thecontraction/paper-reader": "*"`, and add it to `transpilePackages` in `next.config.ts`. Build the contracts package first: `npm run build -w @thecontraction/paper-contracts`.
3. In the app's global CSS, after `ui-components`: `@import "@thecontraction/paper-reader/paper.css";`
4. Show a paper:

   ```tsx
   import { PaperView } from "@thecontraction/paper-reader";

   <PaperView paper={paperSchema.parse(json)} imageUrl={(file) => `/papers/${id}/files/${file}`} />
   ```

## Components

The [`paper-editor-ui`](../paper-editor-ui/README.md) uses `PaperSection` for its preview, and `Maths`, `mathsHtml` and `pictureClass` so a formula or figure looks the same everywhere.

- `PaperView`: the whole paper, one top-level section at a time, with Previous and Next. Following a reference opens the section it is in. With `contents` it also lists the sections, beside the page or above it on a narrow screen. Rendered from a server component, the sections and maths are plain HTML, and KaTeX is not sent to the browser.
- `FitEquations`: put it around formulas shown outside a paper with `Maths`, so that they fit. `FormattedText` shows paragraphs that aren't in a paper.
- `PaperSection`: one top-level section as a page, without the bar. For an editor's preview.

Each node's element has `data-node-id`, so a host can tell what was clicked, and the id given by `nodeElementId(id)`.

## Colours

The page follows the `color-scheme` of the app: `dark` gives a dark page in the app's own colours, `light` gives white paper. Set it on `html`.

- An SVG figure gets a dark version: light and dark swap, and colours keep their hue. CSS can't tell that filter which scheme is on, so **a light theme also has to set `--paper-drawing-filter: none`** (no app has one yet).
- Other pictures keep their own colours, on white.

## Good to know

- Nothing scrolls sideways to show an equation. One that is too wide wraps at `=`, `+` and the like; what can't wrap (`align`, `cases`, a tag) is made smaller to fit, in the browser.

- Pass a valid paper. Problems an author should fix still display: a broken reference reads "??", a missing image says so. `checkPaper` in the contracts package lists them.
- Raw TeX shows as its source, since KaTeX only does maths.
- Tags are never shown.
- Real page sizes and PDF are not handled here.
