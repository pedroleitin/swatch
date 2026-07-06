# CLAUDE.md — Grid Palette

Guide for AI agents (Claude/Copilot) working in this repository. The user's global
preferences live in the top-level `CLAUDE.md`; this file covers what is specific to the
project.

## What it is

A color palette generator that follows the visual language of the reference project
**Grid Gen 2** (light cream + dark theme, yellow accent `#ffc800`, Outfit / Ubuntu Mono
fonts). Migrated from plain HTML/JS to the same stack as Grid Gen 2.

## Stack

- **React 19** + **Vite 7** + **Tailwind CSS 3**
- **colorthief** — median-cut quantization for extracting colors from raster images
- No TypeScript, no test runner, no configured linter

## Commands

```bash
npm install
npm run dev      # dev server with hot reload at http://localhost:5173
npm run build    # production build in dist/ (use to validate changes)
npm run preview  # preview the build
```

**Always run `npm run build` after changing code** — it is the only automated check
available. There are no tests or lint.

## Conventions

- **Language:** reply to the user in **Brazilian Portuguese**. Code comments in
  Portuguese, short, and only when they clarify something non-obvious.
- **Visual style:** replicate Grid Gen 2. Before inventing a component, check how it is
  built there (`../GRID-GEN-2/src/App.jsx`).
- **Theme tokens:** use the CSS vars from `src/index.css` (`--c-bg`, `--c-panel`,
  `--c-text`, `--c-border-light`, `--c-border-medium`, `--c-btn-bg`, `--c-accent`).
  Never hardcode UI colors — they change between light/dark. `--c-text` is the neutral
  color used for selection borders and drag (do not use the yellow accent there).
- **Smallest possible change** that solves the request, in the style of existing code.

## Visual verification

Done with `playwright-core` (headless Chrome via `channel: "chrome"`) in the session
folder. Standard setup:

```js
import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
await p.addInitScript(() => localStorage.clear()); // clean state
await p.goto("http://localhost:5173/", { waitUntil: "networkidle" });
```

Clean up temporary screenshots/scripts when done.

## Architecture

```
src/
  main.jsx                 # React entry point
  index.css                # theme tokens + component classes (Grid Gen 2 style)
  App.jsx                  # palette state, theme, presets, export, sidebar accordion
  components/
    ColorBar.jsx           # color bar: selection, inline editing, remove, horizontal drag, swatch
    ImageExtractor.jsx     # dropzone, canvas, markers, loupe, SVG parsing
  utils/
    color.js               # color conversions (hex/rgb/hsl) + .ase generator
legacy/                    # previous plain HTML/CSS/JS version (backup)
```

### Key state points (App.jsx)

- `palette` — array of HEX; `MAX_COLORS = 12`; 5-color `DEFAULT_PALETTE`.
- `selectedIndex` — active bar.
- `openAccordion` — a **`Set`** of open sections (multi-open). Sidebar order:
  Manual color → Image extractor → Preset → Settings → **Export (last)**.
- `savedPresets` — persisted in `localStorage` (`gp-presets`). `GRID_GEN_PRESETS` are
  the built-in Grid Gen 2 presets.
- Theme (`gp-theme`) and `showLabels` (`gp-show-labels`) also in `localStorage`.
- `extractorRef` — ref to `ImageExtractor` (forwardRef); `removeColor` calls
  `removeMarkerAt(index)` to remove the matching marker in the preview.

### ColorBar

- Reorder drag is **horizontal**: the native ghost is hidden (a pre-loaded transparent
  1×1 GIF image) and a custom preview (`.drag-ghost`) follows only the X axis, locked on
  Y. Reorder still happens via native drag-and-drop.
- Number, remove button (solid X) and texts appear on hover; with `showLabels` on, they
  are always visible.
- Each bar has a circular color picker (`.swatch-picker`).

### ImageExtractor

- **Raster (PNG/JPG):** `getPalette` (colorthief) → filters background, detects
  grayscale images (RGB chroma), anchors dominant black/white by pixel proportion.
- **SVG:** reads the file **code** (`parseSvgColors`) — fill/stroke/stop-color in
  attributes and CSS — instead of rasterizing, so it does not lose thin strokes. It only
  rasterizes for the preview and marker positioning.
- Markers `{id, xPct, yPct, color}`; loupe (magnify) while dragging; drop-to-replace.

### Color Arrange

Sorts the palette like a rainbow using **RGB chroma** (`(max−min)/255`) to separate
colors from neutrals — do not use HSL saturation, which spikes on very light/dark tones
(already-fixed bug). Colors by hue; neutrals at the end by luminosity.

## Git

Commit/push only when the user explicitly asks. Commit trailer per global preference.
