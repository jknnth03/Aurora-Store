import { apiSlice } from "../../../app/apiSlice";

const surveyApprovalApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSurveyApprovals: builder.query({
      query: ({ month, year } = {}) => ({
        url: "/approver_dashboard",
        params: { month, year },
      }),
      providesTags: ["SurveyApproval"],
    }),
    approveSurvey: builder.mutation({
      query: (id) => ({
        url: `/approver_dashboard/${id}/approved`,
        method: "PATCH",
      }),
      invalidatesTags: ["SurveyApproval", "Badge"],
    }),
    rejectSurvey: builder.mutation({
      query: ({ id, remarks }) => ({
        url: `/approver_dashboard/${id}/rejected`,
        method: "PATCH",
        body: { approver_remarks: remarks },
      }),
      invalidatesTags: ["SurveyApproval", "Badge"],
    }),
    // Named viewSignatureImage on purpose: "viewSignature" already exists in
    // qaChecklistApi on the same apiSlice, and a duplicate name gets ignored
    viewSignatureImage: builder.query({
      query: (id) => ({
        url: `/quality_assurance/${id}/view_attachment`,
        method: "GET",
        // The endpoint returns image/png, not JSON, so read the body as a blob
        // and hand back an object URL (a plain string keeps the store serializable)
        responseHandler: async (response) =>
          URL.createObjectURL(await response.blob()),
      }),
    }),
  }),
});

export const {
  useGetSurveyApprovalsQuery,
  useApproveSurveyMutation,
  useRejectSurveyMutation,
  useViewSignatureImageQuery,
} = surveyApprovalApi;
