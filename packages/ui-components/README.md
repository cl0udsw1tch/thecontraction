# @thecontraction/ui-components

React components and design tokens shared by every app. Built on Tailwind CSS 4 and
`class-variance-authority`. Components ship as TypeScript source, so apps compile them.

## Use it in an app

1. Add the dependency: `"@thecontraction/ui-components": "*"` (it's a workspace package).
2. Next.js: add `transpilePackages: ["@thecontraction/ui-components"]` to `next.config.ts`.
3. In the app's global CSS, after Tailwind:

   ```css
   @import "tailwindcss";
   @import "@thecontraction/ui-components/palette-reset.css"; /* optional: only the semantic colors below */
   @import "@thecontraction/ui-components/theme.css";          /* color tokens, and generates the components' classes */
   ```

4. Import each component from its own path:

   ```tsx
   import { Button } from "@thecontraction/ui-components/button";
   import { cn } from "@thecontraction/ui-components/cn";
   ```

## Components

badge, button, card, dialog, field, input, kbd, label, pager, popover, segmented-control, select, separator,
skeleton, spinner, stat, switch, table, tag-input, textarea, toast, toggle-pill. `dialog` (native `<dialog>`), `pager`,
`popover`, `segmented-control`, `switch`, `tag-input`, `toast` and `toggle-pill` are client components; the rest work in server components.

## Theming

Components only use the semantic colors in `src/theme.css` (`bg`, `surface`, `fg`, `accent`,
`positive`, `negative`, ...). Retheme there, or override a token in the app's own `@theme` block.
