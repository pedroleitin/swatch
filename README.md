# Grid Palette v3.0

A color palette generator following the visual language of **Grid Gen 2** (light cream
+ dark theme, yellow accent, Outfit / Ubuntu Mono fonts).

Built with **React 19 + Vite + Tailwind CSS 3** — the same stack as Grid Gen 2.

## Run locally

```bash
npm install
npm run dev      # dev server at http://localhost:5173
npm run build    # production build in dist/
npm run preview  # preview the build
```

## Features

- **Manual color:** edit HEX, circular color picker (swatch), RGB/HSL readout.
- **Image extractor:** drop or click to load; draggable markers over the image extract
  colors in real time, with a magnifier (loupe) while dragging; *Auto extract* button.
  SVGs have their colors read straight from the code (fill/stroke/stop-color), which
  preserves thin strokes. Drag a new image over the current one to replace it.
- **Interactive palette:** select, inline HEX editing, per-bar color picker, remove and
  reorder (horizontal drag & drop with a preview locked to the Y axis).
- **Color Arrange:** reorders the palette like a rainbow (by hue), with neutral tones
  pushed to the end.
- **Presets:** built-in Grid Gen 2 presets + save/delete your own presets (persisted in
  `localStorage`).
- **Show labels:** displays a fixed number, HEX, RGB and HSL on each bar.
- **Export:** `.TXT`, `.JSON` (Tailwind config), `.CSS` and `.ASE` (binary Adobe Swatch
  Exchange).
- **Light/dark theme** persisted in `localStorage`.
- **Accordion sidebar** (multi-open), matching the Grid Gen 2 pattern.

## Structure

```
src/
  main.jsx                 # React entry point
  index.css                # theme tokens + component classes (Grid Gen 2 style)
  App.jsx                  # palette state, theme, export, layout
  components/
    ColorBar.jsx           # color bar (selection, editing, drag & drop, swatch)
    ImageExtractor.jsx     # dropzone, canvas, markers, loupe, SVG parsing
  utils/
    color.js               # color conversions + .ase file generator
legacy/                    # previous plain HTML/CSS/JS version (backup)
```

## Documentation

- [`CLAUDE.md`](./CLAUDE.md) / [`COPILOT.md`](./COPILOT.md) — guide for AI agents.
- [`CHANGELOG.md`](./CHANGELOG.md) — change history.
- [`BACKLOG.md`](./BACKLOG.md) — pending work.
