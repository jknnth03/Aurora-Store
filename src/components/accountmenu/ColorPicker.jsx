import { useState, useRef, useEffect, useCallback } from "react";
import "./ColorPicker.scss";

// Shared color picker popup used by the Palette, Chip Colors and Text Colors
// dialogs. Give it a `key` per field so it starts from that field's color.

const SB_WIDTH = 196;
const SB_HEIGHT = 140;

function hsvToRgb(h, s, v) {
  const i = Math.floor(h / 60);
  const f = h / 60 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  const m = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q],
  ][i % 6];
  return m.map((x) => Math.round(x * 255));
}

function rgbToHsv(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  if (max !== min) {
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      default:
        h = ((r - g) / d + 4) * 60;
    }
  }
  return [h, s, max];
}

function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "");
  return m
    ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)]
    : null;
}

function hsvToHex(h, s, v) {
  return (
    "#" +
    hsvToRgb(h, s, v)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}

const ColorPicker = ({ color, position, onChange, onClose }) => {
  const canvasRef = useRef(null);
  const popupRef = useRef(null);
  const dragging = useRef(false);

  const [hsv, setHsv] = useState(() => {
    const rgb = hexToRgb(color);
    return rgb ? rgbToHsv(...rgb) : [0, 1, 1];
  });
  const [hexVal, setHexVal] = useState(color);

  // Parents pass new inline callbacks each render; keep the latest in refs so
  // listeners never call a stale one and don't need to be re-attached.
  const onChangeRef = useRef(onChange);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onChangeRef.current = onChange;
    onCloseRef.current = onClose;
  });

  const hue = hsv[0];
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { width: w, height: ht } = canvas;
    const wGrad = ctx.createLinearGradient(0, 0, w, 0);
    wGrad.addColorStop(0, "#fff");
    wGrad.addColorStop(1, `hsl(${hue},100%,50%)`);
    ctx.fillStyle = wGrad;
    ctx.fillRect(0, 0, w, ht);
    const bGrad = ctx.createLinearGradient(0, 0, 0, ht);
    bGrad.addColorStop(0, "rgba(0,0,0,0)");
    bGrad.addColorStop(1, "#000");
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, 0, w, ht);
  }, [hue]);

  // Close on a click outside. Attached on the next tick so the click that
  // opened the picker doesn't close it; the timer is cleared if it unmounts first.
  useEffect(() => {
    const handle = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        onCloseRef.current();
      }
    };
    const timer = setTimeout(
      () => document.addEventListener("mousedown", handle),
      0,
    );
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handle);
    };
  }, []);

  const pick = useCallback((next) => {
    const hex = hsvToHex(...next);
    setHsv(next);
    setHexVal(hex);
    onChangeRef.current(hex);
  }, []);

  const handleCanvasMove = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(clientY - rect.top, rect.height));
    pick([hsv[0], x / rect.width, 1 - y / rect.height]);
  };

  const vpW = window.innerWidth;
  const vpH = window.innerHeight;
  let left = position.left;
  let top = position.top;
  if (left + 228 > vpW - 8) left = vpW - 236;
  if (top + 270 > vpH - 8) top = position.top - 276;
  if (left < 8) left = 8;

  return (
    <div
      ref={popupRef}
      className="cp-popup"
      style={{ position: "fixed", left, top, zIndex: 9999 }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}>
      <div className="cp-sb-wrap">
        <canvas
          ref={canvasRef}
          width={SB_WIDTH}
          height={SB_HEIGHT}
          className="cp-canvas"
          onMouseDown={(e) => {
            dragging.current = true;
            handleCanvasMove(e.clientX, e.clientY);
          }}
          onMouseMove={(e) => {
            if (dragging.current) handleCanvasMove(e.clientX, e.clientY);
          }}
          onMouseUp={() => {
            dragging.current = false;
          }}
          onMouseLeave={() => {
            dragging.current = false;
          }}
          onTouchStart={(e) =>
            handleCanvasMove(e.touches[0].clientX, e.touches[0].clientY)
          }
          onTouchMove={(e) =>
            handleCanvasMove(e.touches[0].clientX, e.touches[0].clientY)
          }
        />
        <div
          className="cp-cursor"
          style={{ left: hsv[1] * SB_WIDTH, top: (1 - hsv[2]) * SB_HEIGHT }}
        />
      </div>

      <input
        type="range"
        className="cp-hue"
        min={0}
        max={360}
        step={1}
        value={Math.round(hsv[0])}
        onChange={(e) => pick([parseFloat(e.target.value), hsv[1], hsv[2]])}
      />

      <div className="cp-hex-row">
        <div
          className="cp-hex-preview"
          style={{ background: hsvToHex(...hsv) }}
        />
        <input
          className="cp-hex-input"
          value={hexVal}
          maxLength={7}
          onChange={(e) => {
            const value = e.target.value;
            setHexVal(value);
            const rgb = /^#[0-9a-f]{6}$/i.test(value) && hexToRgb(value);
            if (rgb) {
              setHsv(rgbToHsv(...rgb));
              onChangeRef.current(value);
            }
          }}
        />
        <button type="button" className="cp-done-btn" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
};

export default ColorPicker;
