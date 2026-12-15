const EMPTY = "—";

// Plain fields sort by their value. Fields shown through render (store,
// region name, ...) sort by the text the user sees.
const getSortValue = (row, col) => {
  const raw = row[col.key];
  if (typeof raw === "string" || typeof raw === "number") return raw;
  const shown = col.render?.(raw, row);
  return typeof shown === "string" || typeof shown === "number" ? shown : null;
};

const isEmpty = (val) => val === null || val === "" || val === EMPTY;

// Sorts the rows that are loaded (the current page). Empty values stay last.
export const sortRows = (rows, columns, sortBy, sortOrder) => {
  const col = sortBy && columns.find((c) => c.key === sortBy);
  if (!col) return rows;
  const direction = sortOrder === "desc" ? -1 : 1;

  return rows
    .map((row) => ({ row, val: getSortValue(row, col) }))
    .sort((a, b) => {
      if (isEmpty(a.val) || isEmpty(b.val))
        return Number(isEmpty(a.val)) - Number(isEmpty(b.val));
      const cmp =
        typeof a.val === "number" && typeof b.val === "number"
          ? a.val - b.val
          : String(a.val).localeCompare(String(b.val), undefined, {
              numeric: true,
              sensitivity: "base",
            });
      return cmp * direction;
    })
    .map(({ row }) => row);
};
