import { useState, useRef, useEffect } from "react";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import Snackbar from "@mui/material/Snackbar";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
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
import ExpiredCondemnedTab from "./ExpiredCondemnedTab";
import { getSavedItems, hasItemType, validateItems } from "./expiredCondemned";
import {
  useGetQaChecklistByIdQuery,
  useAnswerChecklistMutation,
  useReSurveyMutation,
  useEditAnswerMutation,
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
import {
  getQuestionRows,
  getScoredQuestions,
} from "../../utils/checklistQuestions";
import "./StartCheckingDialog.scss";

const EMPTY_OTHERS = {
  start_time: "",
  end_time: "",
  store_visit: "",
  expired_condemned: [],
  no_expired_condemned: false,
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
        className="scd__skeleton"
        style={{ width: `${w}%` }}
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

const SavedAttachments = ({ items }) => {
  const [previewItem, setPreviewItem] = useState(null);

  return (
    <>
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
      <AttachmentViewerDialog
        open={!!previewItem}
        onClose={() => setPreviewItem(null)}
        attachment={previewItem}
      />
    </>
  );
};

const AttachmentCell = ({ value, onChange, disabled, viewItems }) => {
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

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
    return (
      <div className="scd__attach-cell">
        {items.length > 0 ? (
          <SavedAttachments items={items} />
        ) : (
          <span className="scd__compliance-dash">—</span>
        )}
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
      {items.length > 0 && <SavedAttachments items={items} />}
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
          <span>
            {files.length + items.length > 0 ? "Add more" : "No file"}
          </span>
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
  // True when opened from the Store Visit module.
  isStoreVisit = false,
  isViewMode = false,
  // A supervisor correcting a finished week (QA Monitoring).
  isEditMode = false,
  viewData = null,
}) => {
  // Both start from the saved answers instead of an empty form or a draft.
  const isSaved = isViewMode || isEditMode;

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
  const [editAnswer, { isLoading: isSavingEdit }] = useEditAnswerMutation();
  const isSubmitting =
    isSubmittingAnswer || isSubmittingReSurvey || isSavingEdit;

  const [guidelineOpen, setGuidelineOpen] = useState(false);

  const { data: guidelinesData, isFetching: isFetchingGuidelines } =
    useGetGuidelinesQuery({ per_page: 9999 }, { skip: !open });

  const matchedGuideline = (guidelinesData?.data ?? []).find(
    (g) =>
      g.status === "active" &&
      (g.applies_to_all || g.checklists?.some((c) => c.id === checklistId)),
  );

  const { data: scoreRatingsData } = useGetScoreRatingsQuery(
    { per_page: 9999 },
    { skip: !open },
  );

  const scoreOptions = (scoreRatingsData?.data?.data ?? [])
    .slice()
    .sort((a, b) => b.score - a.score)
    .map((r) => ({ id: r.id, option_text: String(r.score) }));

  // scoreOptions is sorted from highest to lowest.
  const isPass = (compliance, options = scoreOptions) =>
    compliance !== "" && compliance === options[0]?.option_text;

  // TSQA rule: the lowest score needs remarks (attachment stays optional);
  // the scores in between leave both optional.
  const needsRemarks = (compliance, options = scoreOptions) =>
    compliance !== "" &&
    !isPass(compliance, options) &&
    compliance === options.at(-1)?.option_text;

  const storeData = data?.data ?? null;
  const storeChecklist = storeData?.store_checklist?.[0] ?? null;

  const { data: checklistData, isFetching: isFetchingChecklist } =
    useGetChecklistByIdQuery(checklistId, { skip: !checklistId || !open });

  const sections = checklistData?.data?.sections ?? [];

  // What was saved with a submitted checklist (view and edit only).
  const snapshotSections =
    viewData?.audit_trail?.[0]?.new_data?.checklist_snapshot?.sections ?? [];

  const savedMeta = viewData?.audit_trail?.[0]?.new_data?.inspection_metadata;
  const savedFlags = {
    expired: Number(savedMeta?.expired) > 0,
    condemned: Number(savedMeta?.condemned) > 0,
  };

  // A finished week keeps the scores it was answered with, so a later change
  // in Score Rating doesn't change how it looks.
  const savedQuestions = new Map(
    snapshotSections
      .flatMap((s) => getScoredQuestions(s.questions))
      .map((q) => [q.id, q]),
  );
  const getQuestionOptions = (questionId) => {
    const saved = isSaved ? savedQuestions.get(questionId) : null;
    if (!saved) return scoreOptions;
    if (isEditMode)
      return (saved.options ?? [])
        .map((opt) => ({
          id: opt.score_rating_id ?? opt.score_rating?.id,
          option_text: String(opt.option_text),
        }))
        .sort((a, b) => Number(b.option_text) - Number(a.option_text));
    const texts = (saved.options ?? []).map((opt) => String(opt.option_text));
    const answer = saved.response?.answer_text;
    if (answer != null) texts.push(String(answer));
    return [...new Set(texts)]
      .sort((a, b) => Number(b) - Number(a))
      .map((text) => ({ id: text, option_text: text }));
  };

  // A finished week also keeps its questions as they were answered, even if
  // sub questions were added or removed later.
  const getRows = (section) =>
    getQuestionRows(
      section.questions.map((q) => {
        const saved = isSaved
          ? snapshotSections
              .flatMap((s) => s.questions ?? [])
              .find((item) => item.id === q.id)
          : null;
        return saved ? { ...q, sub_questions: saved.sub_questions } : q;
      }),
    );

  // Questions added to the checklist after the week was finished have no
  // answer to correct, so they are left out.
  const getSectionQuestions = (section) => {
    const rows = getRows(section).filter((row) => !row.isHeading);
    return isEditMode ? rows.filter((q) => savedQuestions.has(q.id)) : rows;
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
  const [tab, setTab] = useState("checklist");
  const [errors, setErrors] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: "" });
  const [submitError, setSubmitError] = useState("");
  // null, or { title, message, confirmLabel, onConfirm }
  const [confirm, setConfirm] = useState(null);
  const [restoredDraft, setRestoredDraft] = useState(null);

  const currentUser = getStoredUser();
  const draftKey = isSaved
    ? null
    : getDraftKey({
        userId: currentUser.id ?? currentUser.username,
        storeChecklistId,
        year,
        month,
        week,
        isStoreVisit,
      });
  const {
    expired_condemned,
    no_expired_condemned,
    staff_on_duty,
    good_points,
    notes,
  } = others;
  const photoCount = Object.values(answers).reduce(
    (sum, ans) => sum + (ans.attachments?.length ?? 0),
    0,
  );
  const hasTypedAnswers =
    Object.values(answers).some((ans) => ans.compliance || ans.remarks) ||
    expired_condemned.length > 0 ||
    [no_expired_condemned, staff_on_duty, good_points, notes].some(Boolean);
  const [isEdited, setIsEdited] = useState(false);
  const hasUnsavedWork =
    open &&
    !isViewMode &&
    (isEditMode ? isEdited : hasTypedAnswers || photoCount > 0);

  const intervalRef = useRef(null);
  const contentRef = useRef(null);
  const getNow = () => new Date().toTimeString().slice(0, 5);

  useEffect(() => {
    if (!open) {
      clearInterval(intervalRef.current);
      return;
    }

    if (isSaved && viewData) {
      const auditTrail = viewData?.audit_trail?.[0]?.new_data ?? null;
      const meta = auditTrail?.inspection_metadata ?? null;
      const snapshot = auditTrail?.checklist_snapshot ?? null;

      const rebuiltAnswers = {};
      snapshot?.sections?.forEach((section) => {
        getScoredQuestions(section?.questions).forEach((q) => {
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
        expired_condemned: getSavedItems(viewData),
        // Older weeks may have a yes without any item details.
        no_expired_condemned:
          isEditMode &&
          getSavedItems(viewData).length === 0 &&
          !(Number(meta?.expired) > 0) &&
          !(Number(meta?.condemned) > 0),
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
  }, [open, isSaved, isEditMode, viewData, draftKey]);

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
        expired_condemned,
        no_expired_condemned,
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
    expired_condemned,
    no_expired_condemned,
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
  const getRatingId = (qId, compliance) =>
    getQuestionOptions(qId).find((opt) => opt.option_text === compliance)?.id ??
    "";

  const setCompliance = (qId, val) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        compliance: val,
        ...(isPass(val, getQuestionOptions(qId))
          ? { remarks: "", attachments: [] }
          : {}),
      },
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`compliance_${qId}`];
      if (!needsRemarks(val, getQuestionOptions(qId))) delete next[`remarks_${qId}`];
      return next;
    });
  };

  const handleSetAll = (section, optionText) => {
    getScoredQuestions(section.questions).forEach((q) =>
      setCompliance(q.id, optionText),
    );
  };

  const isSetAllChecked = (section, optionText) =>
    section.questions.length > 0 &&
    getScoredQuestions(section.questions).every(
      (q) => answers[q.id]?.compliance === optionText,
    );

  const setRemarks = (qId, val) => {
    setAnswers((prev) => ({ ...prev, [qId]: { ...prev[qId], remarks: val } }));
    if (val.trim())
      setErrors((prev) => {
        const next = { ...prev };
        delete next[`remarks_${qId}`];
        return next;
      });
  };

  const setAttachments = (qId, files) => {
    setIsEdited(true);
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], attachments: files },
    }));
  };

  const setExpiredCondemned = (changes) => {
    setIsEdited(true);
    setOthers((p) => ({ ...p, ...changes }));
    setErrors((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(
          ([key]) => key !== "expired_condemned" && !key.startsWith("ec_"),
        ),
      ),
    );
  };

  const validate = () => {
    const newErrors = {};

    sections.forEach((section) => {
      getSectionQuestions(section).forEach((q) => {
        const ans = answers[q.id] ?? {};
        const compliance = ans.compliance ?? "";
        if (!getRatingId(q.id, compliance)) newErrors[`compliance_${q.id}`] = "Required";
        else if (
          needsRemarks(compliance, getQuestionOptions(q.id)) &&
          !ans.remarks?.trim()
        )
          newErrors[`remarks_${q.id}`] = `Remarks are required for a ${compliance}`;
      });
    });

    if (!others.staff_on_duty?.trim()) newErrors["staff_on_duty"] = "Required";
    if (!others.good_points?.trim()) newErrors["good_points"] = "Required";

    const itemErrors = validateItems(expired_condemned, no_expired_condemned);
    setErrors({ ...newErrors, ...itemErrors });

    // Show the tab that needs fixing.
    if (Object.keys(newErrors).length > 0) setTab("checklist");
    else if (Object.keys(itemErrors).length > 0) setTab("expired_condemned");
    else return true;
    return false;
  };

  const resetForm = () => {
    setAnswers({});
    setErrors({});
    setOthers(EMPTY_OTHERS);
    setTab("checklist");
    setSubmitError("");
    setRestoredDraft(null);
    setIsEdited(false);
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
    if (isEditMode) {
      setConfirm({
        title: "Discard your changes?",
        message: "Your changes to this checklist have not been saved.",
        confirmLabel: "Discard",
        onConfirm: closeDialog,
      });
      return;
    }
    const hasDraft = hasTypedAnswers && loadDraft(draftKey);
    setConfirm({
      title: "Close this checklist?",
      message: !hasDraft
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
      getSectionQuestions(section).forEach((q) => {
        const ans = answers[q.id] ?? {};
        formData.append(`responses[${rIdx}][section_id]`, section.id);
        formData.append(`responses[${rIdx}][question_id]`, q.id);
        formData.append(
          `responses[${rIdx}][question_order_index]`,
          q.order_index,
        );
        formData.append(`responses[${rIdx}][question_text]`, q.question_text);
        formData.append(
          `responses[${rIdx}][question_type]`,
          q.question_type ?? "multiple_choice",
        );
        formData.append(`responses[${rIdx}][answer]`, getRatingId(q.id, ans.compliance));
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

    // A new check gets it from the module it was opened in.
    const storeVisit = isSaved ? others.store_visit === "Yes" : isStoreVisit;
    formData.append("store_visit", storeVisit ? 1 : 0);
    // The yes/no fields are still sent for backends without the item list.
    formData.append("expired", hasItemType(expired_condemned, "expired") ? 1 : 0);
    formData.append(
      "condemned",
      hasItemType(expired_condemned, "condemned") ? 1 : 0,
    );
    expired_condemned.forEach((item, idx) => {
      ["type", "product_type", "uom", "quantity", "remarks"].forEach((field) =>
        formData.append(
          `expired_condemned[${idx}][${field}]`,
          String(item[field] ?? "").trim(),
        ),
      );
    });
    formData.append("good_points", others.good_points ?? "");
    formData.append("notes", others.notes ?? "");
    formData.append("store_duty_id", others.staff_on_duty?.trim() ?? "");

    return formData;
  };

  const scrollToFirstError = () => {
    // Wait for the error styles to render, then bring the topmost one into view.
    requestAnimationFrame(() => {
      const firstError = contentRef.current?.querySelector(
        ".scd__radio-box--error, .scd__textarea-input--error, .scd__cell-input--error, .scd__check--error",
      );
      firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const submit = async () => {
    setConfirm(null);
    const formData = buildFormData();
    setSubmitError("");
    try {
      if (isEditMode) {
        await editAnswer({ id: weeklyRecordId, formData }).unwrap();
      } else if (isReSurvey) {
        await reSurvey({ id: weeklyRecordId, formData }).unwrap();
      } else {
        await answerChecklist(formData).unwrap();
      }
      setSnackbar({
        open: true,
        message: isEditMode
          ? "Checklist updated."
          : "Checking completed! Check the report for details.",
      });
      removeDraft(draftKey);
      closeDialog();
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(
          err,
          isEditMode
            ? "Your changes were not saved. Please try again."
            : "The checklist was not submitted. Please try again.",
        ),
      );
    }
  };

  const handleSubmit = () => {
    if (!validate()) {
      scrollToFirstError();
      return;
    }
    if (!isEditMode) {
      submit();
      return;
    }
    setConfirm({
      title: "Save your changes?",
      message: "The answers and the grade of this week will be updated.",
      confirmLabel: "Save",
      confirmColor: "success",
      onConfirm: submit,
    });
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
            <span>
              {isViewMode
                ? "View Checklist"
                : isEditMode
                  ? "Edit Checklist"
                  : isStoreVisit
                    ? "Start Store Visit"
                    : "Start Checking"}
            </span>
          </div>
          <IconButton size="small" className="app-modal__close" onClick={handleClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>

        <Tabs
          value={tab}
          onChange={(_, val) => setTab(val)}
          variant="scrollable"
          scrollButtons={false}
          className="scd__tabs">
          <Tab value="checklist" label="Checklist" />
          <Tab
            value="expired_condemned"
            label={`Expired / Condemned${expired_condemned.length > 0 ? ` (${expired_condemned.length})` : ""}`}
          />
        </Tabs>

        <DialogContent
          className="scd__content"
          ref={contentRef}
          onChange={() => setIsEdited(true)}>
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
          ) : tab === "expired_condemned" ? (
            <ExpiredCondemnedTab
              items={expired_condemned}
              isNone={no_expired_condemned}
              savedFlags={savedFlags}
              errors={errors}
              isViewMode={isViewMode}
              onItemsChange={(items) =>
                setExpiredCondemned({ expired_condemned: items })
              }
              onNoneChange={(checked) =>
                setExpiredCondemned({ no_expired_condemned: checked })
              }
            />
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
                              {!isSaved &&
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
                              {getRows(section)
                                .filter(
                                  (q) =>
                                    !isEditMode ||
                                    q.isHeading ||
                                    savedQuestions.has(q.id),
                                )
                                .map((q) => {
                                if (q.isHeading)
                                  return (
                                    <tr key={q.key} className="scd__tr">
                                      <td
                                        className="scd__td scd__td--heading"
                                        colSpan={4}>
                                        {q.number}. {q.question_text}
                                      </td>
                                    </tr>
                                  );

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
                                  !isViewMode &&
                                  needsRemarks(compliance, questionOptions);
                                const remarksError = errors[`remarks_${q.id}`];

                                return (
                                  <tr key={q.key} className="scd__tr">
                                    <td className="scd__td scd__td--item">
                                      {q.number}. {q.question_text}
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

                  {isSaved && (
                    <div className="scd__field">
                      <span className="scd__field-label">
                        Store Visit{!isViewMode && <RequiredMark />}
                      </span>
                      <div
                        className={`scd__radio-box${isViewMode ? " scd__radio-box--readonly" : ""}`}>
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
                    </div>
                  )}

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
              disabled={
                isSubmitting ||
                isFetching ||
                isFetchingChecklist ||
                (isEditMode && !isEdited)
              }
              className="scd__btn-submit">
              {isEditMode
                ? isSubmitting
                  ? "Saving..."
                  : "SAVE CHANGES"
                : isSubmitting
                  ? "Submitting..."
                  : "DONE CHECKING"}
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
        confirmColor={confirm?.confirmColor}
        cancelLabel={isEditMode ? "Keep editing" : "Keep checking"}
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
