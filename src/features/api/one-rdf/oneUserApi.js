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
        headers: { api_key: ONE_RDF_API_KEY },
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
        url: `one-rdf/${id}/users`,
        method: "GET",
        headers: { api_key: ONE_RDF_API_KEY },
      }),
      providesTags: (result, error, id) => [{ type: "OneUser", id }],
    }),

    resetOneUserPassword: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `one-rdf/users/${id}/reset-password`,
        method: "PUT",
        headers: { api_key: ONE_RDF_API_KEY },
        body,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: "OneUser", id }],
    }),

    changeOneUserPassword: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `one-rdf/users/${id}/change-password`,
        method: "PUT",
        headers: { api_key: ONE_RDF_API_KEY },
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
