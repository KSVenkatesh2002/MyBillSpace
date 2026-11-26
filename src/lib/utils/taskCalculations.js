/**
 * Calculates hour variance and status badge text.
 * @param {number} allocated 
 * @param {number} actual 
 * @returns {Object}
 */
export function calculateTaskVariance(allocated = 0, actual = 0) {
  const diff = Number(allocated) - Number(actual);
  const isOver = diff < 0;
  return {
    variance: diff,
    label: isOver ? `Over by ${Math.abs(diff).toFixed(1)}h` : 'On track',
    isOver
  };
}

/**
 * Calculates sum of billable hours across tasks list.
 * @param {Array} tasks 
 * @returns {number}
 */
export function calculateWeekTotals(tasks = []) {
  return tasks.reduce((sum, task) => {
    const hours = task.bill?.billedHours ?? task.billedHours ?? 0;
    return sum + Number(hours);
  }, 0);
}

/**
 * Formats task summary text for clipboard copy action.
 * @param {Object} task 
 * @returns {string}
 */
export function formatTaskCopyText(task) {
  const id = task.clickupId || task.externalTaskId || task._originalId || task._id || task.id || '';
  const name = task.taskName || task.name || '';
  const project = task.project || task.projectId || 'General';
  const dateObj = task.workDate || task.createdAt;
  const dateStr = dateObj ? new Date(dateObj).toLocaleDateString('en-US') : '';
  const hours = task.bill?.billedHours ?? task.billedHours ?? 0;

  return `id: ${id}\nname: ${name}\nproject: ${project}\ndate: ${dateStr}\nbill hours: ${hours}`;
}
