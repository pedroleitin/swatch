const DEFAULT_PALETTE = ['#F0EDE6', '#5B8266', '#E9C46A', '#E76F51', '#414141'];
let palette = [...DEFAULT_PALETTE];
let selectedIndex = 1;
let imageObj = null;
let markers = []; 
let markerCounter = 0;

const paletteContainer = document.getElementById('palettePreviewContainer');
const themeToggle = document.getElementById('themeToggle');
const iconMoon = document.getElementById('iconMoon');
const iconSun = document.getElementById('iconSun');

const hexInput = document.getElementById('hexInput');
const pickerInput = document.getElementById('pickerInput');
const rgbInput = document.getElementById('rgbInput');
const hslInput = document.getElementById('hslInput');
const addManualColorBtn = document.getElementById('addManualColorBtn');

const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const canvasContainer = document.getElementById('canvasContainer');
const canvas = document.getElementById('imageCanvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const markerDomContainer = document.getElementById('markerDomContainer');
const imageActions = document.getElementById('imageActions');
const btnClearImage = document.getElementById('btnClearImage');
const btnAutoProminent = document.getElementById('btnAutoProminent');
const toast = document.getElementById('toast');

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    renderPalette();
    syncSidebarInputsWithSelected();
    setupEventListeners();
});

function initTheme() {
    const saved = localStorage.getItem('gp-theme') || 'light';
    applyTheme(saved);
    themeToggle.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        localStorage.setItem('gp-theme', next);
    });
}

function applyTheme(theme) {
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        iconMoon.classList.add('hidden');
        iconSun.classList.remove('hidden');
    } else {
        document.documentElement.removeAttribute('data-theme');
        iconSun.classList.add('hidden');
        iconMoon.classList.remove('hidden');
    }
}

function setupEventListeners() {
    hexInput.addEventListener('input', (e) => {
        let value = e.target.value.trim();
        if (value.length === 7 && value.startsWith('#')) {
            pickerInput.value = value;
            updateManualDataLabels(value);
            updateSelectedPaletteColor(value);
        }
    });

    pickerInput.addEventListener('input', (e) => {
        let value = e.target.value.toUpperCase();
        hexInput.value = value;
        updateManualDataLabels(value);
        updateSelectedPaletteColor(value);
    });

    addManualColorBtn.addEventListener('click', () => {
        let color = hexInput.value.trim().toUpperCase();
        if (/^#[0-9A-F]{6}$/i.test(color)) {
            if (palette.length >= 12) palette.shift();
            palette.push(color);
            selectedIndex = palette.length - 1;
            renderPalette();
            showToast('Cor adicionada à paleta');
        }
    });

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.style.borderColor = 'var(--c-accent)'; });
    dropzone.addEventListener('dragleave', () => { dropzone.style.borderColor = 'var(--c-border-medium)'; });
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'var(--c-border-medium)';
        if (e.dataTransfer.files.length) handleImageUpload(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) handleImageUpload(e.target.files[0]);
    });

    canvas.addEventListener('click', handleImageCanvasClick);
    btnClearImage.addEventListener('click', closeImageWorkflow);
    btnAutoProminent.addEventListener('click', extractProminentColorsAutomatically);

    paletteContainer.addEventListener('dragstart', handleBarDragStart);
    paletteContainer.addEventListener('dragover', handleBarDragOver);
    paletteContainer.addEventListener('drop', handleBarDrop);
    paletteContainer.addEventListener('dragend', handleBarDragEnd);
}

function syncSidebarInputsWithSelected() {
    if (selectedIndex >= 0 && selectedIndex < palette.length) {
        let activeColor = palette[selectedIndex];
        hexInput.value = activeColor.toUpperCase();
        pickerInput.value = activeColor;
        updateManualDataLabels(activeColor);
    }
}

function updateManualDataLabels(hexColor) {
    rgbInput.value = hexToRGBString(hexColor);
    hslInput.value = hexToHSLString(hexColor);
    const swatch = pickerInput.closest('.color-swatch');
    if (swatch) swatch.style.backgroundColor = hexColor;
}

