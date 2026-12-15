import { apiSlice } from "../../../app/apiSlice";

const SYNC_API_KEY = import.meta.env.VITE_ONE_CHARGING_SYNC_KEY;
  "eyJpdiI6Inh4WkxWMG1MOTN2YXlid3ZyOGdvYUE9PSIsInZhbHVlIjoibGw2WVFuRkVWaTFtNFVpUWVUbm9NTkhYMHFabTVLOEI4bkp4VW5nMWRVVT0iLCJtYWMiOiI2ZGZkN2JkNjU5ZDk0Yjk0M2YxNmVjM2JlYTY0MmQ0NzgyZTBkYmU5NjA2YjliMDY0Nzc1ZGM2OTVjNDU3OTY5IiwidGFnIjoiIn0=";

const userApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query({
      query: ({
        status = "active",
        search = "",
        page = 1,
        per_page = 10,
        role_id,
        sort_by,
        sort_order,
      } = {}) => ({
        url: "/users",
        params: {
          status,
          search,
          page,
          per_page,
          ...(role_id ? { role_id } : {}),
          ...(sort_by ? { sort_by, sort_order } : {}),
        },
      }),
      providesTags: ["Users"],
    }),
    getUserById: builder.query({
      query: (id) => ({
        url: `/users/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: "Users", id }],
    }),
    createUser: builder.mutation({
      query: (body) => ({
        url: "/users",
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error) => (error ? [] : ["Users"]),
    }),
    updateUser: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/users/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, { id }) =>
        error ? [] : ["Users", { type: "Users", id }],
    }),
    archiveUser: builder.mutation({
      query: (id) => ({
        url: `/users/${id}/toggle_archived`,
        method: "PATCH",
      }),
      invalidatesTags: ["Users"],
    }),
    changePassword: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/users/${id}/change-password`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error) => (error ? [] : ["Users"]),
    }),
    resetPassword: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/users/${id}/reset-password`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error) => (error ? [] : ["Users"]),
    }),
    getSedarEmployees: builder.query({
      query: ({ search, page, per_page } = {}) => ({
        url: "/sedar-employees",
        params: { search, page, per_page },
      }),
    }),
    getActiveOneCharging: builder.query({
      query: ({ search = "" } = {}) => ({
        url: "/one_charging",
        params: { status: "active", search },
      }),
      providesTags: ["OneCharging"],
    }),
    syncOneCharging: builder.mutation({
      query: () => ({
        url: "/one_charging/sync",
        method: "POST",
        headers: {
          "api-key": SYNC_API_KEY,
        },
      }),
      invalidatesTags: (result, error) => (error ? [] : ["OneCharging"]),
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useArchiveUserMutation,
  useChangePasswordMutation,
  useResetPasswordMutation,
  useGetSedarEmployeesQuery,
  useGetActiveOneChargingQuery,
  useLazyGetActiveOneChargingQuery,
  useSyncOneChargingMutation,
} = userApi;