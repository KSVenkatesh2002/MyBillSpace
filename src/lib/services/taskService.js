import { dbService } from '../db/dbService';
import { toNoonIsoDate } from '../utils/weekUtils';

export const taskService = {
  /**
   * Find tasks with pagination, filters, and metrics
   */
  async getTasks(userOrId, filters = {}, pagination = {}) {
    const userId = typeof userOrId === 'object' ? (userOrId.userId || userOrId.id) : userOrId;
    const userOrgId = typeof userOrId === 'object' ? userOrId.orgId : null;
    const userRole = typeof userOrId === 'object' ? userOrId.role : 'user';

    const query = {};
    const {
      scope,
      project,
      timeframe,
      startDate,
      endDate,
      search,
      orgId: requestedOrgId,
      ...customFilters
    } = filters;

    const effectiveOrgId = userRole === 'superAdmin' && requestedOrgId
      ? requestedOrgId
      : userOrgId;

    if (scope === 'org') {
      if (effectiveOrgId) query.orgId = effectiveOrgId;
    } else {
      if (userId) query.userId = userId;
      if (effectiveOrgId) query.orgId = effectiveOrgId;
    }

    if (project && project !== 'all') query.project = project;
    if (search && String(search).trim()) query.search = String(search).trim();

    if (startDate && endDate) {
      query.dateRange = {
        start: new Date(startDate),
        end: new Date(endDate),
      };
    } else if (timeframe === '1w') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      query.sinceDate = oneWeekAgo;
    } else if (timeframe === '1m') {
      const oneMonthAgo = new Date();
      oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);
      query.sinceDate = oneMonthAgo;
    }

    // Apply custom dynamic fields filters
    Object.entries(customFilters).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        let parsedVal = val;
        if (val === 'true') parsedVal = true;
        if (val === 'false') parsedVal = false;
        query[`dynamicValues.${key}`] = parsedVal;
      }
    });

    const page = parseInt(pagination.page || '1', 10);
    const limit = parseInt(pagination.limit || '15', 10);
    const skip = (page - 1) * limit;

    const result = await dbService.findTasks(query, { skip, limit });
    const isDemo = await dbService.isDemo();

    const tasks = (result.tasks || []).map(t => this.ensureTaskTimeEntries(t));

    return {
      success: true,
      tasks,
      hasMore: result.hasMore,
      metrics: result.metrics,
      isDemo
    };
  },

  /**
   * Guarantees every task object has at least 1 time entry for its workDate
   */
  ensureTaskTimeEntries(task) {
    if (!task) return task;
    if (!task.timeEntries || task.timeEntries.length === 0) {
      const defaultEntry = {
        _id: `default-${task._id || task.id}`,
        id: `default-${task._id || task.id}`,
        date: task.workDate || task.createdAt || new Date(),
        allocatedHours: Number(task.bill?.allocatedHours || 0),
        billedHours: Number(task.bill?.billedHours || 0),
        actualHours: Number(task.bill?.actualHours || 0),
        note: 'Initial Log',
        loggedBy: task.user || task.email || 'User'
      };
      return {
        ...task,
        timeEntries: [defaultEntry]
      };
    }
    return task;
  },

  /**
   * Get single task by ID with authorization check
   */
  async getTaskById(taskId, viewerCtx = null) {
    const task = await dbService.findTaskById(taskId);
    if (!task) throw new Error('Task not found');

    if (viewerCtx) {
      const viewerId = viewerCtx.userId || viewerCtx.id;
      const viewerOrg = viewerCtx.orgId;
      const viewerRole = viewerCtx.role;
      const isOwner = task.userId && viewerId && String(task.userId) === String(viewerId);
      const isSameOrg = viewerOrg && (
        String(task.organizationId || '') === String(viewerOrg) ||
        String(task.organization || '') === String(viewerOrg)
      );
      const isOrgAdmin = viewerRole === 'admin' && isSameOrg;
      const isSuperAdmin = viewerRole === 'superAdmin';

      if (!isOwner && !isOrgAdmin && !isSuperAdmin) {
        throw new Error('Forbidden');
      }
    }

    return { success: true, task: this.ensureTaskTimeEntries(task) };
  },

  /**
   * Create a new task
   */
  async createTask(userId, email, name, taskData) {
    const { name: taskName, nickName, status, bill, project, clickupId, dynamicValues, workDate } = taskData;

    if (!taskName) {
      throw new Error('Task name is required');
    }

    const dbUser = await dbService.findUserByEmail(email);
    const orgId = dbUser?.organization?._id || dbUser?.organization?.id || dbUser?.organization || null;

    const validStatuses = await dbService.getStatuses(orgId || 'system_default');
    const initialStatus = validStatuses.includes(status) ? status : (validStatuses[0] || 'inprocess');
    const now = new Date();
    const taskWorkDate = workDate ? new Date(toNoonIsoDate(workDate)) : now;

    const initialAlloc = parseFloat(bill?.allocatedHours || 0);
    const initialBilled = parseFloat(bill?.billedHours || 0);
    const initialActual = parseFloat(bill?.actualHours || 0);

    const normalizedDynamicValues = { ...(dynamicValues || {}) };
    if (project && !normalizedDynamicValues.project) {
      normalizedDynamicValues.project = project;
    }

    const initialEntries = [
      {
        date: taskWorkDate,
        allocatedHours: initialAlloc,
        billedHours: initialBilled,
        actualHours: initialActual,
        note: 'Initial Log',
        loggedBy: name || email
      }
    ];

    const newTask = {
      name: taskName,
      nickName: nickName || '',
      clickupId: clickupId || '',
      status: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          timestamp: now.toISOString(),
          changedBy: name || email
        }
      ],
      workDate: taskWorkDate,
      timeEntries: initialEntries,
      bill: {
        allocatedHours: initialAlloc,
        billedHours: initialBilled,
        actualHours: initialActual,
      },
      project: project || normalizedDynamicValues.project || '',
      userId,
      email,
      user: name,
      organization: orgId,
      dynamicValues: normalizedDynamicValues,
      createdAt: now,
      updatedAt: now,
    };

    const created = await dbService.createTask(newTask);
    const isDemo = await dbService.isDemo();

    return {
      success: true,
      task: this.ensureTaskTimeEntries(created),
      isDemo
    };
  },

  /**
   * Update an existing task
   */
  async updateTask(taskId, userId, userNameOrEmail, updateData) {
    const existingTask = await dbService.findTaskById(taskId);
    if (!existingTask) {
      throw new Error('Task not found');
    }

    if (existingTask.userId !== userId) {
      throw new Error('Forbidden');
    }

    const { status, name, nickName, bill, project, clickupId, dynamicValues, workDate } = updateData;
    const now = new Date();

    const updateDoc = {
      $set: {
        updatedAt: now,
      }
    };

    if (name) updateDoc.$set.name = name;
    if (nickName !== undefined) updateDoc.$set.nickName = nickName;
    if (project) updateDoc.$set.project = project;
    if (clickupId !== undefined) updateDoc.$set.clickupId = clickupId;
    if (dynamicValues) updateDoc.$set.dynamicValues = dynamicValues;
    if (workDate) updateDoc.$set.workDate = new Date(toNoonIsoDate(workDate));

    if (bill) {
      updateDoc.$set.bill = {
        allocatedHours: parseFloat(bill.allocatedHours ?? existingTask.bill?.allocatedHours ?? 0),
        billedHours: parseFloat(bill.billedHours ?? existingTask.bill?.billedHours ?? 0),
        actualHours: parseFloat(bill.actualHours ?? existingTask.bill?.actualHours ?? 0),
      };
    }

    if (!existingTask.timeEntries || existingTask.timeEntries.length === 0) {
      if (bill || workDate) {
        updateDoc.$set.timeEntries = [{
          date: workDate ? new Date(toNoonIsoDate(workDate)) : (existingTask.workDate || new Date()),
          allocatedHours: parseFloat(bill?.allocatedHours ?? existingTask.bill?.allocatedHours ?? 0),
          billedHours: parseFloat(bill?.billedHours ?? existingTask.bill?.billedHours ?? 0),
          actualHours: parseFloat(bill?.actualHours ?? existingTask.bill?.actualHours ?? 0),
          note: 'Initial Log',
          loggedBy: userNameOrEmail
        }];
      }
    } else if (existingTask.timeEntries.length === 1) {
      const te = { ...existingTask.timeEntries[0] };
      let teUpdated = false;

      if (workDate) {
        const normalizedWorkDate = new Date(toNoonIsoDate(workDate));
        if (normalizedWorkDate.getTime() !== new Date(te.date).getTime()) {
          te.date = normalizedWorkDate;
          teUpdated = true;
        }
      }
      if (bill) {
        if (bill.allocatedHours !== undefined && parseFloat(bill.allocatedHours) !== te.allocatedHours) { te.allocatedHours = parseFloat(bill.allocatedHours); teUpdated = true; }
        if (bill.billedHours !== undefined && parseFloat(bill.billedHours) !== te.billedHours) { te.billedHours = parseFloat(bill.billedHours); teUpdated = true; }
        if (bill.actualHours !== undefined && parseFloat(bill.actualHours) !== te.actualHours) { te.actualHours = parseFloat(bill.actualHours); teUpdated = true; }
      }

      if (teUpdated) {
        updateDoc.$set.timeEntries = [te];
      }
    }

    if (status && status !== existingTask.status) {
      const orgScope = existingTask.organizationId || existingTask.organization || 'system_default';
      const validStatuses = await dbService.getStatuses(orgScope);
      if (!validStatuses.includes(status)) {
        throw new Error('Invalid status value');
      }
      updateDoc.$set.status = status;
      updateDoc.$push = {
        statusHistory: {
          status,
          timestamp: now.toISOString(),
          changedBy: userNameOrEmail
        }
      };
    }

    const updatedTask = await dbService.updateTask(taskId, updateDoc);
    return {
      success: true,
      task: this.ensureTaskTimeEntries(updatedTask)
    };
  },

  /**
   * Add a Time Entry to a task
   */
  async addTimeEntry(taskId, userId, userNameOrEmail, entryData) {
    const existingTask = await dbService.findTaskById(taskId);
    if (!existingTask) throw new Error('Task not found');
    if (existingTask.userId !== userId) throw new Error('Forbidden');

    const entryDate = entryData.date ? new Date(toNoonIsoDate(entryData.date)) : new Date();
    const allocated = parseFloat(entryData.allocatedHours || 0);
    const billed = parseFloat(entryData.billedHours || 0);
    const actual = parseFloat(entryData.actualHours || 0);

    const newEntry = {
      date: entryDate,
      allocatedHours: allocated,
      billedHours: billed,
      actualHours: actual,
      note: entryData.note || '',
      loggedBy: userNameOrEmail
    };

    const updatedEntries = [...(existingTask.timeEntries || []), newEntry];

    const totalAllocated = updatedEntries.reduce((sum, e) => sum + (e.allocatedHours || 0), 0);
    const totalBilled = updatedEntries.reduce((sum, e) => sum + (e.billedHours || 0), 0);
    const totalActual = updatedEntries.reduce((sum, e) => sum + (e.actualHours || 0), 0);

    const updateDoc = {
      $set: {
        timeEntries: updatedEntries,
        bill: {
          allocatedHours: totalAllocated,
          billedHours: totalBilled,
          actualHours: totalActual
        },
        updatedAt: new Date()
      }
    };

    if (entryData.status && entryData.status !== existingTask.status) {
      const orgScope = existingTask.organizationId || existingTask.organization || 'system_default';
      const validStatuses = await dbService.getStatuses(orgScope);
      if (validStatuses.includes(entryData.status)) {
        updateDoc.$set.status = entryData.status;
        updateDoc.$push = {
          statusHistory: {
            status: entryData.status,
            timestamp: new Date().toISOString(),
            changedBy: userNameOrEmail
          }
        };
      }
    }

    const updatedTask = await dbService.updateTask(taskId, updateDoc);
    return { success: true, task: this.ensureTaskTimeEntries(updatedTask) };
  },

  /**
   * Update a Time Entry in a task
   */
  async updateTimeEntry(taskId, entryId, userId, userNameOrEmail, entryData) {
    const existingTask = await dbService.findTaskById(taskId);
    if (!existingTask) throw new Error('Task not found');
    if (existingTask.userId !== userId) throw new Error('Forbidden');

    let entries = existingTask.timeEntries || [];
    let updated = false;

    const normalizedDate = entryData.date ? new Date(toNoonIsoDate(entryData.date)) : null;

    if (entries.length === 0) {
      entries = [{
        date: normalizedDate || existingTask.workDate || new Date(),
        allocatedHours: entryData.allocatedHours !== undefined ? parseFloat(entryData.allocatedHours) : (existingTask.bill?.allocatedHours || 0),
        billedHours: entryData.billedHours !== undefined ? parseFloat(entryData.billedHours) : (existingTask.bill?.billedHours || 0),
        actualHours: entryData.actualHours !== undefined ? parseFloat(entryData.actualHours) : (existingTask.bill?.actualHours || 0),
        note: entryData.note || 'Updated Log',
        loggedBy: userNameOrEmail
      }];
      updated = true;
    } else {
      const targetId = entryId ? String(entryId) : null;
      entries = entries.map(e => {
        const eId = String(e._id || e.id || '');
        if ((targetId && eId === targetId) || (!targetId && entries.length === 1)) {
          updated = true;
          return {
            ...e,
            date: normalizedDate || e.date,
            allocatedHours: entryData.allocatedHours !== undefined ? parseFloat(entryData.allocatedHours) : e.allocatedHours,
            billedHours: entryData.billedHours !== undefined ? parseFloat(entryData.billedHours) : e.billedHours,
            actualHours: entryData.actualHours !== undefined ? parseFloat(entryData.actualHours) : e.actualHours,
            note: entryData.note !== undefined ? entryData.note : e.note,
            loggedBy: userNameOrEmail
          };
        }
        return e;
      });

      if (!updated && entries.length === 1) {
        entries = [{
          ...entries[0],
          date: normalizedDate || entries[0].date,
          allocatedHours: entryData.allocatedHours !== undefined ? parseFloat(entryData.allocatedHours) : entries[0].allocatedHours,
          billedHours: entryData.billedHours !== undefined ? parseFloat(entryData.billedHours) : entries[0].billedHours,
          actualHours: entryData.actualHours !== undefined ? parseFloat(entryData.actualHours) : entries[0].actualHours,
          note: entryData.note !== undefined ? entryData.note : entries[0].note,
          loggedBy: userNameOrEmail
        }];
        updated = true;
      }
    }

    const totalAllocated = entries.reduce((sum, e) => sum + (e.allocatedHours || 0), 0);
    const totalBilled = entries.reduce((sum, e) => sum + (e.billedHours || 0), 0);
    const totalActual = entries.reduce((sum, e) => sum + (e.actualHours || 0), 0);

    const updateDoc = {
      $set: {
        timeEntries: entries,
        bill: {
          allocatedHours: totalAllocated,
          billedHours: totalBilled,
          actualHours: totalActual
        },
        updatedAt: new Date()
      }
    };

    if (entryData.status && entryData.status !== existingTask.status) {
      const orgScope = existingTask.organizationId || existingTask.organization || 'system_default';
      const validStatuses = await dbService.getStatuses(orgScope);
      if (validStatuses.includes(entryData.status)) {
        updateDoc.$set.status = entryData.status;
        updateDoc.$push = {
          statusHistory: {
            status: entryData.status,
            timestamp: new Date().toISOString(),
            changedBy: userNameOrEmail
          }
        };
      }
    }

    const updatedTask = await dbService.updateTask(taskId, updateDoc);
    return { success: true, task: this.ensureTaskTimeEntries(updatedTask) };
  },

  /**
   * Delete a Time Entry from a task
   */
  async deleteTimeEntry(taskId, entryId, userId) {
    const existingTask = await dbService.findTaskById(taskId);
    if (!existingTask) throw new Error('Task not found');
    if (existingTask.userId !== userId) throw new Error('Forbidden');

    const updatedEntries = (existingTask.timeEntries || []).filter(e => String(e._id || e.id || '') !== String(entryId));

    const totalAllocated = updatedEntries.reduce((sum, e) => sum + (e.allocatedHours || 0), 0);
    const totalBilled = updatedEntries.reduce((sum, e) => sum + (e.billedHours || 0), 0);
    const totalActual = updatedEntries.reduce((sum, e) => sum + (e.actualHours || 0), 0);

    const updateDoc = {
      $set: {
        timeEntries: updatedEntries,
        bill: {
          allocatedHours: totalAllocated,
          billedHours: totalBilled,
          actualHours: totalActual
        },
        updatedAt: new Date()
      }
    };

    const updatedTask = await dbService.updateTask(taskId, updateDoc);
    return { success: true, task: this.ensureTaskTimeEntries(updatedTask) };
  },

  /**
   * Delete a task
   */
  async deleteTask(taskId, userId) {
    if (!taskId || typeof taskId !== 'string' || !taskId.trim()) {
      throw new Error('Valid Task ID is required for deletion');
    }
    const existingTask = await dbService.findTaskById(taskId);
    if (!existingTask) {
      throw new Error('Task not found');
    }

    if (userId && existingTask.userId && existingTask.userId !== userId) {
      throw new Error('Forbidden');
    }

    const deleted = await dbService.deleteTask(taskId);
    return {
      success: deleted
    };
  }
};