function updateSelectedPaletteColor(hexColor) {
    if (selectedIndex >= 0 && selectedIndex < palette.length) {
        palette[selectedIndex] = hexColor;
        const bar = paletteContainer.querySelector(`.color-bar[data-index="${selectedIndex}"]`);
        if (bar) {
            bar.style.backgroundColor = hexColor;
            const input = bar.querySelector('.editable-color-code');
            if (input) input.value = hexColor.toUpperCase();
            let isLight = isColorLight(hexColor);
            if (input) input.style.color = isLight ? '#000000' : '#ffffff';
        }
    }
}

function renderPalette() {
    paletteContainer.innerHTML = '';
    
    palette.forEach((color, index) => {
        const isLight = isColorLight(color);
        const textColor = isLight ? '#000000' : '#ffffff';
        const subTextColor = isLight ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.55)';
        const btnBg = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';

        const bar = document.createElement('div');
        bar.className = 'color-bar flex-1 h-full flex flex-col justify-between px-6 py-8 text-xs';
        bar.style.backgroundColor = color;
        bar.setAttribute('data-index', index);
        
        if (index === selectedIndex) {
            bar.classList.add('active-selected');
        }

        bar.addEventListener('click', (e) => {
            if (e.target.closest('.editable-color-code') || e.target.closest('button') || e.target.closest('.drag-handle')) {
                return;
            }
            selectedIndex = index;
            document.querySelectorAll('.color-bar').forEach(b => b.classList.remove('active-selected'));
            bar.classList.add('active-selected');
            syncSidebarInputsWithSelected();
        });

        bar.innerHTML = `
            <div class="bar-actions-panel flex flex-col gap-2">
                <div class="flex justify-between items-center">
                    <span style="color: ${subTextColor}" class="font-mono font-bold">0${index + 1}</span>
                    <button onclick="removePaletteColor(${index})" class="remove-swatch text-[10px]" style="color: ${textColor}; background: ${btnBg}">
                        Remover
                    </button>
                </div>
                <div class="drag-handle" data-index="${index}">
                    &#8645; Mover
                </div>
            </div>

            <div class="space-y-2.5 mt-auto">
                <div class="text-[10px] tracking-wide" style="color: ${subTextColor}">HEX</div>
                <div class="relative">
                    <input type="text" value="${color.toUpperCase()}" 
                           class="editable-color-code text-sm uppercase font-bold tracking-wider p-0" 
                           style="color: ${textColor};"
                           data-index="${index}"
                           onblur="handleInlineInputBlur(this)"
                           onkeydown="handleInlineInputKeydown(this, event)">
                </div>
                <div class="font-mono text-[10px] leading-relaxed hidden xl:block" style="color: ${subTextColor}">
                    ${hexToRGBString(color)}<br>${hexToHSLString(color)}
                </div>
            </div>
        `;
        
        const handle = bar.querySelector('.drag-handle');
        handle.addEventListener('mousedown', () => bar.setAttribute('draggable', 'true'));
        handle.addEventListener('mouseup', () => bar.removeAttribute('draggable'));
        
        paletteContainer.appendChild(bar);
    });
}

function handleInlineInputBlur(inputElement) {
    const idx = parseInt(inputElement.getAttribute('data-index'));
    let value = inputElement.value.trim().toUpperCase();
    if (/^#[0-9A-F]{6}$/i.test(value)) {
        palette[idx] = value;
        if (idx === selectedIndex) syncSidebarInputsWithSelected();
        renderPalette();
        showToast('Cor atualizada');
    } else {
        inputElement.value = palette[idx];
        showToast('Formato HEX inválido');
    }
}

function handleInlineInputKeydown(inputElement, event) {
    if (event.key === 'Enter') inputElement.blur();
    if (event.key === 'Escape') {
        inputElement.value = palette[inputElement.getAttribute('data-index')];
        inputElement.blur();
    }
}

function removePaletteColor(index) {
    palette.splice(index, 1);
    if (selectedIndex >= palette.length) selectedIndex = palette.length - 1;
    renderPalette();
    syncSidebarInputsWithSelected();
}

let draggedBarElement = null;

