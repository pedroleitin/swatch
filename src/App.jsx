import { useEffect, useRef, useState } from "react";
import ColorBar from "./components/ColorBar.jsx";
import ImageExtractor from "./components/ImageExtractor.jsx";
import {
  hexToRGBString,
  hexToHSLString,
  hexToHSL,
  hexToRGB,
  isValidHex,
  buildASE,
  downloadBlob,
} from "./utils/color.js";

const DEFAULT_PALETTE = ["#F0EDE6", "#5B8266", "#E9C46A", "#E76F51", "#414141"];
const MAX_COLORS = 12;

// Presets de cores do Grid Gen 2.
const GRID_GEN_PRESETS = [
  ["#67432A", "#FF0101", "#FF9D00", "#FFFFFF"],
  ["#404040", "#5BA4A7", "#FF3701", "#F2EDE7"],
  ["#1C3EC0", "#3A6AD4", "#7AAAE8", "#F0F2FA"],
];

function AccordionItem({ id, title, open, onToggle, children }) {
  return (
    <div
      className="shrink-0"
      style={{ borderBottom: "1px solid var(--c-border-light)" }}
    >
      <button
        onClick={() => onToggle(id)}
        className="w-full px-4 py-4 flex items-center justify-between bg-transparent border-none cursor-pointer"
      >
        <span
          className="text-sm font-medium"
          style={{ color: "var(--c-text)", opacity: 0.6 }}
        >
          {title}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--c-text)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
            flexShrink: 0,
            opacity: 0.6,
          }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div
        style={{
          display: "grid",
          gridTemplateRows: open ? "1fr" : "0fr",
          transition: "grid-template-rows 0.2s ease",
        }}
      >
        <div style={{ overflow: "hidden" }}>
          <div className="px-4 pb-6 flex flex-col gap-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [palette, setPalette] = useState([...DEFAULT_PALETTE]);
  const [selectedIndex, setSelectedIndex] = useState(1);
  const [hexField, setHexField] = useState(DEFAULT_PALETTE[1]);
  const [dark, setDark] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [savedPresets, setSavedPresets] = useState([]);
  const [openAccordion, setOpenAccordion] = useState(() => new Set(["manual", "export"]));
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const extractorRef = useRef(null);

  const toggleAccordion = (id) =>
    setOpenAccordion((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Tema ---------------------------------------------------------------------
  useEffect(() => {
    const saved = localStorage.getItem("gp-theme") === "dark";
    setDark(saved);
    setShowLabels(localStorage.getItem("gp-show-labels") === "true");
    try {
      const p = JSON.parse(localStorage.getItem("gp-presets") || "[]");
      if (Array.isArray(p)) setSavedPresets(p);
    } catch {
      /* ignora presets corrompidos */
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("gp-show-labels", showLabels ? "true" : "false");
  }, [showLabels]);

  useEffect(() => {
    if (dark) document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    localStorage.setItem("gp-theme", dark ? "dark" : "light");
  }, [dark]);

  // Sincroniza o campo HEX com a cor selecionada -----------------------------
  useEffect(() => {
    const c = palette[selectedIndex];
    if (c) setHexField(c.toUpperCase());
  }, [selectedIndex, palette]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  const selectedColor = palette[selectedIndex] || "#000000";

  // Ações de cor -------------------------------------------------------------
  const updateColorAt = (index, color) => {
    setPalette((prev) => prev.map((c, i) => (i === index ? color : c)));
  };

  const handleHexChange = (value) => {
    setHexField(value.toUpperCase());
    if (isValidHex(value)) updateColorAt(selectedIndex, value.toUpperCase());
  };

  const handlePickerChange = (value) => {
    const v = value.toUpperCase();
    setHexField(v);
    updateColorAt(selectedIndex, v);
  };

  const addManualColor = () => {
    const color = hexField.trim().toUpperCase();
    if (!isValidHex(color)) {
      showToast("Invalid HEX format");
      return;
    }
    setPalette((prev) => {
      const next = [...prev, color];
      if (next.length > MAX_COLORS) next.shift();
      setSelectedIndex(next.length - 1);
      return next;
    });
    showToast("Color added to palette");
  };

  const removeColor = (index) => {
    setPalette((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== index);
      setSelectedIndex((si) => Math.min(si, next.length - 1));
      return next;
    });
    // Remove também o marcador correspondente no preview da imagem.
    if (extractorRef.current) extractorRef.current.removeMarkerAt(index);
  };

  const reorder = (from, to) => {
    setPalette((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setSelectedIndex(to);
    showToast("Palette reordered");
  };

  const arrangeColors = () => {
    setPalette((prev) => {
      if (prev.length < 2) return prev;
      // Ordena como um arco-íris. Usa croma em RGB (mais robusto que a
      // saturação HSL, que dispara em tons muito claros/escuros) para
      // separar neutros (cinza/preto/branco) das cores.
      const CHROMA_MIN = 0.12;
      const info = (hex) => {
        const [r, g, b] = hexToRGB(hex);
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const chroma = (max - min) / 255;
        const { h, l } = hexToHSL(hex);
        return { chromatic: chroma >= CHROMA_MIN, h, l };
      };
      return [...prev].sort((a, b) => {
        const ia = info(a);
        const ib = info(b);
        if (ia.chromatic !== ib.chromatic) return ia.chromatic ? -1 : 1;
        if (!ia.chromatic) return ib.l - ia.l; // neutros: claro → escuro
        if (Math.round(ia.h) !== Math.round(ib.h)) return ia.h - ib.h;
        return ib.l - ia.l;
      });
    });
    setSelectedIndex(0);
    showToast("Colors arranged");
  };

  const setPaletteFromImage = (colors) => {
    if (!colors.length) return;
    setPalette(colors.slice(0, MAX_COLORS));
    setSelectedIndex(Math.min(colors.length, MAX_COLORS) - 1);
  };

  const resetPalette = () => {
    setPalette([...DEFAULT_PALETTE]);
    setSelectedIndex(1);
  };

  // Presets ------------------------------------------------------------------
  const applyPreset = (colors) => {
    if (!colors.length) return;
    setPalette(colors.slice(0, MAX_COLORS));
    setSelectedIndex(0);
    showToast("Preset applied");
  };

  const saveCurrentPreset = () => {
    setSavedPresets((prev) => {
      const next = [...prev, [...palette]];
      localStorage.setItem("gp-presets", JSON.stringify(next));
      return next;
    });
    showToast("Preset saved");
  };

  const deletePreset = (idx) => {
    setSavedPresets((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      localStorage.setItem("gp-presets", JSON.stringify(next));
      return next;
    });
  };

  // Export -------------------------------------------------------------------
  const exportPalette = (format) => {
    if (!palette.length) {
      showToast("Empty palette");
      return;
    }
    const base = `grid-palette-${new Date().toISOString().slice(0, 10)}`;

    if (format === "ase") {
      downloadBlob(buildASE(palette), `${base}.ase`, "application/octet-stream");
      showToast("Exported as ASE");
      return;
    }

    let content = "";
    let filename = base;
    let mime = "text/plain";

    switch (format) {
      case "txt":
        content = palette.join("\n");
        filename += ".txt";
        break;
      case "json": {
        const obj = palette.map((c, i) => ({
          index: i + 1,
          hex: c,
          rgb: hexToRGBString(c),
          hsl: hexToHSLString(c),
        }));
        content = JSON.stringify(obj, null, 2);
        filename += ".json";
        mime = "application/json";
        break;
      }
      case "css":
        content =
          ":root {\n" +
          palette.map((c, i) => `  --grid-color-${i + 1}: ${c};`).join("\n") +
          "\n}";
        filename += ".css";
        mime = "text/css";
        break;
      case "tailwind": {
        const obj = { theme: { extend: { colors: {} } } };
        palette.forEach((c, i) => {
          obj.theme.extend.colors[`grid-color-${i + 1}`] = c;
        });
        content = JSON.stringify(obj, null, 2);
        filename += "-tailwind.json";
        mime = "application/json";
        break;
      }
      default:
        return;
    }

    downloadBlob(content, filename, mime);
    showToast(`Exported as ${format.toUpperCase()}`);
  };

  const label = { color: "var(--c-text)", opacity: 0.55 };
  const sectionTitle = { color: "var(--c-text)", opacity: 0.5 };

  return (
    <div className="canvas-bg antialiased min-h-screen overflow-hidden">
      {/* Sidebar */}
      <aside
        className="fixed left-[16px] top-[16px] w-[380px] flex flex-col rounded-[18px] overflow-hidden shadow-sm"
        style={{ height: "calc(100dvh - 32px)", backgroundColor: "var(--c-panel)" }}
      >
        {/* Cabeçalho */}
        <div className="px-4 pt-6 pb-4 flex items-center justify-between shrink-0">
          <p
            className="font-medium text-[28px] leading-none"
            style={{ color: "var(--c-text)" }}
          >
            Grid Palette
          </p>
          <button
            onClick={() => setDark((v) => !v)}
            className="icon-btn w-9 h-9 flex items-center justify-center shrink-0"
            title="Toggle theme"
          >
            {dark ? (
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto section-scroll flex flex-col">
          <div className="h-px w-full shrink-0" style={{ backgroundColor: "var(--c-border-light)" }} />

          {/* Manual color */}
          <AccordionItem
            id="manual"
            title="Manual color"
            open={openAccordion.has("manual")}
            onToggle={toggleAccordion}
          >
            <div>
              <label className="block text-xs mb-2.5" style={label}>
                HEX
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={hexField}
                  onChange={(e) => handleHexChange(e.target.value)}
                  maxLength={7}
                  spellCheck={false}
                  className="field-input flex-1 px-3 text-sm text-center uppercase tracking-wider"
                  style={{ height: 46 }}
                />
                <label
                  className="color-swatch shrink-0"
                  style={{ backgroundColor: selectedColor }}
                  title="Pick color"
                >
                  <input
                    type="color"
                    value={selectedColor.toLowerCase()}
                    onChange={(e) => handlePickerChange(e.target.value)}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs mb-2.5" style={label}>
                  RGB
                </label>
                <input
                  type="text"
                  value={hexToRGBString(selectedColor)}
                  readOnly
                  className="field-input w-full px-2 text-[11px] text-center"
                  style={{ height: 46 }}
                />
              </div>
              <div>
                <label className="block text-xs mb-2.5" style={label}>
                  HSL
                </label>
                <input
                  type="text"
                  value={hexToHSLString(selectedColor)}
                  readOnly
                  className="field-input w-full px-2 text-[11px] text-center"
                  style={{ height: 46 }}
                />
              </div>
            </div>

            <button
              onClick={addManualColor}
              className="btn-menu w-full text-sm"
              style={{ height: 48 }}
            >
              + Add to palette
            </button>
          </AccordionItem>

          {/* Image extractor */}
          <AccordionItem
            id="image"
            title="Image extractor"
            open={openAccordion.has("image")}
            onToggle={toggleAccordion}
          >
            <ImageExtractor
              ref={extractorRef}
              onPaletteChange={setPaletteFromImage}
              onClear={resetPalette}
              showToast={showToast}
            />
          </AccordionItem>

          {/* Preset */}
          <AccordionItem
            id="preset"
            title="Preset"
            open={openAccordion.has("preset")}
            onToggle={toggleAccordion}
          >
            <div className="flex flex-col gap-2.5">
              {GRID_GEN_PRESETS.map((preset, pi) => (
                <button
                  key={`gg-${pi}`}
                  onClick={() => applyPreset(preset)}
                  className="preset-row flex"
                  title="Apply preset"
                >
                  {preset.map((c, ci) => (
                    <span
                      key={ci}
                      className="preset-chip"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </button>
              ))}

              {savedPresets.map((preset, pi) => (
                <div key={`saved-${pi}`} className="relative flex group">
                  <button
                    onClick={() => applyPreset(preset)}
                    className="preset-row flex flex-1"
                    title="Apply preset"
                  >
                    {preset.map((c, ci) => (
                      <span
                        key={ci}
                        className="preset-chip"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </button>
                  <button
                    onClick={() => deletePreset(pi)}
                    className="preset-delete"
                    title="Delete preset"
                    aria-label="Delete preset"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={saveCurrentPreset}
              className="btn-menu w-full text-sm"
              style={{ height: 44 }}
            >
              Save preset
            </button>
          </AccordionItem>

          {/* Settings */}
          <AccordionItem
            id="settings"
            title="Settings"
            open={openAccordion.has("settings")}
            onToggle={toggleAccordion}
          >
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm" style={{ color: "var(--c-text)", opacity: 0.5 }}>
                Show labels
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={showLabels}
                onClick={() => setShowLabels((v) => !v)}
                className="toggle-switch"
              >
                <span
                  className="toggle-thumb"
                  style={{
                    left: showLabels ? "31px" : "0px",
                    backgroundColor: showLabels ? "var(--c-text)" : "transparent",
                    border: showLabels ? "none" : "3px solid var(--c-text)",
                  }}
                />
              </button>
            </label>

            <button
              onClick={arrangeColors}
              className="btn-menu w-full text-sm flex items-center justify-center gap-2"
              style={{ height: 44 }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 6h18" />
                <path d="M7 12h10" />
                <path d="M11 18h6" />
              </svg>
              Color Arrange
            </button>
          </AccordionItem>

          {/* Export (último item) */}
          <AccordionItem
            id="export"
            title="Export palette"
            open={openAccordion.has("export")}
            onToggle={toggleAccordion}
          >
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "TXT", fmt: "txt" },
                { label: "JSON", fmt: "tailwind" },
                { label: "CSS", fmt: "css" },
                { label: "ASE", fmt: "ase" },
              ].map(({ label, fmt }) => (
                <button
                  key={label}
                  onClick={() => exportPalette(fmt)}
                  className="btn-menu text-xs"
                  style={{ height: 44 }}
                >
                  .{label}
                </button>
              ))}
            </div>
          </AccordionItem>
        </div>
      </aside>

      {/* Área da paleta */}
      <main className="palette-group fixed top-[16px] bottom-[16px] right-[16px] left-[412px] flex rounded-[18px] overflow-hidden select-none">
        {palette.map((color, index) => (
          <ColorBar
            key={index}
            color={color}
            index={index}
            selected={index === selectedIndex}
            showLabels={showLabels}
            onSelect={setSelectedIndex}
            onRemove={removeColor}
            onChangeColor={updateColorAt}
            onReorder={reorder}
            showToast={showToast}
          />
        ))}
      </main>

      {/* Toast */}
      {toast && (
        <div className="toast fixed bottom-4 right-4 font-bold text-xs px-4 py-2.5 z-50 tracking-wide">
          {toast}
        </div>
      )}
    </div>
  );
}
