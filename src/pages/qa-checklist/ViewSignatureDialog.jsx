import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import CloseIcon from "@mui/icons-material/Close";
import DrawIcon from "@mui/icons-material/Draw";
import { useViewSignatureQuery } from "../../features/api/survey-approval/surveyApprovalApi";
import "./ViewSignatureDialog.scss";

const ViewSignatureDialog = ({ open, onClose, entryId, signerName }) => {
  // Fetches the signature image (returned as an object URL) only when the dialog is open
  const {
    data: signatureUrl,
    isFetching,
    isError,
  } = useViewSignatureQuery(entryId, {
    skip: !open || !entryId,
    refetchOnMountOrArgChange: true,
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ className: "vsig__paper" }}>
      <div className="vsig__header">
        <div className="vsig__header-left">
          <DrawIcon className="vsig__header-icon" />
          <span className="vsig__header-title">View Signature</span>
        </div>
        <IconButton size="small" className="vsig__close" onClick={onClose}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </div>
      <DialogContent className="vsig__content">
        <div className="vsig__sig-wrapper">
          {isFetching ? (
            <CircularProgress size={24} sx={{ color: "#e87722" }} />
          ) : isError ? (
            <p className="vsig__empty">Failed to load signature.</p>
          ) : signatureUrl ? (
            <img src={signatureUrl} alt="signature" className="vsig__sig-img" />
          ) : (
            <p className="vsig__empty">No signature available.</p>
          )}
        </div>
        <div className="vsig__sig-line">
          <span className="vsig__signer-name">{signerName}</span>
          <span className="vsig__signer-role">Store Representative</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ViewSignatureDialog;
