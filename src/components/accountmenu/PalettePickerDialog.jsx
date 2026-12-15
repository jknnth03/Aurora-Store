import { useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import PaletteIcon from "@mui/icons-material/Palette";
import CheckIcon from "@mui/icons-material/Check";
import ColorPicker from "./ColorPicker";
import "./PalettePickerDialog.scss";
import { PALETTES, applyPalette, initPalette } from "../../utils/paletteUtils";

export { applyPalette, initPalette };

const PalettePickerDialog = ({ open, onClose, selectedPalette, onSelect }) => {
  const [pickerState, setPickerState] = useState(null);
  const [, forceUpdate] = useState(0);
  const refresh = () => forceUpdate((n) => n + 1);

  const handleSwatchClick = (e, paletteId, field) => {
    e.stopPropagation();
    if (
      pickerState &&
      pickerState.paletteId === paletteId &&
      pickerState.field === field
    ) {
      setPickerState(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setPickerState({
      paletteId,
      field,
      position: { top: rect.bottom + 6, left: rect.left },
    });
  };

  const handleColorChange = (paletteId, field, hex) => {
    const palette = PALETTES.find((p) => p.id === paletteId);
    if (!palette) return;
    palette[field] = hex;
    if (field === "light") palette.rowBg = hex;
    if (selectedPalette === paletteId) applyPalette(paletteId);
    refresh();
  };

  const handleNameChange = (paletteId, newName) => {
    const palette = PALETTES.find((p) => p.id === paletteId);
    if (!palette) return;
    palette.name = newName;
    refresh();
  };

  const handleClose = () => {
    setPickerState(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth={false}
      fullWidth
      PaperProps={{ className: "palette-dialog__paper" }}>
      <div className="palette-dialog__header">
        <div className="palette-dialog__title-row">
          <PaletteIcon className="palette-dialog__icon" />
          <span className="palette-dialog__title">
            PP &nbsp;–&nbsp; Palette Picker
          </span>
        </div>
        <IconButton
          className="palette-dialog__close"
          onClick={handleClose}
          size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </div>

      <DialogContent
        className="palette-dialog__content"
        onClick={() => setPickerState(null)}>
        <div className="palette-dialog__grid">
          {PALETTES.map((palette) => {
            const isSelected = selectedPalette === palette.id;
            return (
              <div
                key={palette.id}
                className={`palette-card ${isSelected ? "palette-card--selected" : ""}`}
                style={{
                  "--p-color": palette.primary,
                  "--p-light": palette.light,
                }}>
                <div className="palette-card__header">
                  {isSelected && (
                    <span className="palette-card__check">
                      <CheckIcon style={{ fontSize: 14 }} />
                    </span>
                  )}
                  <input
                    className="palette-card__name-input"
                    value={palette.name}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      handleNameChange(palette.id, e.target.value)
                    }
                    title="Click to rename"
                  />
                </div>

                <div className="palette-card__preview" />

                <div
                  className="palette-card__swatches"
                  onClick={(e) => e.stopPropagation()}>
                  {[
                    { field: "primary", label: "Primary" },
                    { field: "light", label: "Light" },
                    { field: "dark", label: "Dark" },
                  ].map(({ field, label }) => (
                    <div key={field} className="palette-card__swatch-row">
                      <span className="palette-card__swatch-label">
                        {label}
                      </span>
                      <button
                        className={`palette-card__swatch ${
                          pickerState?.paletteId === palette.id &&
                          pickerState?.field === field
                            ? "palette-card__swatch--active"
                            : ""
                        }`}
                        style={{ background: palette[field] }}
                        onClick={(e) => handleSwatchClick(e, palette.id, field)}
                        title={`Edit ${label} color`}
                      />
                      <span className="palette-card__swatch-hex">
                        {palette[field]}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  className="palette-card__btn"
                  onClick={() => onSelect(palette.id)}>
                  SELECT &nbsp;
                  <PaletteIcon style={{ fontSize: 14 }} />
                </button>
              </div>
            );
          })}
        </div>
      </DialogContent>

      {pickerState && (
        <ColorPicker
          key={`${pickerState.paletteId}-${pickerState.field}`}
          color={
            PALETTES.find((p) => p.id === pickerState.paletteId)?.[
              pickerState.field
            ] ?? "#000000"
          }
          position={pickerState.position}
          onChange={(hex) =>
            handleColorChange(pickerState.paletteId, pickerState.field, hex)
          }
          onClose={() => setPickerState(null)}
        />
      )}
    </Dialog>
  );
};

export default PalettePickerDialog;
