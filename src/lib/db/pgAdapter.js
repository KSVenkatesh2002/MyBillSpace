import knex from 'knex';
import knexConfig from '../../../knexfile.js';

let dbInstance = null;

function getKnex() {
  if (!dbInstance) {
    if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
      throw new Error('[PostgreSQL Error] DATABASE_URL is not set in process. Please configure your Supabase connection URI in .env.local');
    }
    dbInstance = knex(knexConfig);
  }
  return dbInstance;
}

const isUUID = (str) => typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

export const pgAdapter = {
  async connect() {
    const db = getKnex();
    await db.raw('SELECT 1');
  },

  async findUserByEmail(email) {
    const db = getKnex();
    const user = await db('users as u')
      .leftJoin('roles as r', 'u.role_id', 'r.id')
      .leftJoin('organizations as o', 'u.organization_id', 'o.id')
      .select('u.*', 'r.code as role_code', 'r.name as role_name', 'o.slug as org_slug', 'o.name as org_name')
      .whereRaw('LOWER(u.email) = LOWER(?)', [email])
      .first();

    if (!user) return null;

    const userPref = await db('user_preferences').where({ user_id: user.id }).first();
    const userProjects = await db('user_projects').where({ user_id: user.id }).select('name');
    const org = user.organization_id ? await this.findOrganizationById(user.organization_id) : null;

    return {
      _id: user.id,
      id: user.id,
      name: user.name,
      email: user.email,
      password: user.password_hash,
      role: user.role_code || 'user',
      organization: org,
      orgId: user.org_slug || null,
      preferences: {
        ...(userPref?.preferences || {}),
        project: userPref?.default_project || 'General'
      },
      projects: userProjects.map(p => p.name)
    };
  },

  async findUsers() {
    const db = getKnex();
    const users = await db('users as u')
      .leftJoin('roles as r', 'u.role_id', 'r.id')
      .leftJoin('organizations as o', 'u.organization_id', 'o.id')
      .select('u.*', 'r.code as role_code', 'o.slug as org_slug');

    return users.map(u => ({
      _id: u.id,
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role_code,
      organization: u.org_slug || u.organization_id,
      createdAt: u.created_at
    }));
  },

  async createUser(userDoc) {
    const db = getKnex();

    let roleId = null;
    if (userDoc.role) {
      const r = await db('roles').where({ code: userDoc.role }).first();
      roleId = r?.id;
    }

    const targetOrgSlug = typeof userDoc.organization === 'object'
      ? (userDoc.organization?.id || userDoc.organization?._id || userDoc.organization?.slug)
      : userDoc.organization;
    if (!targetOrgSlug) {
      throw new Error('Organization must be provided when creating a user.');
    }
    const org = await db('organizations')
      .where(isUUID(targetOrgSlug) ? { id: targetOrgSlug } : { slug: targetOrgSlug })
      .first();
    const orgId = org?.id;

    const [user] = await db('users').insert({
      name: userDoc.name,
      email: userDoc.email,
      password_hash: userDoc.password,
      role_id: roleId,
      organization_id: orgId
    }).returning('*');

    if (userDoc.preferences) {
      await db('user_preferences').insert({
        user_id: user.id,
        default_project: userDoc.preferences.project || 'General',
        preferences: JSON.stringify(userDoc.preferences)
      });
    }

    return this.findUserByEmail(user.email);
  },

  async updateUser(id, updateDoc) {
    const db = getKnex();
    const data = updateDoc.$set || updateDoc;
    const updateData = {};
    if (data.name) updateData.name = data.name;
    if (data.email) updateData.email = data.email;
    if (data.password) updateData.password_hash = data.password;
    if (data.role) {
      const r = await db('roles').where({ code: data.role }).first();
      if (r) updateData.role_id = r.id;
    }

    if (Object.keys(updateData).length > 0) {
      await db('users').where({ id }).update(updateData);
    }

    if (data.preferences) {
      await db('user_preferences')
        .insert({
          user_id: id,
          default_project: data.preferences.project || 'General',
          preferences: JSON.stringify(data.preferences)
        })
        .onConflict('user_id')
        .merge({
          default_project: data.preferences.project || 'General',
          preferences: JSON.stringify(data.preferences)
        });
    }

    const user = await db('users').where({ id }).first();
    return user ? this.findUserByEmail(user.email) : null;
  },

  async findTasks(query = {}, options = {}) {
    const db = getKnex();
    let q = db('tasks as t')
      .leftJoin('users as u', 't.user_id', 'u.id')
      .leftJoin('organizations as o', 't.organization_id', 'o.id')
      .select('t.*', 'u.email as author_email', 'u.name as author_name', 'o.slug as org_slug');

    if (query.id) {
      q = q.where('t.id', query.id);
    }

    if (query.userId) {
      q = q.where('t.user_id', query.userId);
    }

    if (query.organizationId || query.orgId) {
      const orgQuery = query.organizationId || query.orgId;
      q = q.where((builder) => {
        if (isUUID(orgQuery)) {
          builder.where('t.organization_id', orgQuery)
            .orWhere((sub) => {
              sub.whereNull('t.organization_id').where('u.organization_id', orgQuery);
            });
        } else {
          builder.where('o.slug', orgQuery);
        }
      });
    }

    if (query.project && query.project !== 'all') {
      const targetProject = String(query.project).trim();
      q = q.where((builder) => {
        builder.whereRaw('LOWER(TRIM(COALESCE(t.project, \'\'))) = LOWER(?)', [targetProject])
          .orWhereExists(function() {
            this.select('id')
              .from('task_custom_values as cv_proj')
              .whereRaw('cv_proj.task_id = t.id')
              .where('cv_proj.field_name', 'project')
              .whereRaw('LOWER(TRIM(COALESCE(cv_proj.field_value, \'\'))) = LOWER(?)', [targetProject]);
          });
      });
    }

    if (query.search && String(query.search).trim()) {
      const pattern = `%${String(query.search).trim()}%`;
      q = q.where((builder) => {
        builder.where('t.name', 'ilike', pattern)
          .orWhere('t.nick_name', 'ilike', pattern)
          .orWhere('t.clickup_id', 'ilike', pattern)
          .orWhere('t.project', 'ilike', pattern);
      });
    }

    if (query.createdAt) {
      if (query.createdAt.$gte) q = q.where('t.created_at', '>=', query.createdAt.$gte);
      if (query.createdAt.$lte) q = q.where('t.created_at', '<=', query.createdAt.$lte);
    }

    if (query.workDate) {
      if (query.workDate.$gte) q = q.where('t.work_date', '>=', query.workDate.$gte);
      if (query.workDate.$lte) q = q.where('t.work_date', '<=', query.workDate.$lte);
    }

    if (query.sinceDate) {
      const since = query.sinceDate;
      q = q.where((builder) => {
        builder.where('t.work_date', '>=', since)
          .orWhere('t.created_at', '>=', since)
          .orWhereExists(function() {
            this.select('id')
              .from('time_entries as te')
              .whereRaw('te.task_id = t.id')
              .where('te.date', '>=', since);
          });
      });
    }

    const dateRange = query.dateRange || (
      Array.isArray(query.$or) && query.$or.length === 2 && query.$or[0]?.workDate
        ? { start: query.$or[0].workDate.$gte, end: query.$or[0].workDate.$lte }
        : null
    );

    if (dateRange && dateRange.start && dateRange.end) {
      q = q.where((builder) => {
        builder.where((wb) => {
          wb.where('t.work_date', '>=', dateRange.start)
            .where('t.work_date', '<=', dateRange.end);
        }).orWhereExists(function() {
          this.select('id')
            .from('time_entries as te')
            .whereRaw('te.task_id = t.id')
            .where('te.date', '>=', dateRange.start)
            .where('te.date', '<=', dateRange.end);
        });
      });
    }

    const dynamicKeys = Object.keys(query).filter(k => k.startsWith('dynamicValues.'));
    let textFieldNames = new Set();
    if (dynamicKeys.length > 0) {
      const orgFilter = query.organizationId || query.orgId;
      let fieldMetaQuery = db('organization_fields').select('name', 'type');
      if (orgFilter && isUUID(orgFilter)) {
        fieldMetaQuery = fieldMetaQuery.where('organization_id', orgFilter);
      }
      const fieldMetaRows = await fieldMetaQuery;
      textFieldNames = new Set(fieldMetaRows.filter(r => r.type === 'text').map(r => r.name));
    }

    for (const key of dynamicKeys) {
      const fieldName = key.split('.')[1];
      const val = query[key];

      if (val === false || val === 'false') {
        q = q.whereNotExists(function() {
          this.select('id')
            .from('task_custom_values as cv')
            .whereRaw('cv.task_id = t.id')
            .where('cv.field_name', fieldName)
            .where('cv.field_value', 'ilike', '%true%');
        });
      } else if (val === true || val === 'true') {
        q = q.whereExists(function() {
          this.select('id')
            .from('task_custom_values as cv')
            .whereRaw('cv.task_id = t.id')
            .where('cv.field_name', fieldName)
            .where('cv.field_value', 'ilike', '%true%');
        });
      } else if (textFieldNames.has(fieldName)) {
        q = q.whereExists(function() {
          this.select('id')
            .from('task_custom_values as cv')
            .whereRaw('cv.task_id = t.id')
            .where('cv.field_name', fieldName)
            .where('cv.field_value', 'ilike', `%${String(val).trim()}%`);
        });
      } else {
        q = q.whereExists(function() {
          this.select('id')
            .from('task_custom_values as cv')
            .whereRaw('cv.task_id = t.id')
            .where('cv.field_name', fieldName)
            .whereRaw('LOWER(TRIM(COALESCE(cv.field_value, \'\'))) = LOWER(?)', [String(val).trim()]);
        });
      }
    }

    q = q.orderByRaw(
      'GREATEST(COALESCE(t.work_date, t.created_at), COALESCE((SELECT MAX(te.date) FROM time_entries te WHERE te.task_id = t.id), t.work_date, t.created_at)) DESC, t.created_at DESC'
    );

    const limitNum = options.limit ? parseInt(options.limit, 10) : 0;
    if (limitNum > 0) q = q.limit(limitNum + 1);
    if (options.skip) q = q.offset(options.skip);

    const rawRows = await q;
    const hasMore = limitNum > 0 ? rawRows.length > limitNum : false;
    const taskRows = limitNum > 0 ? rawRows.slice(0, limitNum) : rawRows;
    const taskIds = taskRows.map(t => t.id);

    let customVals = [];
    let docLinks = [];
    let timeEntries = [];
    let statusHist = [];

    if (taskIds.length > 0) {
      [customVals, docLinks, timeEntries, statusHist] = await Promise.all([
        db('task_custom_values').whereIn('task_id', taskIds),
        db('task_doc_links').whereIn('task_id', taskIds),
        db('time_entries').whereIn('task_id', taskIds).orderBy('date', 'desc'),
        db('status_history').whereIn('task_id', taskIds).orderBy('timestamp', 'asc')
      ]);
    }

    const tasks = taskRows.map(t => {
      const cVals = customVals.filter(cv => cv.task_id === t.id);
      const dLinks = docLinks.filter(dl => dl.task_id === t.id);
      const tEntries = timeEntries.filter(te => te.task_id === t.id);
      const sHist = statusHist.filter(sh => sh.task_id === t.id);

      const dynamicValues = {};
      cVals.forEach(cv => {
        dynamicValues[cv.field_name] = cv.field_value;
      });

      const resolvedProject = (t.project && t.project !== 'General')
        ? t.project
        : (dynamicValues.project || t.project || 'General');

      return {
        _id: t.id,
        id: t.id,
        name: t.name,
        nickName: t.nick_name || '',
        clickupId: t.clickup_id || '',
        status: t.status,
        workDate: t.work_date,
        project: resolvedProject,
        userId: t.user_id,
        email: t.author_email || '',
        user: t.author_name || '',
        organization: t.org_slug || t.organization_id,
        organizationId: t.organization_id,
        dynamicValues,
        docLinks: dLinks.map(dl => ({ _id: dl.id, label: dl.label, url: dl.url })),
        timeEntries: tEntries.map(te => ({
          _id: te.id,
          date: te.date,
          allocatedHours: Number(te.allocated_hours || 0),
          billedHours: Number(te.billed_hours || 0),
          actualHours: Number(te.actual_hours || 0),
          note: te.note || '',
          loggedBy: te.logged_by || ''
        })),
        statusHistory: sHist.map(sh => ({
          status: sh.status,
          timestamp: sh.timestamp,
          changedBy: sh.changed_by
        })),
        bill: {
          allocatedHours: Number(t.allocated_hours || 0),
          billedHours: Number(t.billed_hours || 0),
          actualHours: Number(t.actual_hours || 0)
        },
        createdAt: t.created_at,
        updatedAt: t.updated_at
      };
    });

    const totalAllocated = tasks.reduce((sum, t) => sum + (t.bill.allocatedHours || 0), 0);
    const totalBilled = tasks.reduce((sum, t) => sum + (t.bill.billedHours || 0), 0);
    const totalActual = tasks.reduce((sum, t) => sum + (t.bill.actualHours || 0), 0);
    const completedCount = tasks.filter(t => ['complete', 'completed', 'done'].includes((t.status || '').toLowerCase())).length;

    return {
      tasks,
      hasMore,
      metrics: {
        totalAllocated,
        totalBilled,
        totalActual,
        completedCount,
        variance: totalBilled - totalActual
      }
    };
  },

  async findTaskById(id) {
    const res = await this.findTasks({ id });
    return res.tasks?.[0] || null;
  },

  async createTask(taskDoc) {
    const db = getKnex();

    const targetOrgSlug = taskDoc.organization;
    if (!targetOrgSlug) {
      throw new Error('Task must be associated with an organization.');
    }
    const org = await db('organizations').where(isUUID(targetOrgSlug) ? { id: targetOrgSlug } : { slug: targetOrgSlug }).first();
    const orgId = org?.id;

    const [newTask] = await db('tasks').insert({
      name: taskDoc.name,
      nick_name: taskDoc.nickName || '',
      clickup_id: taskDoc.clickupId || '',
      status: taskDoc.status || 'inprocess',
      work_date: taskDoc.workDate || new Date(),
      project: taskDoc.project || 'General',
      user_id: taskDoc.userId,
      organization_id: orgId,
      allocated_hours: taskDoc.bill?.allocatedHours || 0,
      billed_hours: taskDoc.bill?.billedHours || 0,
      actual_hours: taskDoc.bill?.actualHours || 0
    }).returning('*');

    if (taskDoc.dynamicValues && Object.keys(taskDoc.dynamicValues).length > 0) {
      const cvInserts = Object.entries(taskDoc.dynamicValues).map(([k, v]) => ({
        task_id: newTask.id,
        field_name: k,
        field_value: String(v || '')
      }));
      await db('task_custom_values').insert(cvInserts);
    }

    if (taskDoc.docLinks && taskDoc.docLinks.length > 0) {
      const dlInserts = taskDoc.docLinks.map(dl => ({
        task_id: newTask.id,
        label: dl.label || 'Link',
        url: dl.url || '#'
      }));
      await db('task_doc_links').insert(dlInserts);
    }

    if (taskDoc.timeEntries && taskDoc.timeEntries.length > 0) {
      const teInserts = taskDoc.timeEntries.map(te => ({
        task_id: newTask.id,
        date: te.date || new Date(),
        allocated_hours: te.allocatedHours || 0,
        billed_hours: te.billedHours || 0,
        actual_hours: te.actualHours || 0,
        note: te.note || '',
        logged_by: te.loggedBy || ''
      }));
      await db('time_entries').insert(teInserts);
    }

    await db('status_history').insert({
      task_id: newTask.id,
      status: newTask.status,
      changed_by: taskDoc.user || taskDoc.email || 'User'
    });

    return this.findTaskById(newTask.id);
  },

  async updateTask(id, updateDoc) {
    const db = getKnex();

    if (updateDoc.$set) {
      const s = updateDoc.$set;
      const tUpdate = {};
      if (s.name) tUpdate.name = s.name;
      if (s.nickName !== undefined) tUpdate.nick_name = s.nickName;
      if (s.clickupId !== undefined) tUpdate.clickup_id = s.clickupId;
      if (s.status) tUpdate.status = s.status;
      if (s.workDate) tUpdate.work_date = s.workDate;
      if (s.project) tUpdate.project = s.project;
      if (s.bill) {
        tUpdate.allocated_hours = s.bill.allocatedHours || 0;
        tUpdate.billed_hours = s.bill.billedHours || 0;
        tUpdate.actual_hours = s.bill.actualHours || 0;
      }
      if (s.updatedAt) tUpdate.updated_at = s.updatedAt;

      if (Object.keys(tUpdate).length > 0) {
        await db('tasks').where({ id }).update(tUpdate);
      }

      if (s.dynamicValues) {
        for (const [k, v] of Object.entries(s.dynamicValues)) {
          await db('task_custom_values')
            .insert({ task_id: id, field_name: k, field_value: String(v || '') })
            .onConflict(['task_id', 'field_name'])
            .merge({ field_value: String(v || '') });
        }
      }

      if (s.docLinks) {
        await db('task_doc_links').where({ task_id: id }).del();
        if (s.docLinks.length > 0) {
          await db('task_doc_links').insert(s.docLinks.map(dl => ({ task_id: id, label: dl.label || 'Link', url: dl.url || '#' })));
        }
      }

      if (s.timeEntries) {
        await db('time_entries').where({ task_id: id }).del();
        const teInserts = s.timeEntries.map(te => ({
          task_id: id,
          date: te.date || new Date(),
          allocated_hours: te.allocatedHours || 0,
          billed_hours: te.billedHours || 0,
          actual_hours: te.actualHours || 0,
          note: te.note || '',
          logged_by: te.loggedBy || ''
        }));
        if (teInserts.length > 0) {
          await db('time_entries').insert(teInserts);
        }
      }
    }

    if (updateDoc.$push?.statusHistory) {
      const sh = updateDoc.$push.statusHistory;
      await db('status_history').insert({
        task_id: id,
        status: sh.status,
        changed_by: sh.changedBy || 'User'
      });
    }

    return this.findTaskById(id);
  },

  async deleteTask(id) {
    if (!id || typeof id !== 'string' || !id.trim()) {
      throw new Error('Valid Task ID is required for deletion');
    }
    const db = getKnex();
    await db('task_custom_values').where({ task_id: id }).del();
    await db('task_doc_links').where({ task_id: id }).del();
    await db('time_entries').where({ task_id: id }).del();
    await db('status_history').where({ task_id: id }).del();
    await db('tasks').where({ id }).del();
    return true;
  },

  async getStatuses(orgSlug = 'system_default') {
    const db = getKnex();
    const org = await db('organizations').where(isUUID(orgSlug) ? { id: orgSlug } : { slug: orgSlug }).first();
    const orgId = org?.id;

    if (!orgId) {
      throw new Error(`Organization '${orgSlug}' not found.`);
    }

    const rows = await db('organization_statuses')
      .where({ organization_id: orgId })
      .orderBy('display_order', 'asc');

    if (rows.length === 0) {
      if (orgSlug !== 'system_default') {
        return this.getStatuses('system_default');
      }
      throw new Error(`No statuses configured for '${orgSlug}'. Please seed the database or configure statuses.`);
    }
    return rows.map(r => r.name);
  },

  async saveStatuses(list, orgSlug = 'system_default') {
    const db = getKnex();
    let org = await db('organizations').where(isUUID(orgSlug) ? { id: orgSlug } : { slug: orgSlug }).first();

    if (!org && orgSlug === 'system_default') {
      [org] = await db('organizations').insert({ slug: 'system_default', name: 'System Default' }).returning('*');
    }

    const orgId = org?.id;
    if (!orgId) return list;

    await db('organization_statuses').where({ organization_id: orgId }).del();
    for (let i = 0; i < list.length; i++) {
      const name = list[i];
      await db('organization_statuses').insert({
        organization_id: orgId,
        name,
        display_order: i + 1
      });
    }
    return list;
  },

  async getUserProjects(userId) {
    const db = getKnex();
    const rows = await db('user_projects').where({ user_id: userId }).select('name');
    return rows.map(r => r.name);
  },

  async addUserProject(userId, projectName) {
    const db = getKnex();
    const user = await db('users').where({ id: userId }).first();
    const orgId = user?.organization_id;

    if (orgId) {
      await db('user_projects')
        .insert({ user_id: userId, organization_id: orgId, name: projectName })
        .onConflict(['organization_id', 'name'])
        .ignore();
    }

    return this.getUserProjects(userId);
  },

  async findOrganizationById(idOrSlug) {
    const db = getKnex();
    const org = await db('organizations').where(isUUID(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug }).first();
    if (!org) return null;

    const fields = await db('organization_fields')
      .where({ organization_id: org.id })
      .orderBy('created_at', 'asc');
    const fieldIds = fields.map(f => f.id);
    const options = fieldIds.length > 0
      ? await db('organization_field_options').whereIn('field_id', fieldIds).orderBy('display_order', 'asc')
      : [];

    return {
      _id: org.id,
      id: org.id,
      slug: org.slug,
      name: org.name,
      enabledFields: typeof org.enabled_fields === 'string' ? JSON.parse(org.enabled_fields) : (org.enabled_fields || {}),
      dynamicFields: fields.map(f => {
        const fOptions = options.filter(o => o.field_id === f.id).map(o => o.option_value);
        return {
          name: f.name,
          label: f.label,
          type: f.type,
          options: fOptions,
          defaultValue: f.default_value,
          isRequired: f.is_required,
          displayLocation: f.display_location
        };
      })
    };
  },

  async findOrganizationBySlug(slug) {
    return this.findOrganizationById(slug);
  },

  async createOrganization(orgDoc) {
    const db = getKnex();
    const [org] = await db('organizations').insert({
      slug: orgDoc.slug || orgDoc.id,
      name: orgDoc.name,
      enabled_fields: JSON.stringify(orgDoc.enabledFields || {})
    }).onConflict('slug').ignore().returning('*');

    const createdOrgId = org?.id || orgDoc.slug;

    if (createdOrgId && createdOrgId !== 'system_default') {
      try {
        const defaultStatuses = await this.getStatuses('system_default');
        await this.saveStatuses(defaultStatuses, createdOrgId);
      } catch {
        // Keep organization creation resilient if system_default statuses are not yet seeded
      }
    }

    return this.findOrganizationById(createdOrgId);
  },

  async updateOrganizationConfig(idOrSlug, dynamicFields, enabledFields) {
    const db = getKnex();
    const org = await db('organizations').where(isUUID(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug }).first();
    if (!org) return null;

    if (enabledFields !== undefined) {
      await db('organizations')
        .where({ id: org.id })
        .update({
          enabled_fields: typeof enabledFields === 'object' ? JSON.stringify(enabledFields) : enabledFields,
          updated_at: new Date()
        });
    }

    if (dynamicFields && Array.isArray(dynamicFields)) {
      const keepNames = dynamicFields.map(f => f.name).filter(Boolean);
      if (keepNames.length === 0) {
        await db('organization_fields').where({ organization_id: org.id }).del();
      } else {
        await db('organization_fields')
          .where({ organization_id: org.id })
          .whereNotIn('name', keepNames)
          .del();
      }

      for (const f of dynamicFields) {
        const [field] = await db('organization_fields')
          .insert({
            organization_id: org.id,
            name: f.name,
            label: f.label || f.name,
            type: f.type || 'text',
            default_value: f.defaultValue === undefined || f.defaultValue === null ? '' : String(f.defaultValue),
            is_required: !!f.isRequired,
            display_location: f.displayLocation || 'table'
          })
          .onConflict(['organization_id', 'name'])
          .merge({
            label: f.label || f.name,
            type: f.type || 'text',
            default_value: f.defaultValue === undefined || f.defaultValue === null ? '' : String(f.defaultValue),
            is_required: !!f.isRequired,
            display_location: f.displayLocation || 'table'
          })
          .returning('*');

        if (f.options && Array.isArray(f.options) && field) {
          await db('organization_field_options').where({ field_id: field.id }).del();
          const optionInserts = f.options.map((opt, idx) => ({
            field_id: field.id,
            option_label: String(opt),
            option_value: String(opt),
            display_order: idx + 1
          }));
          if (optionInserts.length > 0) {
            await db('organization_field_options').insert(optionInserts);
          }
        }
      }
    }
    return this.findOrganizationById(org.id);
  },

  async getOrganizations() {
    const db = getKnex();
    const orgs = await db('organizations').select('*');
    return orgs.map(o => ({ _id: o.id, id: o.id, slug: o.slug, name: o.name }));
  },

  async findBills() {
    return [];
  },

  async createBill(billDoc) {
    return { _id: 'stub', ...billDoc };
  }
};
