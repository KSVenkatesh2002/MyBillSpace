'use client';

import { useState } from 'react';
import { useAdmin } from '../layout';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  TrendingUp,
  Building2,
  Users,
  FolderKanban,
  Clock,
  RefreshCw,
  AlertCircle,
  Calendar,
  Layers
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
  '#eab308'  // yellow-500
];

export default function SuperAdminAnalyticsPage() {
  const { adminData } = useAdmin();
  const [timeframe, setTimeframe] = useState('30d');
  const [selectedOrg, setSelectedOrg] = useState('all');

  const {
    data: analyticsData,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ['superAdminAnalytics', timeframe, selectedOrg],
    queryFn: async () => {
      const res = await apiClient.getAnalytics({
        scope: 'system',
        timeframe,
        orgId: selectedOrg !== 'all' ? selectedOrg : undefined
      });
      if (!res.success) {
        throw new Error(res.error || 'Failed to fetch system analytics');
      }
      return res;
    },
    staleTime: 60 * 1000
  });

  const metrics = analyticsData?.metrics || {};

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
    <div className="space-y-6 animate-fadeIn">
      {/* Filters Bar */}
      <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-zinc-400">System Timeframe:</span>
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
        </div>

        <div className="flex items-center gap-2">
          {adminData?.organizations && (
            <select
              value={selectedOrg}
              onChange={(e) => setSelectedOrg(e.target.value)}
              className="bg-black border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">All Organizations</option>
              {adminData.organizations.map((o) => (
                <option key={o.id || o.slug} value={o.slug}>
                  {o.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-zinc-300 transition"
            title="Refresh System Analytics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-72 bg-zinc-950 border border-zinc-800/80 rounded-2xl animate-pulse"></div>
          <div className="h-72 bg-zinc-950 border border-zinc-800/80 rounded-2xl animate-pulse"></div>
        </div>
      )}

      {isError && (
        <div className="bg-rose-950/20 border border-rose-900/40 rounded-2xl p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h3 className="text-sm font-bold text-white">Failed to load system analytics</h3>
          <p className="text-xs text-rose-300/80">{error?.message}</p>
        </div>
      )}

      {!isLoading && !isError && (
        <>
          {/* Charts Row 1: Org Comparison & System Status Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Org Comparison (Bar Chart) */}
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-orange-400" />
                  <span>Tenant Activity Comparison</span>
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">Tasks volume and total tracked hours across organizations</p>
              </div>

              <div className="h-64 w-full">
                {(analyticsData?.organizationComparison || []).length === 0 ? (
                  <div className="h-full flex items-center justify-center text-zinc-500 text-xs">
                    No organization activity recorded.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analyticsData.organizationComparison}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
                      <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} />
                      <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend formatter={(val) => <span className="text-[11px] text-zinc-400">{val}</span>} />
                      <Bar dataKey="taskCount" name="Tasks Count" fill="#f97316" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="totalHours" name="Total Hours" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* System Status Distribution (Pie Chart) */}
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Platform-Wide Status Lifecycle</span>
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">Task distribution across all tenant workspaces</p>
              </div>

              <div className="h-64 w-full flex items-center justify-center">
                {(analyticsData?.statusDistribution || []).length === 0 ? (
                  <div className="text-zinc-500 text-xs">No status data available.</div>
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
                      <Legend formatter={(val) => <span className="text-[11px] text-zinc-400 capitalize">{val}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Charts Row 2: System Activity Volume & User Growth */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* System Activity Timeline */}
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-sky-400" />
                  <span>System-Wide Workload Trend</span>
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">Overall hours logged daily across all tenants</p>
              </div>

              <div className="h-64 w-full">
                {(analyticsData?.activityTrend || []).length === 0 ? (
                  <div className="h-full flex items-center justify-center text-zinc-500 text-xs">
                    No workload activity in selected timeframe.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={analyticsData.activityTrend}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorSysHours" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
                      <XAxis dataKey="date" stroke="#71717a" fontSize={10} tickLine={false} />
                      <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="hours"
                        name="System Hours"
                        stroke="#38bdf8"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorSysHours)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* User Registration Growth */}
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-400" />
                  <span>User Registration Timeline</span>
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">New user accounts onboarded per month</p>
              </div>

              <div className="h-64 w-full">
                {(analyticsData?.userGrowth || []).length === 0 ? (
                  <div className="h-full flex items-center justify-center text-zinc-500 text-xs">
                    No user registration trend data.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analyticsData.userGrowth}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
                      <XAxis dataKey="month" stroke="#71717a" fontSize={10} tickLine={false} />
                      <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="count" name="New Users" fill="#a855f7" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Table: Detailed Tenant Breakdown */}
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5 shadow-xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white">Tenant Breakdown Matrix</h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">Summary metrics per tenant organization</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase font-bold text-[10px]">
                    <th className="py-2.5 px-3">Organization</th>
                    <th className="py-2.5 px-3">Slug</th>
                    <th className="py-2.5 px-3 text-center">Users</th>
                    <th className="py-2.5 px-3 text-center">Tasks</th>
                    <th className="py-2.5 px-3 text-right">Total Hours</th>
                    <th className="py-2.5 px-3 text-right">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {(analyticsData?.organizationComparison || []).map((o) => (
                    <tr key={o.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-white">{o.name}</td>
                      <td className="py-2.5 px-3 font-mono text-orange-400">/{o.slug}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-zinc-300">{o.userCount}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-zinc-300">{o.taskCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-white">{o.totalHours} hrs</td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-400 font-semibold">{o.completedCount}</td>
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
