import MapIcon from "@mui/icons-material/Map";
import AddIcon from "@mui/icons-material/Add";
import Chip from "@mui/material/Chip";
import PageContainer from "../../../reusable-components/page-container/PageContainer";
import UniversalTable from "../../../reusable-components/universal-table/UniversalTable";
import TablePagination from "../../../reusable-components/table-pagination/TablePagination";
import UniversalButton from "../../../reusable-components/universalbuttons/UniversalButtons";
import {
  TableSearchField,
  ArchivedButton,
} from "../../../reusable-components/table-search/TableSearch";
import {
  useGetAreasQuery,
  useArchiveAreaMutation,
} from "../../../features/api/masterlist/areaApi";
import ConfirmDialog from "../../../reusable-components/comfirm-dialog/ConfirmDialog";
import RowMenu from "../../../reusable-components/row-menu/RowMenu";
import AreaModal from "./AreaModal";
import {
  getChipName,
  useChipColors,
  CHIP_SX,
} from "../../../components/accountmenu/ChipColorPickerDialog";
import useListPage from "../../../hooks/useListPage";
import useArchiveRestore from "../../../hooks/useArchiveRestore";

const buildColumns = (isArchived) => [
  {
    key: "name",
    label: "Area Name",
    sortable: true,
    render: (val) => val ?? "—",
  },
  {
    key: "region",
    label: "Region",
    sortable: true,
    render: (val) => val?.name ?? "—",
  },
  {
    key: "area_head",
    label: "Area Head",
    sortable: true,
    render: (val) => val?.full_name ?? "—",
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

const Area = () => {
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

  useChipColors();

  const { data, isFetching, error } = useGetAreasQuery({
    status: currentStatus,
    search: debouncedSearch,
    page,
    per_page: rowsPerPage,
  });
  const [archiveArea, { isLoading: isArchiving }] = useArchiveAreaMutation();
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
  } = useArchiveRestore(archiveArea, "Area", {
    onArchived: resetAfterArchive,
    onRestored: resetAfterRestore,
  });

  const is404 = error?.status === 404;
  const tableData = is404 ? [] : (data?.data?.data ?? []);
  const total = is404 ? 0 : (data?.data?.total ?? 0);

  return (
    <>
      <PageContainer
        title="Area"
        titleIcon={<MapIcon />}
        isEmpty={!isFetching && (tableData.length === 0 || is404)}
        titleAction={
          <UniversalButton
            label="Add Area"
            shortLabel="Add Ar.."
            tooltip="Click this button to add a new area"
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
              placeholder="Search areas..."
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
          columns={buildColumns(showArchived)}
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

      <AreaModal
        open={modalOpen}
        onClose={handleClose}
        selectedId={selectedId}
      />

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
          setToArchive(null);
        }}
        onConfirm={handleConfirmArchive}
        isLoading={isArchiving}
        title="Archive Area"
        message={`Are you sure you want to archive area "${toArchive?.name}"? This action will set the area as inactive.`}
      />

      <ConfirmDialog
        open={restoreConfirmOpen}
        onClose={() => {
          setRestoreConfirmOpen(false);
          setToRestore(null);
        }}
        onConfirm={handleConfirmRestore}
        isLoading={isArchiving}
        title="Restore Area"
        confirmColor="success"
        message={`Are you sure you want to restore area "${toRestore?.name}"? This will set it back to active.`}
      />
    </>
  );
};

export default Area;
