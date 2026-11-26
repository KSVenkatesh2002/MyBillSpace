'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useSelector, useDispatch } from 'react-redux';
import { Zap, LayoutGrid, List, Plus, Search, X } from 'lucide-react';

// Import Redux Actions & Thunks
import { checkAuth } from '@/lib/store/authSlice';
import { fetchOrgConfig } from '@/lib/store/orgSlice';
import {
  fetchTasks,
  setFilterSource,
  setFilterType,
  setFilterProject,
  setFilterTimeframe,
  setCustomFilters,
  setSearchQuery,
  setActiveHistoryTask,
  deleteTask,
  createTask,
  updateTask,
  addTimeEntry
} from '@/lib/store/taskSlice';

// Import child components
import MetricsBar from '@/components/MetricsBar';
import FilterControls from '@/components/FilterControls';
import TaskTable from '@/components/TaskTable';
import TaskCards from '@/components/TaskCards';
import Toast from '@/components/Toast';
import AuditLogModal from '@/components/AuditLogModal';
import TaskFormModal from '@/components/TaskFormModal';
import LogTimeModal from '@/components/LogTimeModal';
import EditLogModal from '@/components/EditLogModal';
import TaskListView from '@/components/TaskListView';
import ConfirmModal from '@/components/ConfirmModal';
import { CONFIG } from '@/lib/config';
import { apiClient } from '@/lib/apiClient';
import {
  parseLocalDate,
  formatLocalDate,
  getWeekStartDate,
  getWeekEndDate,
  normalizeWeekStartDay,
  matchesTaskSearch,
} from '@/lib/utils/weekUtils';

function buildFlattenedTasks(tasks, currentWeekStart, searchInput, searchAllWeeks) {
  const list = [];
  tasks.forEach((task) => {
    const entryCount = task.timeEntries?.length || 0;
    if (task.timeEntries && task.timeEntries.length > 0) {
      task.timeEntries.forEach((te) => {
        const teId = te._id || te.id;
        list.push({
          ...task,
          _id: `${task._id}::${teId}`,
          _originalId: task._id,
          _entryId: teId,
          _entryCount: entryCount,
          workDate: te.date,
          bill: {
            allocatedHours: te.allocatedHours || 0,
            billedHours: te.billedHours || 0,
            actualHours: te.actualHours || 0,
          },
        });
      });
    } else {
      list.push({ ...task, _originalId: task._id, _entryId: null, _entryCount: 0 });
    }
  });

  const weekStart = new Date(currentWeekStart);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = getWeekEndDate(weekStart);

  const trimmedSearch = searchInput.trim();
  const isSearchingAll = searchAllWeeks && Boolean(trimmedSearch);

  const filteredList = list.filter((t) => {
    if (!isSearchingAll) {
      const d = parseLocalDate(t.workDate || t.createdAt);
      if (!d || d < weekStart || d > weekEnd) return false;
    }
    if (trimmedSearch && !matchesTaskSearch(t, trimmedSearch)) {
      return false;
    }
    return true;
  });

  filteredList.sort((a, b) => new Date(b.workDate || b.createdAt) - new Date(a.workDate || a.createdAt));
  return filteredList;
}

