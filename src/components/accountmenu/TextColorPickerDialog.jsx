import { useState } from "react";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import AppModal from "../../reusable-components/app-modal/AppModal";
import TextFormatIcon from "@mui/icons-material/TextFormat";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import ColorPicker from "./ColorPicker";
import "./TextColorPickerDialog.scss";

const TEXT_COLOR_VARS = [
  {
    id: "sidebar-text",
    label: "Sidebar Text",
    cssVar: "--text-sidebar",
    defaultLight: "#4A3728",
    defaultDark: "#d4d0cb",
  },
  {
    id: "sidebar-icon",
    label: "Sidebar Icons",
    cssVar: "--text-sidebar-icon",
    defaultLight: "#4A3728",
    defaultDark: "#a8a49d",
  },
  {
    id: "appbar-text",
    label: "App Bar Text",
    cssVar: "--text-appbar",
    defaultLight: "#262210",
    defaultDark: "#d4d0cb",
  },
  {
    id: "appbar-icon",
    label: "App Bar Icons",
    cssVar: "--text-appbar-icon",
    followsPalette: true,
    defaultLight: "#f37925",
    defaultDark: "#f37925",
  },
  {
    id: "breadcrumb-text",
    label: "Breadcrumb Text",
    cssVar: "--text-breadcrumb",
    defaultLight: "#4A3728",
    defaultDark: "#a8a49d",
  },
  {
    id: "breadcrumb-active",
    label: "Breadcrumb Active",
    cssVar: "--text-breadcrumb-active",
    followsPalette: true,
    defaultLight: "#f37925",
    defaultDark: "#f37925",
  },
  {
    id: "table-header",
    label: "Table Header Text",
    cssVar: "--text-table-header",
    followsPalette: true,
    defaultLight: "#f37925",
    defaultDark: "#f37925",
  },
  {
    id: "table-body",
    label: "Table Body Text",
    cssVar: "--text-table-body",
    defaultLight: "#433b20",
    defaultDark: "#d4d0cb",
  },
  {
    id: "table-action",
    label: "Table Action Icons",
    cssVar: "--text-table-action",
    defaultLight: "#4A3728",
    defaultDark: "#a8a49d",
  },
  {
    id: "pagination-text",
    label: "Pagination Text",
    cssVar: "--text-pagination",
    defaultLight: "#433b20",
    defaultDark: "#d4d0cb",
  },
  {
    id: "pagination-muted",
    label: "Pagination Muted Text",
    cssVar: "--text-pagination-muted",
    defaultLight: "#4A3728",
    defaultDark: "#a8a49d",
  },
  {
    id: "login-tagline",
    label: "Login Tagline",
    cssVar: "--text-login-tagline",
    defaultLight: "#ffffff",
    defaultDark: "#ffffff",
  },
  {
    id: "login-brand-primary",
    label: "Login Brand Primary",
    cssVar: "--text-login-brand-primary",
    followsPalette: true,
    defaultLight: "#f37925",
    defaultDark: "#f37925",
  },
  {
    id: "login-brand-sub",
    label: "Login Brand Subtitle",
    cssVar: "--text-login-brand-sub",
    followsPalette: true,
    defaultLight: "#f37925",
    defaultDark: "#f37925",
  },
  {
    id: "login-title",
    label: "Login Title (User Login)",
    cssVar: "--text-login-title",
    defaultLight: "#262210",
    defaultDark: "#d4d0cb",
  },
  {
    id: "login-label",
    label: "Login Field Labels",
    cssVar: "--text-login-label",
    defaultLight: "#4A3728",
    defaultDark: "#a8a49d",
  },
  {
    id: "login-input",
    label: "Login Input Text",
    cssVar: "--text-login-input",
    defaultLight: "#262210",
    defaultDark: "#d4d0cb",
  },
  {
    id: "login-error",
    label: "Login Error Text",
    cssVar: "--text-login-error",
    defaultLight: "#d32f2f",
    defaultDark: "#ef9a9a",
  },
  {
    id: "login-btn",
    label: "Login Button Text",
    cssVar: "--text-login-btn",
    defaultLight: "#ffffff",
    defaultDark: "#ffffff",
  },
  {
    id: "login-footer",
    label: "Login Footer Text",
    cssVar: "--text-login-footer",
    defaultLight: "#4A3728",
    defaultDark: "#a0a0b8",
  },
];

