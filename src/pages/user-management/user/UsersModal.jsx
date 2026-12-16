import { useEffect, useState, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { addSchema, passwordSchema } from "./UserModalSchema";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import RemoveRedEyeIcon from "@mui/icons-material/RemoveRedEye";
import SearchIcon from "@mui/icons-material/Search";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import ArrowDropUpIcon from "@mui/icons-material/ArrowDropUp";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { ConfirmButton } from "../../../reusable-components/universalbuttons/UniversalButtons";
import {
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useChangePasswordMutation,
  useGetSedarEmployeesQuery,
  useLazyGetActiveOneChargingQuery,
  useSyncOneChargingMutation,
} from "../../../features/api/usermanagement/userApi";
import { useGetAllRolesQuery } from "../../../features/api/usermanagement/rolesApi";
import ConfirmDialog from "../../../reusable-components/comfirm-dialog/ConfirmDialog";
import useDebounce from "../../../hooks/useDebounce";
import "./UsersModal.scss";

const genderLabel = (value) => {
  if (value === "male") return "Male";
  if (value === "female") return "Female";
  return "—";
};

// Pulls the list out of the API response (paginated: data.data.data, or plain array: data.data)
const extractList = (response) => {
  const list = response?.data?.data ?? response?.data ?? [];
  return Array.isArray(list) ? list : [];
};

// Unique value of a sedar employee (the response has no "id" field)
const getEmployeeValue = (e) => e?.general_info?.full_id_number;

// Label shown in the Search Employee dropdown, e.g. "CE-SFO-148 ZARATE, RYAN ARVEE"
const getEmployeeLabel = (e) => e?.general_info?.full_id_number_full_name ?? "";

// Lowercase letters/numbers only (removes accents, spaces, dots, etc.)
const cleanForUsername = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

// Username suggestion: 1st letter of 1st name + 1st letter of 2nd name + last name
// e.g. RYAN JOSEPH DABU -> rjdabu
// 2nd name = 2nd word of first_name, or the middle name if first_name is a single word
const buildUsername = (info = {}) => {
  const firstWords = String(info.first_name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const firstInitial = cleanForUsername(firstWords[0]?.[0]);
  const secondName = firstWords[1] ?? info.middle_name ?? "";
  const secondInitial = cleanForUsername(String(secondName).trim()[0]);

  return `${firstInitial}${secondInitial}${cleanForUsername(info.last_name)}`;
};

// Maps a selected sedar employee (general_info) to the form fields
const mapEmployeeToForm = (e) => {
  const info = e?.general_info ?? {};
  const gender = String(info.gender ?? "").toLowerCase();

  return {
    first_name: info.first_name ?? "",
    middle_name: info.middle_name ?? "",
    last_name: info.last_name ?? "",
    suffix: info.suffix ?? "",
    id_prefix: info.prefix_id ?? "",
    id_no: info.id_number ?? "",
    gender: ["male", "female"].includes(gender) ? gender : "",
    username: buildUsername(info),
  };
};

const FIELD_GROUPS = [
  {
    label: "Personal Information",
    fields: [
      { name: "first_name", label: "First Name", required: true, half: true },
      {
        name: "middle_name",
        label: "Middle Name",
        required: false,
        half: true,
      },
      { name: "last_name", label: "Last Name", required: true, half: true },
      { name: "suffix", label: "Suffix", required: false, half: true },
    ],
  },
  {
    label: "Contact & Identification",
    fields: [
      {
        name: "mobile_number",
        label: "Mobile Number",
        required: true,
        half: true,
        type: "phone",
      },
      {
        name: "gender",
        label: "Gender",
        required: true,
        half: true,
        type: "select",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" },
        ],
        format: genderLabel,
      },
      { name: "id_prefix", label: "ID Prefix", required: true, half: true },
      { name: "id_no", label: "ID Number", required: true, half: true },
    ],
  },
  {
    label: "Account Credentials",
    fields: [
      { name: "username", label: "Username", required: true, half: true },
    ],
  },
];

const SkeletonLoader = () => (
  <div className="um__skeleton-wrap">
    {FIELD_GROUPS.map((group) => (
      <div key={group.label} className="um__skeleton-group">
        <span className="ut__skeleton um__skeleton-label" />
        <div className="um__grid">
          {group.fields.map((f) => (
            <div
              key={f.name}
              className={f.half ? "um__col-half" : "um__col-full"}>
              <span className="ut__skeleton um__skeleton-field" />
            </div>
          ))}
        </div>
      </div>
    ))}
    <div className="um__skeleton-group">
      <span className="ut__skeleton um__skeleton-label" />
      <div className="um__grid">
        <span className="ut__skeleton um__skeleton-field um__col-half" />
        <span className="ut__skeleton um__skeleton-field um__col-half" />
      </div>
    </div>
    <div className="um__skeleton-footer">
      <span className="ut__skeleton um__skeleton-btn" />
    </div>
  </div>
);

const SearchAutocomplete = ({
  label,
  value,
  onChange,
  error,
  displayValue,
  useQueryHook,
  getOptionLabel = (o) => o.name,
  getOptionValue = (o) => o.id,
  // Extra props (defaults keep the Role / One Charging behavior unchanged)
  required = true,
  queryArgs = { status: "active" },
  serverSearch = true, // false = fetch once, search happens on the client
  filterMode = "startsWith", // "startsWith" | "includes" | false (no client filtering)
  maxOptions, // limit how many options are rendered (for very large lists)
  onSelectOption,
}) => {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const { data, isFetching } = useQueryHook(
    serverSearch
      ? { ...queryArgs, search: debouncedSearch, page: 1, per_page: 50 }
      : queryArgs,
    { skip: !open },
  );
  const options = extractList(data);

  const keyword = search.trim().toLowerCase();
  let filteredOptions = options;
  if (keyword && filterMode) {
    filteredOptions = options.filter((o) => {
      const text = getOptionLabel(o)?.toLowerCase() ?? "";
      return filterMode === "includes"
        ? text.includes(keyword)
        : text.startsWith(keyword);
    });
  }
  if (maxOptions) filteredOptions = filteredOptions.slice(0, maxOptions);

  const selected = options.find((o) => getOptionValue(o) === value) ?? null;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (option) => {
    onChange(getOptionValue(option));
    onSelectOption?.(option);
    setSearch("");
    setOpen(false);
  };

  return (
    <div className={`um__ac${error ? " um__ac--error" : ""}`} ref={wrapRef}>
      <label className="um__label">
        {label}
        {required && <span className="um__required">*</span>}
      </label>

      <div className="um__ac-box" onClick={() => setOpen((p) => !p)}>
        {open ? (
          <div className="um__ac-search-wrap">
            <SearchIcon
              sx={{ fontSize: "0.9rem", flexShrink: 0, color: "inherit" }}
            />
            <input
              autoFocus
              type="text"
              placeholder={`Search ${label.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="um__ac-input"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        ) : (
          <span
            className={
              selected || displayValue ? "um__ac-value" : "um__ac-placeholder"
            }>
            {selected
              ? getOptionLabel(selected)
              : displayValue || `Select ${label.toLowerCase()}...`}
          </span>
        )}
        <span className="um__ac-arrow">
          {open ? <ArrowDropUpIcon /> : <ArrowDropDownIcon />}
        </span>
      </div>

      {open && (
        <div className="um__ac-dropdown">
          <div className="um__ac-options">
            {isFetching ? (
              <p className="um__ac-empty">Loading...</p>
            ) : filteredOptions.length === 0 ? (
              <p className="um__ac-empty">No results found</p>
            ) : (
              filteredOptions.map((o) => {
                const optValue = getOptionValue(o);
                return (
                  <div
                    key={optValue}
                    className={`um__ac-option${value === optValue ? " um__ac-option--selected" : ""}`}
                    onClick={() => handleSelect(o)}>
                    {getOptionLabel(o)}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const SelectDropdown = ({
  label,
  value,
  onChange,
  error,
  required,
  options,
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const selected = options.find((o) => o.value === value) ?? null;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (option) => {
    onChange(option.value);
    setOpen(false);
  };

  return (
    <div className={`um__ac${error ? " um__ac--error" : ""}`} ref={wrapRef}>
      <label className="um__label">
        {label}
        {required && <span className="um__required">*</span>}
      </label>

      <div className="um__ac-box" onClick={() => setOpen((p) => !p)}>
        <span className={selected ? "um__ac-value" : "um__ac-placeholder"}>
          {selected ? selected.label : `Select ${label.toLowerCase()}...`}
        </span>
        <span className="um__ac-arrow">
          {open ? <ArrowDropUpIcon /> : <ArrowDropDownIcon />}
        </span>
      </div>

      {open && (
        <div className="um__ac-dropdown">
          <div className="um__ac-options">
            {options.map((opt) => (
              <div
                key={opt.value}
                className={`um__ac-option${value === opt.value ? " um__ac-option--selected" : ""}`}
                onClick={() => handleSelect(opt)}>
                {opt.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const PhoneField = ({ label, required, value, onChange, error }) => {
  const digits = (value || "").replace(/^\+63/, "");

  const handleChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, "").slice(0, 10);
    onChange(raw ? `+63${raw}` : "");
  };

  return (
    <div
      className={`um__input-wrap um__input-wrap--phone${error ? " um__input-wrap--error" : ""}`}>
      <label className="um__label">
        {label}
        {required && <span className="um__required">*</span>}
      </label>
      <span className="um__phone-prefix">+63</span>
      <input
        type="text"
        value={digits}
        onChange={handleChange}
        placeholder="9XXXXXXXXX"
        autoComplete="off"
        className="um__phone-input-field"
      />
    </div>
  );
};

const ViewField = ({ label, value, half }) => (
  <div className={half ? "um__col-half" : "um__col-full"}>
    <div className="um__field">
      <div className="um__input-wrap um__input-wrap--disabled">
        <label className="um__label">{label}</label>
        <input type="text" value={value ?? ""} disabled readOnly />
      </div>
    </div>
  </div>
);

const PasswordField = ({ label, name, required, register, errors }) => {
  const [visible, setVisible] = useState(false);
  const hasError = !!errors[name];

  return (
    <div className="um__field">
      <div
        className={`um__input-wrap${hasError ? " um__input-wrap--error" : ""}`}>
        <label className="um__label">
          {label}
          {required && <span className="um__required">*</span>}
        </label>
        <input
          type={visible ? "text" : "password"}
          {...register(name)}
          autoComplete="new-password"
        />
        <IconButton
          className="um__pw-toggle"
          size="small"
          tabIndex={-1}
          onClick={() => setVisible((v) => !v)}>
          {visible ? (
            <VisibilityOffIcon fontSize="small" />
          ) : (
            <VisibilityIcon fontSize="small" />
          )}
        </IconButton>
      </div>
      {hasError && (
        <p className="um__error">
          <ReportProblemIcon />
          {errors[name]?.message}
        </p>
      )}
    </div>
  );
};

const FormField = ({
  name,
  label,
  required,
  type = "text",
  options,
  register,
  control,
  errors,
}) => {
  const hasError = !!errors[name];
  const isSelect = type === "select";
  const isPhone = type === "phone";

  if (isPhone) {
    return (
      <div className="um__field">
        <Controller
          name={name}
          control={control}
          render={({ field }) => (
            <PhoneField
              label={label}
              required={required}
              value={field.value}
              onChange={field.onChange}
              error={hasError}
            />
          )}
        />
        {hasError && (
          <p className="um__error">
            <ReportProblemIcon />
            {errors[name]?.message}
          </p>
        )}
      </div>
    );
  }

  if (isSelect) {
    return (
      <div className="um__field">
        <Controller
          name={name}
          control={control}
          render={({ field }) => (
            <SelectDropdown
              label={label}
              value={field.value}
              onChange={field.onChange}
              error={hasError}
              required={required}
              options={options}
            />
          )}
        />
        {hasError && (
          <p className="um__error">
            <ReportProblemIcon />
            {errors[name]?.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="um__field">
      <div
        className={`um__input-wrap${hasError ? " um__input-wrap--error" : ""}`}>
        <label className="um__label">
          {label}
          {required && <span className="um__required">*</span>}
        </label>
        <input type="text" {...register(name)} autoComplete="off" />
      </div>
      {hasError && (
        <p className="um__error">
          <ReportProblemIcon />
          {errors[name]?.message}
        </p>
      )}
    </div>
  );
};

const RoleAutocomplete = ({ value, onChange, error, displayValue }) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const { data, isFetching } = useGetAllRolesQuery();
  const allOptions = data?.data?.data ?? [];
  const options = search
    ? allOptions.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()))
    : allOptions;
  const selected = allOptions.find((r) => r.id === value) ?? null;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (role) => {
    onChange(role.id);
    setSearch("");
    setOpen(false);
  };

  return (
    <div className={`um__ac${error ? " um__ac--error" : ""}`} ref={wrapRef}>
      <label className="um__label">
        Role<span className="um__required">*</span>
      </label>
      <div className="um__ac-box" onClick={() => setOpen((p) => !p)}>
        {open ? (
          <div className="um__ac-search-wrap">
            <SearchIcon sx={{ fontSize: "0.9rem", flexShrink: 0, color: "inherit" }} />
            <input
              autoFocus
              type="text"
              placeholder="Search role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="um__ac-input"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        ) : (
          <span className={selected || displayValue ? "um__ac-value" : "um__ac-placeholder"}>
            {selected ? selected.name : displayValue || "Select role..."}
          </span>
        )}
        <span className="um__ac-arrow">
          {open ? <ArrowDropUpIcon /> : <ArrowDropDownIcon />}
        </span>
      </div>
      {open && (
        <div className="um__ac-dropdown">
          <div className="um__ac-options">
            {isFetching ? (
              <p className="um__ac-empty">Loading...</p>
            ) : options.length === 0 ? (
              <p className="um__ac-empty">No roles found</p>
            ) : (
              options.map((r) => (
                <div
                  key={r.id}
                  className={`um__ac-option${value === r.id ? " um__ac-option--selected" : ""}`}
                  onClick={() => handleSelect(r)}>
                  {r.name}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const OneChargingAutocomplete = ({ value, onChange, error, displayValue }) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [synced, setSynced] = useState(false);
  const wrapRef = useRef(null);

  const [syncOneCharging, { isLoading: isSyncing }] = useSyncOneChargingMutation();
  const [getActiveOneCharging, { data, isFetching }] = useLazyGetActiveOneChargingQuery();
  const allOptions = data?.data?.data ?? [];
  const selected = allOptions.find((o) => o.id === value) ?? null;

  useEffect(() => {
    const runSync = async () => {
      try {
        await syncOneCharging().unwrap();
      } catch {
      } finally {
        setSynced(true);
      }
    };
    runSync();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOpen = () => {
    setOpen((p) => {
      if (!p && synced) getActiveOneCharging({ search });
      return !p;
    });
  };

  useEffect(() => {
    if (open && synced) getActiveOneCharging({ search });
  }, [search, synced]);

  const handleSelect = (option) => {
    onChange(option.id);
    setSearch("");
    setOpen(false);
  };

  const displayLabel = selected
    ? `${selected.name} - ${selected.department_name}`
    : displayValue || null;

  return (
    <div className={`um__ac${error ? " um__ac--error" : ""}`} ref={wrapRef}>
      <label className="um__label">
        One Charging<span className="um__required">*</span>
      </label>
      <div className="um__ac-box" onClick={handleOpen}>
        {open ? (
          <div className="um__ac-search-wrap">
            <SearchIcon sx={{ fontSize: "0.9rem", flexShrink: 0, color: "inherit" }} />
            <input
              autoFocus
              type="text"
              placeholder="Search one charging..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="um__ac-input"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        ) : (
          <span className={displayLabel ? "um__ac-value" : "um__ac-placeholder"}>
            {displayLabel || "Select one charging..."}
          </span>
        )}
        <span className="um__ac-arrow">
          {open ? <ArrowDropUpIcon /> : <ArrowDropDownIcon />}
        </span>
      </div>
      {open && (
        <div className="um__ac-dropdown">
          <div className="um__ac-options">
            {isSyncing || isFetching ? (
              <p className="um__ac-empty">Loading...</p>
            ) : allOptions.length === 0 ? (
              <p className="um__ac-empty">No results found</p>
            ) : (
              allOptions.map((o) => (
                <div
                  key={o.id}
                  className={`um__ac-option${value === o.id ? " um__ac-option--selected" : ""}`}
                  onClick={() => handleSelect(o)}>
                  <span>{o.name}</span>
                  <small style={{ color: "var(--text-muted, #888)", fontSize: "0.75rem" }}>
                    {" - "}
                    {o.department_name}
                  </small>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};


const EMPTY_PASSWORD = { old_password: "", new_password: "", confirm_password: "" };

const toFormValues = (row, prefill) => ({
  role_id: row?.role?.id ?? "",
  one_charging_id: row?.one_charging?.id ?? "",
  id_prefix: row?.id_prefix ?? prefill?.id_prefix ?? "",
  id_no: row?.id_no ?? prefill?.id_no ?? "",
  first_name: row?.first_name ?? prefill?.first_name ?? "",
  middle_name: row?.middle_name ?? prefill?.middle_name ?? "",
  last_name: row?.last_name ?? prefill?.last_name ?? "",
  suffix: row?.suffix ?? prefill?.suffix ?? "",
  mobile_number: row?.mobile_number ?? "",
  gender: row?.gender ?? "",
  username: row?.username ?? prefill?.username ?? "",
});

const UsersModal = ({
  open,
  onClose,
  selectedId = null,
  onPasswordChanged,
  onCreated,
  prefillData = null,
}) => {
  const isViewOnly = !!selectedId;
  const [isEditMode, setIsEditMode] = useState(false);

  // Search Employee (sedar-employees) — not part of the submitted form, only used to autofill
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const { data: userDetail, isFetching: userLoading } = useGetUserByIdQuery(
    selectedId,
    { skip: !selectedId || !open },
  );
  const rowData = userDetail?.data ?? null;

  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [changePassword, { isLoading: isChangingPassword }] =
    useChangePasswordMutation();

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(addSchema),
    defaultValues: toFormValues(null, null),
  });

  const {
    register: registerPw,
    handleSubmit: handleSubmitPw,
    reset: resetPw,
    formState: { errors: pwErrors },
  } = useForm({
    resolver: yupResolver(passwordSchema),
    defaultValues: EMPTY_PASSWORD,
  });

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingFormData, setPendingFormData] = useState(null);
  const [confirmMode, setConfirmMode] = useState("add");

  useEffect(() => {
    if (open && !selectedId) {
      setSelectedEmployee(null);
      reset(toFormValues(null, prefillData));
    }
  }, [open, selectedId, prefillData, reset]);

  useEffect(() => {
    if (open && selectedId && rowData) {
      reset(toFormValues(rowData, null));
    }
  }, [open, selectedId, rowData, reset]);

  useEffect(() => {
    if (!open) {
      setIsEditMode(false);
      resetPw(EMPTY_PASSWORD);
    }
  }, [open, resetPw]);

  useEffect(() => {
    setIsEditMode(false);
    resetPw(EMPTY_PASSWORD);
  }, [selectedId, resetPw]);

  // Autofill the form fields (including a suggested username) from the selected sedar employee
  const handleEmployeeSelect = (employee) => {
    setSelectedEmployee(employee);
    const mapped = mapEmployeeToForm(employee);
    Object.entries(mapped).forEach(([name, value]) => {
      setValue(name, value, { shouldDirty: true, shouldValidate: true });
    });
  };

  const onValidSubmit = (form) => {
    setConfirmMode(isEditMode ? "edit" : "add");
    setPendingFormData(form);
    setConfirmOpen(true);
  };

  const onValidPasswordSubmit = (values) => {
    setConfirmMode("password");
    setPendingFormData(values);
    setConfirmOpen(true);
  };

  const showError = () =>
    window.__snackbar__?.enqueueSnackbar(
      "Something went wrong. Please try again.",
      { variant: "error" },
    );

  const handleConfirmSubmit = async () => {
    if (!pendingFormData) return;

    if (confirmMode === "password") {
      try {
        const compositeId = `${rowData?.id_prefix}-${rowData?.id_no}`;

        await changePassword({
          id: compositeId,
          old_password: pendingFormData.old_password,
          new_password: pendingFormData.new_password,
          confirm_password: pendingFormData.confirm_password,
        }).unwrap();

        window.__snackbar__?.enqueueSnackbar("Password updated successfully.", {
          variant: "success",
        });
        setConfirmOpen(false);
        setPendingFormData(null);
        resetPw(EMPTY_PASSWORD);
        onPasswordChanged?.();
      } catch (err) {
        console.error("Password update failed:", err);
        showError();
      }
      return;
    }

    const {
      first_name,
      middle_name,
      last_name,
      suffix,
      mobile_number,
      gender,
      id_prefix,
      id_no,
      one_charging_id,
      username,
      role_id,
    } = pendingFormData;

    if (confirmMode === "edit") {
      try {
        await updateUser({
          id: selectedId,
          username,
          role_id,
          personal_info: {
            first_name,
            middle_name,
            last_name,
            suffix,
            gender,
            mobile_number,
            one_charging_id,
          },
        }).unwrap();

        window.__snackbar__?.enqueueSnackbar("User updated successfully.", {
          variant: "success",
        });
        setConfirmOpen(false);
        setPendingFormData(null);
        setIsEditMode(false);
      } catch (err) {
        console.error("Update failed:", err);
        showError();
      }
      return;
    }

    try {
      await createUser({
        personal_info: {
          id_prefix,
          id_no,
          first_name,
          middle_name,
          last_name,
          suffix,
          mobile_number,
          gender,
          one_charging_id,
        },
        username,
        role_id,
        for_syncing: !!prefillData,
      }).unwrap();

      window.__snackbar__?.enqueueSnackbar("User created successfully.", {
        variant: "success",
      });
      setConfirmOpen(false);
      setPendingFormData(null);
      onCreated?.();
      onClose();
    } catch (err) {
      console.error("Save failed:", err);
      showError();
    }
  };

  const isConfirmLoading =
    confirmMode === "password"
      ? isChangingPassword
      : confirmMode === "edit"
        ? isUpdating
        : isCreating;

  const handleCancelConfirm = () => {
    if (isConfirmLoading) return;
    setConfirmOpen(false);
    setPendingFormData(null);
  };

  const handleEditClick = () => {
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    if (isChangingPassword || isUpdating) return;
    setIsEditMode(false);
    reset(toFormValues(rowData, null));
    resetPw(EMPTY_PASSWORD);
  };

  const handleModalClose = () => {
    setIsEditMode(false);
    setConfirmOpen(false);
    setPendingFormData(null);
    resetPw(EMPTY_PASSWORD);
    onClose();
  };

  const headerIcon = isEditMode ? (
    <EditIcon className="um__header-icon" />
  ) : isViewOnly ? (
    <RemoveRedEyeIcon className="um__header-icon" />
  ) : (
    <PersonAddIcon className="um__header-icon" />
  );
  const headerTitle = isEditMode
    ? "Edit User"
    : isViewOnly
      ? "View User"
      : "Add User";

  const CONFIRM_TEXT = {
    add: {
      title: "Add User",
      message: "Are you sure you want to add this user?",
    },
    edit: {
      title: "Save Changes",
      message: "Are you sure you want to save the changes to this user?",
    },
    password: {
      title: "Update Password",
      message: "Are you sure you want to update this user's password?",
    },
  };

  // Shared form (Add + Edit). In Edit, the employee ID can't be changed.
  const renderFormGroups = () => (
    <>
      {FIELD_GROUPS.map((group) => (
        <div key={group.label} className="um__group">
          <p className="um__group-label">{group.label}</p>
          <div className="um__grid">
            {group.fields.map((f) => {
              const lockId =
                isEditMode && (f.name === "id_prefix" || f.name === "id_no");
              if (lockId) {
                return (
                  <ViewField
                    key={f.name}
                    label={f.label}
                    half={f.half}
                    value={rowData?.[f.name]}
                  />
                );
              }
              return (
                <div
                  key={f.name}
                  className={f.half ? "um__col-half" : "um__col-full"}>
                  <FormField
                    name={f.name}
                    label={f.label}
                    required={f.required}
                    type={f.type || "text"}
                    options={f.options}
                    register={register}
                    control={control}
                    errors={errors}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <div className="um__group">
        <p className="um__group-label">Role & One Charging</p>
        <div className="um__grid">
          <div className="um__col-half">
            <Controller
              name="role_id"
              control={control}
              render={({ field }) => (
                <RoleAutocomplete
                  value={field.value}
                  onChange={field.onChange}
                  error={!!errors.role_id}
                  displayValue={rowData?.role?.name}
                />
              )}
            />
            {errors.role_id && (
              <p className="um__error" style={{ marginTop: 6 }}>
                <ReportProblemIcon />
                {errors.role_id?.message}
              </p>
            )}
          </div>
          <div className="um__col-half">
            <Controller
              name="one_charging_id"
              control={control}
              render={({ field }) => (
                <OneChargingAutocomplete
                  value={field.value}
                  onChange={field.onChange}
                  error={!!errors.one_charging_id}
                  displayValue={rowData?.one_charging?.name ?? null}
                />
              )}
            />
            {errors.one_charging_id && (
              <p className="um__error" style={{ marginTop: 6 }}>
                <ReportProblemIcon />
                {errors.one_charging_id?.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <Dialog
      open={open}
      onClose={(e, reason) => {
        if (reason === "backdropClick") return;
        handleModalClose();
      }}
      disableEscapeKeyDown
      maxWidth="sm"
      fullWidth
      PaperProps={{ className: "um__paper" }}>
      <div className="um__header">
        <div className="um__header-title">
          {headerIcon}
          <span>{headerTitle}</span>
        </div>
        <div className="um__header-actions">
          {isViewOnly && !isEditMode && !userLoading && (
            <IconButton
              className="um__edit"
              onClick={handleEditClick}
              size="small">
              <EditIcon fontSize="small" />
            </IconButton>
          )}
          <IconButton
            className="um__close"
            onClick={handleModalClose}
            size="small">
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      </div>

      <DialogContent className="um__content">
        {userLoading ? (
          <SkeletonLoader />
        ) : isViewOnly && !isEditMode ? (
          <>
            {FIELD_GROUPS.map((group) => (
              <div key={group.label} className="um__group">
                <p className="um__group-label">{group.label}</p>
                <div className="um__grid">
                  {group.fields.map((f) => {
                    const raw = rowData?.[f.name];
                    const value = f.format ? f.format(raw) : raw;
                    return (
                      <ViewField
                        key={f.name}
                        label={f.label}
                        half={f.half}
                        value={value}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="um__group">
              <p className="um__group-label">Role & One Charging</p>
              <div className="um__grid">
                <ViewField label="Role" half value={rowData?.role?.name} />
                <ViewField
                  label="One Charging"
                  half
                  value={rowData?.one_charging?.name}
                />
              </div>
            </div>
          </>
        ) : isEditMode ? (
          <>
            <form onSubmit={handleSubmit(onValidSubmit)} noValidate>
              {renderFormGroups()}

              <div className="um__footer">
                <button
                  type="button"
                  className="um__cancel-btn"
                  onClick={handleCancelEdit}
                  disabled={isUpdating || isChangingPassword}>
                  Cancel
                </button>
                <ConfirmButton
                  label="Save Changes"
                  onClick={handleSubmit(onValidSubmit)}
                  disabled={isUpdating}
                />
              </div>
            </form>

            <form onSubmit={handleSubmitPw(onValidPasswordSubmit)} noValidate>
              <div className="um__group">
                <p className="um__group-label">Change Password</p>
                <div className="um__grid">
                  <div className="um__col-full">
                    <PasswordField
                      label="Old Password"
                      name="old_password"
                      required
                      register={registerPw}
                      errors={pwErrors}
                    />
                  </div>
                  <div className="um__col-half">
                    <PasswordField
                      label="New Password"
                      name="new_password"
                      required
                      register={registerPw}
                      errors={pwErrors}
                    />
                  </div>
                  <div className="um__col-half">
                    <PasswordField
                      label="Confirm Password"
                      name="confirm_password"
                      required
                      register={registerPw}
                      errors={pwErrors}
                    />
                  </div>
                </div>
              </div>

              <div className="um__footer">
                <ConfirmButton
                  label="Save Password"
                  onClick={handleSubmitPw(onValidPasswordSubmit)}
                  disabled={isChangingPassword}
                />
              </div>
            </form>
          </>
        ) : (
          <form onSubmit={handleSubmit(onValidSubmit)} noValidate>
            {/* Search Employee — hidden when the form is prefilled from a sync */}
            {!prefillData && (
              <div className="um__group">
                <p className="um__group-label">Search Employee</p>
                <div className="um__grid">
                  <div className="um__col-full">
                    <SearchAutocomplete
                      label="Employee"
                      required={false}
                      value={getEmployeeValue(selectedEmployee) ?? ""}
                      onChange={() => {}}
                      displayValue={
                        selectedEmployee
                          ? getEmployeeLabel(selectedEmployee)
                          : ""
                      }
                      useQueryHook={useGetSedarEmployeesQuery}
                      queryArgs={{}}
                      serverSearch={false}
                      filterMode="includes"
                      maxOptions={50}
                      getOptionLabel={getEmployeeLabel}
                      getOptionValue={getEmployeeValue}
                      onSelectOption={handleEmployeeSelect}
                    />
                  </div>
                </div>
              </div>
            )}

            {renderFormGroups()}

            <div className="um__footer">
              <ConfirmButton
                label="Add User"
                onClick={handleSubmit(onValidSubmit)}
                disabled={isCreating}
              />
            </div>
          </form>
        )}
      </DialogContent>

      <ConfirmDialog
        open={confirmOpen}
        onClose={handleCancelConfirm}
        onConfirm={handleConfirmSubmit}
        isLoading={isConfirmLoading}
        title={CONFIRM_TEXT[confirmMode].title}
        message={CONFIRM_TEXT[confirmMode].message}
        confirmLabel={CONFIRM_TEXT[confirmMode].title}
        confirmColor={confirmMode === "add" ? "success" : "error"}
      />
    </Dialog>
  );
};

export default UsersModal;
