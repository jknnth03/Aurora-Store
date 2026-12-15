import { useState } from "react";

/**
 * Archive / restore confirm-dialog state for list pages.
 *
 * @param {Function} toggleStatus  RTK mutation trigger that archives/restores by id
 * @param {string}   label         Entity name for the snackbar, e.g. "Area"
 * @param {Function} onArchived    Called after a successful archive
 * @param {Function} onRestored    Called after a successful restore
 */
const useArchiveRestore = (toggleStatus, label, { onArchived, onRestored } = {}) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toArchive, setToArchive] = useState(null);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [toRestore, setToRestore] = useState(null);

  const handleArchiveClick = (row) => {
    setToArchive(row);
    setConfirmOpen(true);
  };
  const handleConfirmArchive = async () => {
    try {
      await toggleStatus(toArchive.id).unwrap();
      window.__snackbar__?.enqueueSnackbar(`${label} archived successfully.`, {
        variant: "success",
      });
      setConfirmOpen(false);
      setToArchive(null);
      onArchived?.();
    } catch (err) {
      console.error("Archive failed:", err);
    }
  };

  const handleRestoreClick = (row) => {
    setToRestore(row);
    setRestoreConfirmOpen(true);
  };
  const handleConfirmRestore = async () => {
    try {
      await toggleStatus(toRestore.id).unwrap();
      window.__snackbar__?.enqueueSnackbar(`${label} restored successfully.`, {
        variant: "success",
      });
      setRestoreConfirmOpen(false);
      setToRestore(null);
      onRestored?.();
    } catch (err) {
      console.error("Restore failed:", err);
    }
  };

  return {
    confirmOpen,
    setConfirmOpen,
    toArchive,
    setToArchive,
    restoreConfirmOpen,
    setRestoreConfirmOpen,
    toRestore,
    setToRestore,
    handleArchiveClick,
    handleConfirmArchive,
    handleRestoreClick,
    handleConfirmRestore,
  };
};

export default useArchiveRestore;
