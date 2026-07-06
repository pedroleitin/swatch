export function rgbToHex(r, g, b) {
  return (
    "#" +
    ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()
  );
}

export function isColorLight(hex) {
  if (!hex || hex.length < 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return brightness > 135;
}

export function hexToRGBString(hex) {
  if (!hex || hex.length < 7) return "";
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

export function hexToRGB(hex) {
  if (!hex || hex.length < 7) return [0, 0, 0];
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

export function hexToHSLString(hex) {
  if (!hex || hex.length < 7) return "";
  let r = parseInt(hex.slice(1, 3), 16) / 255;
  let g = parseInt(hex.slice(3, 5), 16) / 255;
  let b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h;
  let s;
  const l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(
    l * 100
  )}%)`;
}

export function isValidHex(value) {
  return /^#[0-9A-F]{6}$/i.test(value);
}

// Retorna {h, s, l} numéricos (h em 0-360, s e l em 0-1).
export function hexToHSL(hex) {
  if (!hex || hex.length < 7) return { h: 0, s: 0, l: 0 };
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h;
  let s;
  const l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: h * 360, s, l };
}

// Gera um arquivo .ase (Adobe Swatch Exchange) binário a partir da paleta.
export function buildASE(colors) {
  const chunks = [];

  const header = new ArrayBuffer(12);
  const hv = new DataView(header);
  hv.setUint8(0, 0x41);
  hv.setUint8(1, 0x53);
  hv.setUint8(2, 0x45);
  hv.setUint8(3, 0x46); // ASEF
  hv.setUint16(4, 1);
  hv.setUint16(6, 0);
  hv.setUint32(8, colors.length);
  chunks.push(new Uint8Array(header));

  colors.forEach((hex, i) => {
    const name = `Color ${i + 1}`;
    const nameLen = name.length + 1;
    const nameBytes = new ArrayBuffer(2 + nameLen * 2);
    const nv = new DataView(nameBytes);
    nv.setUint16(0, nameLen);
    for (let c = 0; c < name.length; c++) {
      nv.setUint16(2 + c * 2, name.charCodeAt(c));
    }

    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;

    const colorBody = new ArrayBuffer(4 + 12 + 2);
    const cv = new DataView(colorBody);
    cv.setUint8(0, 0x52);
    cv.setUint8(1, 0x47);
    cv.setUint8(2, 0x42);
    cv.setUint8(3, 0x20); // "RGB "
    cv.setFloat32(4, r);
    cv.setFloat32(8, g);
    cv.setFloat32(12, b);
    cv.setUint16(16, 2);

    const blockDataLen = nameBytes.byteLength + colorBody.byteLength;

    const blockHeader = new ArrayBuffer(6);
    const bv = new DataView(blockHeader);
    bv.setUint16(0, 0x0001);
    bv.setUint32(2, blockDataLen);

    chunks.push(new Uint8Array(blockHeader));
    chunks.push(new Uint8Array(nameBytes));
    chunks.push(new Uint8Array(colorBody));
  });

  const total = chunks.reduce((sum, c) => sum + c.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  chunks.forEach((c) => {
    out.set(c, offset);
    offset += c.byteLength;
  });
  return out;
}

export function downloadBlob(data, filename, mimeType) {
  const blob = new Blob([data], { type: mimeType });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
