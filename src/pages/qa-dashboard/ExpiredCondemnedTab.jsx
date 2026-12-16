import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { ITEM_TYPES, PRODUCT_TYPES, newItem } from "./expiredCondemned";

const SelectCell = ({ label, value, options, onChange, hasError }) => (
  <select
    className={`scd__cell-input${hasError ? " scd__cell-input--error" : ""}`}
    aria-label={label}
    value={value}
    onChange={(e) => onChange(e.target.value)}>
    <option value="">Select</option>
    {options.map((opt) => (
      <option key={opt.value} value={opt.value}>
        {opt.label}
      </option>
    ))}
  </select>
);

const getLabel = (options, value) =>
  options.find((opt) => opt.value.toLowerCase() === String(value).toLowerCase())
    ?.label ??
  (value || "—");

const ExpiredCondemnedTab = ({
  items,
  isNone,
  savedFlags,
  errors,
  isViewMode,
  onItemsChange,
  onNoneChange,
}) => {
  const updateItem = (id, field, value) =>
    onItemsChange(
      items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );

  const renderError = (id, field) =>
    errors[`ec_${id}_${field}`] && (
      <span className="scd__field-error">{errors[`ec_${id}_${field}`]}</span>
    );

  const table = (
    <div className="scd__section">
      <div className="scd__section-header">
        <span className="scd__section-title">Expired / Condemned Items</span>
        <span className="scd__section-grade">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>
      <div className="scd__table-scroll">
        <table className="scd__table scd__table--items">
          <thead>
            <tr className="scd__thead-row">
              <th className="scd__th">Type</th>
              <th className="scd__th">Product Type</th>
              <th className="scd__th scd__th--narrow">UOM</th>
              <th className="scd__th scd__th--narrow">Quantity</th>
              <th className="scd__th scd__th--remarks">Remarks</th>
              {!isViewMode && <th className="scd__th scd__th--action" />}
            </tr>
          </thead>
          <tbody>
            {items.map((item) =>
              isViewMode ? (
                <tr key={item.id} className="scd__tr">
                  <td className="scd__td">{getLabel(ITEM_TYPES, item.type)}</td>
                  <td className="scd__td">
                    {getLabel(PRODUCT_TYPES, item.product_type)}
                  </td>
                  <td className="scd__td">{item.uom || "—"}</td>
                  <td className="scd__td">{item.quantity || "—"}</td>
                  <td className="scd__td">{item.remarks || "—"}</td>
                </tr>
              ) : (
                <tr key={item.id} className="scd__tr">
                  <td className="scd__td">
                    <SelectCell
                      label="Type"
                      value={item.type}
                      options={ITEM_TYPES}
                      onChange={(val) => updateItem(item.id, "type", val)}
                      hasError={Boolean(errors[`ec_${item.id}_type`])}
                    />
                    {renderError(item.id, "type")}
                  </td>
                  <td className="scd__td">
                    <SelectCell
                      label="Product type"
                      value={item.product_type}
                      options={PRODUCT_TYPES}
                      onChange={(val) =>
                        updateItem(item.id, "product_type", val)
                      }
                      hasError={Boolean(errors[`ec_${item.id}_product_type`])}
                    />
                    {renderError(item.id, "product_type")}
                  </td>
                  <td className="scd__td">
                    <input
                      type="text"
                      aria-label="UOM"
                      className={`scd__cell-input${errors[`ec_${item.id}_uom`] ? " scd__cell-input--error" : ""}`}
                      placeholder="e.g. kg"
                      value={item.uom}
                      onChange={(e) =>
                        updateItem(item.id, "uom", e.target.value)
                      }
                    />
                    {renderError(item.id, "uom")}
                  </td>
                  <td className="scd__td">
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label="Quantity"
                      className={`scd__cell-input${errors[`ec_${item.id}_quantity`] ? " scd__cell-input--error" : ""}`}
                      placeholder="0"
                      value={item.quantity}
                      onChange={(e) => {
                        const { value } = e.target;
                        if (/^\d*\.?\d*$/.test(value))
                          updateItem(item.id, "quantity", value);
                      }}
                    />
                    {renderError(item.id, "quantity")}
                  </td>
                  <td className="scd__td">
                    <input
                      type="text"
                      aria-label="Remarks"
                      className="scd__cell-input"
                      placeholder="Optional"
                      value={item.remarks ?? ""}
                      onChange={(e) =>
                        updateItem(item.id, "remarks", e.target.value)
                      }
                    />
                  </td>
                  <td className="scd__td scd__td--action">
                    <Tooltip title="Remove item">
                      <IconButton
                        size="small"
                        aria-label="Remove item"
                        className="scd__attach-remove"
                        onClick={() =>
                          onItemsChange(items.filter((i) => i.id !== item.id))
                        }>
                        <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (isViewMode) {
    if (items.length > 0) return table;
    // Checklists answered before this tab only saved a yes or no.
    const found = [
      savedFlags.expired && "expired",
      savedFlags.condemned && "condemned",
    ].filter(Boolean);
    return (
      <p className="scd__empty">
        {found.length > 0
          ? `With ${found.join(" and ")} items. No item details were saved.`
          : "No expired or condemned items found."}
      </p>
    );
  }

  return (
    <div className="scd__ec">
      <label
        className={`scd__check${items.length > 0 ? " scd__check--disabled" : ""}${errors.expired_condemned ? " scd__check--error" : ""}`}>
        <input
          type="checkbox"
          checked={isNone}
          disabled={items.length > 0}
          onChange={(e) => onNoneChange(e.target.checked)}
        />
        <span>No expired or condemned items found</span>
      </label>
      {errors.expired_condemned && (
        <span className="scd__field-error">{errors.expired_condemned}</span>
      )}

      {items.length > 0 && table}

      <button
        type="button"
        className="scd__add-item"
        disabled={isNone}
        onClick={() => onItemsChange([...items, newItem()])}>
        <AddIcon sx={{ fontSize: 15 }} />
        Add Item
      </button>
    </div>
  );
};

export default ExpiredCondemnedTab;