function handleBarDragStart(e) {
    const targetBar = e.target.closest('.color-bar');
    if (!targetBar) return;
    draggedBarElement = targetBar;
    draggedBarElement.classList.add('dragging-bar-state');
    e.dataTransfer.effectAllowed = 'move';
}

function handleBarDragOver(e) {
    e.preventDefault();
    const overBar = e.target.closest('.color-bar');
    if (!overBar || overBar === draggedBarElement) return;
    document.querySelectorAll('.color-bar').forEach(b => b.classList.remove('drag-target-over'));
    overBar.classList.add('drag-target-over');
}

function handleBarDrop(e) {
    e.preventDefault();
    const dropBar = e.target.closest('.color-bar');
    if (!dropBar || dropBar === draggedBarElement) return;

    const fromIdx = parseInt(draggedBarElement.getAttribute('data-index'));
    const toIdx = parseInt(dropBar.getAttribute('data-index'));

    const extracted = palette.splice(fromIdx, 1)[0];
    palette.splice(toIdx, 0, extracted);
    
    if (selectedIndex === fromIdx) selectedIndex = toIdx;

    renderPalette();
    syncSidebarInputsWithSelected();
    showToast('Paleta reordenada');
}

function handleBarDragEnd(e) {
    document.querySelectorAll('.color-bar').forEach(b => {
        b.classList.remove('dragging-bar-state', 'drag-target-over');
        b.removeAttribute('draggable');
    });
    draggedBarElement = null;
}

