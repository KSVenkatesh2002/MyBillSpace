export const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday', short: 'Sun' },
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
];

export function normalizeWeekStartDay(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0 || num > 6) return 0;
  return num;
}

export function getWeekEndDay(weekStartDay = 0) {
  return (normalizeWeekStartDay(weekStartDay) + 6) % 7;
}

export function getDayLabel(dayIndex, short = false) {
  const normalized = normalizeWeekStartDay(dayIndex);
  const found = DAYS_OF_WEEK.find((d) => d.value === normalized) || DAYS_OF_WEEK[0];
  return short ? found.short : found.label;
}

export function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  if (dateStr instanceof Date) {
    return Number.isNaN(dateStr.getTime()) ? null : new Date(dateStr.getTime());
  }
  const str = String(dateStr).trim();
  // Pure calendar date YYYY-MM-DD (or midnight UTC ISO from date input) -> parse as local calendar date
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [year, month, day] = str.split('-').map(Number);
    return new Date(year, month - 1, day, 0, 0, 0, 0);
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatLocalDate(date) {
  const d = parseLocalDate(date);
  if (!d) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Converts a YYYY-MM-DD string from a date input into a midday ISO string so
 * timezone offsets never shift the calendar day backward/forward.
 */
export function toNoonIsoDate(dateInput) {
  if (!dateInput) return new Date().toISOString();
  const str = String(dateInput).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [year, month, day] = str.split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0, 0).toISOString();
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export function getWeekStartDate(dateInput = new Date(), weekStartDay = 0) {
  const startDay = normalizeWeekStartDay(weekStartDay);
  const base = parseLocalDate(dateInput) || new Date();
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, 0, 0, 0);
  const diff = (start.getDay() - startDay + 7) % 7;
  start.setDate(start.getDate() - diff);
  start.setHours(0, 0, 0, 0);
  return start;
}

export function getWeekEndDate(weekStartDate) {
  const start = parseLocalDate(weekStartDate) || new Date();
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
  return end;
}

export function getWeekRange(dateInput, weekStartDay = 0) {
  if (!dateInput) return null;
  const start = getWeekStartDate(dateInput, weekStartDay);
  const end = getWeekEndDate(start);
  const formatDate = (date) =>
    date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  return `${formatDate(start)} - ${formatDate(end)}`;
}

export function calculateWeekBadge(currentWeekStart, weekStartDay = 0, now = new Date()) {
  if (!currentWeekStart) return 'Current Week';
  const cws = parseLocalDate(currentWeekStart);
  if (!cws) return 'Current Week';
  const cwsMidnight = new Date(cws.getFullYear(), cws.getMonth(), cws.getDate(), 0, 0, 0, 0).getTime();

  const currentOrgWeekStart = getWeekStartDate(now, weekStartDay).getTime();
  const currentOrgWeekEnd = getWeekEndDate(new Date(currentOrgWeekStart)).getTime();

  if (cwsMidnight >= currentOrgWeekStart && cwsMidnight <= currentOrgWeekEnd) {
    return 'Current Week';
  }
  return cwsMidnight < currentOrgWeekStart ? 'Previous Week' : 'Next Week';
}

export function getTaskLastLogTime(task) {
  if (!task) return 0;
  const entryTimes = (task.timeEntries || [])
    .map((te) => (te?.date ? new Date(te.date).getTime() : 0))
    .filter((ts) => !Number.isNaN(ts) && ts > 0);
  const maxEntryTime = entryTimes.length > 0 ? Math.max(...entryTimes) : 0;
  const fallback = new Date(task.workDate || task.createdAt || 0).getTime();
  return maxEntryTime || (Number.isNaN(fallback) ? 0 : fallback);
}

export function sortTasksByLastLogTime(tasks = []) {
  return [...tasks].sort((a, b) => {
    const diff = getTaskLastLogTime(b) - getTaskLastLogTime(a);
    if (diff !== 0) return diff;
    const updB = new Date(b?.updatedAt || b?.createdAt || 0).getTime() || 0;
    const updA = new Date(a?.updatedAt || a?.createdAt || 0).getTime() || 0;
    return updB - updA;
  });
}

export function parseClickupInfo(clickupId) {
  if (!clickupId || typeof clickupId !== 'string' || !clickupId.trim()) {
    return { hasClickup: false, clickupLabel: '', clickupUrl: '' };
  }
  const idStr = clickupId.trim();
  const clickupLabel = idStr.includes('/')
    ? idStr.split('/').filter(Boolean).pop() || idStr
    : idStr;
  const clickupUrl = idStr.startsWith('http://') || idStr.startsWith('https://')
    ? idStr
    : `https://app.clickup.com/t/${idStr}`;
  return { hasClickup: true, clickupLabel, clickupUrl };
}

export function matchesTaskSearch(task, rawQuery) {
  if (!rawQuery || !rawQuery.trim()) return true;
  const q = rawQuery.trim().toLowerCase();
  const { clickupLabel, clickupUrl } = parseClickupInfo(task?.clickupId);
  const candidates = [
    task?.name,
    task?.nickName,
    task?.project,
    task?.clickupId,
    clickupLabel,
    clickupUrl,
  ];
  return candidates.some((val) => typeof val === 'string' && val.toLowerCase().includes(q));
}

