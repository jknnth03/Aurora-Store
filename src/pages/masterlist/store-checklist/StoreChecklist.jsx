import { useState } from "react";
import AssignmentIcon from "@mui/icons-material/Assignment";
import AddIcon from "@mui/icons-material/Add";
import RemoveRedEyeIcon from "@mui/icons-material/RemoveRedEye";
import Chip from "@mui/material/Chip";
import Tooltip from "@mui/material/Tooltip";
import PageContainer from "../../../reusable-components/page-container/PageContainer";
import UniversalTable from "../../../reusable-components/universal-table/UniversalTable";
import TablePagination from "../../../reusable-components/table-pagination/TablePagination";
import UniversalButton from "../../../reusable-components/universalbuttons/UniversalButtons";
import {
  TableSearchField,
  ArchivedButton,
} from "../../../reusable-components/table-search/TableSearch";
import {
  useGetStoreChecklistsQuery,
  useArchiveStoreChecklistMutation,
} from "../../../features/api/masterlist/storeChecklistApi";
import ConfirmDialog from "../../../reusable-components/comfirm-dialog/ConfirmDialog";
import RowMenu from "../../../reusable-components/row-menu/RowMenu";
import StoreChecklistModal from "./StoreChecklistModal";
import CheckListModal from "../checklist/CheckListModal";
import "./StoreChecklist.scss";
import {
  getChipName,
  useChipColors,
  CHIP_SX,
} from "../../../components/accountmenu/ChipColorPickerDialog";
import useListPage from "../../../hooks/useListPage";
import useArchiveRestore from "../../../hooks/useArchiveRestore";

const buildColumns = (isArchived, onViewChecklist) => [
  {
    key: "code",
    label: "Code",
    sortable: true,
    render: (val) => val ?? "—",
  },
  {
    key: "store",
    label: "Store",
    sortable: false,
    render: (val) => val?.name ?? "—",
  },
  {
    key: "checklist",
    label: "Checklist",
    sortable: false,
    headerAlign: "center",
    align: "center",
    render: (val) => (
      <Tooltip title={val?.name ?? "View Checklist"} placement="top">
        <button
          className="store-checklist__eye-btn"
          onClick={(e) => {
            e.stopPropagation();
            onViewChecklist(val?.id);
          }}>
          <RemoveRedEyeIcon sx={{ fontSize: "16px" }} />
        </button>
      </Tooltip>
    ),
  },
  {
    key: "status",
    label: "Status",
    sortable: false,
    render: () => {
      const chipId = isArchived ? "chip-inactive" : "chip-active";
      return (
        <Chip
          label={getChipName(chipId)}
          size="small"
          sx={{
            ...CHIP_SX,
            backgroundColor: `var(--${chipId}-bg)`,
            color: `var(--${chipId}-text)`,
          }}
        />
      );
    },
  },
];

const StoreChecklist = () => {
  const {
    resetAfterArchive,
    resetAfterRestore,
    page,
    setPage,
    rowsPerPage,
    sortBy,
    sortOrder,
    setQueryParams,
    showArchived,
    search,
    debouncedSearch,
    currentStatus,
    handleSort,
    handleRowsPerPage,
    handleSearch,
    modalOpen,
    selectedId,
    handleAdd,
    handleRowClick,
    handleClose,
  } = useListPage();

  const [checklistModalOpen, setChecklistModalOpen] = useState(false);
  const [selectedChecklistId, setSelectedChecklistId] = useState(null);

  useChipColors();

  const { data, isFetching, error } = useGetStoreChecklistsQuery({
    status: currentStatus,
    search: debouncedSearch,
    page,
    per_page: rowsPerPage,
  });
  const [archiveStoreChecklist, { isLoading: isArchiving }] =
    useArchiveStoreChecklistMutation();
  const {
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
  } = useArchiveRestore(archiveStoreChecklist, "Store checklist", {
    onArchived: resetAfterArchive,
    onRestored: resetAfterRestore,
  });

  const is404 = error?.status === 404;
  const tableData = is404 ? [] : (data?.data?.data ?? []);
  const total = is404 ? 0 : (data?.data?.total ?? 0);

  const handleViewChecklist = (id) => {
    setSelectedChecklistId(id);
    setChecklistModalOpen(true);
  };

  return (
    <>
      <PageContainer
        className="store-checklist-page"
        title="Store Checklists"
        titleIcon={<AssignmentIcon />}
        isEmpty={!isFetching && (tableData.length === 0 || is404)}
        titleAction={
          <UniversalButton
            label="Add Store Checklist"
            shortLabel="Add SC.."
            tooltip="Click this button to add a new store checklist"
            icon={<AddIcon />}
            onClick={handleAdd}
          />
        }
        actions={
          <>
            <ArchivedButton
              active={showArchived}
              onClick={() => {
                setQueryParams(
                  { status: showArchived ? "active" : "inactive" },
                  { retain: true },
                );
                setPage(1);
              }}
            />
            <TableSearchField
              value={search}
              onChange={handleSearch}
              placeholder="Search store checklists..."
            />
          </>
        }
        pagination={
          <TablePagination
            total={total}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={handleRowsPerPage}
          />
        }>
        <UniversalTable
          columns={buildColumns(showArchived, handleViewChecklist)}
          data={tableData}
          isLoading={isFetching}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          onRowClick={handleRowClick}
          actions={(row) => (
            <RowMenu
              isArchived={showArchived}
              onArchive={() => handleArchiveClick(row)}
              onRestore={() => handleRestoreClick(row)}
            />
          )}
        />
      </PageContainer>

      <StoreChecklistModal
        open={modalOpen}
        onClose={handleClose}
        selectedId={selectedId}
      />

      <CheckListModal
        open={checklistModalOpen}
        onClose={() => {
          setChecklistModalOpen(false);
          setSelectedChecklistId(null);
        }}
        selectedId={selectedChecklistId}
      />

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
          setToArchive(null);
        }}
        onConfirm={handleConfirmArchive}
        isLoading={isArchiving}
        title="Archive Store Checklist"
        message={`Are you sure you want to archive "${toArchive?.code}"? This action will set the store checklist as inactive.`}
      />

      <ConfirmDialog
        open={restoreConfirmOpen}
        onClose={() => {
          setRestoreConfirmOpen(false);
          setToRestore(null);
        }}
        onConfirm={handleConfirmRestore}
        isLoading={isArchiving}
        title="Restore Store Checklist"
        confirmColor="success"
        message={`Are you sure you want to restore "${toRestore?.code}"? This will set it back to active.`}
      />
    </>
  );
};

export default StoreChecklist;
