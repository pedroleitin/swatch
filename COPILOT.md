# COPILOT.md — Grid Palette

Guide for GitHub Copilot / AI agents in this repository.

> Project instructions are shared across agents. The canonical content lives in
> [`CLAUDE.md`](./CLAUDE.md) — read it first. This file summarizes the essentials.

## TL;DR

- **Project:** color palette generator in the visual style of **Grid Gen 2**.
- **Stack:** React 19 + Vite 7 + Tailwind CSS 3 + colorthief. No TS, tests or lint.
- **Language:** reply to the user in **Brazilian Portuguese**.
- **Validate:** `npm run build` after any code change (the only automated check).
  Visual verification via `playwright-core` (headless Chrome).
- **Style:** use CSS tokens from `src/index.css` (`--c-*`); never hardcode UI colors.
  Replicate Grid Gen 2 components when they exist.

## Commands

```bash
npm install
npm run dev      # http://localhost:5173 (hot reload)
npm run build    # dist/ — run to validate
npm run preview
```

## Code map

| File | Responsibility |
| --- | --- |
| `src/App.jsx` | Palette state, theme, presets, export, sidebar accordion |
| `src/components/ColorBar.jsx` | Color bar: selection, editing, remove, horizontal drag, swatch |
| `src/components/ImageExtractor.jsx` | Dropzone, canvas, markers, loupe, SVG parsing |
| `src/utils/color.js` | Color conversions + `.ase` generator |
| `src/index.css` | Theme tokens + component classes |

For architecture details (horizontal drag, raster vs SVG extraction, Color Arrange,
`openAccordion` as a `Set`), see `CLAUDE.md`.
