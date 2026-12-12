// src/utils/dateFilters.js

export function isDateInPeriod(dateStr, period) {
  if (!period || period === "ALL") return true;
  if (!dateStr) return false;

  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return false;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === "DAILY") {
    return (
      target.getFullYear() === todayStart.getFullYear() &&
      target.getMonth() === todayStart.getMonth() &&
      target.getDate() === todayStart.getDate()
    );
  }

  if (period === "WEEKLY") {
    const sevenDaysAgo = new Date(todayStart);
    sevenDaysAgo.setDate(todayStart.getDate() - 6);
    return target >= sevenDaysAgo && target <= todayStart;
  }

  if (period === "MONTHLY") {
    return (
      target.getFullYear() === todayStart.getFullYear() &&
      target.getMonth() === todayStart.getMonth()
    );
  }

  return true;
}