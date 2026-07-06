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

// Presets de cores do Grid Gen 2.
const GRID_GEN_PRESETS = [
  ["#67432A", "#FF0101", "#FF9D00", "#FFFFFF"],
  ["#404040", "#5BA4A7", "#FF3701", "#F2EDE7"],
  ["#1C3EC0", "#3A6AD4", "#7AAAE8", "#F0F2FA"],
];

// Paleta inicial = primeiro preset do Grid Gen 2.
const DEFAULT_PALETTE = [...GRID_GEN_PRESETS[0]];
const MAX_COLORS = 12;

function AccordionItem({ id, title, open, onToggle, children }) {
  return (
    <div className="accordion-item shrink-0">
      <button
        onClick={() => onToggle(id)}
        className="accordion-header w-full px-4 py-4 flex items-center justify-between bg-transparent border-none cursor-pointer"
      >
        <span
          className="text-sm font-medium"
          style={{ color: "var(--c-text)", opacity: 0.6 }}
        >
          {title}
        </span>
        <span className="accordion-chevron flex items-center justify-center">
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
            }}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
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
      <div className="menu-divider" />
    </div>
  );
}

function CopyIcon({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function DownloadIcon({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="M7 10l5 5 5-5" />
      <path d="M12 15V3" />
    </svg>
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
      // Ordena como um arco-íris. Usa saturação HSV para decidir se a cor é
      // "viva" (entra no arco-íris, ordenada por matiz) ou pastel/neutra
      // (baixa saturação → vai para o fim, ordenada do claro ao escuro).
      // HSV é mais robusto que croma RGB: pastéis claros como creme/azul-claro
      // têm croma parecido com cores muitas vezes vivas, mas saturação bem menor.
      const SAT_MIN = 0.22;
      const info = (hex) => {
        const [r, g, b] = hexToRGB(hex);
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const sat = max === 0 ? 0 : (max - min) / max; // saturação HSV
        const { h, l } = hexToHSL(hex);
        return { vivid: sat >= SAT_MIN, h, l };
      };
      return [...prev].sort((a, b) => {
        const ia = info(a);
        const ib = info(b);
        if (ia.vivid !== ib.vivid) return ia.vivid ? -1 : 1;
        if (!ia.vivid) return ib.l - ia.l; // pastel/neutro: claro → escuro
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
  const copyText = async (text, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      showToast("Copy failed");
    }
  };

  // Gera o conteúdo textual de um formato de export (usado por download e copy).
  const buildExportText = (format) => {
    switch (format) {
      case "txt":
        return palette.join("\n");
      case "json": {
        const obj = palette.map((c, i) => ({
          index: i + 1,
          hex: c,
          rgb: hexToRGBString(c),
          hsl: hexToHSLString(c),
        }));
        return JSON.stringify(obj, null, 2);
      }
      case "css":
        return (
          ":root {\n" +
          palette.map((c, i) => `  --grid-color-${i + 1}: ${c};`).join("\n") +
          "\n}"
        );
      case "tailwind": {
        const obj = { theme: { extend: { colors: {} } } };
        palette.forEach((c, i) => {
          obj.theme.extend.colors[`grid-color-${i + 1}`] = c;
        });
        return JSON.stringify(obj, null, 2);
      }
      default:
        return palette.join("\n");
    }
  };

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

    const content = buildExportText(format);
    const meta = {
      txt: [".txt", "text/plain"],
      json: [".json", "application/json"],
      tailwind: ["-tailwind.json", "application/json"],
      css: [".css", "text/css"],
    }[format];
    if (!meta) return;

    downloadBlob(content, base + meta[0], meta[1]);
    showToast(`Exported as ${format.toUpperCase()}`);
  };

  const copyExport = (format, label) => {
    if (!palette.length) {
      showToast("Empty palette");
      return;
    }
    // ASE é binário: copia a lista de HEX como fallback textual.
    const text = format === "ase" ? palette.join("\n") : buildExportText(format);
    copyText(text, `Copied .${label}`);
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
            Swatch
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
          <div className="menu-divider" />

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
                <div className="field-wrap group relative flex-1">
                  <input
                    type="text"
                    value={hexField}
                    onChange={(e) => handleHexChange(e.target.value)}
                    maxLength={7}
                    spellCheck={false}
                    className="field-input w-full pl-8 pr-8 text-sm text-center uppercase tracking-wider"
                    style={{ height: 46 }}
                  />
                  <button
                    type="button"
                    onClick={() => copyText(hexField, "Copied HEX")}
                    className="field-copy"
                    title="Copy HEX"
                    aria-label="Copy HEX"
                  >
                    <CopyIcon />
                  </button>
                </div>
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
                <div className="field-wrap group relative">
                  <input
                    type="text"
                    value={hexToRGBString(selectedColor)}
                    readOnly
                    className="field-input w-full pl-6 pr-6 text-[11px] text-center"
                    style={{ height: 46 }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      copyText(hexToRGBString(selectedColor), "Copied RGB")
                    }
                    className="field-copy"
                    title="Copy RGB"
                    aria-label="Copy RGB"
                  >
                    <CopyIcon size={13} />
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs mb-2.5" style={label}>
                  HSL
                </label>
                <div className="field-wrap group relative">
                  <input
                    type="text"
                    value={hexToHSLString(selectedColor)}
                    readOnly
                    className="field-input w-full pl-6 pr-6 text-[11px] text-center"
                    style={{ height: 46 }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      copyText(hexToHSLString(selectedColor), "Copied HSL")
                    }
                    className="field-copy"
                    title="Copy HSL"
                    aria-label="Copy HSL"
                  >
                    <CopyIcon size={13} />
                  </button>
                </div>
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
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="5" y1="20" x2="5" y2="14" />
                <line x1="10" y1="20" x2="10" y2="10" />
                <line x1="15" y1="20" x2="15" y2="6" />
                <line x1="20" y1="20" x2="20" y2="3" />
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
                <div
                  key={label}
                  className="btn-menu group relative text-xs"
                  style={{ height: 44 }}
                >
                  <button
                    type="button"
                    onClick={() => exportPalette(fmt)}
                    className="absolute inset-0 w-full h-full bg-transparent border-none cursor-pointer rounded-[30px]"
                    title={`Download .${label}`}
                    aria-label={`Download .${label}`}
                  />
                  <span className="export-side left-3 opacity-0 group-hover:opacity-100">
                    <DownloadIcon size={13} />
                  </span>
                  <span className="pointer-events-none select-none">.{label}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyExport(fmt, label);
                    }}
                    className="export-copy right-2 opacity-0 group-hover:opacity-100"
                    title={`Copy .${label}`}
                    aria-label={`Copy .${label}`}
                  >
                    <CopyIcon size={13} />
                  </button>
                </div>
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
        <div className="toast fixed top-[6px] left-1/2 -translate-x-1/2 font-bold text-xs px-4 py-2.5 z-50 tracking-wide">
          {toast}
        </div>
      )}
    </div>
  );
}
