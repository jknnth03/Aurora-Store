// Unfinished "Start Checking" answers, kept on this device. Photos are files
// and can't be stored here, so only their count is kept.
const PREFIX = "scd_draft";

export const getDraftKey = ({
  userId,
  storeChecklistId,
  year,
  month,
  week,
  isStoreVisit = false,
}) =>
  [userId, storeChecklistId, year, month, week].some((v) => v == null)
    ? null
    : [
        PREFIX,
        userId,
        storeChecklistId,
        year,
        month,
        week,
        ...(isStoreVisit ? ["visit"] : []),
      ].join("_");

export const loadDraft = (key) => {
  if (!key) return null;
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

export const saveDraft = (key, draft) => {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Storage is full or blocked. Drop the older copy so an outdated draft
    // is never taken for the latest one.
    localStorage.removeItem(key);
  }
};

export const removeDraft = (key) => {
  if (key) localStorage.removeItem(key);
};
