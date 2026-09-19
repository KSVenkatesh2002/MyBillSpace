import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { dbService } from '@/lib/db/dbService';
import knexConfig from '../../../../knexfile.js';
import knexLib from 'knex';

let db = null;
function getDb() {
  if (!db) {
    db = knexLib(knexConfig);
  }
  return db;
}

export async function GET(request) {
  try {
    const auth = await getAuthUser();
    if (!auth || !auth.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Authentication required.' }, { status: 401 });
    }

    const knex = getDb();
    const dbUser = await dbService.findUserByEmail(auth.email);
    if (!dbUser || dbUser.isDeleted) {
      return NextResponse.json({ success: false, error: 'Unauthorized: User not found.' }, { status: 401 });
    }

    const userRole = auth.role || dbUser.role || 'user';
    const userId = dbUser.id || dbUser._id;
    const userOrgSlug = dbUser.orgId || dbUser.organization?.slug;
    const userOrgId = dbUser.organization?.id || dbUser.organization?._id;

    const { searchParams } = new URL(request.url);
    const requestedScope = searchParams.get('scope') || (userRole === 'admin' ? 'org' : (userRole === 'superAdmin' ? 'system' : 'user'));
    const timeframe = searchParams.get('timeframe') || '30d'; // 7d, 30d, 90d, all, custom
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');
    const projectParam = searchParams.get('project');
    const memberIdParam = searchParams.get('memberId');
    const targetOrgParam = searchParams.get('orgId');

    // Security & Authorization Checks
    if (requestedScope === 'system') {
      if (userRole !== 'superAdmin') {
        return NextResponse.json({ success: false, error: 'Forbidden: Super Admin access required.' }, { status: 403 });
      }
    } else if (requestedScope === 'org') {
      if (userRole !== 'admin' && userRole !== 'superAdmin') {
        return NextResponse.json({ success: false, error: 'Forbidden: Organization Admin access required.' }, { status: 403 });
      }
    }

    // Resolve date boundary
    const now = new Date();
    let minDate = null;
    let maxDate = null;

    if (startDateParam && endDateParam) {
      minDate = new Date(startDateParam);
      maxDate = new Date(endDateParam);
      maxDate.setHours(23, 59, 59, 999);
    } else if (timeframe === '7d') {
      minDate = new Date();
      minDate.setDate(now.getDate() - 7);
      minDate.setHours(0, 0, 0, 0);
    } else if (timeframe === '30d') {
      minDate = new Date();
      minDate.setDate(now.getDate() - 30);
      minDate.setHours(0, 0, 0, 0);
    } else if (timeframe === '90d') {
      minDate = new Date();
      minDate.setDate(now.getDate() - 90);
      minDate.setHours(0, 0, 0, 0);
    }

    // ==========================================
    // 1. SUPER ADMIN SYSTEM ANALYTICS
    // ==========================================
    if (requestedScope === 'system' && userRole === 'superAdmin') {
      const orgs = await knex('organizations').select('id', 'name', 'slug', 'created_at');
      const allUsers = await knex('users as u')
        .leftJoin('roles as r', 'u.role_id', 'r.id')
        .select('u.id', 'u.name', 'u.email', 'u.organization_id', 'u.created_at', 'r.code as role');
      
      let tasksQuery = knex('tasks as t')
        .leftJoin('organizations as o', 't.organization_id', 'o.id')
        .leftJoin('users as u', 't.user_id', 'u.id')
        .select(
          't.id', 't.name', 't.status', 't.project', 't.allocated_hours',
          't.billed_hours', 't.actual_hours', 't.work_date', 't.created_at',
          't.organization_id', 'o.name as org_name', 'o.slug as org_slug',
          'u.name as user_name', 'u.email as user_email'
        );

      if (targetOrgParam && targetOrgParam !== 'all') {
        tasksQuery = tasksQuery.where(function() {
          this.where('o.slug', targetOrgParam).orWhere('o.id', targetOrgParam);
        });
      }

      if (minDate) {
        tasksQuery = tasksQuery.where('t.created_at', '>=', minDate);
      }
      if (maxDate) {
        tasksQuery = tasksQuery.where('t.created_at', '<=', maxDate);
      }

      const tasks = await tasksQuery.orderBy('t.created_at', 'desc');

      // Org level aggregates
      const orgMap = {};
      orgs.forEach(o => {
        orgMap[o.id] = {
          id: o.id,
          name: o.name,
          slug: o.slug,
          createdAt: o.created_at,
          userCount: 0,
          taskCount: 0,
          totalHours: 0,
          completedCount: 0
        };
      });

      allUsers.forEach(u => {
        if (orgMap[u.organization_id]) {
          orgMap[u.organization_id].userCount++;
        }
      });

      let totalSystemHours = 0;
      let totalCompletedTasks = 0;

      tasks.forEach(t => {
        const actual = Number(t.actual_hours || 0);
        totalSystemHours += actual;
        if ((t.status || '').toLowerCase() === 'completed') {
          totalCompletedTasks++;
        }

        if (orgMap[t.organization_id]) {
          orgMap[t.organization_id].taskCount++;
          orgMap[t.organization_id].totalHours += actual;
          if ((t.status || '').toLowerCase() === 'completed') {
            orgMap[t.organization_id].completedCount++;
          }
        }
      });

      // User registration growth by month
      const userGrowthMap = {};
      allUsers.forEach(u => {
        if (u.created_at) {
          const mKey = new Date(u.created_at).toISOString().slice(0, 7); // YYYY-MM
          userGrowthMap[mKey] = (userGrowthMap[mKey] || 0) + 1;
        }
      });
      const userGrowth = Object.entries(userGrowthMap)
        .map(([month, count]) => ({ month, count }))
        .sort((a, b) => a.month.localeCompare(b.month));

      // System activity volume by date
      const activityMap = {};
      tasks.forEach(t => {
        const dStr = (t.work_date || t.created_at ? new Date(t.work_date || t.created_at) : new Date()).toISOString().split('T')[0];
        if (!activityMap[dStr]) {
          activityMap[dStr] = { date: dStr, tasks: 0, hours: 0 };
        }
        activityMap[dStr].tasks++;
        activityMap[dStr].hours += Number(t.actual_hours || 0);
      });
      const activityTrend = Object.values(activityMap).sort((a, b) => a.date.localeCompare(b.date));

      // Status distribution
      const statusCounts = {};
      tasks.forEach(t => {
        const st = t.status || 'inprocess';
        statusCounts[st] = (statusCounts[st] || 0) + 1;
      });
      const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count
      }));

      // Active Orgs (orgs with at least 1 task or user)
      const orgList = Object.values(orgMap);
      const activeOrgsCount = orgList.filter(o => o.taskCount > 0 || o.userCount > 0).length;

      return NextResponse.json({
        success: true,
        scope: 'system',
        metrics: {
          totalOrganizations: orgs.length,
          activeOrganizations: activeOrgsCount,
          totalUsers: allUsers.length,
          totalTasks: tasks.length,
          totalCompletedTasks,
          totalHours: Number(totalSystemHours.toFixed(2))
        },
        organizationComparison: orgList.sort((a, b) => b.taskCount - a.taskCount),
        activityTrend,
        userGrowth,
        statusDistribution,
        recentActivity: tasks.slice(0, 10).map(t => ({
          id: t.id,
          name: t.name,
          project: t.project || 'General',
          status: t.status,
          hours: Number(t.actual_hours || 0),
          orgName: t.org_name || 'Organization',
          userName: t.user_name || 'User',
          date: t.work_date || t.created_at
        }))
      });
    }

    // ==========================================
    // 2. ORGANIZATION ADMIN ANALYTICS
    // ==========================================
    if (requestedScope === 'org') {
      // Find org UUID
      let targetOrgId = userOrgId;
      if (!targetOrgId && userOrgSlug) {
        const foundOrg = await knex('organizations').where({ slug: userOrgSlug }).first();
        targetOrgId = foundOrg?.id;
      }

      if (!targetOrgId) {
        return NextResponse.json({ success: false, error: 'Organization identifier not found.' }, { status: 400 });
      }

      // Fetch org users
      const orgUsers = await knex('users')
        .where({ organization_id: targetOrgId })
        .select('id', 'name', 'email', 'created_at');

      // Fetch org tasks
      let query = knex('tasks as t')
        .leftJoin('users as u', 't.user_id', 'u.id')
        .where('t.organization_id', targetOrgId)
        .select(
          't.id', 't.name', 't.nick_name', 't.clickup_id', 't.status', 't.project',
          't.allocated_hours', 't.billed_hours', 't.actual_hours', 't.work_date', 't.created_at',
          'u.id as user_id', 'u.name as user_name', 'u.email as user_email'
        );

      if (projectParam && projectParam !== 'all') {
        query = query.where('t.project', projectParam);
      }

      if (memberIdParam && memberIdParam !== 'all') {
        query = query.where('t.user_id', memberIdParam);
      }

      if (minDate) {
        query = query.where('t.created_at', '>=', minDate);
      }
      if (maxDate) {
        query = query.where('t.created_at', '<=', maxDate);
      }

      const tasks = await query.orderBy('t.created_at', 'desc');

      // Metrics calculation
      let totalAllocated = 0;
      let totalActual = 0;
      let totalBilled = 0;
      let completedCount = 0;
      let pendingCount = 0;
      const activeUserIds = new Set();
      const statusMap = {};
      const projectMap = {};
      const memberMap = {};

      orgUsers.forEach(u => {
        memberMap[u.id] = {
          id: u.id,
          name: u.name,
          email: u.email,
          taskCount: 0,
          allocatedHours: 0,
          actualHours: 0,
          variance: 0
        };
      });

      tasks.forEach(t => {
        const allocated = Number(t.allocated_hours || 0);
        const actual = Number(t.actual_hours || 0);
        const billed = Number(t.billed_hours || 0);

        totalAllocated += allocated;
        totalActual += actual;
        totalBilled += billed;

        if (t.user_id) {
          activeUserIds.add(t.user_id);
          if (memberMap[t.user_id]) {
            memberMap[t.user_id].taskCount++;
            memberMap[t.user_id].allocatedHours += allocated;
            memberMap[t.user_id].actualHours += actual;
          }
        }

        const st = (t.status || 'inprocess').toLowerCase();
        if (st === 'completed') {
          completedCount++;
        } else {
          pendingCount++;
        }
        statusMap[t.status || 'inprocess'] = (statusMap[t.status || 'inprocess'] || 0) + 1;

        const proj = t.project || 'General';
        if (!projectMap[proj]) {
          projectMap[proj] = { project: proj, taskCount: 0, allocatedHours: 0, actualHours: 0 };
        }
        projectMap[proj].taskCount++;
        projectMap[proj].allocatedHours += allocated;
        projectMap[proj].actualHours += actual;
      });

      // Compute member variances
      Object.values(memberMap).forEach(m => {
        m.allocatedHours = Number(m.allocatedHours.toFixed(2));
        m.actualHours = Number(m.actualHours.toFixed(2));
        m.variance = Number((m.allocatedHours - m.actualHours).toFixed(2));
      });

      // Compute project efficiency
      const projectBreakdown = Object.values(projectMap).map(p => ({
        project: p.project,
        taskCount: p.taskCount,
        allocatedHours: Number(p.allocatedHours.toFixed(2)),
        actualHours: Number(p.actualHours.toFixed(2)),
        variance: Number((p.allocatedHours - p.actualHours).toFixed(2))
      })).sort((a, b) => b.actualHours - a.actualHours);

      // Activity timeline
      const activityMap = {};
      tasks.forEach(t => {
        const dStr = (t.work_date || t.created_at ? new Date(t.work_date || t.created_at) : new Date()).toISOString().split('T')[0];
        if (!activityMap[dStr]) {
          activityMap[dStr] = { date: dStr, tasks: 0, actualHours: 0, allocatedHours: 0 };
        }
        activityMap[dStr].tasks++;
        activityMap[dStr].actualHours += Number(t.actual_hours || 0);
        activityMap[dStr].allocatedHours += Number(t.allocated_hours || 0);
      });
      const activityTimeline = Object.values(activityMap).sort((a, b) => a.date.localeCompare(b.date));

      const statusDistribution = Object.entries(statusMap).map(([status, count]) => ({
        status,
        count
      }));

      const hoursVariance = totalAllocated - totalActual;

      return NextResponse.json({
        success: true,
        scope: 'org',
        metrics: {
          totalMembers: orgUsers.length,
          activeMembers: activeUserIds.size,
          totalTasks: tasks.length,
          completedTasks: completedCount,
          pendingTasks: pendingCount,
          totalAllocatedHours: Number(totalAllocated.toFixed(2)),
          totalActualHours: Number(totalActual.toFixed(2)),
          totalBilledHours: Number(totalBilled.toFixed(2)),
          hoursVariance: Number(hoursVariance.toFixed(2))
        },
        members: orgUsers.map(u => ({ id: u.id, name: u.name, email: u.email })),
        projects: projectBreakdown.map(p => p.project),
        activityTimeline,
        memberWorkload: Object.values(memberMap).sort((a, b) => b.actualHours - a.actualHours),
        projectBreakdown,
        statusDistribution,
        recentActivity: tasks.slice(0, 10).map(t => ({
          id: t.id,
          name: t.name,
          project: t.project || 'General',
          status: t.status,
          actualHours: Number(t.actual_hours || 0),
          allocatedHours: Number(t.allocated_hours || 0),
          userName: t.user_name || 'Team Member',
          date: t.work_date || t.created_at
        }))
      });
    }

    // ==========================================
    // 3. NORMAL USER ANALYTICS (Personal Data Only)
    // ==========================================
    let userTaskQuery = knex('tasks')
      .where({ user_id: userId })
      .select('id', 'name', 'nick_name', 'clickup_id', 'status', 'project', 'allocated_hours', 'billed_hours', 'actual_hours', 'work_date', 'created_at');

    if (projectParam && projectParam !== 'all') {
      userTaskQuery = userTaskQuery.where({ project: projectParam });
    }

    if (minDate) {
      userTaskQuery = userTaskQuery.where('created_at', '>=', minDate);
    }
    if (maxDate) {
      userTaskQuery = userTaskQuery.where('created_at', '<=', maxDate);
    }

    const userTasks = await userTaskQuery.orderBy('created_at', 'desc');

    let totalAllocated = 0;
    let totalActual = 0;
    let totalBilled = 0;
    let completedCount = 0;
    let inProgressCount = 0;
    let otherCount = 0;
    const statusMap = {};
    const projectMap = {};
    const activityMap = {};

    userTasks.forEach(t => {
      const allocated = Number(t.allocated_hours || 0);
      const actual = Number(t.actual_hours || 0);
      const billed = Number(t.billed_hours || 0);

      totalAllocated += allocated;
      totalActual += actual;
      totalBilled += billed;

      const st = (t.status || 'inprocess').toLowerCase();
      if (st === 'completed') {
        completedCount++;
      } else if (['inprocess', 'in progress', 'in development'].includes(st)) {
        inProgressCount++;
      } else {
        otherCount++;
      }
      statusMap[t.status || 'inprocess'] = (statusMap[t.status || 'inprocess'] || 0) + 1;

      const proj = t.project || 'General';
      if (!projectMap[proj]) {
        projectMap[proj] = { project: proj, taskCount: 0, allocatedHours: 0, actualHours: 0 };
      }
      projectMap[proj].taskCount++;
      projectMap[proj].allocatedHours += allocated;
      projectMap[proj].actualHours += actual;

      const dStr = (t.work_date || t.created_at ? new Date(t.work_date || t.created_at) : new Date()).toISOString().split('T')[0];
      if (!activityMap[dStr]) {
        activityMap[dStr] = { date: dStr, tasks: 0, actualHours: 0, allocatedHours: 0 };
      }
      activityMap[dStr].tasks++;
      activityMap[dStr].actualHours += actual;
      activityMap[dStr].allocatedHours += allocated;
    });

    const projectAllocationVsActual = Object.values(projectMap).map(p => ({
      project: p.project,
      taskCount: p.taskCount,
      allocatedHours: Number(p.allocatedHours.toFixed(2)),
      actualHours: Number(p.actualHours.toFixed(2)),
      variance: Number((p.allocatedHours - p.actualHours).toFixed(2))
    })).sort((a, b) => b.actualHours - a.actualHours);

    const activityOverTime = Object.values(activityMap).sort((a, b) => a.date.localeCompare(b.date));

    const statusDistribution = Object.entries(statusMap).map(([status, count]) => ({
      status,
      count
    }));

    const distinctProjects = Object.keys(projectMap);

    return NextResponse.json({
      success: true,
      scope: 'user',
      metrics: {
        totalTasks: userTasks.length,
        completedTasks: completedCount,
        inProgressTasks: inProgressCount,
        otherTasks: otherCount,
        totalAllocatedHours: Number(totalAllocated.toFixed(2)),
        totalActualHours: Number(totalActual.toFixed(2)),
        totalBilledHours: Number(totalBilled.toFixed(2)),
        hoursVariance: Number((totalAllocated - totalActual).toFixed(2)),
        activeProjectsCount: distinctProjects.length
      },
      projects: distinctProjects,
      activityOverTime,
      statusDistribution,
      projectAllocationVsActual,
      recentTasks: userTasks.slice(0, 10).map(t => ({
        id: t.id,
        name: t.name,
        project: t.project || 'General',
        status: t.status,
        clickupId: t.clickup_id,
        allocatedHours: Number(t.allocated_hours || 0),
        actualHours: Number(t.actual_hours || 0),
        variance: Number((Number(t.allocated_hours || 0) - Number(t.actual_hours || 0)).toFixed(2)),
        date: t.work_date || t.created_at
      }))
    });

  } catch (error) {
    console.error('Analytics API error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
