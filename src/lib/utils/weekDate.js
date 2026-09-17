/**
 * Parses local date string safely without UTC timezone shifting.
 * @param {string|Date} dateStr 
 * @returns {Date|null}
 */
export function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return dateStr;
  const parts = String(dateStr).split('T')[0].split('-').map(Number);
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Formats date object into YYYY-MM-DD string.
 * @param {Date|string} date 
 * @returns {string}
 */
export function formatLocalDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calculates badge string for week navigation.
 * @param {string|Date} currentWeekStart 
 * @returns {string}
 */
export function calculateWeekBadge(currentWeekStart) {
  if (!currentWeekStart) return 'Current Week';
  const d = parseLocalDate(currentWeekStart);
  if (!d) return 'Current Week';
  const cwsTime = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0).getTime();

  const now = new Date();
  const todaySun = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay(), 0, 0, 0).getTime();
  const diffDays = Math.round((cwsTime - todaySun) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Current Week';
  if (diffDays < 0) return 'Previous Week';
  return 'Next Week';
}
