import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  LayoutGrid,
  List as ListIcon,
  Calendar as CalendarIcon,
  CheckCircle,
  Clock,
  Folder,
  Edit2,
  Trash2,
  Copy,
  ExternalLink,
  ChevronsDownUp,
  ChevronsUpDown,
  MoreVertical,
} from 'lucide-react';
import { apiClient } from '@/lib/apiClient';
import {
  formatLocalDate,
  parseLocalDate,
  getWeekEndDate,
  calculateWeekBadge,
  parseClickupInfo,
} from '@/lib/utils/weekUtils';
import { getStatusColor } from '@/lib/utils/statusColors';
import TaskCards from './TaskCards';

const EMPTY_COLLAPSED = new Set();

const FALLBACK_STATUSES = [
  'inprocess',
  'dev',
  'ready for qa',
  'qa complete',
  'ready for code review',
  'code review complete',
  'complete',
  'need approval',
];

export default function TaskListView({
  tasks,
  openEditModal,
  openTimeModal,
  statusColors,
  viewMode,
  setViewMode,
  loading,
  handleQuickStatusChange,
  setActiveHistoryTask,
  deleteTask,
  dynamicFields = [],
  enabledFields = {},
  currentWeekStart,
  weekStartDay = 0,
  onPrevWeek,
  onNextWeek,
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const weekKey = `${currentWeekStart ? formatLocalDate(currentWeekStart) : 'all'}:${weekStartDay}`;
  const [collapseState, setCollapseState] = useState({ weekKey, dates: EMPTY_COLLAPSED });
  const collapsedDates = collapseState.weekKey === weekKey ? collapseState.dates : EMPTY_COLLAPSED;

  const params = useParams();
  const userId = params?.userId || 'admin';
  const orgId = params?.orgId;

  useEffect(() => {
    apiClient
      .getStatuses()
      .then((data) => {
        if (data.success && Array.isArray(data.statuses)) {
          setStatuses(data.statuses);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const activeStatuses = statuses.length > 0 ? statuses : FALLBACK_STATUSES;

  const visibleMetaFields = useMemo(() => {
    return (dynamicFields || []).filter(
      (f) =>
        f.name !== 'project' &&
        (f.displayLocation === 'table' ||
          f.displayLocation === 'both' ||
          f.displayLocation === 'both_and_filter' ||
          !f.displayLocation)
    );
  }, [dynamicFields]);

  const handleCopyTaskDetails = (task) => {
    const text = `id: ${task._originalId || task._id}\nname: ${task.name}\nproject: ${task.project}\ndate: ${new Date(task.workDate || task.createdAt).toLocaleDateString()}\nbill hours: ${task.bill?.billedHours || 0}`;
    navigator.clipboard.writeText(text);
    setCopiedId(task._id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Group tasks by local calendar date
  const groupedTasks = useMemo(() => {
    return tasks.reduce((acc, task) => {
      const rawDate = task.workDate || task.createdAt;
      const d = rawDate ? parseLocalDate(rawDate) : null;
      const key = d ? formatLocalDate(d) : 'No Date';
      if (!acc[key]) {
        acc[key] = {
          dateObj: d,
          tasks: [],
          allocated: 0,
          billable: 0,
          actual: 0,
        };
      }
      acc[key].tasks.push(task);
      acc[key].allocated += task.bill?.allocatedHours || 0;
      acc[key].billable += task.bill?.billedHours || 0;
      acc[key].actual += task.bill?.actualHours || 0;
      return acc;
    }, {});
  }, [tasks]);

  const weekTotals = useMemo(() => {
    return tasks.reduce((sum, task) => sum + (task.bill?.billedHours || 0), 0);
  }, [tasks]);

  const sortedDates = useMemo(() => {
    return Object.keys(groupedTasks).sort((a, b) => {
      if (a === 'No Date') return 1;
      if (b === 'No Date') return -1;
      return new Date(b) - new Date(a);
    });
  }, [groupedTasks]);

  const toggleDateCollapse = (dateStr) => {
    setCollapseState((prev) => {
      const base = prev.weekKey === weekKey ? prev.dates : EMPTY_COLLAPSED;
      const next = new Set(base);
      if (next.has(dateStr)) {
        next.delete(dateStr);
      } else {
        next.add(dateStr);
      }
      return { weekKey, dates: next };
    });
  };

  const allCollapsed = sortedDates.length > 0 && sortedDates.every((d) => collapsedDates.has(d));

  const handleToggleCollapseAll = () => {
    setCollapseState({
      weekKey,
      dates: allCollapsed ? EMPTY_COLLAPSED : new Set(sortedDates),
    });
  };

  const dateRangeText = useMemo(() => {
    if (!currentWeekStart) return 'Task Directory';
    const start = parseLocalDate(currentWeekStart);
    if (!start) return 'Task Directory';
    const end = getWeekEndDate(start);
    const formatStr = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `Week of ${formatStr(start)} - ${formatStr(end)}`;
  }, [currentWeekStart]);

  const weekBadge = useMemo(() => {
    return calculateWeekBadge(currentWeekStart, weekStartDay);
  }, [currentWeekStart, weekStartDay]);

  const getFieldBadgeClass = (fieldName, val) => {
    const normalized = String(val || '').toLowerCase();
    if (fieldName === 'source') {
      return normalized === 'fluent'
        ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
        : 'bg-orange-500/10 text-orange-300 border border-orange-500/20';
    }
    if (fieldName === 'typeOfWork' || fieldName === 'type') {
      if (normalized === 'qa') return 'bg-purple-500/10 text-purple-300 border border-purple-500/25';
      if (normalized === 'dev') return 'bg-blue-500/10 text-blue-300 border border-blue-500/25';
      return 'bg-zinc-900 text-zinc-300 border border-zinc-800';
    }
    return 'bg-zinc-900 text-zinc-300 border border-zinc-800';
  };

  return (
    <div className="bg-[#0a0a0a] rounded-xl border border-zinc-800/80 overflow-hidden shadow-xl">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#111115] border-b border-zinc-800 gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={onPrevWeek}
              title="Previous Week"
              aria-label="Previous Week"
              className="p-1 border border-zinc-700 rounded-md hover:bg-zinc-800 transition"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-zinc-400" />
            </button>
            <button
              onClick={onNextWeek}
              title="Next Week"
              aria-label="Next Week"
              className="p-1 border border-zinc-700 rounded-md hover:bg-zinc-800 transition"
            >
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
            </button>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-zinc-200 font-bold text-xs tracking-wide">
              <CalendarIcon className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden sm:inline">{dateRangeText}</span>
              <span
                className={`text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded border ml-1 ${
                  weekBadge === 'Current Week'
                    ? 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                    : weekBadge === 'Previous Week'
                      ? 'bg-zinc-800/80 text-zinc-300 border-zinc-700'
                      : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                }`}
              >
                {weekBadge}
              </span>
            </div>
            <span className="text-[10px] text-zinc-400 font-medium ml-5">
              Total Billed: {weekTotals.toFixed(2)}h
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {viewMode !== 'cards' && sortedDates.length > 0 && (
            <button
              type="button"
              onClick={handleToggleCollapseAll}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-zinc-700 bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
              title={allCollapsed ? 'Open all days' : 'Collapse all days'}
            >
              {allCollapsed ? (
                <>
                  <ChevronsUpDown className="w-3.5 h-3.5 text-orange-400" />
                  <span>Expand All</span>
                </>
              ) : (
                <>
                  <ChevronsDownUp className="w-3.5 h-3.5 text-orange-400" />
                  <span>Collapse All</span>
                </>
              )}
            </button>
          )}

          <div className="flex items-center border border-zinc-700 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'list' ? 'bg-orange-600 text-white' : 'bg-transparent text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" /> List
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition border-l border-zinc-700 ${
                viewMode === 'cards' ? 'bg-orange-600 text-white' : 'bg-transparent text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
          </div>
        </div>
      </div>

      {/* List Body */}
      {viewMode === 'cards' ? (
        <div className="p-3">
          <TaskCards
            loading={loading}
            tasks={tasks}
            handleQuickStatusChange={handleQuickStatusChange}
            setActiveHistoryTask={setActiveHistoryTask}
            openEditModal={openEditModal}
            deleteTask={deleteTask}
            dynamicFields={dynamicFields}
            statusColors={statusColors}
            weekStartDay={weekStartDay}
          />
        </div>
      ) : (
        <div className="divide-y divide-zinc-800">
          {sortedDates.map((dateStr) => {
            const group = groupedTasks[dateStr];
            const isCollapsed = collapsedDates.has(dateStr);
            const d = group.dateObj;
            const dayText = d ? d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase() : 'NO';
            const dateNum = d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase() : 'DATE';
            const variance = group.allocated - group.actual;

            return (
              <div key={dateStr} className="group/day">
                {/* Date Header Row */}
                <div
                  className="px-3.5 py-2 bg-[#111115] hover:bg-zinc-900/80 transition cursor-pointer flex items-center justify-between"
                  onClick={() => toggleDateCollapse(dateStr)}
                >
                  <div className="flex items-center gap-2.5">
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-orange-400" />
                    )}
                    <CalendarIcon className="w-4 h-4 text-orange-500" />
                    <div className="flex flex-col leading-tight">
                      <span className="text-orange-500 font-bold text-[10px]">{dayText}</span>
                      <span className="text-white font-bold text-[11px]">{dateNum}</span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-full">
                      {group.tasks.length} {group.tasks.length === 1 ? 'task' : 'tasks'}
                    </span>
                  </div>
                  <div className="hidden md:flex items-center gap-3 text-[10px] font-mono font-medium text-zinc-400">
                    <span>Alloc: {group.allocated.toFixed(2)}h</span>
                    <span>Bill: {group.billable.toFixed(2)}h</span>
                    <span>Act: {group.actual.toFixed(2)}h</span>
                  </div>
                  <div
                    className={`text-[10px] font-bold ${variance < 0 ? 'text-red-500' : 'text-zinc-500'}`}
                    title={
                      variance < 0
                        ? 'Actual hours spent exceeds the allocated hours'
                        : 'Actual hours are within the allocated budget'
                    }
                  >
                    {variance < 0 ? `Over by ${Math.abs(variance).toFixed(2)}h` : 'On track'}
                  </div>
                </div>

                {/* Tasks List for the Date */}
                {!isCollapsed && (
                  <div className="bg-[#0a0a0a]">
                    {group.tasks.map((task) => {
                      const colorInfo = getStatusColor(task.status, statusColors);
                      const { hasClickup, clickupLabel, clickupUrl } = parseClickupInfo(task.clickupId);
                      const showClickup = hasClickup && enabledFields?.clickupId !== false;

                      // Collect dynamic field badges (including Type of Work, Source, etc.)
                      const fieldBadges = [];
                      const renderedFieldNames = new Set();

                      visibleMetaFields.forEach((col) => {
                        const rawVal = task.dynamicValues?.[col.name] ?? task[col.name];
                        if (rawVal === undefined || rawVal === null || rawVal === '') return;
                        renderedFieldNames.add(col.name);
                        const displayVal = typeof rawVal === 'boolean' ? (rawVal ? 'Yes' : 'No') : String(rawVal);
                        fieldBadges.push({
                          key: col.name,
                          label: col.label || col.name,
                          value: displayVal,
                          className: getFieldBadgeClass(col.name, rawVal),
                        });
                      });

                      // Ensure Type of Work & Source still render even if org field visibility wasn't explicitly set
                      const fallbackWorkType = task.dynamicValues?.typeOfWork ?? task.typeOfWork ?? task.type;
                      if (fallbackWorkType && !renderedFieldNames.has('typeOfWork')) {
                        fieldBadges.push({
                          key: 'typeOfWork',
                          label: 'Type Of Work',
                          value: String(fallbackWorkType),
                          className: getFieldBadgeClass('typeOfWork', fallbackWorkType),
                        });
                      }

                      const fallbackSource = task.dynamicValues?.source ?? task.source;
                      if (fallbackSource && !renderedFieldNames.has('source')) {
                        fieldBadges.push({
                          key: 'source',
                          label: 'Source',
                          value: String(fallbackSource),
                          className: getFieldBadgeClass('source', fallbackSource),
                        });
                      }

                      return (
                        <div
                          key={task._id}
                          className="flex flex-col md:flex-row items-start md:items-center justify-between px-3.5 py-3 md:py-2 border-b border-zinc-800/50 hover:bg-zinc-900/40 transition gap-3 md:gap-2.5"
                        >
                          {/* Task Name, ClickUp Link & Meta */}
                          <div className="flex items-start gap-2.5 w-full md:w-1/3 min-w-0">
                            {task.status === 'completed' || task.status === 'complete' || task.status === 'done' ? (
                              <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            ) : (
                              <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            )}
                            <div className="flex flex-col min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Link
                                  href={`/${orgId}/${userId}/${task._originalId || task._id}`}
                                  className="text-white text-xs font-semibold truncate leading-tight cursor-pointer hover:text-orange-400 hover:underline transition max-w-full"
                                >
                                  {task.name}
                                </Link>
                                {showClickup && (
                                  <a
                                    href={clickupUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-[9px] font-mono font-bold bg-orange-500/10 text-orange-400 hover:bg-orange-500 hover:text-black px-1.5 py-0.5 rounded border border-orange-500/20 transition flex items-center gap-1 shrink-0"
                                    title={`Open ClickUp: ${clickupLabel}`}
                                  >
                                    <ExternalLink className="w-2.5 h-2.5" />
                                    <span>{clickupLabel}</span>
                                  </a>
                                )}
                              </div>
                              {task.nickName && (
                                <div className="text-zinc-500 text-[9px] mt-0.5">
                                  Nick: <span className="text-zinc-300 font-semibold">{task.nickName}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap md:flex-nowrap items-center gap-y-2 gap-x-3 w-full md:w-2/3 md:justify-end">
                            {/* Project / Folder */}
                            <div className="flex items-center gap-1.5 w-auto md:w-1/4 text-zinc-300 text-[10px] md:text-xs min-w-0">
                              <Link
                                href={`/${orgId}/${userId}/project/${encodeURIComponent(task.project || 'General')}`}
                                className="inline-flex items-center gap-1.5 hover:text-white transition truncate"
                                title={`View tasks for project "${task.project}"`}
                              >
                                <Folder className="w-3 h-3 md:w-3.5 md:h-3.5 text-zinc-500 shrink-0" />
                                <span className="truncate max-w-[130px] md:max-w-none">{task.project || 'No Project'}</span>
                              </Link>
                            </div>

                            {/* Interactive Status Dropdown (like Card View) */}
                            <div className="w-auto md:w-1/4">
                              <select
                                value={task.status}
                                onChange={(e) => handleQuickStatusChange && handleQuickStatusChange(task._id, e.target.value)}
                                className={`max-w-full text-[10px] font-bold px-2 py-1 rounded-md border focus:outline-none cursor-pointer uppercase bg-black ${colorInfo.text} ${colorInfo.border}`}
                              >
                                {!activeStatuses.includes(task.status) && task.status && (
                                  <option value={task.status} className="bg-black text-zinc-200">
                                    {String(task.status).toUpperCase()}
                                  </option>
                                )}
                                {activeStatuses.map((s) => (
                                  <option key={s} value={s} className="bg-black text-zinc-200">
                                    {s.toUpperCase()}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Hours */}
                            <div className="flex flex-col items-start md:items-center w-auto md:w-1/5">
                              <div className="text-[10px] md:text-[11px] font-mono font-medium text-zinc-300">
                                {task.bill?.allocatedHours || 0}h / <span className="text-amber-500 font-semibold">{task.bill?.billedHours || 0}h</span> / {task.bill?.actualHours || 0}h
                              </div>
                            </div>

                            {/* Type of Work / Dynamic Badges & Actions */}
                            <div className="flex items-center gap-1.5 ml-auto justify-end flex-wrap shrink-0 mt-1 md:mt-0 pt-2 border-t border-zinc-800/50 md:border-0 md:pt-0">
                              {fieldBadges.map((badge) => (
                                <span
                                  key={badge.key}
                                  title={`${badge.label}: ${badge.value}`}
                                  className={`px-1.5 py-0.5 text-[9px] font-semibold uppercase rounded ${badge.className}`}
                                >
                                  {badge.value}
                                </span>
                              ))}

                              <div className="flex-1 md:hidden" />

                              {/* Desktop Inline Actions */}
                              <div className="hidden md:flex items-center gap-1.5">
                                <button
                                  onClick={() => handleCopyTaskDetails(task)}
                                  title="Copy details as text"
                                  className="p-1 text-zinc-500 hover:text-orange-400 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 transition flex items-center gap-1"
                                >
                                  {copiedId === task._id ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                                <button
                                  onClick={() => openEditModal(task)}
                                  title="Edit log / task"
                                  className="p-1 text-zinc-500 hover:text-white rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 transition"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => deleteTask && deleteTask(task._id)}
                                  title="Delete task"
                                  className="p-1 text-zinc-500 hover:text-red-400 rounded border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 transition"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>

                              {/* Mobile 3-dot Dropdown */}
                              <div className="relative md:hidden">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenDropdownId(openDropdownId === task._id ? null : task._id);
                                  }}
                                  className="p-1.5 text-zinc-500 hover:text-white hover:cursor-pointer transition"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>

                                {openDropdownId === task._id && (
                                  <>
                                    <div
                                      className="fixed inset-0 z-40"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenDropdownId(null);
                                      }}
                                    />
                                    <div className="absolute right-0 top-full mt-1 w-32 bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl z-50 py-1 overflow-hidden">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleCopyTaskDetails(task);
                                          setOpenDropdownId(null);
                                        }}
                                        className="w-full text-left px-3 py-2 text-[11px] text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2 transition"
                                      >
                                        {copiedId === task._id ? (
                                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                                        ) : (
                                          <Copy className="w-3.5 h-3.5" />
                                        )}
                                        Copy Details
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openEditModal(task);
                                          setOpenDropdownId(null);
                                        }}
                                        className="w-full text-left px-3 py-2 text-[11px] text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2 transition"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                        Edit
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          deleteTask && deleteTask(task._id);
                                          setOpenDropdownId(null);
                                        }}
                                        className="w-full text-left px-3 py-2 text-[11px] text-zinc-300 hover:bg-rose-500/10 hover:text-rose-400 flex items-center gap-2 transition"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        Delete
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {loading && tasks.length === 0 ? (
            <div className="text-center py-24 flex flex-col items-center">
              <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-zinc-500 text-sm font-medium">Loading tasks...</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-24 flex flex-col items-center">
              <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-zinc-700" />
              </div>
              <h3 className="text-white font-bold text-lg mb-1">You&apos;re all caught up!</h3>
              <p className="text-zinc-500 text-sm">No tasks found for this period.</p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
