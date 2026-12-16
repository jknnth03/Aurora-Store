// Advance audit: a store may start a future month once the month before it
// is finished, up to the number of months set in Checklist Settings.
const WEEKS_PER_MONTH = 4;
const COMPLETED_STATUSES = ["completed", "done", "skipped"];

export const countCompletedWeeks = (weeklyRecords) =>
  (weeklyRecords ?? []).filter((w) =>
    COMPLETED_STATUSES.includes(w.status?.toLowerCase()),
  ).length;

export const isMonthComplete = (weeklyRecords) =>
  countCompletedWeeks(weeklyRecords) >= WEEKS_PER_MONTH;

export const isAdvanceMonth = (setting, month, year) => {
  if (!setting?.enabled) return false;
  const now = new Date();
  const monthsAhead =
    (Number(year) - now.getFullYear()) * 12 +
    (Number(month) - (now.getMonth() + 1));
  return monthsAhead > 0 && monthsAhead <= Number(setting.max_months_ahead);
};

export const getPreviousMonth = (month, year) =>
  Number(month) === 1
    ? { month: 12, year: Number(year) - 1 }
    : { month: Number(month) - 1, year: Number(year) };
