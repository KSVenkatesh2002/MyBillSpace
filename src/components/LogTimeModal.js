'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { Calendar as CalendarIcon, Clock, X, Activity, List, Save, ChevronDown, Search } from 'lucide-react';
import { apiClient } from '@/lib/apiClient';
import {
  formatLocalDate,
  getTaskLastLogTime,
  sortTasksByLastLogTime,
  matchesTaskSearch,
  parseClickupInfo,
} from '@/lib/utils/weekUtils';
import Loader from './Loader';

export default function LogTimeModal({ isOpen, onClose, tasks, onSubmit }) {
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [date, setDate] = useState(() => formatLocalDate(new Date()));
  const [allocatedHours, setAllocatedHours] = useState('');
  const [billedHours, setBilledHours] = useState('');
  const [actualHours, setActualHours] = useState('');
  const [status, setStatus] = useState('');
  const [statuses, setStatuses] = useState([]);
  const [modalTasks, setModalTasks] = useState([]);
  const [searchedTasks, setSearchedTasks] = useState([]);
  const [hasMoreRemote, setHasMoreRemote] = useState(false);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [isSearchingRemote, setIsSearchingRemote] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [taskSearch, setTaskSearch] = useState('');
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleClose = () => {
    setTaskSearch('');
    setDropdownOpen(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;
      setTaskSearch('');
      setIsLoadingTasks(true);

      apiClient.getStatuses()
        .then((data) => {
          if (!cancelled && data.success && data.statuses) {
            setStatuses(data.statuses);
          }
        })
        .catch((err) => console.error(err));

      apiClient.getTasks({ limit: 500, timeframe: 'all' })
        .then((data) => {
          if (!cancelled && data.success && data.tasks) {
            setModalTasks(data.tasks);
            setHasMoreRemote(Boolean(data.hasMore));
          }
        })
        .catch((err) => console.error(err))
        .finally(() => {
          if (!cancelled) setIsLoadingTasks(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (dropdownOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [dropdownOpen]);

  // If org/user has >500 tasks, also search backend when typing so old tasks are always reachable
  useEffect(() => {
    const trimmed = taskSearch.trim();
    if (!isOpen || !hasMoreRemote || trimmed.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearchingRemote(true);
      try {
        const res = await apiClient.getTasks({ limit: 100, timeframe: 'all', search: trimmed });
        if (!cancelled && res.success && Array.isArray(res.tasks)) {
          setSearchedTasks(res.tasks);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setIsSearchingRemote(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, hasMoreRemote, taskSearch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTaskId || !date) return;

    setIsSubmitting(true);
    try {
      await onSubmit(selectedTaskId, {
        date,
        allocatedHours: parseFloat(allocatedHours || 0),
        billedHours: parseFloat(billedHours || 0),
        actualHours: parseFloat(actualHours || 0),
        status: status || undefined
      });

      setSelectedTaskId('');
      setTaskSearch('');
      setDate(formatLocalDate(new Date()));
      setAllocatedHours('');
      setBilledHours('');
      setActualHours('');
      setStatus('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Deduplicate parent tasks (preferring modalTasks / searchedTasks full entries over flattened rows)
  const uniqueTasks = useMemo(() => {
    const effectiveSearchedTasks =
      isOpen && hasMoreRemote && taskSearch.trim().length >= 2 ? searchedTasks : [];
    const map = new Map();
    [...tasks, ...modalTasks, ...effectiveSearchedTasks].forEach((t) => {
      const key = t._originalId || t._id;
      if (!key) return;
      const existing = map.get(key);
      // Prefer full task object that contains all timeEntries (from modalTasks/searchedTasks)
      if (!existing || (t.timeEntries?.length || 0) >= (existing.timeEntries?.length || 0)) {
        map.set(key, t);
      }
    });
    return Array.from(map.values());
  }, [tasks, modalTasks, isOpen, hasMoreRemote, taskSearch, searchedTasks]);

  // Exclude tasks that already have a time entry on the chosen date, then sort by last log time descending
  const availableTasks = useMemo(() => {
    const eligible = uniqueTasks.filter(task => {
      if (!task.timeEntries || task.timeEntries.length === 0) return true;

      const hasEntryOnDate = task.timeEntries.some(te => {
        if (!te.date) return false;
        return formatLocalDate(te.date) === date;
      });

      return !hasEntryOnDate;
    });

    return sortTasksByLastLogTime(eligible);
  }, [uniqueTasks, date]);

  const filteredTasks = useMemo(() => {
    if (!taskSearch.trim()) return availableTasks;
    return availableTasks.filter((t) => matchesTaskSearch(t, taskSearch));
  }, [availableTasks, taskSearch]);

  // Reset selected task if it's no longer available for the new date
  useEffect(() => {
    if (selectedTaskId) {
      const stillAvailable = availableTasks.some(t => (t._originalId || t._id) === selectedTaskId);
      if (!stillAvailable) {
        setTimeout(() => setSelectedTaskId(''), 0);
      }
    }
  }, [date, availableTasks, selectedTaskId]);

  if (!isOpen) return null;

  const formatLastLogBadge = (task) => {
    const ts = getTaskLastLogTime(task);
    if (!ts) return '';
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
      onClick={handleClose}
    >
      <div
        className="bg-[#0b0b0b] rounded-2xl w-full max-w-md border border-zinc-800 shadow-2xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-800/80">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-orange-500" />
            Log Time for Existing Task
          </h2>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-900 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          <form id="logTimeForm" onSubmit={handleSubmit} className="space-y-5">

            {/* Task Select with Search & Last-Log-Time Sort */}
            <div ref={dropdownRef}>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <List className="w-3.5 h-3.5" />
                  Select Task
                </span>
                <span className="text-[10px] font-normal normal-case text-zinc-500">
                  Sorted by last log time
                </span>
              </label>

              <div className="relative">
                <div
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className={`w-full bg-[#0d0d0d] border ${dropdownOpen ? 'border-orange-500/50 ring-1 ring-orange-500/50' : 'border-zinc-800'} rounded-xl px-4 py-3 text-sm text-white flex items-center justify-between cursor-pointer transition-all min-h-[46px]`}
                >
                  <div className="flex-1 flex flex-col justify-center gap-1.5 pr-4">
                    {selectedTaskId ? (() => {
                      const sel = availableTasks.find(t => (t._originalId || t._id) === selectedTaskId);
                      if (!sel) return <span className="text-zinc-500">-- Select an existing task --</span>;
                      const { hasClickup, clickupLabel, clickupUrl } = parseClickupInfo(sel.clickupId);
                      return (
                        <>
                          <span className="font-medium line-clamp-1 w-full block">{sel.name}</span>
                          {(hasClickup || sel.project) && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              {hasClickup && (
                                <a href={clickupUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="hover:underline text-[10px] bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded border border-orange-500/20 font-mono whitespace-nowrap">
                                  {clickupLabel}
                                </a>
                              )}
                              {sel.project && (
                                <span className="text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded border border-zinc-700 whitespace-nowrap">
                                  ({sel.project})
                                </span>
                              )}
                            </div>
                          )}
                        </>
                      );
                    })() : (
                      <span className="text-zinc-500">-- Select an existing task --</span>
                    )}
                  </div>
                  <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform flex-shrink-0 ${dropdownOpen ? 'rotate-180' : ''}`} />
                </div>

                {dropdownOpen && (
                  <div className="absolute z-[60] mt-2 w-full bg-[#0d0d0d] border border-zinc-800 rounded-xl shadow-2xl overflow-hidden">
                    {/* Search Input */}
                    <div className="p-2 border-b border-zinc-800 bg-black/90 sticky top-0 z-10" onClick={(e) => e.stopPropagation()}>
                      <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={taskSearch}
                          onChange={(e) => setTaskSearch(e.target.value)}
                          placeholder="Search old tasks by name, ClickUp, or project..."
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-8 pr-7 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500"
                        />
                        {taskSearch && (
                          <button
                            type="button"
                            onClick={() => setTaskSearch('')}
                            className="absolute right-2 text-zinc-500 hover:text-white p-0.5"
                            title="Clear search"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-60 overflow-y-auto custom-scrollbar">
                      {(isLoadingTasks || isSearchingRemote) && filteredTasks.length === 0 ? (
                        <div className="px-4 py-4 text-sm text-zinc-500 text-center flex items-center justify-center gap-2">
                          <div className="w-3 h-3 border border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                          {isSearchingRemote ? 'Searching tasks...' : 'Loading tasks...'}
                        </div>
                      ) : filteredTasks.length === 0 ? (
                        <div className="px-4 py-4 text-sm text-zinc-500 text-center">
                          {taskSearch ? `No matching tasks for "${taskSearch}"` : 'No tasks available for this date'}
                        </div>
                      ) : (
                        filteredTasks.map(t => {
                          const taskId = t._originalId || t._id;
                          const { hasClickup, clickupLabel, clickupUrl } = parseClickupInfo(t.clickupId);
                          const lastLogLabel = formatLastLogBadge(t);
                          return (
                            <div
                              key={taskId}
                              onClick={() => {
                                setSelectedTaskId(taskId);
                                setDropdownOpen(false);
                              }}
                              className={`px-4 py-3 text-sm cursor-pointer flex flex-col gap-1 transition-colors border-b border-zinc-800/50 last:border-0 ${selectedTaskId === taskId ? 'bg-orange-500/10' : 'text-zinc-200 hover:bg-zinc-800/50'}`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium line-clamp-1 flex-1">{t.name}</span>
                                {lastLogLabel && (
                                  <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                                    {lastLogLabel}
                                  </span>
                                )}
                              </div>
                              {(hasClickup || t.project) && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                  {hasClickup && (
                                    <a href={clickupUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="hover:underline text-[10px] bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded border border-orange-500/20 font-mono whitespace-nowrap">
                                      {clickupLabel}
                                    </a>
                                  )}
                                  {t.project && (
                                    <span className="text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded border border-zinc-700 whitespace-nowrap">
                                      {t.project}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Invisible required input for native form validation */}
              <input type="text" className="h-0 w-0 absolute opacity-0 pointer-events-none" required value={selectedTaskId} onChange={() => {}} />

              {availableTasks.length === 0 && !isLoadingTasks && (
                <p className="text-[10px] text-red-400 mt-1.5">All tasks already have logged time for this date.</p>
              )}
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5" />
                Work Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-[#0d0d0d] border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all [color-scheme:dark]"
              />
            </div>

            {/* Status Option */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                Update Task Status (Optional)
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-[#0d0d0d] border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all appearance-none uppercase"
              >
                <option value="">-- No Change --</option>
                {(statuses.length > 0 ? statuses : ['inprocess', 'dev', 'ready for qa', 'qa complete', 'complete', 'need approval']).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Hours */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Allocated</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={allocatedHours}
                  onChange={(e) => setAllocatedHours(e.target.value)}
                  placeholder="0.0"
                  className="w-full bg-[#0d0d0d] border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500/50 transition-all text-center"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider text-orange-400">Billed</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={billedHours}
                  onChange={(e) => setBilledHours(e.target.value)}
                  placeholder="0.0"
                  className="w-full bg-[#0d0d0d] border border-orange-500/30 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500/80 transition-all text-center placeholder:text-zinc-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Actual</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={actualHours}
                  onChange={(e) => setActualHours(e.target.value)}
                  placeholder="0.0"
                  className="w-full bg-[#0d0d0d] border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500/50 transition-all text-center"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="pt-5 mt-2 border-t border-zinc-800/80 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`px-5 py-2 rounded-xl text-sm font-bold bg-orange-500 hover:bg-orange-400 text-black transition-colors flex items-center gap-2 shadow-lg shadow-orange-500/20 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {isSubmitting ? <Loader className="w-4 h-4 text-black" /> : <Save className="w-4 h-4" />}
                {isSubmitting ? 'Saving...' : 'Log Time'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
