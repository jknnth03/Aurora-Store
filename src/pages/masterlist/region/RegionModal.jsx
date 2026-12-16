import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Autocomplete from "@mui/material/Autocomplete";
import PublicIcon from "@mui/icons-material/Public";
import EditIcon from "@mui/icons-material/Edit";
import RemoveRedEyeIcon from "@mui/icons-material/RemoveRedEye";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import UniversalButton, {
  ConfirmButton,
  BackButton,
} from "../../../reusable-components/universalbuttons/UniversalButtons";
import {
  useGetRegionByIdQuery,
  useCreateRegionMutation,
  useUpdateRegionMutation,
} from "../../../features/api/masterlist/regionApi";
import { useGetUsersQuery } from "../../../features/api/usermanagement/userApi";
import AppModal from "../../../reusable-components/app-modal/AppModal";

const schema = yup.object({
  name: yup.string().required("Region name is required").trim(),
  region_head_id: yup
    .number()
    .typeError("Region head is required")
    .required("Region head is required")
    .min(1, "Region head is required"),
});

const SkeletonLoader = () => (
  <div className="app-modal__skeleton-wrap">
    {[60, 75].map((w, i) => (
      <span key={i} className="ut__skeleton" style={{ width: `${w}%` }} />
    ))}
    <div className="app-modal__skeleton-footer">
      <span className="ut__skeleton" style={{ width: "28%" }} />
    </div>
  </div>
);

const ViewField = ({ label, value }) => (
  <div className="app-modal__field">
    <div className="app-modal__input-wrap app-modal__input-wrap--disabled">
      <label className="app-modal__label">{label}</label>
      <input type="text" value={value ?? "—"} disabled readOnly />
    </div>
  </div>
);

