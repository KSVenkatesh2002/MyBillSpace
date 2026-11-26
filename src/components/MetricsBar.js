'use client';

import { useSelector } from 'react-redux';
import MetricCard from './MetricCard';
import { CheckCircle, Clock, PieChart, ClipboardList } from 'lucide-react';

export default function MetricsBar(props) {
  const storeMetrics = useSelector((state) => state.tasks.metrics);
  const storeTasksLength = useSelector((state) => state.tasks.tasks.length);

  const metrics = props.metrics || storeMetrics || {
    totalAllocated: 0,
    totalBilled: 0,
    totalActual: 0,
    completedCount: 0,
    variance: 0
  };
  const tasksLength = props.tasksLength ?? storeTasksLength;

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-4 transition-opacity ${props.loading ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
      {/* Total Tasks */}
      <div className="bg-[#111115] p-3 rounded-xl border border-zinc-800/80 shadow-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
          <ClipboardList className="w-5 h-5 text-blue-500" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-zinc-400">Total Tasks</p>
          <p className="text-lg font-bold text-white leading-tight">{tasksLength}</p>
          <p className="text-[9px] text-zinc-500">This Week</p>
        </div>
      </div>

      {/* Completed */}
      <div className="bg-[#111115] p-3 rounded-xl border border-zinc-800/80 shadow-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
          <CheckCircle className="w-5 h-5 text-emerald-500" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-zinc-400">Completed</p>
          <p className="text-lg font-bold text-white leading-tight">{metrics.completedCount || 0}</p>
          <p className="text-[9px] text-zinc-500">
            {tasksLength > 0 ? Math.round(((metrics.completedCount || 0) / tasksLength) * 100) : 0}% of total
          </p>
        </div>
      </div>

      {/* Total Hours */}
      <div className="bg-[#111115] p-3 rounded-xl border border-zinc-800/80 shadow-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
          <Clock className="w-5 h-5 text-amber-500" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-zinc-400">Total Hours</p>
          <p className="text-lg font-bold text-white leading-tight">{(metrics.totalAllocated || 0).toFixed(2)}h</p>
          <p className="text-[9px] text-zinc-500">Allocated</p>
        </div>
      </div>

      {/* Billable Hours */}
      <div className="bg-[#111115] p-3 rounded-xl border border-zinc-800/80 shadow-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0">
          <PieChart className="w-5 h-5 text-purple-500" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-zinc-400">Billable Hours</p>
          <p className="text-lg font-bold text-white leading-tight">{(metrics.totalBilled || 0).toFixed(2)}h</p>
          <p className="text-[9px] text-zinc-500">
            {(metrics.totalAllocated || 0) > 0 ? Math.round(((metrics.totalBilled || 0) / metrics.totalAllocated) * 100) : 0}% of total
          </p>
        </div>
      </div>
    </div>
  );
}
