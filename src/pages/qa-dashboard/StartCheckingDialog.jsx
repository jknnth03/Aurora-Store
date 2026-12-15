import { useState, useRef, useEffect } from "react";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import Snackbar from "@mui/material/Snackbar";
import MuiAlert from "@mui/material/Alert";
import CloseIcon from "@mui/icons-material/Close";
import ChecklistIcon from "@mui/icons-material/Checklist";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import CameraAltIcon from "@mui/icons-material/CameraAlt";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VisibilityIcon from "@mui/icons-material/Visibility";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import AttachmentViewerDialog from "./AttachmentviewerDialog";
import GuidelineDialog from "./GuidelineDialog";
import {
  useGetQaChecklistByIdQuery,
  useAnswerChecklistMutation,
  useReSurveyMutation,
} from "../../features/api/qa-checklist/qaChecklistApi";
import { useGetChecklistByIdQuery } from "../../features/api/masterlist/checklistApi";
import { useGetGuidelinesQuery } from "../../features/api/masterlist/guidelinesApi";
import { useGetScoreRatingsQuery } from "../../features/api/masterlist/scoreRatingApi";
import ConfirmDialog from "../../reusable-components/comfirm-dialog/ConfirmDialog";
import { getStoredUser } from "../../utils/permissions";
import { getApiErrorMessage } from "../../utils/getApiErrorMessage";
import {
  getDraftKey,
  loadDraft,
  saveDraft,
  removeDraft,
} from "../../utils/checklistDraft";
import "./StartCheckingDialog.scss";

const EMPTY_OTHERS = {
  start_time: "",
  end_time: "",
  store_visit: "",
  expired: "",
  condemned: "",
  staff_on_duty: "",
  good_points: "",
  notes: "",
};

const COMPLIANCE_COLORS = ["green", "orange", "red"];

const RequiredMark = () => (
  <span className="scd__required" aria-hidden="true">
    {" "}
    *
  </span>
);

const SkeletonBlock = () => (
  <div className="scd__skeleton-wrap">
    {[70, 50, 85, 60, 40, 75].map((w, i) => (
      <span
        key={i}
        className="ut__skeleton"
        style={{
          width: `${w}%`,
          height: 18,
          borderRadius: 6,
          display: "block",
        }}
      />
    ))}
  </div>
);

const normalizeAttachments = (raw) => {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list
    .map((att) => ({
      url: att?.file_url ?? att?.url ?? att?.path ?? null,
      name: att?.original_name ?? att?.file_name ?? att?.name ?? null,
    }))
    .filter((att) => att.url);
};

const AttachmentCell = ({ value, onChange, disabled, viewItems }) => {
  const fileRef = useRef(null);
  const cameraRef = useRef(null);
  const [previewItem, setPreviewItem] = useState(null);

  const files = Array.isArray(value) ? value : [];
  const items = Array.isArray(viewItems) ? viewItems : [];

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length > 0) onChange([...files, ...picked]);
    e.target.value = "";
  };

  const handleRemove = (idx) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  if (disabled) {
    if (items.length > 0) {
      return (
        <>
          <div className="scd__attach-cell">
            {items.map((item, idx) => (
              <div className="scd__attach-preview" key={`${item.url}-${idx}`}>
                <Tooltip title={item.name || "View attachment"} placement="top">
                  <span className="scd__attach-name scd__attach-name--view">
                    {item.name || "attachment"}
                  </span>
                </Tooltip>
                <Tooltip title="View file" placement="top">
                  <IconButton
                    size="small"
                    className="scd__attach-view-btn"
                    onClick={() => setPreviewItem(item)}>
                    <VisibilityIcon sx={{ fontSize: 14 }} />
                  </IconButton>
                </Tooltip>
              </div>
            ))}
          </div>
          <AttachmentViewerDialog
            open={!!previewItem}
            onClose={() => setPreviewItem(null)}
            attachment={previewItem}
          />
        </>
      );
    }
    return (
      <div className="scd__attach-cell">
        <span className="scd__compliance-dash">—</span>
      </div>
    );
  }

  return (
    <div className="scd__attach-cell">
      <input
        type="file"
        multiple
        ref={fileRef}
        style={{ display: "none" }}
        accept="image/*"
        onChange={handleFileChange}
      />
      <input
        type="file"
        ref={cameraRef}
        style={{ display: "none" }}
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
      />
      {files.map((file, idx) => (
        <div className="scd__attach-preview" key={`${file.name}-${idx}`}>
          <Tooltip title={file.name} placement="top">
            <span className="scd__attach-name">{file.name}</span>
          </Tooltip>
          <Tooltip title="Remove">
            <IconButton
              size="small"
              className="scd__attach-remove"
              onClick={() => handleRemove(idx)}>
              <DeleteOutlineIcon sx={{ fontSize: 13 }} />
            </IconButton>
          </Tooltip>
        </div>
      ))}
      <Tooltip title="Attach file" placement="top">
        <button
          type="button"
          className="scd__attach-btn"
          onClick={() => fileRef.current?.click()}>
          <AttachFileIcon sx={{ fontSize: 14 }} />
          <span>{files.length > 0 ? "Add more" : "No file"}</span>
        </button>
      </Tooltip>
      <Tooltip title="Take a photo" placement="top">
        <button
          type="button"
          className="scd__attach-btn scd__attach-btn--camera"
          onClick={() => cameraRef.current?.click()}>
          <CameraAltIcon sx={{ fontSize: 14 }} />
          <span>Camera</span>
        </button>
      </Tooltip>
    </div>
  );
};

