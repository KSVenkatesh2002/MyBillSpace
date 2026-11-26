'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import Select from '@/components/Select';
import { getStatusColor } from '@/lib/utils/statusColors';
import { 
  ArrowLeft, 
  Clock, 
  Calendar, 
  PlusCircle, 
  Trash2, 
  ExternalLink, 
  Folder, 
  CheckCircle, 
  Edit3, 
  FileText,
  User,
  History,
  Tag
} from 'lucide-react';

import Toast from '@/components/Toast';

export default function TaskDetailPage() {
  const { orgId, userId, taskId } = useParams();
  const router = useRouter();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Auth role check
  const currentUser = useSelector((state) => state.auth?.currentUser);
  const [authRole, setAuthRole] = useState('');

  useEffect(() => {
    apiClient.checkAuth().then(a => {
      if (a?.user?.role) setAuthRole(a.user.role);
    }).catch(() => {});
  }, []);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superAdmin' || authRole === 'admin' || authRole === 'superAdmin';

  // Org Config for statusColors
  const reduxStatusColors = useSelector((state) => state.org?.config?.enabledFields?.statusColors || state.org?.enabledFields?.statusColors);
  const { data: orgConfigData } = useQuery({
    queryKey: ['orgConfig', orgId],
    queryFn: () => apiClient.getOrganizationConfig(),
    staleTime: 5 * 60 * 1000
  });
  const statusColors = orgConfigData?.organization?.enabledFields?.statusColors || reduxStatusColors || {};

  // Log Hours Form State
  const [entryForm, setEntryForm] = useState({
    date: new Date().toISOString().split('T')[0],
    allocatedHours: '',
    billedHours: '',
    actualHours: '',
    note: ''
  });
  const [submittingEntry, setSubmittingEntry] = useState(false);

  // Edit Time Entry State
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [editingEntryForm, setEditingEntryForm] = useState({
    date: '', allocatedHours: '', billedHours: '', actualHours: '', note: ''
  });

  // Status Change State
  const [statuses, setStatuses] = useState([]);
  const [statusLoading, setStatusLoading] = useState(false);

  const fetchTask = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getTask(taskId);
      if (data.success) {
        setTask(data.task);
      } else {
        setError(data.message || 'Failed to load task');
      }
    } catch (err) {
      setError('An error occurred while loading the task.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatuses = async () => {
    try {
      const data = await apiClient.getStatuses();
      if (data.success) {
        setStatuses(data.statuses || []);
      }
    } catch (err) {
      console.error('Failed to fetch statuses', err);
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const auth = await apiClient.checkAuth();
        if (!active) return;
        if (!auth?.authenticated || !auth.user) {
          router.push('/login');
          return;
        }
        const matchesOrg = auth.user.orgId === orgId || (auth.user.orgSlug && auth.user.orgSlug === orgId);
        if (auth.user.id !== userId || !matchesOrg) {
          if (auth.user.orgId) {
            router.push(`/${auth.user.orgId}/${auth.user.id}`);
          } else {
            router.push('/');
          }
          return;
        }
        fetchTask();
        fetchStatuses();
      } catch {
        router.push('/login');
      }
    }
    init();
    return () => { active = false; };
  }, [taskId, orgId, userId, router]);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleStatusChange = async (newStatus) => {
    if (!task) return;
    setStatusLoading(true);
    try {
      const data = await apiClient.updateTask(taskId, { status: newStatus });
      if (data.success) {
        setTask(data.task);
        triggerToast(`Status updated to "${newStatus.toUpperCase()}"`);
      } else {
        alert(data.error || 'Failed to update status');
      }
    } catch (err) {
      alert('Error updating status');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleLogHours = async (e) => {
    e.preventDefault();
    setSubmittingEntry(true);
    try {
      const data = await apiClient.addTimeEntry(taskId, entryForm);
      if (data.success) {
        setTask(data.task);
        setEntryForm({
          date: new Date().toISOString().split('T')[0],
          allocatedHours: '',
          billedHours: '',
          actualHours: '',
          note: ''
        });
        triggerToast('Time entry logged successfully!');
      } else {
        alert(data.error || 'Failed to log hours');
      }
    } catch (err) {
      alert('Error logging time entry');
    } finally {
      setSubmittingEntry(false);
    }
  };

  const handleDeleteTimeEntry = async (entryId) => {
    if (!confirm('Are you sure you want to delete this time entry?')) return;
    try {
      const data = await apiClient.deleteTimeEntry(taskId, entryId);
      if (data.success) {
        setTask(data.task);
        triggerToast('Time entry removed.');
      } else {
        alert(data.error || 'Failed to delete time entry');
      }
    } catch (err) {
      alert('Error deleting time entry');
    }
  };

  const startEditEntry = (entry) => {
    setEditingEntryId(entry._id);
    setEditingEntryForm({
      date: entry.date ? new Date(entry.date).toISOString().split('T')[0] : '',
      allocatedHours: entry.allocatedHours || '',
      billedHours: entry.billedHours || '',
      actualHours: entry.actualHours || '',
      note: entry.note || ''
    });
  };

  const handleUpdateEntry = async (entryId) => {
    try {
      const data = await apiClient.updateTimeEntry(taskId, entryId, editingEntryForm);
      if (data.success) {
        setTask(data.task);
        setEditingEntryId(null);
        triggerToast('Time entry updated.');
      } else {
        alert(data.error || 'Failed to update time entry');
      }
    } catch (err) {
      alert('Error updating time entry');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin w-7 h-7 border-2 border-orange-500 border-t-transparent rounded-full mb-3" />
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4 text-center">
        <p className="text-rose-400 font-bold text-sm mb-4">{error || 'Task not found'}</p>
        <Link href={`/${orgId}/${userId}`} className="inline-flex items-center gap-2 bg-zinc-900 border border-zinc-800 text-white text-xs px-3.5 py-2 rounded-lg hover:bg-zinc-800 transition">
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Dashboard
        </Link>
      </div>
    );
  }

  const baseStatuses = statuses.length > 0 ? statuses : ['inprocess', 'dev', 'ready for dev', 'ready for code review', 'code review done', 'ready for qa', 'qa done', 'completed'];
  const activeStatuses = (task.status && !baseStatuses.some(s => s.toLowerCase() === task.status.toLowerCase()))
    ? [task.status, ...baseStatuses]
    : baseStatuses;
  const hasClickup = !!task.clickupId;
  const clickupUrl = hasClickup ? (task.clickupId.startsWith('http') ? task.clickupId : `https://app.clickup.com/t/${task.clickupId}`) : '';

  // Filter out duplicate 'project' key from dynamicValues
  const filteredDynamicValues = Object.entries(task.dynamicValues || {}).filter(
    ([key]) => key.toLowerCase() !== 'project'
  );

  const formatKeyName = (key) => {
    return key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, str => str.toUpperCase());
  };

  return (
    <>
      <main className="max-w-6xl w-full mx-auto pb-6 space-y-4">
        {/* Navigation & Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-3 sm:p-4 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href={`/${orgId}/${userId}`}
              className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition shrink-0"
              title="Return to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">{task.name}</h1>
                {hasClickup && (
                  <a
                    href={clickupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-mono font-bold bg-orange-500/10 text-orange-400 hover:bg-orange-500 hover:text-black px-2 py-0.5 rounded border border-orange-500/20 transition flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>ClickUp</span>
                  </a>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-2 font-mono flex-wrap">
                <span>Nickname: <strong className="text-zinc-200">{task.nickName || 'N/A'}</strong></span>
                <span>•</span>
                <span>Work Date: <strong className="text-orange-400">{new Date(task.workDate || task.createdAt).toLocaleDateString("en-US")}</strong></span>
              </p>
            </div>
          </div>

          {/* Quick Status Dropdown with Custom Per-Option Colors */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-semibold text-zinc-400">Current Status:</span>
            <Select
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={statusLoading}
              options={activeStatuses.map((s) => {
                const colorInfo = getStatusColor(s, statusColors);
                return {
                  value: s,
                  label: s.toUpperCase(),
                  dot: colorInfo.dot,
                  bg: colorInfo.bg,
                  text: colorInfo.text,
                  border: colorInfo.border
                };
              })}
              className="w-44 text-xs cursor-pointer font-bold uppercase"
            />
          </div>
        </div>

        {/* Dynamic Metadata & Summary Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Main Info Box */}
          <div className="md:col-span-2 bg-[#0b0b0b] rounded-xl border border-zinc-800/80 p-4 space-y-4 shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-orange-450 flex items-center gap-1.5 border-b border-zinc-800 pb-2.5">
              <FileText className="w-3.5 h-3.5" />
              Task Metadata & Dynamic Fields
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {/* Project workspace unified card with direct link */}
              <div className="p-2.5 bg-black rounded-lg border border-zinc-800/80 hover:border-orange-500/30 transition group">
                <span className="text-[9px] text-zinc-500 uppercase font-bold block mb-1">Project</span>
                <Link
                  href={`/${orgId}/${userId}/project/${encodeURIComponent(task.project || 'General')}`}
                  className="text-xs font-bold text-white group-hover:text-orange-400 flex items-center gap-1.5 transition truncate"
                >
                  <Folder className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                  <span className="truncate">{task.project || 'General'}</span>
                </Link>
              </div>

              {/* Logged By - Only shown to admins/superadmins */}
              {isAdmin && (
                <div className="p-2.5 bg-black rounded-lg border border-zinc-800/80">
                  <span className="text-[9px] text-zinc-500 uppercase font-bold block mb-1">Logged By</span>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                    <User className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{task.user || task.username || 'User'}</span>
                  </div>
                </div>
              )}

              <div className="p-2.5 bg-black rounded-lg border border-zinc-800/80">
                <span className="text-[9px] text-zinc-500 uppercase font-bold block mb-1">Created At</span>
                <div className="text-xs font-mono text-zinc-300">
                  {new Date(task.createdAt).toLocaleDateString()}
                </div>
              </div>

              {/* Non-duplicate Dynamic Values Display */}
              {filteredDynamicValues.map(([key, val]) => (
                <div key={key} className="p-2.5 bg-black rounded-lg border border-zinc-800/80">
                  <span className="text-[9px] text-zinc-500 uppercase font-bold block mb-1 flex items-center gap-1">
                    <Tag className="w-2.5 h-2.5 text-zinc-600" />
                    <span>{formatKeyName(key)}</span>
                  </span>
                  <span className="text-xs font-semibold text-zinc-200 block truncate">{String(val || 'N/A')}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Billing Summary Metrics */}
          <div className="bg-[#0b0b0b] rounded-xl border border-zinc-800/80 p-4 flex flex-col justify-between shadow-sm">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-orange-450 flex items-center gap-1.5 border-b border-zinc-800 pb-2.5 mb-3">
                <Clock className="w-3.5 h-3.5" />
                Aggregated Hours Summary
              </h2>

              <div className="space-y-2">
                {[
                  { label: 'Allocated', value: task.bill?.allocatedHours, color: 'text-zinc-200' },
                  { label: 'Billed', value: task.bill?.billedHours, color: 'text-amber-400' },
                  { label: 'Actual', value: task.bill?.actualHours, color: 'text-orange-400' }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-black rounded-lg border border-zinc-800/80">
                    <span className="text-xs text-zinc-400 font-medium">{item.label} Hours</span>
                    <span className={`text-sm font-bold font-mono ${item.color}`}>
                      {(Number(item.value) || 0).toFixed(2)} hrs
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-zinc-800/80 text-[10px] text-zinc-500 flex justify-between">
              <span>Total Entries:</span>
              <strong className="text-zinc-300">{(task.timeEntries || []).length} logged</strong>
            </div>
          </div>
        </div>

        {/* Timesheet Section: Logged Hours & New Entry Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Timesheet Entries Log */}
          <div className="lg:col-span-2 bg-[#0b0b0b] rounded-xl border border-zinc-800/80 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-orange-450 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Work Log / Timesheet Entries
              </h2>
              <span className="text-[11px] text-zinc-500 font-mono">{(task.timeEntries || []).length} Entries</span>
            </div>

            {(!task.timeEntries || task.timeEntries.length === 0) ? (
              <div className="py-8 text-center text-zinc-500 text-xs">
                No timesheet entries recorded yet. Log your first hours on the right form!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-black text-zinc-400 font-bold uppercase tracking-wider border-b border-zinc-800 text-[10px]">
                      <th className="py-2 px-2.5">Date</th>
                      <th className="py-2 px-2 text-center">Allocated</th>
                      <th className="py-2 px-2 text-center">Billed</th>
                      <th className="py-2 px-2 text-center">Actual</th>
                      <th className="py-2 px-2.5">Note / Summary</th>
                      <th className="py-2 px-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/50">
                    {task.timeEntries.map((entry, idx) => {
                      if (editingEntryId === entry._id) {
                        return (
                          <tr key={entry._id || idx} className="bg-zinc-900/60 transition">
                            <td className="py-2 px-2.5">
                              <input
                                type="date"
                                value={editingEntryForm.date}
                                onChange={(e) => setEditingEntryForm({ ...editingEntryForm, date: e.target.value })}
                                className="w-full bg-black border border-zinc-800 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-orange-500"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number" step="0.5"
                                value={editingEntryForm.allocatedHours}
                                onChange={(e) => setEditingEntryForm({ ...editingEntryForm, allocatedHours: e.target.value })}
                                className="w-full bg-black border border-zinc-800 rounded px-1.5 py-1 text-xs text-white focus:outline-none text-center font-mono"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number" step="0.5"
                                value={editingEntryForm.billedHours}
                                onChange={(e) => setEditingEntryForm({ ...editingEntryForm, billedHours: e.target.value })}
                                className="w-full bg-black border border-zinc-800 rounded px-1.5 py-1 text-xs text-white focus:outline-none text-center font-mono"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number" step="0.5"
                                value={editingEntryForm.actualHours}
                                onChange={(e) => setEditingEntryForm({ ...editingEntryForm, actualHours: e.target.value })}
                                className="w-full bg-black border border-zinc-800 rounded px-1.5 py-1 text-xs text-white focus:outline-none text-center font-mono"
                              />
                            </td>
                            <td className="py-2 px-2.5">
                              <input
                                type="text"
                                value={editingEntryForm.note}
                                onChange={(e) => setEditingEntryForm({ ...editingEntryForm, note: e.target.value })}
                                className="w-full bg-black border border-zinc-800 rounded px-2 py-1 text-xs text-white focus:outline-none"
                              />
                            </td>
                            <td className="py-2 px-2.5 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleUpdateEntry(entry._id)}
                                  className="p-1 rounded bg-emerald-950 hover:bg-emerald-900 text-emerald-400 transition"
                                  title="Save"
                                >
                                  <CheckCircle className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => setEditingEntryId(null)}
                                  className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 transition"
                                  title="Cancel"
                                >
                                  ✕
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }
                      
                      return (
                        <tr key={entry._id || idx} className="hover:bg-zinc-900/40 transition">
                          <td className="py-2 px-2.5 font-mono font-semibold text-orange-400">
                            {new Date(entry.date).toLocaleDateString()}
                          </td>
                          <td className="py-2 px-2 text-center font-mono text-zinc-300">{entry.allocatedHours || 0} hrs</td>
                          <td className="py-2 px-2 text-center font-mono text-amber-400 font-bold">{entry.billedHours || 0} hrs</td>
                          <td className="py-2 px-2 text-center font-mono text-orange-400 font-bold">{entry.actualHours || 0} hrs</td>
                          <td className="py-2 px-2.5 text-zinc-300 max-w-xs truncate" title={entry.note}>
                            {entry.note || <span className="text-zinc-600 italic">No note</span>}
                          </td>
                          <td className="py-2 px-2.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => startEditEntry(entry)}
                                className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition"
                                title="Edit Entry"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteTimeEntry(entry._id)}
                                className="p-1 rounded bg-zinc-900 hover:bg-rose-955/40 text-zinc-400 hover:text-rose-400 transition"
                                title="Delete Entry"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Add Hours Form */}
          <div className="bg-[#0b0b0b] rounded-xl border border-zinc-800/80 p-4 shadow-sm space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-orange-450 flex items-center gap-1.5 border-b border-zinc-800 pb-2.5">
              <PlusCircle className="w-3.5 h-3.5" />
              Log Work Hours
            </h2>

            <form onSubmit={handleLogHours} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Work Date *</label>
                <input
                  type="date"
                  value={entryForm.date}
                  onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })}
                  className="w-full bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Allocated</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="0"
                    value={entryForm.allocatedHours}
                    onChange={(e) => setEntryForm({ ...entryForm, allocatedHours: e.target.value })}
                    className="w-full bg-black border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Billed</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="0"
                    value={entryForm.billedHours}
                    onChange={(e) => setEntryForm({ ...entryForm, billedHours: e.target.value })}
                    className="w-full bg-black border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Actual</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="0"
                    value={entryForm.actualHours}
                    onChange={(e) => setEntryForm({ ...entryForm, actualHours: e.target.value })}
                    className="w-full bg-black border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Entry Note / Remarks</label>
                <textarea
                  rows="2"
                  placeholder="e.g. Worked on feature..."
                  value={entryForm.note}
                  onChange={(e) => setEntryForm({ ...entryForm, note: e.target.value })}
                  className="w-full bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-650 focus:outline-none focus:border-orange-500"
                />
              </div>

              <button
                type="submit"
                disabled={submittingEntry}
                className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-xs py-2 rounded-lg transition shadow-md shadow-orange-600/20 flex items-center justify-center gap-1.5"
              >
                {submittingEntry ? (
                  <div className="animate-spin w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <>
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Save Time Entry</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Audit History Section */}
        <div className="bg-[#0b0b0b] rounded-xl border border-zinc-800/80 p-4 shadow-sm space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-orange-450 flex items-center gap-1.5 border-b border-zinc-800 pb-2.5">
            <History className="w-3.5 h-3.5" />
            Status History Log
          </h2>

          {(!task.statusHistory || task.statusHistory.length === 0) ? (
            <p className="text-xs text-zinc-500 italic">No history logged yet.</p>
          ) : (
            <div className="space-y-2">
              {task.statusHistory.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs p-2.5 bg-black rounded-lg border border-zinc-800">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-orange-400 uppercase tracking-wider text-[11px]">{item.status}</span>
                    <span className="text-zinc-500">by</span>
                    <span className="text-zinc-200 font-semibold">{item.changedBy || 'User'}</span>
                  </div>
                  <span className="text-zinc-500 font-mono text-[11px]">{new Date(item.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </>
  );
}
