'use client';

import { useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import Link from 'next/link';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  FolderKanban,
  Users,
  Building2,
  Calendar,
  Filter,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  UserCheck,
  ShieldCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { apiClient } from '@/lib/apiClient';

const CHART_COLORS = [
  '#f97316', // orange-500
  '#10b981', // emerald-500
  '#38bdf8', // sky-400
  '#a855f7', // purple-500
  '#f43f5e', // rose-500
  '#eab308', // yellow-500
  '#6366f1'  // indigo-500
];

export default function AnalyticsPage() {
  const { orgId, userId } = useParams();
  const router = useRouter();
  const { currentUser } = useSelector((state) => state.auth);

  const userRole = currentUser?.role || 'user';
  const isOrgAdmin = userRole === 'admin';
  const isSuperAdmin = userRole === 'superAdmin';

  // Org admin can toggle between org-wide view (default) and personal view
  const [adminViewMode, setAdminViewMode] = useState('org'); // 'org' | 'personal'
  const activeScope = isOrgAdmin ? (adminViewMode === 'org' ? 'org' : 'user') : 'user';

  // Filters state
  const [timeframe, setTimeframe] = useState('30d'); // 7d, 30d, 90d, all, custom
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedMember, setSelectedMember] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Fetch Analytics Data
  const {
    data: analyticsData,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ['analytics', activeScope, timeframe, selectedProject, selectedMember, startDate, endDate],
    queryFn: async () => {
      const params = {
        scope: activeScope,
        timeframe,
        project: selectedProject !== 'all' ? selectedProject : undefined,
        memberId: selectedMember !== 'all' ? selectedMember : undefined,
        startDate: timeframe === 'custom' ? startDate : undefined,
        endDate: timeframe === 'custom' ? endDate : undefined
      };
      const res = await apiClient.getAnalytics(params);
      if (!res.success) {
        throw new Error(res.error || 'Failed to fetch analytics');
      }
      return res;
    },
    staleTime: 60 * 1000,
    retry: 1
  });

  const metrics = analyticsData?.metrics || {};
  const isOrgScope = activeScope === 'org';

  // Custom Recharts tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl shadow-xl text-xs space-y-1">
          <p className="font-semibold text-zinc-300">{label}</p>
          {payload.map((entry, idx) => (
            <p key={`item-${idx}`} className="font-mono flex items-center gap-2" style={{ color: entry.color || entry.fill }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }}></span>
              <span>{entry.name}:</span>
              <span className="font-bold text-white">{entry.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                <span>{isOrgScope ? 'Organization Analytics' : 'Personal Analytics'}</span>
                {isOrgAdmin && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20">
                    Org Admin
                  </span>
                )}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isOrgScope
                  ? `High-level performance, workload distribution, and task metrics across ${orgId}.`
                  : 'Actionable productivity insights, logged hours variance, and recent activity.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Org Admin Scope Switcher */}
          {isOrgAdmin && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-1 flex items-center gap-1 text-xs">
              <button
                onClick={() => setAdminViewMode('org')}
                className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
                  adminViewMode === 'org'
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Organization</span>
              </button>
              <button
                onClick={() => setAdminViewMode('personal')}
                className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
                  adminViewMode === 'personal'
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>My Work</span>
              </button>
            </div>
          )}

          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 text-xs px-3 py-2 rounded-xl transition flex items-center gap-1.5"
            title="Refresh analytics data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Interactive Filters Bar */}
      <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
          <span className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1.5 mr-1">
            <Filter className="w-3.5 h-3.5 text-orange-400" /> Timeframe:
          </span>

          {['7d', '30d', '90d', 'all'].map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-lg font-semibold uppercase tracking-wider transition text-[11px] ${
                timeframe === tf
                  ? 'bg-orange-600/20 text-orange-400 border border-orange-500/40 font-bold'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {tf === '7d' ? '7 Days' : tf === '30d' ? '30 Days' : tf === '90d' ? '90 Days' : 'All Time'}
            </button>
          ))}

          <button
            onClick={() => setTimeframe('custom')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition text-[11px] ${
              timeframe === 'custom'
                ? 'bg-orange-600/20 text-orange-400 border border-orange-500/40 font-bold'
                : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            Custom Range
          </button>
        </div>

        {/* Secondary filters (Project / Member) */}
        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
          {timeframe === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-black border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-orange-500"
              />
              <span className="text-zinc-500">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-black border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-orange-500"
              />
            </div>
          )}

          {/* Project Filter */}
          {analyticsData?.projects && analyticsData.projects.length > 0 && (
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="bg-black border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">All Projects</option>
              {analyticsData.projects.map((proj) => (
                <option key={proj} value={proj}>
                  {proj}
                </option>
              ))}
            </select>
          )}

          {/* Member Filter (Org Admin Only) */}
          {isOrgScope && analyticsData?.members && analyticsData.members.length > 0 && (
            <select
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
              className="bg-black border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">All Team Members</option>
              {analyticsData.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name || m.email}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl animate-pulse space-y-3">
                <div className="h-3 w-20 bg-zinc-900 rounded"></div>
                <div className="h-8 w-16 bg-zinc-800 rounded"></div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-72 bg-zinc-950 border border-zinc-800/80 rounded-2xl animate-pulse"></div>
            <div className="h-72 bg-zinc-950 border border-zinc-800/80 rounded-2xl animate-pulse"></div>
          </div>
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="bg-rose-950/20 border border-rose-900/40 rounded-2xl p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h3 className="text-sm font-bold text-white">Failed to load visual analytics</h3>
          <p className="text-xs text-rose-300/80 max-w-md mx-auto">{error?.message || 'An error occurred while communicating with the database.'}</p>
          <button
            onClick={() => refetch()}
            className="mt-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition shadow-lg shadow-rose-600/20"
          >
            Retry Query
          </button>
        </div>
      )}

      {/* Main Analytics Content */}
      {!isLoading && !isError && (
        <>
          {/* ========================================================= */}
          {/* KPI CARDS GRID */}
          {/* ========================================================= */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {isOrgScope ? (
              <>
                {/* Org Admin KPI 1: Team Members */}
                <div className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Team Capacity</span>
                    <Users className="w-4 h-4 text-orange-400" />
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl sm:text-3xl font-black text-white">
                      {metrics.activeMembers || 0}
                      <span className="text-xs font-normal text-zinc-500 ml-1.5">/ {metrics.totalMembers || 0} active</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-emerald-400" />
                      <span>{metrics.activeMembers > 0 ? 'Contributing members' : 'No active logs'}</span>
                    </p>
                  </div>
                </div>

                {/* Org Admin KPI 2: Total Tasks */}
                <div className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Organization Tasks</span>
                    <FolderKanban className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl sm:text-3xl font-black text-white">
                      {metrics.totalTasks || 0}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1">
                      <span className="text-emerald-400 font-bold">{metrics.completedTasks || 0} completed</span>
                      <span className="text-zinc-600">•</span>
                      <span className="text-amber-400 font-bold">{metrics.pendingTasks || 0} in progress</span>
                    </p>
                  </div>
                </div>

                {/* Org Admin KPI 3: Actual Hours Tracked */}
                <div className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Tracked Work</span>
                    <Clock className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl sm:text-3xl font-black text-white">
                      {metrics.totalActualHours || 0}
                      <span className="text-xs font-normal text-zinc-500 ml-1">hrs</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Allocated: {metrics.totalAllocatedHours || 0} hrs
                    </p>
                  </div>
                </div>

                {/* Org Admin KPI 4: Hours Variance */}
                <div className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Hours Variance</span>
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-3">
                    <div className={`text-2xl sm:text-3xl font-black ${
                      (metrics.hoursVariance || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {(metrics.hoursVariance || 0) > 0 ? `+${metrics.hoursVariance}` : metrics.hoursVariance || 0}
                      <span className="text-xs font-normal text-zinc-500 ml-1">hrs</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      {(metrics.hoursVariance || 0) >= 0 ? 'Within allocated budget' : 'Over allocated budget'}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Normal User KPI 1: Completed Tasks */}
                <div className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Completed Tasks</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl sm:text-3xl font-black text-white">
                      {metrics.completedTasks || 0}
                      <span className="text-xs font-normal text-zinc-500 ml-1.5">/ {metrics.totalTasks || 0} total</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      {metrics.totalTasks > 0
                        ? `${Math.round(((metrics.completedTasks || 0) / metrics.totalTasks) * 100)}% completion rate`
                        : 'No tasks in range'}
                    </p>
                  </div>
                </div>

                {/* Normal User KPI 2: In-Progress */}
                <div className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Active Pipeline</span>
                    <Clock className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl sm:text-3xl font-black text-white">
                      {metrics.inProgressTasks || 0}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      {metrics.otherTasks || 0} in review / backlog
                    </p>
                  </div>
                </div>

                {/* Normal User KPI 3: Actual Hours */}
                <div className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Logged Hours</span>
                    <TrendingUp className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl sm:text-3xl font-black text-white">
                      {metrics.totalActualHours || 0}
                      <span className="text-xs font-normal text-zinc-500 ml-1">hrs</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Allocated: {metrics.totalAllocatedHours || 0} hrs
                    </p>
                  </div>
                </div>

                {/* Normal User KPI 4: Variance */}
                <div className="bg-zinc-950 border border-zinc-800/80 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Personal Variance</span>
                    <Layers className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="mt-3">
                    <div className={`text-2xl sm:text-3xl font-black ${
                      (metrics.hoursVariance || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {(metrics.hoursVariance || 0) > 0 ? `+${metrics.hoursVariance}` : metrics.hoursVariance || 0}
                      <span className="text-xs font-normal text-zinc-500 ml-1">hrs</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Across {metrics.activeProjectsCount || 0} active projects
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ========================================================= */}
          {/* VISUAL CHARTS ROW 1 */}
          {/* ========================================================= */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Activity Volume Over Time (Line / Area) */}
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Activity Over Time</h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">Daily tracked hours and task progress volume</p>
                </div>
              </div>

              <div className="h-64 w-full">
                {(analyticsData?.activityTimeline || analyticsData?.activityOverTime || []).length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-xs">
                    <Calendar className="w-8 h-8 text-zinc-700 mb-2" />
                    <span>No activity recorded within the selected period.</span>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={isOrgScope ? analyticsData.activityTimeline : analyticsData.activityOverTime}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f97316" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#f97316" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
                      <XAxis dataKey="date" stroke="#71717a" fontSize={10} tickLine={false} />
                      <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="actualHours"
                        name="Actual Hours"
                        stroke="#f97316"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorHours)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Chart 2: Status Distribution (Donut Chart) */}
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Task Status Distribution</h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">Proportion of tasks by completion lifecycle</p>
                </div>
              </div>

              <div className="h-64 w-full flex items-center justify-center">
                {(analyticsData?.statusDistribution || []).length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-zinc-500 text-xs">
                    <FolderKanban className="w-8 h-8 text-zinc-700 mb-2" />
                    <span>No tasks found for status distribution.</span>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analyticsData.statusDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="count"
                        nameKey="status"
                      >
                        {analyticsData.statusDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend
                        formatter={(val) => <span className="text-[11px] text-zinc-400 capitalize">{val}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* VISUAL CHARTS ROW 2 */}
          {/* ========================================================= */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 3: Org Workload Distribution OR Personal Project Allocation */}
            {isOrgScope ? (
              <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white">Member Workload & Contribution</h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">Hours logged and task volume across team members</p>
                </div>

                <div className="h-64 w-full">
                  {(analyticsData?.memberWorkload || []).length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-xs">
                      <Users className="w-8 h-8 text-zinc-700 mb-2" />
                      <span>No member contribution data available.</span>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analyticsData.memberWorkload}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
                        <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                        <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend formatter={(val) => <span className="text-[11px] text-zinc-400">{val}</span>} />
                        <Bar dataKey="actualHours" name="Actual Hours" fill="#f97316" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="allocatedHours" name="Allocated Hours" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white">Project Allocation vs Actual</h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">Comparing estimated budget hours vs real time spent</p>
                </div>

                <div className="h-64 w-full">
                  {(analyticsData?.projectAllocationVsActual || []).length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-xs">
                      <FolderKanban className="w-8 h-8 text-zinc-700 mb-2" />
                      <span>No project hours logged in range.</span>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analyticsData.projectAllocationVsActual}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
                        <XAxis dataKey="project" stroke="#71717a" fontSize={10} tickLine={false} />
                        <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend formatter={(val) => <span className="text-[11px] text-zinc-400">{val}</span>} />
                        <Bar dataKey="actualHours" name="Actual Hours" fill="#f97316" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="allocatedHours" name="Allocated Hours" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            )}

            {/* Supporting Details / Breakdown Table */}
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {isOrgScope ? 'Project Efficiency & Variance' : 'Project Breakdown'}
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">Detailed hour metrics per project</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-400 uppercase font-bold text-[10px]">
                      <th className="py-2.5 px-3">Project</th>
                      <th className="py-2.5 px-3 text-center">Tasks</th>
                      <th className="py-2.5 px-3 text-right">Allocated</th>
                      <th className="py-2.5 px-3 text-right">Actual</th>
                      <th className="py-2.5 px-3 text-right">Variance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850">
                    {((isOrgScope ? analyticsData?.projectBreakdown : analyticsData?.projectAllocationVsActual) || []).map((p) => (
                      <tr key={p.project} className="hover:bg-zinc-900/40 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-zinc-200">{p.project}</td>
                        <td className="py-2.5 px-3 text-center font-mono text-zinc-400">{p.taskCount}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-zinc-400">{p.allocatedHours} hrs</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-orange-400">{p.actualHours} hrs</td>
                        <td className={`py-2.5 px-3 text-right font-mono font-bold ${
                          p.variance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          {p.variance > 0 ? `+${p.variance}` : p.variance} hrs
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* RECENT ACTIVITY STREAM TABLE */}
          {/* ========================================================= */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {isOrgScope ? 'Recent Organization Activity' : 'Recent Personal Tasks'}
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">Most recent tracked work entries</p>
              </div>
              <Link
                href={`/${orgId}/${userId}/reports`}
                className="text-xs text-orange-400 hover:text-orange-300 font-semibold flex items-center gap-1 transition"
              >
                <span>Export Detailed Reports</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase font-bold text-[10px]">
                    <th className="py-2.5 px-3">Task Name</th>
                    {isOrgScope && <th className="py-2.5 px-3">Member</th>}
                    <th className="py-2.5 px-3">Project</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actual Hours</th>
                    <th className="py-2.5 px-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {((isOrgScope ? analyticsData?.recentActivity : analyticsData?.recentTasks) || []).map((t) => (
                    <tr key={t.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white truncate max-w-xs">{t.name}</span>
                          {t.clickupId && (
                            <a
                              href={t.clickupId.startsWith('http') ? t.clickupId : `https://app.clickup.com/t/${t.clickupId}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-zinc-500 hover:text-orange-400 transition"
                              title="Open in ClickUp"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </td>
                      {isOrgScope && (
                        <td className="py-3 px-3 text-zinc-300 font-medium">
                          {t.userName || 'Team Member'}
                        </td>
                      )}
                      <td className="py-3 px-3">
                        <span className="text-[10px] font-semibold bg-zinc-900 text-zinc-300 border border-zinc-800 px-2 py-0.5 rounded">
                          {t.project}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded capitalize ${
                          (t.status || '').toLowerCase() === 'completed'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-white">
                        {t.actualHours || t.hours || 0} hrs
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-500 text-[11px]">
                        {t.date ? new Date(t.date).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