function handleImageUpload(file) {
    const reader = new FileReader();
    reader.onload = function(event) {
        imageObj = new Image();
        imageObj.onload = function() {
            canvasContainer.classList.remove('hidden');
            imageActions.classList.remove('hidden');
            
            palette = [];
            markerDomContainer.innerHTML = '';
            markers = [];
            markerCounter = 0;

            canvas.width = imageObj.width;
            canvas.height = imageObj.height;
            ctx.drawImage(imageObj, 0, 0, canvas.width, canvas.height);
            
            extractProminentColorsAutomatically();
        };
        imageObj.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

function closeImageWorkflow() {
    imageObj = null;
    canvasContainer.classList.add('hidden');
    imageActions.classList.add('hidden');
    markerDomContainer.innerHTML = '';
    markers = [];
    fileInput.value = '';
    
    palette = [...DEFAULT_PALETTE];
    selectedIndex = 1;
    renderPalette();
    syncSidebarInputsWithSelected();
}

function handleImageCanvasClick(e) {
    if (!imageObj) return;
    const rect = canvas.getBoundingClientRect();
    const pctX = ((e.clientX - rect.left) / rect.width) * 100;
    const pctY = ((e.clientY - rect.top) / rect.height) * 100;
    createInteractiveDOMMarker(pctX, pctY);
}

function createInteractiveDOMMarker(pctX, pctY, colorHex = null) {
    if (!colorHex) {
        colorHex = getPixelColorFromPercentages(pctX, pctY);
    }
    const currentId = markerCounter++;
    
    const markerEl = document.createElement('div');
    markerEl.className = 'image-marker';
    markerEl.style.left = `${pctX}%`;
    markerEl.style.top = `${pctY}%`;
    markerEl.style.backgroundColor = colorHex;
    markerEl.setAttribute('data-marker-id', currentId);
    markerEl.innerText = currentId + 1;

    if (palette.length >= 12) {
        palette.shift();
        if (markers.length > 0) {
            let oldMarker = markers.shift();
            if (oldMarker.domElement) oldMarker.domElement.remove();
        }
    }
    
    palette.push(colorHex);
    selectedIndex = palette.length - 1;
    renderPalette();
    syncSidebarInputsWithSelected();

    setupMarkerDragEngine(markerEl);

    markers.push({
        id: currentId,
        xPercent: pctX,
        yPercent: pctY,
        color: colorHex,
        domElement: markerEl,
        paletteIndex: palette.length - 1
    });

    markerDomContainer.appendChild(markerEl);
}

function getPixelColorFromPercentages(pctX, pctY) {
    if (!imageObj) return '#000000';
    const internalX = Math.max(0, Math.min(canvas.width - 1, (pctX / 100) * canvas.width));
    const internalY = Math.max(0, Math.min(canvas.height - 1, (pctY / 100) * canvas.height));
    try {
        const pixel = ctx.getImageData(internalX, internalY, 1, 1).data;
        return rgbToHex(pixel[0], pixel[1], pixel[2]);
    } catch (err) {
        return '#000000';
    }
}

function setupMarkerDragEngine(markerEl) {
    let isDraggingMarker = false;

    markerEl.addEventListener('pointerdown', (e) => {
        isDraggingMarker = true;
        markerEl.classList.add('dragging');
        markerEl.setPointerCapture(e.pointerId);
        e.stopPropagation();
    });

    markerEl.addEventListener('pointermove', (e) => {
        if (!isDraggingMarker) return;
        const rect = canvas.getBoundingClientRect();
        
        let clientXRelative = e.clientX - rect.left;
        let clientYRelative = e.clientY - rect.top;
        clientXRelative = Math.max(0, Math.min(clientXRelative, rect.width));
        clientYRelative = Math.max(0, Math.min(clientYRelative, rect.height));

        const newPctX = (clientXRelative / rect.width) * 100;
        const newPctY = (clientYRelative / rect.height) * 100;

        markerEl.style.left = `${newPctX}%`;
        markerEl.style.top = `${newPctY}%`;

        const freshlyExtractedColor = getPixelColorFromPercentages(newPctX, newPctY);
        markerEl.style.backgroundColor = freshlyExtractedColor;

        const mId = parseInt(markerEl.getAttribute('data-marker-id'));
        const targetMarker = markers.find(m => m.id === mId);
        if (targetMarker) {
            targetMarker.xPercent = newPctX;
            targetMarker.yPercent = newPctY;
            targetMarker.color = freshlyExtractedColor;
            
            palette[targetMarker.paletteIndex] = freshlyExtractedColor;
            updatePaletteValueOnly(targetMarker.paletteIndex, freshlyExtractedColor);
            
            if (targetMarker.paletteIndex === selectedIndex) {
                hexInput.value = freshlyExtractedColor.toUpperCase();
                pickerInput.value = freshlyExtractedColor;
                updateManualDataLabels(freshlyExtractedColor);
            }
        }
    });

    markerEl.addEventListener('pointerup', (e) => {
        if (!isDraggingMarker) return;
        isDraggingMarker = false;
        markerEl.classList.remove('dragging');
        markerEl.releasePointerCapture(e.pointerId);
        renderPalette();
    });
}

function updatePaletteValueOnly(index, hexColor) {
    const bar = paletteContainer.querySelector(`.color-bar[data-index="${index}"]`);
    if (!bar) return;
    bar.style.backgroundColor = hexColor;
    const input = bar.querySelector('.editable-color-code');
    if (input) {
        input.value = hexColor.toUpperCase();
        let isLight = isColorLight(hexColor);
        input.style.color = isLight ? '#000000' : '#ffffff';
    }
}

function extractProminentColorsAutomatically() {
    if (!imageObj) return;
    markerDomContainer.innerHTML = '';
    markers = [];
    palette = [];
    markerCounter = 0;

    const coordinates = [
        {x: 20, y: 25}, {x: 50, y: 25}, {x: 80, y: 25},
        {x: 35, y: 50}, {x: 65, y: 50},
        {x: 20, y: 75}, {x: 50, y: 75}, {x: 80, y: 75}
    ];

    coordinates.forEach(pt => createInteractiveDOMMarker(pt.x, pt.y));
    selectedIndex = palette.length - 1;
    renderPalette();
    syncSidebarInputsWithSelected();
    showToast('Destaques extraídos');
}

function rgbToHex(r, g, b) {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
}

function isColorLight(hex) {
    if (!hex || hex.length < 7) return false;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return brightness > 135; 
}

function hexToRGBString(hex) {
    if (!hex || hex.length < 7) return '';
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgb(${r}, ${g}, ${b})`;
}

function hexToHSLString(hex) {
    if (!hex || hex.length < 7) return '';
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;
    let max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    if (max == min) { h = s = 0; } else {
        let d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function showToast(msg) {
    toast.innerText = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2200);
}

function exportPalette(format) {
    if (palette.length === 0) { showToast('Paleta vazia'); return; }

    const filenameBase = `grid-palette-${new Date().toISOString().slice(0,10)}`;

    if (format === 'ase') {
        const bytes = buildASE(palette);
        const blob = new Blob([bytes], { type: 'application/octet-stream' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filenameBase + '.ase';
        link.click();
        showToast('Exportado em ASE');
        return;
    }

    let content = '';
    let filename = filenameBase;
    let mimeType = 'text/plain';

    switch(format) {
        case 'txt':
            content = palette.join('\n');
            filename += '.txt';
            break;
        case 'csv':
            content = 'Index,HEXCode,RGB,HSL\n' + palette.map((c, i) => `"${i+1}","${c}","${hexToRGBString(c)}","${hexToHSLString(c)}"`).join('\n');
            filename += '.csv';
            mimeType = 'text/csv';
            break;
        case 'css':
            content = ':root {\n' + palette.map((c, i) => `  --grid-color-${i+1}: ${c};`).join('\n') + '\n}';
            filename += '.css';
            mimeType = 'text/css';
            break;
        case 'tailwind':
            let obj = { theme: { extend: { colors: {} } } };
            palette.forEach((c, i) => { obj.theme.extend.colors[`grid-color-${i+1}`] = c; });
            content = JSON.stringify(obj, null, 2);
            filename += '-tailwind.json';
            mimeType = 'application/json';
            break;
    }

    const blob = new Blob([content], { type: mimeType });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    showToast(`Exportado em ${format.toUpperCase()}`);
}

// Gera um arquivo .ase (Adobe Swatch Exchange) binário a partir da paleta.
function buildASE(colors) {
    const chunks = [];

    // Cabeçalho: assinatura "ASEF", versão 1.0, número de blocos
    const header = new ArrayBuffer(12);
    const hv = new DataView(header);
    hv.setUint8(0, 0x41); hv.setUint8(1, 0x53); hv.setUint8(2, 0x45); hv.setUint8(3, 0x46); // ASEF
    hv.setUint16(4, 1); // versão major
    hv.setUint16(6, 0); // versão minor
    hv.setUint32(8, colors.length); // total de blocos
    chunks.push(new Uint8Array(header));

    colors.forEach((hex, i) => {
        const name = `Color ${i + 1}`;
        // Nome em UTF-16BE terminado em null
        const nameLen = name.length + 1;
        const nameBytes = new ArrayBuffer(2 + nameLen * 2);
        const nv = new DataView(nameBytes);
        nv.setUint16(0, nameLen);
        for (let c = 0; c < name.length; c++) {
            nv.setUint16(2 + c * 2, name.charCodeAt(c));
        }
        // último char já é 0 (null terminator)

        // Corpo da cor: modelo "RGB " + 3 floats + tipo de cor (2 = normal)
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;

        const colorBody = new ArrayBuffer(4 + 12 + 2);
        const cv = new DataView(colorBody);
        cv.setUint8(0, 0x52); cv.setUint8(1, 0x47); cv.setUint8(2, 0x42); cv.setUint8(3, 0x20); // "RGB "
        cv.setFloat32(4, r);
        cv.setFloat32(8, g);
        cv.setFloat32(12, b);
        cv.setUint16(16, 2); // tipo: cor normal

        const blockDataLen = nameBytes.byteLength + colorBody.byteLength;

        // Cabeçalho do bloco: tipo (0x0001 = cor) + tamanho do dado
        const blockHeader = new ArrayBuffer(6);
        const bv = new DataView(blockHeader);
        bv.setUint16(0, 0x0001);
        bv.setUint32(2, blockDataLen);

        chunks.push(new Uint8Array(blockHeader));
        chunks.push(new Uint8Array(nameBytes));
        chunks.push(new Uint8Array(colorBody));
    });

    // Concatena todos os chunks
    let total = chunks.reduce((sum, c) => sum + c.byteLength, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    chunks.forEach(c => { out.set(c, offset); offset += c.byteLength; });
    return out;
}