const GROUPS = [
  { label: "Sidebar", ids: ["sidebar-text", "sidebar-icon"] },
  {
    label: "App Bar & Breadcrumbs",
    ids: ["appbar-text", "appbar-icon", "breadcrumb-text", "breadcrumb-active"],
  },
  {
    label: "Table & Pagination",
    ids: [
      "table-header",
      "table-body",
      "table-action",
      "pagination-text",
      "pagination-muted",
    ],
  },
  {
    label: "Login Page",
    note: "Shows on the login screen only.",
    ids: [
      "login-tagline",
      "login-brand-primary",
      "login-brand-sub",
      "login-title",
      "login-label",
      "login-input",
      "login-error",
      "login-btn",
      "login-footer",
    ],
  },
];

function getIsDark() {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

// In dark mode a palette-linked text uses a lighter mix of the palette color,
// so dark palettes (e.g. Boss Bry) stay readable on the dark background.
const DARK_MIX = 0.65;
const OLD_ORANGE_DEFAULT = "#f37925";

function getPalettePrimary() {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--palette-primary")
      .trim() || OLD_ORANGE_DEFAULT
  );
}

function mixWithWhite(hex, amount) {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  if (Number.isNaN(n)) return hex;
  const ch = (shift) => {
    const c = (n >> shift) & 255;
    return Math.round(c * amount + 255 * (1 - amount))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

// Default as a hex, for the swatches in the dialog.
function getDefault(item) {
  if (item.followsPalette) {
    const primary = getPalettePrimary();
    return getIsDark() ? mixWithWhite(primary, DARK_MIX) : primary;
  }
  return getIsDark() ? item.defaultDark : item.defaultLight;
}

// Default as CSS, so palette-linked texts change as soon as the palette does.
function getDefaultCss(item) {
  if (item.followsPalette) {
    const base = `var(--palette-primary, ${OLD_ORANGE_DEFAULT})`;
    return getIsDark()
      ? `color-mix(in srgb, ${base} ${DARK_MIX * 100}%, white)`
      : base;
  }
  return getDefault(item);
}

// Light and dark keep separate custom colors, so a dark text picked for light
// mode doesn't carry over to dark mode. Light keeps the original key so colors
// saved before this change are kept.
function tcKey(cssVar) {
  return getIsDark() ? `tc_dark_${cssVar}` : `tc_${cssVar}`;
}

// A saved color for this theme, or null. The old fixed orange default saved
// on a palette-linked text is ignored so that text follows the palette again.
function getSaved(item) {
  const stored = localStorage.getItem(tcKey(item.cssVar));
  if (item.followsPalette && sameColor(stored, OLD_ORANGE_DEFAULT)) return null;
  return stored;
}

function applyTextColor(cssVar, value) {
  document.documentElement.style.setProperty(cssVar, value);
}

function initTextColors() {
  TEXT_COLOR_VARS.forEach((item) => {
    applyTextColor(item.cssVar, getSaved(item) || getDefaultCss(item));
  });
}

export { initTextColors };

// One-click colors shown on every row; "+" opens the full picker.
function getQuickColors(item) {
  const primary = getPalettePrimary();
  const list = [
    getDefault(item),
    primary,
    "#262210",
    "#5f5f5f",
    "#9e9e9e",
    "#ffffff",
  ];
  // Drop duplicates (e.g. when the default is the palette color).
  return list.filter(
    (c, i) => list.findIndex((x) => x.toLowerCase() === c.toLowerCase()) === i,
  );
}

const sameColor = (a, b) => (a || "").toLowerCase() === (b || "").toLowerCase();

const TextColorPickerDialog = ({ open, onClose }) => {
  const buildColorMap = () => {
    const map = {};
    TEXT_COLOR_VARS.forEach((item) => {
      map[item.id] = getSaved(item) || getDefault(item);
    });
    return map;
  };

  const [colors, setColors] = useState(buildColorMap);
  const [openGroup, setOpenGroup] = useState(GROUPS[0].label);
  const [pickerState, setPickerState] = useState(null);
  const isDark = getIsDark();

  // Re-read saved colors each time the dialog opens (the theme may have changed).
  const [lastOpen, setLastOpen] = useState(open);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setColors(buildColorMap());
  }

  const setColor = (item, hex) => {
    const isDefault = sameColor(hex, getDefault(item));
    applyTextColor(item.cssVar, isDefault ? getDefaultCss(item) : hex);
    if (isDefault) {
      localStorage.removeItem(tcKey(item.cssVar));
    } else {
      localStorage.setItem(tcKey(item.cssVar), hex);
    }
    setColors((prev) => ({ ...prev, [item.id]: hex }));
  };

  const handleMore = (e, id) => {
    e.stopPropagation();
    if (pickerState?.id === id) {
      setPickerState(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setPickerState({ id, position: { top: rect.bottom + 6, left: rect.left } });
  };

  const handleResetAll = () => {
    TEXT_COLOR_VARS.forEach((item) => {
      applyTextColor(item.cssVar, getDefaultCss(item));
      localStorage.removeItem(tcKey(item.cssVar));
    });
    setColors(buildColorMap());
    setPickerState(null);
  };

  const handleClose = () => {
    setPickerState(null);
    onClose();
  };

  const changedIn = (group) =>
    group.ids.filter((id) => {
      const item = TEXT_COLOR_VARS.find((t) => t.id === id);
      return item && !sameColor(colors[id], getDefault(item));
    }).length;

  const pickerItem = pickerState
    ? TEXT_COLOR_VARS.find((t) => t.id === pickerState.id)
    : null;

  return (
    <AppModal
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      icon={<TextFormatIcon className="app-modal__header-icon" />}
      title="Text Colors">
      <div className="tcd" onClick={() => setPickerState(null)}>
        <div className="tcd-mode">
          <span>
            Editing colors for <strong>{isDark ? "Dark" : "Light"} Mode</strong>.
            Switch the theme to edit the other one.
          </span>
          <button
            type="button"
            className="tcd-reset-all"
            onClick={handleResetAll}>
            <RestartAltIcon fontSize="small" />
            Reset all
          </button>
        </div>

        {GROUPS.map((group) => {
          const isOpen = openGroup === group.label;
          const changed = changedIn(group);
          return (
            <div
              key={group.label}
              className={`tcd-group${isOpen ? " tcd-group--open" : ""}`}>
              <button
                type="button"
                className="tcd-group-head"
                aria-expanded={isOpen}
                onClick={() => setOpenGroup(isOpen ? null : group.label)}>
                <span className="tcd-group-title">{group.label}</span>
                {changed > 0 && (
                  <span className="tcd-group-badge">{changed} changed</span>
                )}
                <ExpandMoreIcon className="tcd-group-arrow" fontSize="small" />
              </button>

              {isOpen && (
                <div className="tcd-group-body">
                  {group.note && <p className="tcd-group-note">{group.note}</p>}
                  {group.ids.map((id) => {
                    const item = TEXT_COLOR_VARS.find((t) => t.id === id);
                    if (!item) return null;
                    const current = colors[id];
                    const quick = getQuickColors(item);
                    const isCustom = !quick.some((c) => sameColor(c, current));
                    return (
                      <div key={id} className="tcd-row">
                        <span className="tcd-sample" style={{ color: current }}>
                          Aa
                        </span>
                        <span className="tcd-label">{item.label}</span>
                        <div className="tcd-swatches">
                          {quick.map((c, i) => (
                            <button
                              key={c}
                              type="button"
                              className={`tcd-swatch${sameColor(c, current) ? " tcd-swatch--selected" : ""}`}
                              style={{ background: c }}
                              title={i === 0 ? "Default" : c}
                              onClick={(e) => {
                                e.stopPropagation();
                                setColor(item, c);
                              }}>
                              {sameColor(c, current) && (
                                <CheckIcon className="tcd-swatch-check" />
                              )}
                            </button>
                          ))}
                          <button
                            type="button"
                            className={`tcd-swatch tcd-swatch--more${isCustom ? " tcd-swatch--selected" : ""}`}
                            style={isCustom ? { background: current } : undefined}
                            title="More colors"
                            onClick={(e) => handleMore(e, id)}>
                            {isCustom ? (
                              <CheckIcon className="tcd-swatch-check" />
                            ) : (
                              <AddIcon className="tcd-swatch-plus" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        <p className="tcd-hint">
          The first color in each row is the default. Changes apply right away.
        </p>
      </div>

      {pickerItem && (
        <ColorPicker
          key={pickerItem.id}
          color={colors[pickerItem.id]}
          position={pickerState.position}
          onChange={(hex) => setColor(pickerItem, hex)}
          onClose={() => setPickerState(null)}
        />
      )}
    </AppModal>
  );
};

export default TextColorPickerDialog;
