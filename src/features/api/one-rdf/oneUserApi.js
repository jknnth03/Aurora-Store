import { apiSlice } from "../../../app/apiSlice";

const ONE_RDF_API_KEY = import.meta.env.VITE_ONE_RDF_API_KEY;

const extendedApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createOneUser: builder.mutation({
      query: (body) => ({
        url: "sync_to_one_rdf/one_rdf_user",
        method: "POST",
        headers: { "API-Key": ONE_RDF_API_KEY },
        body,
      }),
      invalidatesTags: [{ type: "OneUser", id: "LIST" }],
    }),

    getOneUsers: builder.query({
      // syncing: "for_syncing" or "synced"
      query: ({ status, syncing, sorts, search, page, per_page } = {}) => ({
        url: "one_rdf_user/display",
        method: "GET",
        params: { status, syncing, sorts, search, page, per_page },
      }),
      providesTags: (result) =>
        result?.data?.data
          ? [
              ...result.data.data.map((oneUser) => ({
                type: "OneUser",
                id: oneUser.id,
              })),
              { type: "OneUser", id: "LIST" },
            ]
          : [{ type: "OneUser", id: "LIST" }],
    }),

    getOneUser: builder.query({
      query: (id) => ({
        url: `one_rdf_user/display/${id}`,
        method: "GET",
      }),
      providesTags: (result, error, id) => [{ type: "OneUser", id }],
    }),

    // id is the employee ID, for example RDFFLFI-11415
    resetOneUserPassword: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `sync_to_one_rdf/reset_password/${id}`,
        method: "PATCH",
        headers: { "API-Key": ONE_RDF_API_KEY },
        body,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: "OneUser", id }],
    }),

    // body: { old_password, password }
    changeOneUserPassword: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `sync_to_one_rdf/change_password/${id}`,
        method: "PATCH",
        headers: { "API-Key": ONE_RDF_API_KEY },
        body,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: "OneUser", id }],
    }),
  }),
});

export const {
  useCreateOneUserMutation,
  useGetOneUsersQuery,
  useGetOneUserQuery,
  useResetOneUserPasswordMutation,
  useChangeOneUserPasswordMutation,
} = extendedApi;
