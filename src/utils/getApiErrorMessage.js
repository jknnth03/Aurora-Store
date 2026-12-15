// Reads the message from either error format the API uses:
// errors: [{ title, detail }] or Laravel's errors: { field: ["..."] }.
export const getApiErrorMessage = (err, fallback = "Something went wrong.") => {
  const errors = err?.data?.errors;
  if (Array.isArray(errors)) {
    const first = errors[0];
    const text = typeof first === "string" ? first : first?.detail || first?.title;
    if (text) return text;
  } else if (errors && typeof errors === "object") {
    const text = Object.values(errors).flat().find((m) => typeof m === "string");
    if (text) return text;
  }
  return err?.data?.message || fallback;
};
