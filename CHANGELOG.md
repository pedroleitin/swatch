# Changelog

All notable changes to this project. The format loosely follows
[Keep a Changelog](https://keepachangelog.com/), and the project is versioned in
`package.json` (currently **3.0.0**).

## [3.0.0]

Rewrite of the palette generator from plain HTML/JS to **React 19 + Vite + Tailwind
CSS 3**, adopting the visual style of the **Grid Gen 2** project. The old version was
preserved under `legacy/`.

### Added

- **Image color extraction** with colorthief (median-cut quantization), draggable
  markers over the image, and real-time extraction.
- **Loupe (magnify)** while dragging markers over the image.
- **SVG parsing from code** (fill/stroke/stop-color in attributes and CSS), avoiding the
  loss of thin strokes that disappear during rasterization.
- **Grayscale image detection** and anchoring of dominant black/white (by pixel
  proportion), to capture prominent background tones.
- **Drop-to-replace:** dragging a new image over the current one replaces it and updates
  the colors.
- **Accordion sidebar** (multi-open) in the Grid Gen 2 style, with Export as the last
  item and open by default.
- **Settings and Preset sections:** *Show labels* toggle, built-in Grid Gen 2 presets,
  and save/delete your own presets (`localStorage`).
- **Color Arrange:** reorders the palette like a rainbow (by hue), with neutrals at the
  end.
- **Circular per-bar color picker** (`.swatch-picker`).
- **`.ASE` export** (binary Adobe Swatch Exchange) and **`.JSON`** (Tailwind config).
- **Subtle shadow on the color group** to separate light colors from the background.
- Rounded corners on the first and last color bars.

### Changed

- **Reorder drag locked to the horizontal axis:** native ghost hidden and a custom
  preview that follows only the X axis.
- **Selection border and drag dashes** now use the theme's neutral color (`--c-text`)
  instead of the yellow accent — replicated for the dark theme.
- Bar number, remove button and texts appear on hover (fixed with *Show labels*).
- The *Close image* button became a compact **X** icon.
- *Show labels* toggle rebuilt in the Grid Gen 2 style.
- Export: `.CSV` replaced with `.JSON` (Tailwind config); 4 buttons in total
  (`.TXT`, `.JSON`, `.CSS`, `.ASE`).
- Sidebar padding/margins adjusted (breathing room around texts and buttons, full-width
  dividers, 16px padding).
- Project UI translated to English.
- Page background without the dots pattern.

### Fixed

- **Color Arrange** classified near-white/black tones as chromatic colors due to HSL
  saturation; switched to RGB chroma to correctly separate neutrals.
- Unwanted file icon on the cursor during drag (drag image swapped for a pre-loaded
  transparent GIF + `dropEffect = "move"`).
- When deleting a color read from an image, the matching marker is removed from the
  preview.
