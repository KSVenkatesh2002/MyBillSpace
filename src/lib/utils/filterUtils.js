/**
 * Filters tasks list by text search query, status, project ID, and date range.
 * @param {Array} tasks 
 * @param {Object} filters 
 * @returns {Array}
 */
export function filterTasks(tasks = [], { search, status, projectId, project, startDate, endDate } = {}) {
  const targetProject = projectId || project;
  return tasks.filter((task) => {
    // Text search filter
    if (search) {
      const query = search.toLowerCase();
      const name = (task.taskName || task.name || '').toLowerCase();
      const clickup = (task.externalTaskId || task.clickupId || '').toLowerCase();
      const nick = (task.nickName || '').toLowerCase();
      const matchName = name.includes(query);
      const matchExtId = clickup.includes(query);
      const matchNick = nick.includes(query);
      if (!matchName && !matchExtId && !matchNick) return false;
    }

    // Status filter
    if (status && status !== 'ALL' && status !== 'all') {
      if (task.status !== status) return false;
    }

    // Project filter
    if (targetProject && targetProject !== 'ALL' && targetProject !== 'all') {
      const taskProj = task.projectId || task.project;
      if (taskProj !== targetProject) return false;
    }

    // Date range filter
    const taskDateVal = task.workDate || task.createdAt;
    if (startDate && taskDateVal) {
      if (new Date(taskDateVal) < new Date(startDate)) return false;
    }
    if (endDate && taskDateVal) {
      if (new Date(taskDateVal) > new Date(endDate)) return false;
    }

    return true;
  });
}
