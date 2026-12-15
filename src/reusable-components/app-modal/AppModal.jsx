import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";

/**
 * Shared shell for add / view / edit modals: dialog, header with icon and
 * title, close button and scrolling content. Styles live in
 * src/styles/_modal.scss (`app-modal__*`).
 *
 * Backdrop clicks and Escape do not close it, so unsaved input is not lost;
 * only the close button (or the caller) closes it.
 */
const AppModal = ({
  open,
  onClose,
  icon,
  title,
  maxWidth = "xs",
  paperClassName = "",
  contentClassName = "",
  children,
}) => (
  <Dialog
    open={open}
    onClose={(e, reason) => {
      if (reason === "backdropClick") return;
      onClose();
    }}
    disableEscapeKeyDown
    maxWidth={maxWidth}
    fullWidth
    PaperProps={{
      className: `app-modal__paper${paperClassName ? ` ${paperClassName}` : ""}`,
    }}>
    <div className="app-modal__header">
      <div className="app-modal__header-title">
        {icon}
        <span>{title}</span>
      </div>
      <IconButton className="app-modal__close" onClick={onClose} size="small">
        <CloseIcon fontSize="small" />
      </IconButton>
    </div>

    <DialogContent
      className={`app-modal__content${contentClassName ? ` ${contentClassName}` : ""}`}>
      {children}
    </DialogContent>
  </Dialog>
);

export default AppModal;
