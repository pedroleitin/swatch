import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { getPalette } from "colorthief";
import { rgbToHex, hexToRGB } from "../utils/color.js";

const AUTO_COLOR_COUNT = 6;
const LOUPE_SIZE = 132;
const LOUPE_ZOOM = 9;

// Distância perceptual simples entre duas cores RGB.
function colorDist(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

// Nomes CSS mais comuns em SVGs (evita depender do DOM).
const NAMED_COLORS = {
  black: "#000000",
  white: "#FFFFFF",
  red: "#FF0000",
  green: "#008000",
  blue: "#0000FF",
  yellow: "#FFFF00",
  orange: "#FFA500",
  purple: "#800080",
  gray: "#808080",
  grey: "#808080",
  silver: "#C0C0C0",
  maroon: "#800000",
  navy: "#000080",
  teal: "#008080",
  brown: "#A52A2A",
  pink: "#FFC0CB",
  lime: "#00FF00",
  cyan: "#00FFFF",
  magenta: "#FF00FF",
};

// Normaliza um valor de cor CSS (hex/rgb/nome) para HEX de 6 dígitos.
function normalizeColor(value) {
  if (!value) return null;
  let v = value.trim().toLowerCase();
  if (v === "none" || v === "transparent" || v === "currentcolor") return null;
  if (NAMED_COLORS[v]) return NAMED_COLORS[v];
  if (v[0] === "#") {
    if (v.length === 4) {
      v = "#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    }
    if (/^#[0-9a-f]{6}$/.test(v)) return v.toUpperCase();
    return null;
  }
  const m = v.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (m) {
    const r = Math.round(+m[1]);
    const g = Math.round(+m[2]);
    const b = Math.round(+m[3]);
    return rgbToHex(r, g, b).toUpperCase();
  }
  return null;
}

// Lê as cores declaradas no código de um SVG (fill/stroke/stop-color, em
// atributos e em CSS <style>), ordenadas por frequência de uso.
function parseSvgColors(svgText) {
  const counts = new Map();
  const bump = (raw) => {
    const hex = normalizeColor(raw);
    if (hex) counts.set(hex, (counts.get(hex) || 0) + 1);
  };
  // Propriedades em CSS e atributos de estilo/presentation.
  const propRe =
    /(?:fill|stroke|stop-color|color|flood-color|lighting-color)\s*[:=]\s*["']?\s*(#[0-9a-fA-F]{3,6}|rgba?\([^)]*\)|[a-zA-Z]+)/g;
  let match;
  while ((match = propRe.exec(svgText))) bump(match[1]);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex);
}

const ImageExtractor = forwardRef(function ImageExtractor(
  { onPaletteChange, onClear, showToast },
  ref
) {
  const [hasImage, setHasImage] = useState(false);
  const [markers, setMarkers] = useState([]);
  const [dragBorder, setDragBorder] = useState(false);
  const [loupe, setLoupe] = useState(null);

  const canvasRef = useRef(null);
  const loupeCanvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageRef = useRef(null);
  const idRef = useRef(0);
  const svgColorsRef = useRef(null);

  const getCtx = () =>
    canvasRef.current.getContext("2d", { willReadFrequently: true });

  // Desenha a região ampliada no canvas da lupa.
  useLayoutEffect(() => {
    if (!loupe || !loupeCanvasRef.current || !canvasRef.current) return;
    const src = canvasRef.current;
    const mag = loupeCanvasRef.current;
    const ctx = mag.getContext("2d");
    const srcSize = LOUPE_SIZE / LOUPE_ZOOM;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);
    ctx.drawImage(
      src,
      loupe.sx - srcSize / 2,
      loupe.sy - srcSize / 2,
      srcSize,
      srcSize,
      0,
      0,
      LOUPE_SIZE,
      LOUPE_SIZE
    );
  }, [loupe]);

  const pixelAt = (pctX, pctY) => {
    const canvas = canvasRef.current;
    if (!canvas) return "#000000";
    const ix = Math.max(
      0,
      Math.min(canvas.width - 1, (pctX / 100) * canvas.width)
    );
    const iy = Math.max(
      0,
      Math.min(canvas.height - 1, (pctY / 100) * canvas.height)
    );
    try {
      const p = getCtx().getImageData(ix, iy, 1, 1).data;
      return rgbToHex(p[0], p[1], p[2]);
    } catch {
      return "#000000";
    }
  };

  const emit = (list) => onPaletteChange(list.map((m) => m.color));

  // Permite ao App remover um marcador correspondente a uma cor deletada.
  useImperativeHandle(ref, () => ({
    removeMarkerAt(index) {
      setMarkers((prev) => {
        if (index < 0 || index >= prev.length) return prev;
        return prev.filter((_, i) => i !== index);
      });
    },
    hasMarkers() {
      return markers.length > 0;
    },
  }));

  const handleFile = (file) => {
    const isSvg =
      file.type === "image/svg+xml" || /\.svg$/i.test(file.name || "");
    svgColorsRef.current = null;

    const renderFromDataUrl = (dataUrl) => {
      const img = new Image();
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        // SVGs podem não ter dimensões intrínsecas — usa um tamanho de render padrão.
        if (!w || !h) {
          w = 800;
          h = 600;
        }
        const MAX = 1400;
        if (Math.max(w, h) > MAX) {
          const s = MAX / Math.max(w, h);
          w = Math.round(w * s);
          h = Math.round(h * s);
        }
        const canvas = canvasRef.current;
        canvas.width = w;
        canvas.height = h;
        const ctx = getCtx();
        // Fundo branco para SVGs com transparência (evita cores fantasma).
        if (isSvg) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
        } else {
          ctx.clearRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        imageRef.current = img;
        setHasImage(true);
        autoExtract();
      };
      img.onerror = () => showToast("Could not load image");
      img.src = dataUrl;
    };

    if (isSvg) {
      // Lê o código do SVG para extrair as cores declaradas (mais preciso
      // que rasterizar, pois traços finos não se perdem).
      const textReader = new FileReader();
      textReader.onload = (ev) => {
        try {
          svgColorsRef.current = parseSvgColors(String(ev.target.result));
        } catch {
          svgColorsRef.current = null;
        }
        // Depois renderiza a imagem para preview e posicionamento de marcadores.
        const dataReader = new FileReader();
        dataReader.onload = (e2) => renderFromDataUrl(e2.target.result);
        dataReader.onerror = () => showToast("Could not load image");
        dataReader.readAsDataURL(file);
      };
      textReader.onerror = () => showToast("Could not load image");
      textReader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => renderFromDataUrl(ev.target.result);
    reader.onerror = () => showToast("Could not load image");
    reader.readAsDataURL(file);
  };

  const autoExtract = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.width) return;
    let colors = [];

    // SVG: usa as cores declaradas no código, mais fiéis que a rasterização.
    const svgColors = svgColorsRef.current;
    if (svgColors && svgColors.length) {
      const picked = [];
      for (const hex of svgColors) {
        const rgb = hexToRGB(hex);
        if (picked.some((p) => colorDist(hexToRGB(p), rgb) < 400)) continue;
        picked.push(hex);
        if (picked.length >= AUTO_COLOR_COUNT) break;
      }
      colors = picked;
      if (colors.length) {
        const locations = findColorLocations(colors);
        const list = colors.map((hex, i) => ({
          id: idRef.current++,
          xPct: locations[i].x,
          yPct: locations[i].y,
          color: hex,
        }));
        setMarkers(list);
        emit(list);
        showToast("Colors extracted");
        return;
      }
    }

    try {
      const palette = await getPalette(canvas, { colorCount: 16, quality: 5 });
      const raw = (palette || []).map((c) => c.rgb());
      const rgbList = raw.map((c) =>
        Array.isArray(c) ? c : [c.r, c.g, c.b]
      );

      // Croma = quão colorida é a cor (0 = cinza puro).
      const chroma = (rgb) =>
        Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]);
      const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
      // Imagem é monocromática se quase nenhuma cor tem croma relevante.
      const chromatic = rgbList.filter((rgb) => chroma(rgb) > 25);
      const isGrayscale = chromatic.length <= 1;

      // Varredura dos pixels: extremos reais + proporção de tons escuros/claros.
      let darkest = null;
      let brightest = null;
      let dMin = Infinity;
      let dMax = -Infinity;
      let darkCount = 0;
      let lightCount = 0;
      let total = 0;
      try {
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < data.length; i += 4 * 37) {
          if (data[i + 3] < 128) continue; // ignora transparente
          const px = [data[i], data[i + 1], data[i + 2]];
          const l = lum(px);
          total++;
          if (l < 45) darkCount++;
          if (l > 210) lightCount++;
          if (l < dMin) {
            dMin = l;
            darkest = px;
          }
          if (l > dMax) {
            dMax = l;
            brightest = px;
          }
        }
      } catch {
        // getImageData pode falhar (canvas "sujo"); segue sem âncoras.
      }
      const darkFrac = total ? darkCount / total : 0;
      const lightFrac = total ? lightCount / total : 0;

      const picked = [];
      if (isGrayscale) {
        // P&B / escala de cinza: ancorar nos extremos reais de luminância
        // (pixel mais escuro e mais claro) e espalhar tons intermediários.
        const anchors = [];
        if (darkest && brightest && dMax - dMin > 60) {
          anchors.push(darkest, brightest);
        }
        const byLum = [...anchors, ...rgbList].sort((a, b) => lum(a) - lum(b));
        for (const rgb of byLum) {
          if (picked.some((p) => colorDist(p, rgb) < 1800)) continue;
          picked.push(rgb);
          if (picked.length >= AUTO_COLOR_COUNT) break;
        }
      } else {
        // Imagem colorida: reserva âncoras para preto/branco marcantes
        // (fundos ou traços dominantes), depois prioriza cores com croma.
        const anchors = [];
        if (darkFrac > 0.05 && darkest) anchors.push(darkest);
        if (lightFrac > 0.05 && brightest) anchors.push(brightest);
        for (const a of anchors) {
          if (picked.some((p) => colorDist(p, a) < 900)) continue;
          picked.push(a);
        }
        const ordered = [...rgbList].sort((a, b) => chroma(b) - chroma(a));
        for (const rgb of ordered) {
          const maxCh = Math.max(rgb[0], rgb[1], rgb[2]);
          const minCh = Math.min(rgb[0], rgb[1], rgb[2]);
          if (maxCh < 32 || minCh > 235) continue; // quase preto/branco
          if (picked.some((p) => colorDist(p, rgb) < 900)) continue; // duplicata
          picked.push(rgb);
          if (picked.length >= AUTO_COLOR_COUNT) break;
        }
      }

      const source = picked.length ? picked : rgbList.slice(0, AUTO_COLOR_COUNT);
      colors = source.map((c) => rgbToHex(c[0], c[1], c[2]).toUpperCase());
    } catch {
      showToast("Could not read colors");
      return;
    }
    if (!colors.length) {
      showToast("No colors found");
      return;
    }
    const locations = findColorLocations(colors);
    const list = colors.map((hex, i) => ({
      id: idRef.current++,
      xPct: locations[i].x,
      yPct: locations[i].y,
      color: hex,
    }));
    setMarkers(list);
    emit(list);
    showToast("Colors extracted");
  };

  // Para cada cor alvo, encontra o pixel mais próximo (um único passo pela imagem).
  const findColorLocations = (hexes) => {
    const targets = hexes.map((h) => hexToRGB(h));
    const best = hexes.map(() => ({ x: 50, y: 50, dist: Infinity }));
    const canvas = canvasRef.current;
    if (!canvas) return best;
    try {
      const { width, height } = canvas;
      const data = getCtx().getImageData(0, 0, width, height).data;
      const stepX = Math.max(1, Math.floor(width / 120));
      const stepY = Math.max(1, Math.floor(height / 120));
      for (let y = 0; y < height; y += stepY) {
        for (let x = 0; x < width; x += stepX) {
          const idx = (y * width + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          for (let t = 0; t < targets.length; t++) {
            const dr = r - targets[t][0];
            const dg = g - targets[t][1];
            const db = b - targets[t][2];
            const dist = dr * dr + dg * dg + db * db;
            if (dist < best[t].dist) {
              best[t] = {
                x: (x / width) * 100,
                y: (y / height) * 100,
                dist,
              };
            }
          }
        }
      }
    } catch {
      /* canvas tainted — mantém posições padrão */
    }
    return best;
  };

  const handleCanvasClick = (e) => {
    if (!imageRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const pctX = ((e.clientX - rect.left) / rect.width) * 100;
    const pctY = ((e.clientY - rect.top) / rect.height) * 100;
    const marker = {
      id: idRef.current++,
      xPct: pctX,
      yPct: pctY,
      color: pixelAt(pctX, pctY),
    };
    const list = [...markers, marker];
    setMarkers(list);
    emit(list);
  };

  const startMarkerDrag = (e, markerId) => {
    e.stopPropagation();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    el.classList.add("dragging");

    const canvas = canvasRef.current;

    const sample = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(ev.clientX - rect.left, rect.width));
      const y = Math.max(0, Math.min(ev.clientY - rect.top, rect.height));
      const pctX = (x / rect.width) * 100;
      const pctY = (y / rect.height) * 100;
      const sx = (x / rect.width) * canvas.width;
      const sy = (y / rect.height) * canvas.height;
      const color = pixelAt(pctX, pctY);
      return { pctX, pctY, sx, sy, color };
    };

    const move = (ev) => {
      const { pctX, pctY, sx, sy, color } = sample(ev);
      setLoupe({ clientX: ev.clientX, clientY: ev.clientY, sx, sy, color });
      setMarkers((prev) => {
        const next = prev.map((m) =>
          m.id === markerId ? { ...m, xPct: pctX, yPct: pctY, color } : m
        );
        emit(next);
        return next;
      });
    };

    // Mostra a lupa imediatamente ao pegar o ponto.
    const first = sample(e);
    setLoupe({ clientX: e.clientX, clientY: e.clientY, sx: first.sx, sy: first.sy, color: first.color });

    const up = (ev) => {
      el.releasePointerCapture(ev.pointerId);
      el.classList.remove("dragging");
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      setLoupe(null);
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  };

  const clearImage = () => {
    imageRef.current = null;
    svgColorsRef.current = null;
    setHasImage(false);
    setMarkers([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onClear();
  };

  return (
    <section className="flex flex-col gap-5">
      {!hasImage && (
        <div
          className="border border-dashed rounded-[14px] text-center cursor-pointer transition-colors flex flex-col items-center justify-center px-4 group"
          style={{
            borderColor: dragBorder ? "var(--c-accent)" : "var(--c-border-medium)",
            backgroundColor: "var(--c-bg)",
            aspectRatio: "16 / 9",
          }}
          onClick={() => fileInputRef.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragBorder(true);
          }}
          onDragLeave={() => setDragBorder(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragBorder(false);
            if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
          }}
        >
          <svg
            className="w-8 h-8 mb-3 transition-colors"
            style={{ color: "var(--c-text)", opacity: 0.5 }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <p className="text-sm" style={{ color: "var(--c-text)", opacity: 0.6 }}>
            Drop an image or click
          </p>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="image/*,.svg"
        onChange={(e) => {
          if (e.target.files.length) handleFile(e.target.files[0]);
        }}
      />

      <div
        className={`relative border rounded-[14px] ${
          hasImage ? "flex" : "hidden"
        } items-center justify-center overflow-hidden p-2 min-h-[200px]`}
        style={{
          borderColor: dragBorder ? "var(--c-accent)" : "var(--c-border-light)",
          backgroundColor: "var(--c-bg)",
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragBorder(true);
        }}
        onDragLeave={() => setDragBorder(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragBorder(false);
          if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
        }}
      >
        <div className="relative max-w-full max-h-[260px]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="max-w-full max-h-[260px] block object-contain select-none cursor-crosshair"
          />
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
            {markers.map((m, i) => (
              <div
                key={m.id}
                className="image-marker"
                style={{
                  left: `${m.xPct}%`,
                  top: `${m.yPct}%`,
                  backgroundColor: m.color,
                }}
                onPointerDown={(e) => startMarkerDrag(e, m.id)}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>
        {dragBorder && (
          <div className="replace-overlay">Drop to replace</div>
        )}
      </div>

      {hasImage && (
        <div className="flex gap-3">
          <button
            onClick={autoExtract}
            className="btn-menu text-xs flex-1"
            style={{ height: 44 }}
          >
            Auto extract
          </button>
          <button
            onClick={clearImage}
            className="btn-menu flex items-center justify-center shrink-0"
            style={{ height: 44, width: 44 }}
            title="Close image"
            aria-label="Close image"
          >
            <svg
              width="16"
              height="16"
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
      )}

      {loupe && (
        <div
          className="loupe"
          style={{
            width: LOUPE_SIZE,
            height: LOUPE_SIZE,
            left: loupe.clientX,
            top: loupe.clientY,
          }}
        >
          <canvas
            ref={loupeCanvasRef}
            width={LOUPE_SIZE}
            height={LOUPE_SIZE}
            className="loupe-canvas"
          />
          <div className="loupe-crosshair" />
          <div className="loupe-label">
            <span
              className="loupe-chip"
              style={{ backgroundColor: loupe.color }}
            />
            {loupe.color}
          </div>
        </div>
      )}
    </section>
  );
});

export default ImageExtractor;