export default function UserDashboard() {
  const { userId, orgId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();

  const { currentUser } = useSelector((state) => state.auth);
  const { dynamicFields, enabledFields } = useSelector((state) => state.org);
  const {
    tasks,
    loading,
    page,
    hasMore,
    isDemo,
    metrics,
    filterSource,
    filterType,
    filterProject,
    filterTimeframe,
    customFilters,
    searchQuery,
    activeHistoryTask
  } = useSelector((state) => state.tasks);

  const weekStartDay = normalizeWeekStartDay(enabledFields?.weekStartDay);
  const hasExplicitWeekParamRef = useRef(Boolean(searchParams.get('weekStart')));
  const [orgConfigReady, setOrgConfigReady] = useState(false);

  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const weekStartParam = searchParams.get('weekStart');
    if (weekStartParam) {
      const parsed = parseLocalDate(weekStartParam);
      if (parsed) return parsed;
    }
    return getWeekStartDate(new Date(), weekStartDay);
  });

  // Snap initial weekStart to org's configured weekStartDay once orgConfig finishes loading
  useEffect(() => {
    if (orgConfigReady && !hasExplicitWeekParamRef.current) {
      setCurrentWeekStart(getWeekStartDate(new Date(), weekStartDay));
    }
  }, [orgConfigReady, weekStartDay]);

  useEffect(() => {
    if (!orgConfigReady) return;
    const dStr = formatLocalDate(currentWeekStart);
    const newParams = new URLSearchParams(searchParams);
    if (newParams.get('weekStart') !== dStr) {
      newParams.set('weekStart', dStr);
      router.replace(`/${orgId}/${userId}?${newParams.toString()}`, { scroll: false });
    }
  }, [orgConfigReady, currentWeekStart, searchParams, orgId, userId, router]);

  const [viewMode, setViewMode] = useState('table');
  const [searchInput, setSearchInput] = useState('');
  const [searchAllWeeks, setSearchAllWeeks] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showLogTimeModal, setShowLogTimeModal] = useState(false);
  const [showEditLogModal, setShowEditLogModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [editingLogEntry, setEditingLogEntry] = useState(null);
  const [taskForm, setTaskForm] = useState({
    name: '',
    nickName: '',
    status: 'inprocess',
    allocatedHours: '',
    billedHours: '',
    actualHours: '',
    clickupId: '',
    dynamicValues: {}
  });
  const [initialTaskForm, setInitialTaskForm] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orgStatuses, setOrgStatuses] = useState([]);
  const [toastMessage, setToastMessage] = useState('');
  const [confirmState, setConfirmState] = useState({ isOpen: false, type: null, targetId: null, targetEntryId: null });

  // Debounce search input into Redux searchQuery
  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(setSearchQuery(searchInput.trim()));
      if (!searchInput.trim()) {
        setSearchAllWeeks(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, dispatch]);

  const handleCheckAuth = async () => {
    if (userId === 'undefined' || orgId === 'undefined') {
      router.push('/');
      return;
    }

    try {
      const user = await dispatch(checkAuth()).unwrap();
      if (user) {
        if (user.role === 'superAdmin') {
          router.push('/superadmin');
          return;
        }
        if (user.role === 'admin') {
          router.push(`/${user.orgId || orgId}/${user.id || userId}/analytics`);
          return;
        }

        const matchesOrg = user.orgId === orgId || (user.orgSlug && user.orgSlug === orgId);
        if (user.id !== userId || !matchesOrg) {
          if (!user.orgId) {
            alert('Your account is not linked to any organization. Please contact an administrator.');
            return;
          }
          router.push(`/${user.orgId}/${user.id}`);
        }
      } else {
        router.push('/login');
      }
    } catch (err) {
      console.error(err);
      router.push('/login');
    }
  };

  const handleFetchTasks = (pageNum, reset = false) => {
    dispatch(fetchTasks({ pageNum, reset }));
  };

  const handleFetchOrgConfig = async () => {
    try {
      await dispatch(fetchOrgConfig()).unwrap();
    } catch (err) {
      console.error('Failed to load organization config:', err);
    } finally {
      setOrgConfigReady(true);
    }
  };

  useEffect(() => {
    handleCheckAuth();
    handleFetchOrgConfig();
    apiClient.getStatuses()
      .then((res) => {
        if (res.success && Array.isArray(res.statuses)) {
          setOrgStatuses(res.statuses);
        }
      })
      .catch((err) => console.error(err));

    // Reset filters to 'all' on dashboard mount so UI and Redux are always in sync
    dispatch(setFilterSource('all'));
    dispatch(setFilterType('all'));
    dispatch(setFilterProject('all'));
    dispatch(setFilterTimeframe('all'));
    dispatch(setSearchQuery(''));

    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setTimeout(() => setViewMode('cards'), 0);
    }
  }, []);

  // Reload tasks when filters, search, or week bounds change
  useEffect(() => {
    if (!orgConfigReady) return;

    const isSearchingAll = searchAllWeeks && Boolean(searchQuery);
    if (isSearchingAll) {
      if (customFilters.startDate || customFilters.endDate) {
        const nextFilters = { ...customFilters };
        delete nextFilters.startDate;
        delete nextFilters.endDate;
        dispatch(setCustomFilters(nextFilters));
      } else {
        handleFetchTasks(1, true);
      }
      return;
    }

    const startLocal = new Date(currentWeekStart);
    startLocal.setHours(0, 0, 0, 0);
    const endLocal = getWeekEndDate(startLocal);
    const startIso = startLocal.toISOString();
    const endIso = endLocal.toISOString();

    if (customFilters.startDate !== startIso || customFilters.endDate !== endIso) {
      dispatch(setCustomFilters({
        ...customFilters,
        startDate: startIso,
        endDate: endIso
      }));
    } else {
      handleFetchTasks(1, true);
    }
  }, [orgConfigReady, filterSource, filterType, filterProject, filterTimeframe, customFilters, searchQuery, searchAllWeeks, currentWeekStart]);

  const handlePrevWeek = () => {
    hasExplicitWeekParamRef.current = true;
    setSearchAllWeeks(false);
    dispatch(setFilterTimeframe('all'));
    setCurrentWeekStart(prev => {
      const d = new Date(prev);
      d.setDate(d.getDate() - 7);
      return d;
    });
  };

  const handleNextWeek = () => {
    hasExplicitWeekParamRef.current = true;
    setSearchAllWeeks(false);
    dispatch(setFilterTimeframe('all'));
    setCurrentWeekStart(prev => {
      const d = new Date(prev);
      d.setDate(d.getDate() + 7);
      return d;
    });
  };

  const handleScroll = () => {
    if (
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 100 &&
      hasMore &&
      !loading
    ) {
      const nextPage = page + 1;
      handleFetchTasks(nextPage, false);
    }
  };

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hasMore, loading, page]);

  const handleQuickStatusChange = async (taskId, newStatus) => {
    try {
      const data = await dispatch(updateTask({ taskId, updateData: { status: newStatus } })).unwrap();
      if (data.success) {
        triggerToast(`Status updated to "${newStatus}"`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    const projectVal = taskForm.dynamicValues?.project || taskForm.project;
    if (!taskForm.name) {
      alert('Please enter a task name.');
      return;
    }
    if (!projectVal) {
      alert('Please select a project.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: taskForm.name,
        nickName: taskForm.nickName || '',
        status: taskForm.status,
        project: projectVal || '',
        source: taskForm.dynamicValues?.source || taskForm.source || undefined,
        typeOfWork: taskForm.dynamicValues?.typeOfWork || taskForm.typeOfWork || undefined,
        clickupId: taskForm.clickupId,
        dynamicValues: taskForm.dynamicValues || {},
        workDate: taskForm.workDate,
        bill: {
          allocatedHours: parseFloat(taskForm.allocatedHours || 0),
          billedHours: parseFloat(taskForm.billedHours || 0),
          actualHours: parseFloat(taskForm.actualHours || 0),
        }
      };

      let data;
      if (editingTask) {
        const targetTaskId = editingTask._originalId || editingTask._id;

        if (editingTask._entryId) {
          await apiClient.updateTimeEntry(targetTaskId, editingTask._entryId, {
            date: taskForm.workDate,
            allocatedHours: parseFloat(taskForm.allocatedHours || 0),
            billedHours: parseFloat(taskForm.billedHours || 0),
            actualHours: parseFloat(taskForm.actualHours || 0)
          });
          delete payload.bill;
        }

        data = await dispatch(updateTask({ taskId: targetTaskId, updateData: payload })).unwrap();
      } else {
        data = await dispatch(createTask(payload)).unwrap();
      }

      if (data.success) {
        setShowTaskModal(false);
        setEditingTask(null);
        triggerToast(editingTask ? 'Task updated successfully!' : 'Task created successfully!');
      } else {
        alert(data.error || 'Failed to save task.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogTimeSubmit = async (taskId, entryData) => {
    try {
      const data = await dispatch(addTimeEntry({ taskId, entry: entryData })).unwrap();
      if (data.success) {
        setShowLogTimeModal(false);
        triggerToast('Time logged successfully!');
      } else {
        alert(data.error || 'Failed to log time.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred while logging time.');
    }
  };

  const handleSaveLogEntry = async (logData) => {
    setIsSubmitting(true);
    try {
      const res = await apiClient.updateTimeEntry(logData.taskId, logData.entryId, {
        date: logData.date,
        allocatedHours: logData.allocatedHours,
        billedHours: logData.billedHours,
        actualHours: logData.actualHours,
        status: logData.status,
        note: logData.note
      });

      if (res.success) {
        setShowEditLogModal(false);
        setEditingLogEntry(null);
        triggerToast('Log entry details updated successfully!');
        handleFetchTasks(1, true);
      } else {
        alert(res.error || 'Failed to update log details.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update log details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (task) => {
    const targetTaskId = task._originalId || (task._id && task._id.includes('::') ? task._id.split('::')[0] : task._id);
    const originalTask = tasks.find(t => t._id === targetTaskId) || task;

    const entryId = task._entryId || (task._id && task._id.includes('::') ? task._id.split('::')[1] : null);

    if (entryId || (originalTask.timeEntries && originalTask.timeEntries.length > 0)) {
      const targetEntryId = entryId || (originalTask.timeEntries?.[0]?._id || originalTask.timeEntries?.[0]?.id);
      const entry = originalTask.timeEntries?.find(e => String(e._id || e.id) === String(targetEntryId)) || originalTask.timeEntries?.[0];

      setEditingLogEntry({
        taskId: originalTask._id,
        entryId: targetEntryId,
        taskName: originalTask.name,
        name: originalTask.name,
        date: entry ? entry.date : (task.workDate || originalTask.workDate),
        allocatedHours: entry ? entry.allocatedHours : (task.bill?.allocatedHours ?? originalTask.bill?.allocatedHours ?? 0),
        billedHours: entry ? entry.billedHours : (task.bill?.billedHours ?? originalTask.bill?.billedHours ?? 0),
        actualHours: entry ? entry.actualHours : (task.bill?.actualHours ?? originalTask.bill?.actualHours ?? 0),
        status: originalTask.status,
        note: entry ? entry.note : ''
      });
      setShowEditLogModal(true);
      return;
    }

    setEditingTask(originalTask);
    const newForm = {
      name: originalTask.name,
      nickName: originalTask.nickName || '',
      status: originalTask.status,
      project: originalTask.project,
      source: originalTask.source,
      typeOfWork: originalTask.typeOfWork,
      allocatedHours: originalTask.bill?.allocatedHours || '',
      billedHours: originalTask.bill?.billedHours || '',
      actualHours: originalTask.bill?.actualHours || '',
      clickupId: originalTask.clickupId || '',
      dynamicValues: originalTask.dynamicValues || {},
      workDate: originalTask.workDate
    };
    setTaskForm(newForm);
    setInitialTaskForm(JSON.stringify(newForm));
    setShowTaskModal(true);
  };

  const executeDeleteTask = async (id) => {
    if (!id) return;
    try {
      await dispatch(deleteTask(id)).unwrap();
      triggerToast('Task deleted');
    } catch (err) {
      console.error(err);
    }
  };

  const executeDeleteTimeEntry = async (taskId, entryId) => {
    try {
      const res = await apiClient.deleteTimeEntry(taskId, entryId);
      if (res.success) {
        triggerToast('Log entry deleted');
        handleFetchTasks(1, true);
      } else {
        alert(res.error || 'Failed to delete log entry');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = (id) => {
    setConfirmState({ isOpen: true, type: 'task', targetId: id });
  };

  const handleDeleteTimeEntry = (taskId, entryId) => {
    setConfirmState({ isOpen: true, type: 'timeEntry', targetId: taskId, targetEntryId: entryId });
  };

  const uniqueProjects = useMemo(() => {
    return Array.from(new Set(tasks.map(t => t.project))).filter(Boolean);
  }, [tasks]);

  // Flatten tasks by time entries and apply week bounds + instant client search filter
  const flattenedTasks = useMemo(
    () => buildFlattenedTasks(tasks, currentWeekStart, searchInput, searchAllWeeks),
    [tasks, currentWeekStart, searchInput, searchAllWeeks]
  );

  const handleSmartDelete = (id) => {
    const task = flattenedTasks.find(t => t._id === id);
    const taskId = task?._originalId || (typeof id === 'string' && id.includes('::') ? id.split('::')[0] : id);
    const entryId = task?._entryId || (typeof id === 'string' && id.includes('::') ? id.split('::')[1] : null);

    if (task && entryId && (task._entryCount > 1)) {
      return handleDeleteTimeEntry(taskId, entryId);
    }

    return handleDeleteTask(taskId);
  };

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const handleAddNewTask = () => {
    setEditingTask(null);
    setTaskForm({
      name: '',
      nickName: '',
      status: 'inprocess',
      allocatedHours: '',
      billedHours: '',
      actualHours: '',
      clickupId: '',
      dynamicValues: {}
    });
    setInitialTaskForm(null);
    setShowTaskModal(true);
  };

  return (
    <>
      <Toast message={toastMessage} />

      <div className="relative space-y-6">

        {/* Status Notification for Demo Mode */}
        {isDemo && (
          <div className="mb-6 p-3 rounded-xl bg-amber-950/20 border border-amber-900/30 text-amber-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Running in Live Demo Mode. Configure <code className="bg-amber-900/40 px-1 rounded">MONGODB_URI</code> in <code className="bg-amber-900/40 px-1 rounded">.env.local</code> for persistent Atlas database storage.</span>
            </div>
          </div>
        )}

        {CONFIG.USE_NEW_UI && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                Welcome back, {currentUser?.name?.split(' ')[0] || 'User'}
              </h1>
              <p className="text-sm text-zinc-400 mt-1">
                Here&apos;s what&apos;s happening with your projects today.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowLogTimeModal(true)}
                className="bg-zinc-900 hover:bg-zinc-800 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition shadow shadow-black/20 flex items-center gap-1.5 border border-zinc-800"
              >
                <Plus className="w-3.5 h-3.5" /> Log Time
              </button>
              <button
                onClick={handleAddNewTask}
                className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition shadow shadow-orange-600/20 flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> New Task
              </button>
            </div>
          </div>
        )}

        {/* Dashboard Task Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-[#0b0b0b] border border-zinc-800/80 rounded-2xl p-3 shadow-lg">
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tasks by name, ClickUp link/ID, or project..."
              className="w-full bg-black border border-zinc-800 rounded-xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500 transition"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchAllWeeks(false);
                }}
                className="absolute right-3 text-zinc-500 hover:text-white p-0.5"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {searchInput.trim() && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSearchAllWeeks(prev => !prev)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition ${
                  searchAllWeeks
                    ? 'bg-orange-600 text-white border-orange-500 shadow shadow-orange-600/20'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800 hover:text-white'
                }`}
                title="Toggle searching across all weeks vs current week"
              >
                {searchAllWeeks ? 'Searching: All Weeks' : 'This Week Only (Search All)'}
              </button>
            </div>
          )}
        </div>

        {/* Dashboard Metrics Bar (Legacy) */}
        {!CONFIG.USE_NEW_UI && (
          <MetricsBar
            tasksLength={flattenedTasks.length}
            metrics={metrics}
            loading={loading && flattenedTasks.length === 0}
          />
        )}

        {/* Filter Controls Bar (Legacy) */}
        {!CONFIG.USE_NEW_UI && (
          <FilterControls
            loading={loading && flattenedTasks.length === 0}
            filterSource={filterSource}
            setFilterSource={(val) => dispatch(setFilterSource(val))}
            filterType={filterType}
            setFilterType={(val) => dispatch(setFilterType(val))}
            filterProject={filterProject}
            setFilterProject={(val) => dispatch(setFilterProject(val))}
            filterTimeframe={filterTimeframe}
            setFilterTimeframe={(val) => dispatch(setFilterTimeframe(val))}
            uniqueProjects={uniqueProjects}
            tasksLength={flattenedTasks.length}
            dynamicFields={dynamicFields}
            customFilters={customFilters}
            setCustomFilters={(val) => {
              const resolved = typeof val === 'function' ? val(customFilters) : val;
              dispatch(setCustomFilters(resolved));
            }}
          />
        )}

        {CONFIG.USE_NEW_UI ? (
          <TaskListView
            tasks={flattenedTasks}
            openEditModal={openEditModal}
            openTimeModal={() => setShowLogTimeModal(true)}
            statusColors={enabledFields?.statusColors || {}}
            enabledFields={enabledFields}
            viewMode={viewMode === 'table' ? 'list' : viewMode}
            setViewMode={(val) => setViewMode(val === 'list' ? 'table' : val)}
            loading={loading && flattenedTasks.length === 0}
            handleQuickStatusChange={(id, status) => {
              const task = flattenedTasks.find(t => t._id === id);
              handleQuickStatusChange(task ? task._originalId : id, status);
            }}
            setActiveHistoryTask={(val) => dispatch(setActiveHistoryTask(val))}
            deleteTask={handleSmartDelete}
            dynamicFields={dynamicFields}
            currentWeekStart={currentWeekStart}
            weekStartDay={weekStartDay}
            onPrevWeek={handlePrevWeek}
            onNextWeek={handleNextWeek}
          />
        ) : (
          <>
            {/* View Mode Toggle Header */}
            <div className="flex items-center justify-between mb-4 mt-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <span>Task Directory</span>
                <span className="text-[10px] lowercase font-normal px-2 py-0.5 rounded-full bg-zinc-900 text-zinc-500 border border-zinc-800">
                  {viewMode === 'table' ? 'table view' : 'card view'}
                </span>
                <button
                  onClick={() => setShowLogTimeModal(true)}
                  className="ml-2 text-[10px] uppercase font-bold px-3 py-1 rounded-md bg-orange-500/10 text-orange-400 hover:bg-orange-500 hover:text-black border border-orange-500/20 transition-all flex items-center gap-1"
                >
                  + Add Task
                </button>
              </h2>
              <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl p-1 shadow-inner">
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                    viewMode === 'table'
                      ? 'bg-zinc-900 text-white border border-zinc-800 shadow'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                  title="Table View (Desktop Preferred)"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Table</span>
                </button>
                <button
                  onClick={() => setViewMode('cards')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                    viewMode === 'cards'
                      ? 'bg-zinc-900 text-white border border-zinc-800 shadow'
                      : 'text-zinc-500 hover:text-zinc-350'
                  }`}
                  title="Card View (Mobile Preferred)"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cards</span>
                </button>
              </div>
            </div>

            {viewMode === 'table' ? (
              <TaskTable
                loading={loading && flattenedTasks.length === 0}
                tasks={flattenedTasks}
                handleQuickStatusChange={(id, status) => {
                  const task = flattenedTasks.find(t => t._id === id);
                  handleQuickStatusChange(task ? task._originalId : id, status);
                }}
                setActiveHistoryTask={(val) => dispatch(setActiveHistoryTask(val))}
                openEditModal={openEditModal}
                deleteTask={handleSmartDelete}
                dynamicFields={dynamicFields}
                statusColors={enabledFields?.statusColors || {}}
                weekStartDay={weekStartDay}
              />
            ) : (
              <TaskCards
                loading={loading && flattenedTasks.length === 0}
                tasks={flattenedTasks}
                handleQuickStatusChange={(id, status) => {
                  const task = flattenedTasks.find(t => t._id === id);
                  handleQuickStatusChange(task ? task._originalId : id, status);
                }}
                setActiveHistoryTask={(val) => dispatch(setActiveHistoryTask(val))}
                openEditModal={openEditModal}
                deleteTask={handleSmartDelete}
                dynamicFields={dynamicFields}
                statusColors={enabledFields?.statusColors || {}}
                weekStartDay={weekStartDay}
              />
            )}
          </>
        )}

        {/* Infinite Scroll loading indicator */}
        {loading && flattenedTasks.length > 0 && (
          <div className="py-6 text-center text-zinc-500 text-xs">
            Loading next page...
          </div>
        )}
      </div>

      {/* Task Edit Modal */}
      <TaskFormModal
        show={showTaskModal}
        isEdit={!!editingTask}
        form={taskForm}
        onChange={setTaskForm}
        onSubmit={handleSaveTask}
        onClose={() => setShowTaskModal(false)}
        isSubmitting={isSubmitting}
        disableSubmit={JSON.stringify(taskForm) === initialTaskForm}
      />

      {/* Log Time Modal */}
      <LogTimeModal
        isOpen={showLogTimeModal}
        onClose={() => setShowLogTimeModal(false)}
        tasks={tasks}
        onSubmit={handleLogTimeSubmit}
      />

      {/* Edit Log Details Modal */}
      <EditLogModal
        isOpen={showEditLogModal}
        onClose={() => {
          setShowEditLogModal(false);
          setEditingLogEntry(null);
        }}
        logEntry={editingLogEntry}
        onSave={handleSaveLogEntry}
        onDelete={handleDeleteTimeEntry}
        saving={isSubmitting}
        statuses={orgStatuses}
        statusColors={enabledFields?.statusColors || {}}
      />

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState({ isOpen: false, type: null, targetId: null, targetEntryId: null })}
        onConfirm={() => {
          if (confirmState.type === 'task') {
            executeDeleteTask(confirmState.targetId);
          } else if (confirmState.type === 'timeEntry') {
            executeDeleteTimeEntry(confirmState.targetId, confirmState.targetEntryId);
          }
        }}
        title={confirmState.type === 'task' ? 'Delete Task' : 'Delete Time Entry'}
        message={confirmState.type === 'task' 
          ? 'Are you sure you want to delete this task completely? This action cannot be undone.'
          : 'Are you sure you want to delete this time entry log?'}
      />
      {/* History Audit Log Modal */}
      <AuditLogModal
        task={activeHistoryTask}
        onClose={() => dispatch(setActiveHistoryTask(null))}
      />
    </>
  );
}