const RegionModal = ({ open, onClose, selectedId = null }) => {
  const [mode, setMode] = useState("add");
  const [regionHeadOpen, setRegionHeadOpen] = useState(false);

  const { data: regionDetail, isFetching: regionLoading } =
    useGetRegionByIdQuery(selectedId, {
      skip: !selectedId || !open,
    });
  const rowData = regionDetail?.data ?? null;

  const { data: regionHeadsData, isFetching: regionHeadsLoading } =
    useGetUsersQuery(
      { role_id: 5, per_page: 9999 },
      { skip: !regionHeadOpen },
    );

  const regionHeadOptions = Array.isArray(regionHeadsData?.data?.data)
    ? regionHeadsData.data.data
    : Array.isArray(regionHeadsData?.data)
      ? regionHeadsData.data
      : [];

  const [createRegion, { isLoading: isCreating }] = useCreateRegionMutation();
  const [updateRegion, { isLoading: isUpdating }] = useUpdateRegionMutation();
  const isLoading = isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { name: "", region_head_id: "" },
  });

  useEffect(() => {
    if (open) {
      setMode(selectedId ? "view" : "add");
      setRegionHeadOpen(false);
      if (!selectedId) {
        reset({ name: "", region_head_id: "" });
      }
    }
  }, [open, selectedId, reset]);

  useEffect(() => {
    if (rowData && open && selectedId) {
      reset({
        name: rowData.name ?? "",
        region_head_id: rowData.region_head?.id ?? "",
      });
    }
  }, [rowData, open, selectedId, reset]);

  const onSubmit = async (form) => {
    try {
      if (mode === "edit") {
        await updateRegion({ id: selectedId, ...form }).unwrap();
        window.__snackbar__?.enqueueSnackbar("Region updated successfully.", {
          variant: "success",
        });
      } else {
        await createRegion(form).unwrap();
        window.__snackbar__?.enqueueSnackbar("Region created successfully.", {
          variant: "success",
        });
      }
      onClose();
    } catch (err) {
      const detail = err?.data?.errors?.[0]?.detail;
      window.__snackbar__?.enqueueSnackbar(
        detail ?? "Something went wrong. Please try again.",
        { variant: "error" },
      );
    }
  };

  const headerIcon = {
    add: <PublicIcon className="app-modal__header-icon" />,
    view: <RemoveRedEyeIcon className="app-modal__header-icon" />,
    edit: <EditIcon className="app-modal__header-icon" />,
  };
  const headerTitle = {
    add: "Add Region",
    view: "View Region",
    edit: "Edit Region",
  };
  const isView = mode === "view";

  return (
    <AppModal
      open={open}
      onClose={onClose}
      icon={headerIcon[mode]}
      title={headerTitle[mode]}>
      {regionLoading ? (
        <SkeletonLoader />
      ) : isView ? (
        <>
          <div className="app-modal__group">
            <p className="app-modal__group-label">Region Details</p>
            <div className="app-modal__stack">
              <ViewField label="Region Name" value={rowData?.name} />
              <ViewField
                label="Region Head"
                value={rowData?.region_head?.full_name}
              />
            </div>
          </div>

          <div className="app-modal__footer">
            <UniversalButton
              label="Edit"
              icon={<EditIcon />}
              onClick={() => setMode("edit")}
              modalVariant={true}
            />
          </div>
        </>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="app-modal__group">
            <p className="app-modal__group-label">Region Details</p>
            <div className="app-modal__stack">
              <div className="app-modal__field">
                <div
                  className={`app-modal__input-wrap${errors.name ? " app-modal__input-wrap--error" : ""}`}>
                  <label className="app-modal__label">
                    Region Name <span className="app-modal__required">*</span>
                  </label>
                  <input
                    type="text"
                    {...register("name")}
                    autoComplete="off"
                  />
                </div>
                {errors.name && (
                  <p className="app-modal__error">
                    <ReportProblemIcon />
                    {errors.name?.message}
                  </p>
                )}
              </div>

              <div className="app-modal__field">
                <Controller
                  name="region_head_id"
                  control={control}
                  render={({ field }) => {
                    const mergedRegionHeadOptions = [
                      ...(rowData?.region_head
                        ? regionHeadOptions.some(
                            (o) => o.id === rowData.region_head.id,
                          )
                          ? []
                          : [rowData.region_head]
                        : []),
                      ...regionHeadOptions,
                    ];
                    const selectedRegionHead =
                      mergedRegionHeadOptions.find(
                        (opt) => opt.id === field.value,
                      ) ?? null;

                    return (
                      <Autocomplete
                        options={mergedRegionHeadOptions}
                        loading={regionHeadsLoading}
                        getOptionLabel={(opt) => opt?.full_name ?? ""}
                        isOptionEqualToValue={(opt, val) =>
                          opt.id === val?.id
                        }
                        value={selectedRegionHead}
                        onChange={(_, selected) =>
                          field.onChange(selected?.id ?? "")
                        }
                        onOpen={() => setRegionHeadOpen(true)}
                        renderInput={(params) => (
                          <div
                            ref={params.InputProps.ref}
                            className={`app-modal__input-wrap${errors.region_head_id ? " app-modal__input-wrap--error" : ""}`}>
                            <label className="app-modal__label">
                              Region Head{" "}
                              <span className="app-modal__required">*</span>
                            </label>
                            <input
                              {...params.inputProps}
                              autoComplete="off"
                              placeholder={
                                regionHeadsLoading ? "Loading..." : "Search..."
                              }
                            />
                          </div>
                        )}
                        slotProps={{
                          paper: { className: "app-modal__autocomplete-paper" },
                        }}
                      />
                    );
                  }}
                />
                {errors.region_head_id && (
                  <p className="app-modal__error">
                    <ReportProblemIcon />
                    {errors.region_head_id?.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="app-modal__footer">
            {selectedId && <BackButton onClick={() => setMode("view")} />}
            <ConfirmButton
              label={
                isLoading ? "Saving..." : mode === "edit" ? "Update" : "Save"
              }
              onClick={handleSubmit(onSubmit)}
              disabled={isLoading}
            />
          </div>
        </form>
      )}
    </AppModal>
  );
};

export default RegionModal;