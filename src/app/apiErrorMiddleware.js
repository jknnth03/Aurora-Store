import { isRejectedWithValue } from "@reduxjs/toolkit";
import { setLoggingOut } from "./authSlice";

// Requests where a 401 means "wrong credentials", not "session expired".
const AUTH_ENDPOINTS = ["login", "logout"];

export const apiErrorMiddleware = (api) => (next) => (action) => {
  if (isRejectedWithValue(action)) {
    const { enqueueSnackbar } = window.__snackbar__ || {};
    const status = action.payload?.status;

    // Session expired / token rejected: run the normal logout flow once
    // (LogoutHandler clears the token and sends the user to /login).
    if (status === 401 && !AUTH_ENDPOINTS.includes(action.meta?.arg?.endpointName)) {
      const { token, isLoggingOut } = api.getState().auth;
      if (token && !isLoggingOut) {
        enqueueSnackbar?.("Your session has expired. Please log in again.", {
          variant: "warning",
        });
        api.dispatch(setLoggingOut(true));
      }
      return next(action);
    }

    if (!enqueueSnackbar) return next(action);

    const errors = action.payload?.data?.errors;

    if (status === 422) return next(action);

    const message =
      errors?.[0]?.detail ||
      errors?.[0]?.title ||
      action.payload?.data?.message ||
      "Something went wrong.";

    const variant =
      status >= 500 ? "error" : status >= 400 ? "warning" : "error";

    enqueueSnackbar(message, { variant });
  }

  return next(action);
};
