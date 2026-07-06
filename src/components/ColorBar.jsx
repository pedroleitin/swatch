import { useEffect, useRef, useState } from "react";
import {
  hexToRGBString,
  hexToHSLString,
  isColorLight,
  isValidHex,
} from "../utils/color.js";

// Imagem transparente 1x1 usada para esconder o ghost nativo do drag.
const TRANSPARENT_DRAG_IMG = new Image();
TRANSPARENT_DRAG_IMG.src =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export default function ColorBar({
  color,
  index,
  selected,
  showLabels = false,
  onSelect,
  onRemove,
  onChangeColor,
  onReorder,
  showToast,
}) {
  const [dragOver, setDragOver] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [ghost, setGhost] = useState(null);
  const inputRef = useRef(null);
  const dragMetaRef = useRef(null);

  const light = isColorLight(color);
  const textColor = light ? "#000000" : "#ffffff";
  const subTextColor = light ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.55)";

  useEffect(() => {
    if (inputRef.current) inputRef.current.value = color.toUpperCase();
  }, [color]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commitInput = () => {
    const value = inputRef.current.value.trim().toUpperCase();
    if (isValidHex(value)) {
      onChangeColor(index, value);
      showToast("Color updated");
    } else {
      inputRef.current.value = color.toUpperCase();
      showToast("Invalid HEX format");
    }
    setEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") inputRef.current.blur();
    if (e.key === "Escape") {
      inputRef.current.value = color.toUpperCase();
      inputRef.current.blur();
    }
  };

  return (
    <div
      className={`color-bar flex-1 h-full flex items-center justify-center relative px-4 text-xs cursor-grab${
        selected ? " active-selected" : ""
      }${dragging ? " dragging-bar-state" : ""}${
        dragOver ? " drag-target-over" : ""
      }`}
      style={{ backgroundColor: color }}
      draggable={!editing}
      onClick={() => onSelect(index)}
      onDragStart={(e) => {
        setDragging(true);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(index));
        // Esconde o ghost nativo (que acompanha os dois eixos).
        e.dataTransfer.setDragImage(TRANSPARENT_DRAG_IMG, 0, 0);
        const rect = e.currentTarget.getBoundingClientRect();
        dragMetaRef.current = {
          top: rect.top,
          height: rect.height,
          width: rect.width,
        };
        setGhost({ x: rect.left + rect.width / 2 });
      }}
      onDrag={(e) => {
        // clientX = 0 é emitido no fim do arraste; ignorar.
        if (e.clientX > 0) setGhost({ x: e.clientX });
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const from = parseInt(e.dataTransfer.getData("text/plain"), 10);
        if (!Number.isNaN(from) && from !== index) onReorder(from, index);
      }}
      onDragEnd={() => {
        setDragging(false);
        setDragOver(false);
        setGhost(null);
        dragMetaRef.current = null;
      }}
    >
      {/* Título numeral — canto superior esquerdo (hover, ou fixo com labels) */}
      <span
        className={
          (showLabels ? "" : "bar-actions-panel ") +
          "absolute top-4 left-4 font-mono font-bold text-sm"
        }
        style={{ color: subTextColor }}
      >
        {`0${index + 1}`.slice(-2)}
      </span>

      {/* Botão de remover — canto superior direito (aparece no hover) */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove(index);
        }}
        className="bar-actions-panel remove-swatch absolute top-4 right-4 flex items-center justify-center"
        title="Remove color"
        aria-label="Remove color"
      >
        <svg
          width="14"
          height="14"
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

      {/* Bloco central: HEX / RGB / HSL */}
      <div
        className={`${
          showLabels ? "" : "bar-actions-panel "
        }flex flex-col items-center gap-2 text-center`}
      >
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            defaultValue={color.toUpperCase()}
            className="editable-color-code text-sm uppercase font-bold tracking-wider text-center"
            style={{ color: textColor, maxWidth: 130 }}
            onClick={(e) => e.stopPropagation()}
            onBlur={commitInput}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditing(true);
            }}
            className="text-sm uppercase font-mono font-bold tracking-wider bg-transparent border-none cursor-text"
            style={{ color: textColor }}
            title="Click to edit"
          >
            {color.toUpperCase()}
          </button>
        )}
        <div
          className="font-mono text-[10px] leading-relaxed"
          style={{ color: subTextColor }}
        >
          {hexToRGBString(color)}
          <br />
          {hexToHSLString(color)}
        </div>

        <label
          className="swatch-picker"
          style={{ backgroundColor: color, borderColor: subTextColor }}
          title="Pick color"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="color"
            value={color.toLowerCase()}
            onChange={(e) => onChangeColor(index, e.target.value.toUpperCase())}
          />
        </label>
      </div>

      {dragging && ghost && dragMetaRef.current && (
        <div
          className="drag-ghost"
          style={{
            position: "fixed",
            top: dragMetaRef.current.top,
            height: dragMetaRef.current.height,
            width: dragMetaRef.current.width,
            left: ghost.x - dragMetaRef.current.width / 2,
            backgroundColor: color,
          }}
        />
      )}
    </div>
  );
}