const StartCheckingDialog = ({
  open,
  onClose,
  storeId,
  month,
  year,
  week,
  storeChecklistId,
  weeklyRecordId,
  checklistId,
  isReSurvey,
  isViewMode = false,
  viewData = null,
}) => {
  const { data, isFetching } = useGetQaChecklistByIdQuery(
    { id: storeId, month, year, week, store_checklist_id: storeChecklistId },
    {
      skip: !open || !storeId || !storeChecklistId,
      refetchOnMountOrArgChange: true,
    },
  );

  const [answerChecklist, { isLoading: isSubmittingAnswer }] =
    useAnswerChecklistMutation();
  const [reSurvey, { isLoading: isSubmittingReSurvey }] = useReSurveyMutation();
  const isSubmitting = isSubmittingAnswer || isSubmittingReSurvey;

  const [guidelineOpen, setGuidelineOpen] = useState(false);

  const { data: guidelinesData, isFetching: isFetchingGuidelines } =
    useGetGuidelinesQuery(undefined, { skip: !open });

  const matchedGuideline = (guidelinesData?.data ?? []).find(
    (g) =>
      g.status === "active" &&
      (g.applies_to_all || g.checklists?.some((c) => c.id === checklistId)),
  );

  const { data: scoreRatingsData } = useGetScoreRatingsQuery(undefined, {
    skip: !open,
  });

  const scoreOptions = (scoreRatingsData?.data?.data ?? [])
    .slice()
    .sort((a, b) => b.score - a.score)
    .map((r) => ({ id: r.id, option_text: String(r.score) }));

  // scoreOptions is sorted from highest to lowest.
  const isPass = (compliance, options = scoreOptions) =>
    compliance !== "" && compliance === options[0]?.option_text;

  // TSQA rule: the lowest score needs remarks (attachment stays optional);
  // the scores in between leave both optional.
  const needsRemarks = (compliance) =>
    compliance !== "" &&
    !isPass(compliance) &&
    compliance === scoreOptions.at(-1)?.option_text;

  const storeData = data?.data ?? null;
  const storeChecklist = storeData?.store_checklist?.[0] ?? null;

  const { data: checklistData, isFetching: isFetchingChecklist } =
    useGetChecklistByIdQuery(checklistId, { skip: !checklistId || !open });

  const sections = checklistData?.data?.sections ?? [];

  // Per-category grade saved with a submitted checklist (view mode only).
  const snapshotSections =
    viewData?.audit_trail?.[0]?.new_data?.checklist_snapshot?.sections ?? [];

  // A finished week keeps the scores it was answered with, so a later change
  // in Score Rating doesn't change how it looks.
  const savedQuestions = new Map(
    snapshotSections.flatMap((s) => s.questions ?? []).map((q) => [q.id, q]),
  );
  const getQuestionOptions = (questionId) => {
    const saved = isViewMode ? savedQuestions.get(questionId) : null;
    if (!saved) return scoreOptions;
    const texts = (saved.options ?? []).map((opt) => String(opt.option_text));
    const answer = saved.response?.answer_text;
    if (answer != null) texts.push(String(answer));
    return [...new Set(texts)]
      .sort((a, b) => Number(b) - Number(a))
      .map((text) => ({ id: text, option_text: text }));
  };

  const getCategoryGrade = (section) => {
    const match =
      snapshotSections.find((s) => s.id != null && s.id === section.id) ??
      snapshotSections.find(
        (s) => s.title != null && s.title === (section.title ?? section.name),
      );
    const grade = match?.grade;
    if (!grade || grade.percentage == null) return null;
    return {
      earned: grade.earned_points ?? 0,
      max: grade.max_points ?? 0,
      percentage: parseFloat(grade.percentage).toFixed(2),
    };
  };

  const [answers, setAnswers] = useState({});
  const [others, setOthers] = useState(EMPTY_OTHERS);
  const [errors, setErrors] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: "" });
  const [submitError, setSubmitError] = useState("");
  // null, or { title, message, confirmLabel, onConfirm }
  const [confirm, setConfirm] = useState(null);
  const [restoredDraft, setRestoredDraft] = useState(null);

  const currentUser = getStoredUser();
  const draftKey = isViewMode
    ? null
    : getDraftKey({
        userId: currentUser.id ?? currentUser.username,
        storeChecklistId,
        year,
        month,
        week,
      });
  const { store_visit, expired, condemned, staff_on_duty, good_points, notes } =
    others;
  const photoCount = Object.values(answers).reduce(
    (sum, ans) => sum + (ans.attachments?.length ?? 0),
    0,
  );
  const hasTypedAnswers =
    Object.values(answers).some((ans) => ans.compliance || ans.remarks) ||
    [store_visit, expired, condemned, staff_on_duty, good_points, notes].some(
      Boolean,
    );
  const hasUnsavedWork =
    open && !isViewMode && (hasTypedAnswers || photoCount > 0);

  const intervalRef = useRef(null);
  const contentRef = useRef(null);
  const getNow = () => new Date().toTimeString().slice(0, 5);

  useEffect(() => {
    if (!open) {
      clearInterval(intervalRef.current);
      return;
    }

    if (isViewMode && viewData) {
      const auditTrail = viewData?.audit_trail?.[0]?.new_data ?? null;
      const meta = auditTrail?.inspection_metadata ?? null;
      const snapshot = auditTrail?.checklist_snapshot ?? null;

      const rebuiltAnswers = {};
      snapshot?.sections?.forEach((section) => {
        section?.questions?.forEach((q) => {
          if (q.response) {
            const rawAttachments =
              q.response.attachments ?? q.response.attachment ?? null;
            rebuiltAnswers[q.id] = {
              compliance: String(
                q.response.answer_text ?? q.response.answer ?? "",
              ),
              remarks: q.response.remarks ?? "",
              attachments: [],
              attachmentItems: normalizeAttachments(rawAttachments),
            };
          }
        });
      });
      setAnswers(rebuiltAnswers);

      const rawDuties = meta?.staff_on_duty ?? meta?.store_duties ?? "";
      const staffText = Array.isArray(rawDuties)
        ? rawDuties
            .map((u) =>
              typeof u === "string"
                ? u
                : (u?.full_name ?? u?.name ?? u?.username ?? ""),
            )
            .filter(Boolean)
            .join(", ")
        : String(rawDuties ?? "");

      setOthers({
        start_time: viewData?.start_time ?? "",
        end_time: viewData?.end_time ?? "",
        store_visit:
          meta?.store_visit === "1" || meta?.store_visit === 1 ? "Yes" : "No",
        expired:
          meta?.expired === "1" || meta?.expired === 1
            ? "with expired items"
            : "without expired items",
        condemned:
          meta?.condemned === "1" || meta?.condemned === 1
            ? "with condemned items"
            : "without condemned items",
        staff_on_duty: staffText,
        good_points: meta?.good_points ?? "",
        notes: meta?.notes ?? "",
      });
    } else {
      const draft = loadDraft(draftKey);
      // Keep the original start time only when the draft is from today.
      const isFromToday = draft?.date === new Date().toDateString();
      setAnswers(draft?.answers ?? {});
      setOthers({
        ...EMPTY_OTHERS,
        ...draft?.others,
        start_time: (isFromToday && draft.start_time) || getNow(),
        end_time: getNow(),
      });
      setRestoredDraft(draft);
      intervalRef.current = setInterval(() => {
        setOthers((p) => ({ ...p, end_time: getNow() }));
      }, 1000);
    }

    return () => clearInterval(intervalRef.current);
  }, [open, isViewMode, viewData, draftKey]);

  // Save the answers on this device as they are typed. end_time is left out
  // because it changes every second.
  useEffect(() => {
    if (!open || !draftKey || !hasTypedAnswers) return;
    const savedAnswers = Object.fromEntries(
      Object.entries(answers).map(([qId, { compliance, remarks }]) => [
        qId,
        { compliance, remarks },
      ]),
    );
    saveDraft(draftKey, {
      date: new Date().toDateString(),
      start_time: others.start_time,
      photoCount,
      answers: savedAnswers,
      others: {
        store_visit,
        expired,
        condemned,
        staff_on_duty,
        good_points,
        notes,
      },
    });
  }, [
    open,
    draftKey,
    hasTypedAnswers,
    answers,
    photoCount,
    others.start_time,
    store_visit,
    expired,
    condemned,
    staff_on_duty,
    good_points,
    notes,
  ]);

  // Browser warning on refresh or tab close.
  useEffect(() => {
    if (!hasUnsavedWork) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedWork]);

  // Looked up from the current Score Rating list, so a restored draft never
  // submits an old rating id.
  const getRatingId = (compliance) =>
    scoreOptions.find((opt) => opt.option_text === compliance)?.id ?? "";

  const setCompliance = (qId, val) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        compliance: val,
        ...(isPass(val) ? { remarks: "", attachments: [] } : {}),
      },
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`compliance_${qId}`];
      if (!needsRemarks(val)) delete next[`remarks_${qId}`];
      return next;
    });
  };

  const handleSetAll = (section, optionText) => {
    section.questions.forEach((q) => setCompliance(q.id, optionText));
  };

  const isSetAllChecked = (section, optionText) =>
    section.questions.length > 0 &&
    section.questions.every((q) => answers[q.id]?.compliance === optionText);

  const setRemarks = (qId, val) => {
    setAnswers((prev) => ({ ...prev, [qId]: { ...prev[qId], remarks: val } }));
    if (val.trim())
      setErrors((prev) => {
        const next = { ...prev };
        delete next[`remarks_${qId}`];
        return next;
      });
  };

  const setAttachments = (qId, files) =>
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], attachments: files },
    }));

  const validate = () => {
    const newErrors = {};

    sections.forEach((section) => {
      section.questions.forEach((q) => {
        const ans = answers[q.id] ?? {};
        const compliance = ans.compliance ?? "";
        if (!getRatingId(compliance)) newErrors[`compliance_${q.id}`] = "Required";
        else if (needsRemarks(compliance) && !ans.remarks?.trim())
          newErrors[`remarks_${q.id}`] = `Remarks are required for a ${compliance}`;
      });
    });

    if (!others.store_visit) newErrors["store_visit"] = "Required";
    if (!others.expired) newErrors["expired"] = "Required";
    if (!others.condemned) newErrors["condemned"] = "Required";
    if (!others.staff_on_duty?.trim()) newErrors["staff_on_duty"] = "Required";
    if (!others.good_points?.trim()) newErrors["good_points"] = "Required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const resetForm = () => {
    setAnswers({});
    setErrors({});
    setOthers(EMPTY_OTHERS);
    setSubmitError("");
    setRestoredDraft(null);
    setConfirm(null);
  };

  const closeDialog = () => {
    resetForm();
    onClose();
  };

  const handleClose = () => {
    if (!hasUnsavedWork) {
      closeDialog();
      return;
    }
    const isSaved = hasTypedAnswers && loadDraft(draftKey);
    setConfirm({
      title: "Close this checklist?",
      message: !isSaved
        ? "It has not been submitted. Your answers and photos will be lost."
        : photoCount > 0
          ? "It has not been submitted. Your answers stay saved on this device, but you will need to attach the photos again."
          : "It has not been submitted. Your answers stay saved on this device so you can continue later.",
      confirmLabel: "Close",
      onConfirm: closeDialog,
    });
  };

  const handleStartOver = () =>
    setConfirm({
      title: "Start over?",
      message: "All answers on this checklist will be cleared.",
      confirmLabel: "Start over",
      onConfirm: () => {
        removeDraft(draftKey);
        resetForm();
        setOthers({
          ...EMPTY_OTHERS,
          start_time: getNow(),
          end_time: getNow(),
        });
      },
    });

  const buildFormData = () => {
    const formData = new FormData();
    formData.append("start_time", others.start_time ?? "");
    formData.append("end_time", others.end_time ?? "");
    formData.append("store_id", storeId);
    formData.append("checklist_id", checklistData?.data?.id ?? "");
    formData.append("store_checklist_id", storeChecklistId ?? "");
    formData.append("code", storeChecklist?.code ?? "");
    formData.append("status", "Completed");
    formData.append("late_survey", 0);

    sections.forEach((section, sIdx) => {
      formData.append(`section[${sIdx}][section_id]`, section.id);
      formData.append(
        `section[${sIdx}][section_order_index]`,
        section.order_index,
      );
      formData.append(`section[${sIdx}][category_id]`, section.category_id);
    });

    let rIdx = 0;
    sections.forEach((section) => {
      section.questions.forEach((q) => {
        const ans = answers[q.id] ?? {};
        formData.append(`responses[${rIdx}][section_id]`, section.id);
        formData.append(`responses[${rIdx}][question_id]`, q.id);
        formData.append(
          `responses[${rIdx}][question_order_index]`,
          q.order_index,
        );
        formData.append(`responses[${rIdx}][question_text]`, q.question_text);
        formData.append(`responses[${rIdx}][question_type]`, q.question_type);
        formData.append(`responses[${rIdx}][answer]`, getRatingId(ans.compliance));
        formData.append(
          `responses[${rIdx}][answer_text]`,
          ans.compliance ?? "",
        );
        formData.append(`responses[${rIdx}][remarks]`, ans.remarks ?? "");
        (ans.attachments ?? []).forEach((file) => {
          formData.append(`responses[${rIdx}][attachment][]`, file);
        });
        rIdx++;
      });
    });

    formData.append("store_visit", others.store_visit === "Yes" ? 1 : 0);
    formData.append("expired", others.expired === "with expired items" ? 1 : 0);
    formData.append(
      "condemned",
      others.condemned === "with condemned items" ? 1 : 0,
    );
    formData.append("good_points", others.good_points ?? "");
    formData.append("notes", others.notes ?? "");
    formData.append("store_duty_id", others.staff_on_duty?.trim() ?? "");

    return formData;
  };

  const scrollToFirstError = () => {
    // Wait for the error styles to render, then bring the topmost one into view.
    requestAnimationFrame(() => {
      const firstError = contentRef.current?.querySelector(
        ".scd__radio-box--error, .scd__textarea-input--error",
      );
      firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const handleSubmit = async () => {
    if (!validate()) {
      scrollToFirstError();
      return;
    }
    const formData = buildFormData();
    setSubmitError("");
    try {
      if (isReSurvey) {
        await reSurvey({ id: weeklyRecordId, formData }).unwrap();
      } else {
        await answerChecklist(formData).unwrap();
      }
      setSnackbar({
        open: true,
        message: "Checking completed! Check the report for details.",
      });
      removeDraft(draftKey);
      closeDialog();
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(
          err,
          "The checklist was not submitted. Please try again.",
        ),
      );
    }
  };

  const handleSnackbarClose = (_, reason) => {
    if (reason === "clickaway") return;
    setSnackbar({ open: false, message: "" });
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={(_, reason) => {
          if (reason === "backdropClick") return;
          handleClose();
        }}
        disableEscapeKeyDown
        maxWidth="md"
        fullWidth
        PaperProps={{
          className: `scd__paper${isViewMode ? " scd__paper--view" : ""}`,
        }}>
        <div className="scd__header">
          <div className="app-modal__header-title">
            <ChecklistIcon className="app-modal__header-icon" />
            <span>{isViewMode ? "View Checklist" : "Start Checking"}</span>
          </div>
          <IconButton size="small" className="app-modal__close" onClick={handleClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>

        <DialogContent className="scd__content" ref={contentRef}>
          {restoredDraft && (
            <MuiAlert
              severity="info"
              className="scd__notice"
              action={
                <Button color="inherit" size="small" onClick={handleStartOver}>
                  START OVER
                </Button>
              }>
              Your unfinished answers were restored.
              {restoredDraft.photoCount > 0 &&
                ` Please attach your photos again (${restoredDraft.photoCount} before).`}
            </MuiAlert>
          )}
          {isFetching ? (
            <SkeletonBlock />
          ) : !storeData ? (
            <p className="scd__empty">No checklist data found.</p>
          ) : (
            <>
              <div className="scd__name-row">
                <span className="scd__name-value">
                  {storeData.name} — {storeChecklist?.checklist ?? ""}
                </span>
                <Tooltip
                  title={
                    !matchedGuideline && !isFetchingGuidelines
                      ? "No guideline available for this checklist"
                      : ""
                  }
                  placement="top">
                  <span>
                    <Button
                      size="small"
                      startIcon={<MenuBookIcon sx={{ fontSize: 15 }} />}
                      onClick={() => setGuidelineOpen(true)}
                      disabled={!matchedGuideline && !isFetchingGuidelines}
                      className="scd__btn-guideline">
                      VIEW GUIDELINE
                    </Button>
                  </span>
                </Tooltip>
              </div>
              {!storeChecklist ? (
                <p className="scd__empty">No store checklist found.</p>
              ) : (
                <div className="scd__sections">
                  {isFetchingChecklist ? (
                    <SkeletonBlock />
                  ) : sections.length === 0 ? (
                    <em className="scd__empty">No questions found.</em>
                  ) : (
                    sections.map((section) => {
                      const categoryGrade = isViewMode
                        ? getCategoryGrade(section)
                        : null;
                      // Category weight from the checklist setup ("Category Grade").
                      const rawWeight =
                        section.percentage ?? section.score_grade;
                      const categoryWeight =
                        !isViewMode &&
                        rawWeight != null &&
                        rawWeight !== "" &&
                        !Number.isNaN(Number(rawWeight))
                          ? Number(rawWeight)
                          : null;
                      return (
                      <div className="scd__section" key={section.id}>
                        <div className="scd__section-header">
                          <span className="scd__section-title">
                            {section.name ??
                              section.title ??
                              section.section_name ??
                              "Category"}
                          </span>
                          {categoryGrade && (
                            <span className="scd__section-grade">
                              {categoryGrade.earned} / {categoryGrade.max} (
                              {categoryGrade.percentage}%)
                            </span>
                          )}
                          {categoryWeight != null && (
                            <span className="scd__section-grade">
                              {categoryWeight}%
                            </span>
                          )}
                        </div>
                        <div className="scd__table-scroll">
                          <table className="scd__table">
                            <thead>
                              <tr className="scd__thead-row">
                                <th className="scd__th scd__th--item">Item</th>
                                <th className="scd__th scd__th--compliance">
                                  Compliance{!isViewMode && <RequiredMark />}
                                </th>
                                <th className="scd__th scd__th--remarks">
                                  Remarks
                                </th>
                                <th className="scd__th scd__th--attachment">
                                  Attachment
                                </th>
                              </tr>
                              {!isViewMode &&
                                section.questions.length > 0 &&
                                scoreOptions.length > 0 && (
                                  <tr className="scd__setall-row">
                                    <td className="scd__td scd__td--item scd__setall-label">
                                      <DoneAllIcon sx={{ fontSize: 14 }} />
                                      <span>SET ALL TO</span>
                                    </td>
                                    <td className="scd__td scd__td--compliance">
                                      <div className="scd__radio-box scd__radio-box--setall">
                                        {scoreOptions.map((opt, optIdx) => (
                                          <label
                                            key={opt.id}
                                            className="scd__radio-item">
                                            <input
                                              type="radio"
                                              name={`setall_${section.id}`}
                                              value={opt.option_text}
                                              checked={isSetAllChecked(
                                                section,
                                                opt.option_text,
                                              )}
                                              onChange={() =>
                                                handleSetAll(
                                                  section,
                                                  opt.option_text,
                                                )
                                              }
                                              className="scd__radio-input"
                                            />
                                            <span
                                              className={`scd__radio-circle${COMPLIANCE_COLORS[optIdx] ? ` scd__radio-circle--${COMPLIANCE_COLORS[optIdx]}` : ""}`}
                                            />
                                            <span className="scd__radio-text">
                                              {opt.option_text}
                                            </span>
                                          </label>
                                        ))}
                                      </div>
                                    </td>
                                    <td className="scd__td scd__td--remarks">
                                      <span className="scd__setall-hint">
                                        Applies to all items in this category
                                      </span>
                                    </td>
                                    <td className="scd__td scd__td--attachment" />
                                  </tr>
                                )}
                            </thead>
                            <tbody>
                              {section.questions.map((q, qIdx) => {
                                const compliance =
                                  answers[q.id]?.compliance ?? "";
                                const questionOptions = getQuestionOptions(q.id);
                                const pass = isPass(
                                  compliance,
                                  questionOptions,
                                );
                                const complianceError =
                                  errors[`compliance_${q.id}`];
                                const remarksRequired =
                                  !isViewMode && needsRemarks(compliance);
                                const remarksError = errors[`remarks_${q.id}`];

                                return (
                                  <tr key={q.id} className="scd__tr">
                                    <td className="scd__td scd__td--item">
                                      {qIdx + 1}. {q.question_text}
                                    </td>
                                    <td className="scd__td scd__td--compliance">
                                      <div
                                        className={`scd__radio-box${isViewMode ? " scd__radio-box--readonly" : ""}${complianceError ? " scd__radio-box--error" : ""}`}>
                                        {questionOptions.map((opt, optIdx) => (
                                          <label
                                            key={opt.id}
                                            className={`scd__radio-item${isViewMode ? " scd__radio-item--readonly" : ""}`}>
                                            <input
                                              type="radio"
                                              name={`compliance_${q.id}`}
                                              value={opt.option_text}
                                              checked={
                                                compliance === opt.option_text
                                              }
                                              onChange={() =>
                                                !isViewMode &&
                                                setCompliance(
                                                  q.id,
                                                  opt.option_text,
                                                )
                                              }
                                              className="scd__radio-input"
                                              readOnly={isViewMode}
                                            />
                                            <span
                                              className={`scd__radio-circle${COMPLIANCE_COLORS[optIdx] ? ` scd__radio-circle--${COMPLIANCE_COLORS[optIdx]}` : ""}`}
                                            />
                                            <span className="scd__radio-text">
                                              {opt.option_text}
                                            </span>
                                          </label>
                                        ))}
                                      </div>
                                      {complianceError && (
                                        <span className="scd__field-error">
                                          {complianceError}
                                        </span>
                                      )}
                                    </td>
                                    <td className="scd__td scd__td--remarks">
                                      <textarea
                                        className={`scd__textarea-input${isViewMode || pass ? " scd__textarea-input--readonly" : ""}${remarksError ? " scd__textarea-input--error" : ""}`}
                                        placeholder={
                                          pass
                                            ? "N/A"
                                            : remarksRequired
                                              ? "Required: enter your remarks"
                                              : "Enter your response"
                                        }
                                        value={answers[q.id]?.remarks ?? ""}
                                        onChange={(e) =>
                                          !isViewMode &&
                                          !pass &&
                                          setRemarks(q.id, e.target.value)
                                        }
                                        rows={2}
                                        readOnly={isViewMode || pass}
                                      />
                                      {remarksError && (
                                        <span className="scd__field-error">
                                          {remarksError}
                                        </span>
                                      )}
                                    </td>
                                    <td className="scd__td scd__td--attachment">
                                      <AttachmentCell
                                        value={answers[q.id]?.attachments ?? []}
                                        onChange={(files) =>
                                          !isViewMode &&
                                          setAttachments(q.id, files)
                                        }
                                        disabled={isViewMode || pass}
                                        viewItems={
                                          answers[q.id]?.attachmentItems ?? []
                                        }
                                      />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                      );
                    })
                  )}
                </div>
              )}

              <div className="scd__others">
                <div className="scd__others-header">
                  <span>Others</span>
                </div>
                <div className="scd__others-body">
                  <div className="scd__field">
                    <span className="scd__field-label">Start Time</span>
                    <input
                      type="time"
                      className="scd__time-input"
                      value={others.start_time}
                      readOnly
                      onChange={() => {}}
                    />
                  </div>

                  <div className="scd__field">
                    <span className="scd__field-label">End Time</span>
                    <input
                      type="time"
                      className="scd__time-input"
                      value={others.end_time}
                      readOnly
                      onChange={() => {}}
                    />
                  </div>

                  <div className="scd__field">
                    <span className="scd__field-label">
                      Store Visit{!isViewMode && <RequiredMark />}
                    </span>
                    <div
                      className={`scd__radio-box${isViewMode ? " scd__radio-box--readonly" : ""}${errors.store_visit ? " scd__radio-box--error" : ""}`}>
                      {["Yes", "No"].map((opt) => (
                        <label
                          key={opt}
                          className={`scd__radio-item${isViewMode ? " scd__radio-item--readonly" : ""}`}>
                          <input
                            type="radio"
                            name="store_visit"
                            value={opt}
                            checked={others.store_visit === opt}
                            onChange={() => {
                              if (!isViewMode) {
                                setOthers((p) => ({
                                  ...p,
                                  store_visit: opt,
                                }));
                                setErrors((p) => {
                                  const n = { ...p };
                                  delete n.store_visit;
                                  return n;
                                });
                              }
                            }}
                            className="scd__radio-input"
                            readOnly={isViewMode}
                          />
                          <span className="scd__radio-circle" />
                          <span className="scd__radio-text">{opt}</span>
                        </label>
                      ))}
                    </div>
                    {errors.store_visit && (
                      <span className="scd__field-error">
                        {errors.store_visit}
                      </span>
                    )}
                  </div>

                  <div className="scd__field">
                    <span className="scd__field-label">
                      Expired{!isViewMode && <RequiredMark />}
                    </span>
                    <div
                      className={`scd__radio-box${isViewMode ? " scd__radio-box--readonly" : ""}${errors.expired ? " scd__radio-box--error" : ""}`}>
                      {["without expired items", "with expired items"].map(
                        (opt) => (
                          <label
                            key={opt}
                            className={`scd__radio-item${isViewMode ? " scd__radio-item--readonly" : ""}`}>
                            <input
                              type="radio"
                              name="expired"
                              value={opt}
                              checked={others.expired === opt}
                              onChange={() => {
                                if (!isViewMode) {
                                  setOthers((p) => ({ ...p, expired: opt }));
                                  setErrors((p) => {
                                    const n = { ...p };
                                    delete n.expired;
                                    return n;
                                  });
                                }
                              }}
                              className="scd__radio-input"
                              readOnly={isViewMode}
                            />
                            <span className="scd__radio-circle" />
                            <span className="scd__radio-text">{opt}</span>
                          </label>
                        ),
                      )}
                    </div>
                    {errors.expired && (
                      <span className="scd__field-error">{errors.expired}</span>
                    )}
                  </div>

                  <div className="scd__field">
                    <span className="scd__field-label">
                      Condemned{!isViewMode && <RequiredMark />}
                    </span>
                    <div
                      className={`scd__radio-box${isViewMode ? " scd__radio-box--readonly" : ""}${errors.condemned ? " scd__radio-box--error" : ""}`}>
                      {["without condemned items", "with condemned items"].map(
                        (opt) => (
                          <label
                            key={opt}
                            className={`scd__radio-item${isViewMode ? " scd__radio-item--readonly" : ""}`}>
                            <input
                              type="radio"
                              name="condemned"
                              value={opt}
                              checked={others.condemned === opt}
                              onChange={() => {
                                if (!isViewMode) {
                                  setOthers((p) => ({
                                    ...p,
                                    condemned: opt,
                                  }));
                                  setErrors((p) => {
                                    const n = { ...p };
                                    delete n.condemned;
                                    return n;
                                  });
                                }
                              }}
                              className="scd__radio-input"
                              readOnly={isViewMode}
                            />
                            <span className="scd__radio-circle" />
                            <span className="scd__radio-text">{opt}</span>
                          </label>
                        ),
                      )}
                    </div>
                    {errors.condemned && (
                      <span className="scd__field-error">
                        {errors.condemned}
                      </span>
                    )}
                  </div>

                  <div className="scd__field">
                    <span className="scd__field-label">
                      Staff on Duty{!isViewMode && <RequiredMark />}
                    </span>
                    <textarea
                      className={`scd__textarea-input${isViewMode ? " scd__textarea-input--readonly" : ""}${errors.staff_on_duty ? " scd__textarea-input--error" : ""}`}
                      placeholder="Enter staff on duty"
                      value={others.staff_on_duty}
                      onChange={(e) => {
                        if (!isViewMode) {
                          setOthers((p) => ({
                            ...p,
                            staff_on_duty: e.target.value,
                          }));
                          if (e.target.value.trim())
                            setErrors((p) => {
                              const n = { ...p };
                              delete n.staff_on_duty;
                              return n;
                            });
                        }
                      }}
                      rows={2}
                      readOnly={isViewMode}
                    />
                    {errors.staff_on_duty && (
                      <span className="scd__field-error">
                        {errors.staff_on_duty}
                      </span>
                    )}
                  </div>

                  <div className="scd__field">
                    <span className="scd__field-label">
                      Good Points{!isViewMode && <RequiredMark />}
                    </span>
                    <textarea
                      className={`scd__textarea-input${isViewMode ? " scd__textarea-input--readonly" : ""}${errors.good_points ? " scd__textarea-input--error" : ""}`}
                      placeholder="Enter good points observed"
                      value={others.good_points}
                      onChange={(e) => {
                        if (!isViewMode) {
                          setOthers((p) => ({
                            ...p,
                            good_points: e.target.value,
                          }));
                          if (e.target.value.trim())
                            setErrors((p) => {
                              const n = { ...p };
                              delete n.good_points;
                              return n;
                            });
                        }
                      }}
                      rows={3}
                      readOnly={isViewMode}
                    />
                    {errors.good_points && (
                      <span className="scd__field-error">
                        {errors.good_points}
                      </span>
                    )}
                  </div>

                  <div className="scd__field">
                    <span className="scd__field-label">Notes</span>
                    <textarea
                      className={`scd__textarea-input${isViewMode ? " scd__textarea-input--readonly" : ""}`}
                      placeholder="Enter additional notes"
                      value={others.notes}
                      onChange={(e) => {
                        if (!isViewMode) {
                          setOthers((p) => ({ ...p, notes: e.target.value }));
                        }
                      }}
                      rows={3}
                      readOnly={isViewMode}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>

        {submitError && (
          <MuiAlert
            severity="error"
            className="scd__notice scd__notice--submit"
            onClose={() => setSubmitError("")}>
            {submitError}
          </MuiAlert>
        )}

        <DialogActions className="scd__footer">
          <Button
            variant="text"
            onClick={handleClose}
            disabled={isSubmitting}
            className="scd__btn-close">
            CLOSE
          </Button>
          {!isViewMode && (
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={isSubmitting || isFetching || isFetchingChecklist}
              className="scd__btn-submit">
              {isSubmitting ? "Submitting..." : "DONE CHECKING"}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={confirm?.onConfirm}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        cancelLabel="Keep checking"
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
        <MuiAlert
          onClose={handleSnackbarClose}
          severity="success"
          variant="filled"
          sx={{ width: "100%" }}>
          {snackbar.message}
        </MuiAlert>
      </Snackbar>

      <GuidelineDialog
        open={guidelineOpen}
        onClose={() => setGuidelineOpen(false)}
        guideline={matchedGuideline}
        isLoading={isFetchingGuidelines}
      />
    </>
  );
};

export default StartCheckingDialog;
