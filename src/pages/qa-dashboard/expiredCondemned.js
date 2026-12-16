// Expired and condemned items listed during a check.
export const ITEM_TYPES = [
  { value: "expired", label: "Expired" },
  { value: "condemned", label: "Condemned" },
];

export const PRODUCT_TYPES = [
  { value: "Fresh", label: "Fresh" },
  { value: "VAM", label: "VAM" },
  { value: "Condi", label: "Condi" },
];

let lastId = 0;

export const newItem = () => ({
  id: `${Date.now()}_${++lastId}`,
  type: "",
  product_type: "",
  uom: "",
  quantity: "",
  remarks: "",
});

export const hasItemType = (items, type) =>
  items.some((item) => String(item.type).toLowerCase() === type);

export const validateItems = (items, isNone) => {
  const errors = {};
  if (items.length === 0 && !isNone)
    errors.expired_condemned =
      "Add an item, or check that no expired or condemned items were found.";
  items.forEach((item) => {
    ["type", "product_type", "uom"].forEach((field) => {
      if (!item[field].trim()) errors[`ec_${item.id}_${field}`] = "Required";
    });
    if (!(Number(item.quantity) > 0))
      errors[`ec_${item.id}_quantity`] = "Must be more than 0";
  });
  return errors;
};

// The API doesn't document where saved items come back yet, so look in the
// places the other answers of a finished week are read from.
export const getSavedItems = (record) => {
  const saved = record?.audit_trail?.[0]?.new_data;
  const list = [
    record?.expired_condemned,
    saved?.inspection_metadata?.expired_condemned,
    saved?.expired_condemned,
  ].find(Array.isArray);
  return (list ?? []).map((item, idx) => ({ ...item, id: item.id ?? idx }));
};
