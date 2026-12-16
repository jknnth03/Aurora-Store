import { useState } from "react";
import { useRememberQueryParams } from "../../../hooks/useRememberQueryParams";
import useDebounce from "../../../hooks/useDebounce";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import Chip from "@mui/material/Chip";
import PageContainer from "../../../reusable-components/page-container/PageContainer";
import UniversalTable from "../../../reusable-components/universal-table/UniversalTable";
import TablePagination from "../../../reusable-components/table-pagination/TablePagination";
import {
  TableSearchField,
  ArchivedButton,
} from "../../../reusable-components/table-search/TableSearch";
import {
  useGetUsersQuery,
  useArchiveUserMutation,
  useResetPasswordMutation,
} from "../../../features/api/usermanagement/userApi";
import ConfirmDialog from "../../../reusable-components/comfirm-dialog/ConfirmDialog";
import RowMenu from "../../../reusable-components/row-menu/RowMenu";
import UsersModal from "./UsersModal";
import {
  getChipName,
  useChipColors,
  CHIP_SX,
} from "../../../components/accountmenu/ChipColorPickerDialog";
import "./Users.scss";

const buildColumns = (isArchived) => [
  {
    key: "id_no",
    label: "Employee ID",
    sortable: true,
    render: (_, row) =>
      row.id_prefix && row.id_no ? `${row.id_prefix}-${row.id_no}` : "—",
  },
  {
    key: "full_name",
    label: "Full Name",
    sortable: true,
    render: (_, row) => row.full_name ?? "—",
  },
  { key: "username", label: "Username", sortable: true },
  {
    key: "role",
    label: "Role",
    sortable: false,
    render: (val) => val?.name ?? "—",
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

const getUserId = (row) => row?.id ?? row?.user_id ?? row?.userId ?? null;

const Users = () => {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState(null);
  const [sortOrder, setSortOrder] = useState("asc");
  const [queryParams, setQueryParams, , resetAfterArchive, resetAfterRestore] =
    useRememberQueryParams();
  const showArchived = queryParams.status === "inactive";
  const search = queryParams.search ?? "";
  const debouncedSearch = useDebounce(search, 500);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [resetPasswordConfirmOpen, setResetPasswordConfirmOpen] =
    useState(false);
  const [toResetPassword, setToResetPassword] = useState(null);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [toArchive, setToArchive] = useState(null);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [toRestore, setToRestore] = useState(null);

  useChipColors();

  const currentStatus = showArchived ? "inactive" : "active";

  const { data, isFetching, error, refetch } = useGetUsersQuery({
    status: currentStatus,
    search: debouncedSearch,
    page,
    per_page: rowsPerPage,
    sort_by: sortBy,
    sort_order: sortOrder,
  });

  const [resetPassword, { isLoading: isResettingPassword }] =
    useResetPasswordMutation();
  const [archiveUser, { isLoading: isArchiving }] = useArchiveUserMutation();

  const is404 = error?.status === 404;
  const tableData = is404 ? [] : (data?.data?.data ?? []);
  const total = is404 ? 0 : (data?.data?.total ?? 0);

  const handleSort = (key, order) => {
    setSortBy(key);
    setSortOrder(order);
    setPage(1);
  };
  const handleRowsPerPage = (val) => {
    setRowsPerPage(val);
    setPage(1);
  };
  const handleSearch = (val) => {
    setQueryParams({ search: val || null }, { retain: true });
    setPage(1);
  };

  const handleRowClick = (row) => {
    setSelectedId(getUserId(row));
    setModalOpen(true);
  };
  const handleClose = () => {
    setModalOpen(false);
    setSelectedId(null);
  };

  const showError = () =>
    window.__snackbar__?.enqueueSnackbar(
      "Something went wrong. Please try again.",
      { variant: "error" },
    );

  const handleResetPasswordClick = (row) => {
    setToResetPassword(row);
    setResetPasswordConfirmOpen(true);
  };
  const handleConfirmResetPassword = async () => {
    if (!toResetPassword) return;
    try {
      await resetPassword({ id: getUserId(toResetPassword) }).unwrap();
      window.__snackbar__?.enqueueSnackbar("Password reset successfully.", {
        variant: "success",
      });
      setResetPasswordConfirmOpen(false);
      setToResetPassword(null);
      refetch();
    } catch (err) {
      console.error("Reset password failed:", err);
      showError();
    }
  };

  const handleArchiveClick = (row) => {
    setToArchive(row);
    setArchiveConfirmOpen(true);
  };
  const handleConfirmArchive = async () => {
    if (!toArchive) return;
    try {
      await archiveUser(getUserId(toArchive)).unwrap();
      window.__snackbar__?.enqueueSnackbar("User archived successfully.", {
        variant: "success",
      });
      setArchiveConfirmOpen(false);
      setToArchive(null);
      resetAfterArchive();
    } catch (err) {
      console.error("Archive failed:", err);
      showError();
    }
  };

  const handleRestoreClick = (row) => {
    setToRestore(row);
    setRestoreConfirmOpen(true);
  };
  const handleConfirmRestore = async () => {
    if (!toRestore) return;
    try {
      await archiveUser(getUserId(toRestore)).unwrap();
      window.__snackbar__?.enqueueSnackbar("User restored successfully.", {
        variant: "success",
      });
      setRestoreConfirmOpen(false);
      setToRestore(null);
      resetAfterRestore();
    } catch (err) {
      console.error("Restore failed:", err);
      showError();
    }
  };

  return (
    <>
      <PageContainer
        title="Users"
        titleIcon={<PersonAddIcon />}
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
              placeholder="Search users..."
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
              onResetPassword={() => handleResetPasswordClick(row)}
              onArchive={() => handleArchiveClick(row)}
              onRestore={() => handleRestoreClick(row)}
            />
          )}
        />
      </PageContainer>

      <UsersModal
        open={modalOpen}
        onClose={handleClose}
        selectedId={selectedId}
        onPasswordChanged={refetch}
      />

      <ConfirmDialog
        open={resetPasswordConfirmOpen}
        onClose={() => {
          if (isResettingPassword) return;
          setResetPasswordConfirmOpen(false);
          setToResetPassword(null);
        }}
        onConfirm={handleConfirmResetPassword}
        isLoading={isResettingPassword}
        title="Reset Password"
        message={`Are you sure you want to reset the password of "${toResetPassword?.first_name} ${toResetPassword?.last_name}"?`}
        confirmLabel="Reset Password"
      />

      <ConfirmDialog
        open={archiveConfirmOpen}
        onClose={() => {
          if (isArchiving) return;
          setArchiveConfirmOpen(false);
          setToArchive(null);
        }}
        onConfirm={handleConfirmArchive}
        isLoading={isArchiving}
        title="Archive User"
        message={`Are you sure you want to archive "${toArchive?.first_name} ${toArchive?.last_name}"? This action will set the user as inactive.`}
      />

      <ConfirmDialog
        open={restoreConfirmOpen}
        onClose={() => {
          if (isArchiving) return;
          setRestoreConfirmOpen(false);
          setToRestore(null);
        }}
        onConfirm={handleConfirmRestore}
        isLoading={isArchiving}
        title="Restore User"
        confirmColor="success"
        message={`Are you sure you want to restore "${toRestore?.first_name} ${toRestore?.last_name}"? This will set it back to active.`}
      />
    </>
  );
};

export default Users;
