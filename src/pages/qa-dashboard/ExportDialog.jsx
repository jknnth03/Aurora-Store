import { useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import CloseIcon from "@mui/icons-material/Close";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import ExportSelect from "./ExportSelect";
import "./ExportDialog.scss";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

const getYearOptions = () => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear; y >= currentYear - 5; y -= 1) {
    years.push({ value: y, label: String(y) });
  }
  return years;
};

const ExportDialog = ({
  open,
  onClose,
  onExport,
  areaOptions = [],
  isExporting = false,
  title = "Export QA Dashboard Report",
}) => {
  const [areaId, setAreaId] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [errors, setErrors] = useState({});

  const yearOptions = getYearOptions();

  const handleClose = () => {
    setAreaId("");
    setMonth("");
    setYear("");
    setErrors({});
    onClose?.();
  };

  const handleAreaChange = (value) => {
    setAreaId(value);
    setErrors((prev) => ({ ...prev, areaId: undefined }));
  };

  const handleMonthChange = (value) => {
    setMonth(value);
    setErrors((prev) => ({ ...prev, month: undefined }));
  };

  const handleYearChange = (value) => {
    setYear(value);
    setErrors((prev) => ({ ...prev, year: undefined }));
  };

  const handleExport = () => {
    const newErrors = {};

    if (!areaId) newErrors.areaId = "Area is required";
    if (!month) newErrors.month = "Month is required";
    if (!year) newErrors.year = "Year is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onExport?.({
      area_id: Number(areaId),
      month: Number(month),
      year: Number(year),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="xs"
      fullWidth
      classes={{ paper: "export-dialog" }}>
      <div className="export-dialog__header">
        <div className="export-dialog__title">
          <FileDownloadOutlinedIcon className="export-dialog__title-icon" />
          <span>{title}</span>
        </div>
        <IconButton
          className="export-dialog__close-btn"
          onClick={handleClose}
          size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </div>

      <DialogContent className="export-dialog__content">
        <ExportSelect
          id="export-area"
          label="Area"
          placeholder="Select Area"
          value={areaId}
          options={areaOptions}
          error={errors.areaId}
          onChange={handleAreaChange}
        />

        <ExportSelect
          id="export-month"
          label="Month"
          placeholder="Select Month"
          value={month}
          options={MONTHS}
          error={errors.month}
          onChange={handleMonthChange}
        />

        <ExportSelect
          id="export-year"
          label="Year"
          placeholder="Select Year"
          value={year}
          options={yearOptions}
          error={errors.year}
          onChange={handleYearChange}
        />

        <div className="export-dialog__footer">
          <Button className="export-dialog__cancel-btn" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            className="export-dialog__export-btn"
            variant="contained"
            disableElevation
            disabled={isExporting}
            startIcon={<FileDownloadOutlinedIcon />}
            onClick={handleExport}>
            {isExporting ? "Exporting..." : "Export"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExportDialog;
