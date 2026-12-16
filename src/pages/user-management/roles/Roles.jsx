import { useState } from "react";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import IconButton from "@mui/material/IconButton";
import PageContainer from "../../../reusable-components/page-container/PageContainer";
import UniversalTable from "../../../reusable-components/universal-table/UniversalTable";
import TablePagination from "../../../reusable-components/table-pagination/TablePagination";
import UniversalButton from "../../../reusable-components/universalbuttons/UniversalButtons";
import {
  TableSearchField,
  ArchivedButton,
} from "../../../reusable-components/table-search/TableSearch";
import {
  useGetRolesQuery,
  useArchiveRoleMutation,
} from "../../../features/api/usermanagement/rolesApi";
import ConfirmDialog from "../../../reusable-components/comfirm-dialog/ConfirmDialog";
import RowMenu from "../../../reusable-components/row-menu/RowMenu";
import RolesModal from "./RolesModal";
import PermissionsDialog from "./PermissionsDialog";
import useListPage from "../../../hooks/useListPage";
import useArchiveRestore from "../../../hooks/useArchiveRestore";

const Roles = () => {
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

  const [permsOpen, setPermsOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);

  const { data, isFetching, error } = useGetRolesQuery({
    status: currentStatus,
    search: debouncedSearch,
    page,
    per_page: rowsPerPage,
  });
  const [archiveRole, { isLoading: isArchiving }] = useArchiveRoleMutation();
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
  } = useArchiveRestore(archiveRole, "Role", {
    onArchived: resetAfterArchive,
    onRestored: resetAfterRestore,
  });

  const is404 = error?.status === 404;
  const tableData = is404 ? [] : (data?.data?.data ?? []);
  const total = is404 ? 0 : (data?.data?.total ?? 0);

  const handleViewPerms = (e, row) => {
    e.stopPropagation();
    setSelectedRole(row);
    setPermsOpen(true);
  };
  const handleClosePerms = () => {
    setPermsOpen(false);
    setSelectedRole(null);
  };

  const COLUMNS = [
    { key: "id", label: "ID", sortable: true },
    { key: "name", label: "Name", sortable: true },
    {
      key: "access_permission",
      label: "Permissions",
      sortable: false,
      render: (val, row) => (
        <IconButton
          size="small"
          onClick={(e) => handleViewPerms(e, row)}
          title="View permissions"
          sx={{ ml: 0.05, color: "#F37021" }}>
          <VisibilityIcon fontSize="small" />
        </IconButton>
      ),
    },
  ];

  return (
    <>
      <PageContainer
        title="Roles"
        titleIcon={<PeopleAltIcon />}
        isEmpty={!isFetching && (tableData.length === 0 || is404)}
        titleAction={
          <UniversalButton
            label="Add Role"
            tooltip="Click this button to add a new role"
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
              placeholder="Search roles..."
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
          columns={COLUMNS}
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

      <RolesModal
        open={modalOpen}
        onClose={handleClose}
        selectedId={selectedId}
      />

      <PermissionsDialog
        open={permsOpen}
        onClose={handleClosePerms}
        role={selectedRole}
      />

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
          setToArchive(null);
        }}
        onConfirm={handleConfirmArchive}
        isLoading={isArchiving}
        title="Archive Role"
        message={`Are you sure you want to archive "${toArchive?.name}"? This action will set the role as inactive.`}
      />

      <ConfirmDialog
        open={restoreConfirmOpen}
        onClose={() => {
          setRestoreConfirmOpen(false);
          setToRestore(null);
        }}
        onConfirm={handleConfirmRestore}
        isLoading={isArchiving}
        title="Restore Role"
        confirmColor="success"
        message={`Are you sure you want to restore "${toRestore?.name}"? This will set it back to active.`}
      />
    </>
  );
};

export default Roles;
