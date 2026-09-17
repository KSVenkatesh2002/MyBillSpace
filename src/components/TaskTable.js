"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Pin,
  ExternalLink,
  Folder,
  Copy,
  Clock,
  Edit2,
  Trash2,
} from "lucide-react";
import { apiClient } from "@/lib/apiClient";
import Loader from "./Loader";

const getRelativeTimeGroup = (dateString) => {
  if (!dateString) return "Older";
  const date = new Date(dateString);
  const now = new Date();

  // Check Today
  if (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  ) {
    return "Today";
  }

  // Check Yesterday
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear()
  ) {
    return "Yesterday";
  }

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getWeekRange = (dateString) => {
  if (!dateString) return null;
  const d = new Date(dateString);
  const day = d.getDay(); // 0 is Sunday, 6 is Saturday

  const start = new Date(d);
  start.setDate(d.getDate() - day);

  const end = new Date(d);
  end.setDate(d.getDate() + (6 - day));

  const formatDate = (date) =>
    date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return `${formatDate(start)} - ${formatDate(end)}`;
};

export default function TaskTable({
  loading,
  tasks,
  handleQuickStatusChange,
  openEditModal,
  deleteTask,
  dynamicFields = [],
  statusColors = {}
}) {
  const customCols = dynamicFields.filter(
    (f) =>
      f.name !== "project" &&
      (f.displayLocation === "table" ||
        f.displayLocation === "both" ||
        f.displayLocation === "both_and_filter" ||
        !f.displayLocation),
  );
  const params = useParams();
  const userId = params?.userId || "admin";
  const orgId = params?.orgId;
  const [statuses, setStatuses] = useState([]);
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await deleteTask(id);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyTaskDetails = (task) => {
    const text = `id: ${task._originalId || task._id}\nname: ${task.name}\nproject: ${task.project}\ndate: ${new Date(task.workDate || task.createdAt).toLocaleDateString()}\nbill hours: ${task.bill?.billedHours || 0}`;
    navigator.clipboard.writeText(text);
  };


  useEffect(() => {
    apiClient
      .getStatuses()
      .then((data) => {
        if (data.success) {
          setStatuses(data.statuses || []);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const activeStatuses =
    statuses.length > 0
      ? statuses
      : [
          "inprocess",
          "dev",
          "ready for qa",
          "qa complete",
          "ready for code review",
          "code review complete",
          "complete",
          "need approval",
        ];

  const getStatusColor = (status) => {
    if (statusColors && statusColors[status]) return `${statusColors[status]} text-white border-transparent`;
    const s = (status || "").toLowerCase();
    if (statusColors && statusColors[s]) return `${statusColors[s]} text-white border-transparent`;
    if (s === "complete" || s === "completed" || s === "qa complete")
      return "bg-emerald-500/10 text-emerald-450 border-emerald-500/30";
    if (s === "inprocess" || s === "dev")
      return "bg-orange-500/10 text-orange-400 border-orange-500/30";
    if (s === "ready for qa" || s === "ready for code review")
      return "bg-amber-500/10 text-amber-400 border-amber-500/30";
    if (s === "need approval")
      return "bg-rose-500/10 text-rose-400 border-rose-500/30";
    return "bg-zinc-900 text-zinc-300 border-zinc-800";
  };

  const dateTotals = {};
  const weekTotals = {};

  tasks.forEach((t) => {
    const dateStr = t.workDate || t.createdAt;
    const dateGrp = getRelativeTimeGroup(dateStr);
    const weekGrp = getWeekRange(dateStr);

    if (!dateTotals[dateGrp])
      dateTotals[dateGrp] = { alloc: 0, bill: 0, act: 0 };
    if (weekGrp && !weekTotals[weekGrp])
      weekTotals[weekGrp] = { alloc: 0, bill: 0, act: 0 };

    dateTotals[dateGrp].alloc += Number(t.bill?.allocatedHours || 0);
    dateTotals[dateGrp].bill += Number(t.bill?.billedHours || 0);
    dateTotals[dateGrp].act += Number(t.bill?.actualHours || 0);

    if (weekGrp) {
      weekTotals[weekGrp].alloc += Number(t.bill?.allocatedHours || 0);
      weekTotals[weekGrp].bill += Number(t.bill?.billedHours || 0);
      weekTotals[weekGrp].act += Number(t.bill?.actualHours || 0);
    }
  });

  return (
    <div className="bg-[#0b0b0b] rounded-2xl border border-zinc-800/80 shadow-2xl overflow-hidden">
      {loading ? (
        <div className="py-20 text-center text-zinc-500">
          <div className="animate-spin inline-block w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full mb-3"></div>
          <p className="text-sm font-medium">Loading task data...</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="py-20 text-center text-zinc-400">
          <div className="text-center py-12">
            <p className="text-zinc-500 text-sm mb-2">
              No tasks match your current filters.
            </p>
            <p className="text-xs text-zinc-600">
              Try adjusting your filters or click &quot;New Task&quot; to create
              one.
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-zinc-950 text-zinc-400 font-bold uppercase tracking-wider border-b border-zinc-800">
                <th className="py-2.5 px-3">Task / Nickname</th>
                <th className="py-2.5 px-3">Project</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-center">
                  Hours (Alloc / Bill / Act)
                </th>
                {customCols.map((col) => (
                  <th key={col.name} className="py-2.5 px-3 text-center">
                    {col.label}
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 bg-[#070707]">
              {tasks.map((task, index) => {
                const taskDate = task.workDate || task.createdAt;
                const currentGroup = getRelativeTimeGroup(taskDate);
                const currentWeek = getWeekRange(taskDate);

                const prevTask = index > 0 ? tasks[index - 1] : null;
                const prevDate = prevTask
                  ? prevTask.workDate || prevTask.createdAt
                  : null;
                const prevGroup = prevDate
                  ? getRelativeTimeGroup(prevDate)
                  : null;
                const prevWeek = prevDate ? getWeekRange(prevDate) : null;

                const showWeek = currentWeek && currentWeek !== prevWeek;
                const showSeparator = currentGroup !== prevGroup;
                const statusColor = getStatusColor(task.status);

                // Parse clickupId to get last slug and full url
                const hasClickup = !!task.clickupId;
                let clickupLabel = "";
                let clickupUrl = "";
                if (hasClickup) {
                  const idStr = task.clickupId.trim();
                  clickupLabel = idStr.includes("/")
                    ? idStr.split("/").filter(Boolean).pop()
                    : idStr;
                  clickupUrl = idStr.startsWith("http")
                    ? idStr
                    : `https://app.clickup.com/t/${idStr}`;
                }

                return (
                  <React.Fragment key={task._id}>
                    {showWeek && (
                      <tr className="bg-zinc-900/80">
                        <td
                          colSpan={6 + customCols.length}
                          className="py-2.5 px-3 border-b border-zinc-800 font-bold uppercase text-[10px] tracking-wider text-zinc-500"
                        >
                          Week of {currentWeek}{" "}
                          <span className="ml-4 font-normal text-[10px] text-zinc-400" title="Allocated / Billed / Actual">
                            Alloc: {weekTotals[currentWeek].alloc.toFixed(2)}h |
                            Bill: {weekTotals[currentWeek].bill.toFixed(2)}h |
                            Act: {weekTotals[currentWeek].act.toFixed(2)}h
                          </span>
                        </td>
                      </tr>
                    )}
                    {showSeparator && (
                      <tr className="bg-black">
                        <td
                          colSpan={6 + customCols.length}
                          className="py-2.5 px-4 text-xs font-black tracking-widest uppercase text-orange-500 border-y border-orange-500/20 bg-gradient-to-r from-orange-500/10 to-transparent"
                        >
                          {currentGroup}{" "}
                          <span className="ml-4 font-normal text-[10px] text-zinc-400">
                            Alloc: {dateTotals[currentGroup].alloc.toFixed(2)}h
                            | Bill: {dateTotals[currentGroup].bill.toFixed(2)}h
                            | Act: {dateTotals[currentGroup].act.toFixed(2)}h
                          </span>
                        </td>
                      </tr>
                    )}
                    <tr className="hover:bg-zinc-900/40 transition-colors group">
                      {/* Task Details */}
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/${orgId}/${userId}/${task._originalId || task._id}`}
                            className="font-bold text-zinc-100 text-xs hover:text-orange-450 transition-colors"
                          >
                            {task.name}
                          </Link>
                          {hasClickup && (
                            <a
                              href={clickupUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[9px] font-mono font-bold bg-orange-500/10 text-orange-400 hover:bg-orange-500 hover:text-black px-1.5 py-0.2 rounded border border-orange-500/20 transition flex items-center gap-1 shrink-0"
                              title={`Open ClickUp: ${clickupLabel}`}
                            >
                              <ExternalLink className="w-2.5 h-2.5" />
                              <span>{clickupLabel}</span>
                            </a>
                          )}
                        </div>
                        <div className="text-[10px] text-zinc-500 font-mono mt-0.5 flex items-center gap-2">
                          <span>
                            Nick:{" "}
                            <strong className="text-zinc-300">
                              {task.nickName || "N/A"}
                            </strong>
                          </span>
                          {task.user && (
                            <span className="text-[9px] bg-zinc-900 px-1 py-0.2 rounded text-zinc-400">
                              by {task.user}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Project Name (Clickable link) + Project Text Copy Button */}
                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/${orgId}/${userId}/project/${encodeURIComponent(task.project)}`}
                            className="text-xs font-semibold text-zinc-200 bg-black hover:bg-zinc-900 hover:text-white px-2 py-0.5 rounded-md border border-zinc-800/80 transition-colors inline-flex items-center gap-1"
                            title={`View workspace tasks for project "${task.project}"`}
                          >
                            <Folder className="w-3 h-3 text-zinc-400" />
                            <span>{task.project}</span>
                          </Link>
                          <button
                            onClick={() => handleCopyTaskDetails(task)}
                            title={`Copy details for task "${task.name}" as text`}
                            className="opacity-0 group-hover:opacity-100 text-[9px] bg-zinc-900 hover:bg-orange-600 text-zinc-300 hover:text-white p-0.5 px-1 rounded transition inline-flex items-center gap-1"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            <span>Copy</span>
                          </button>
                        </div>
                      </td>

                      <td className="py-2 px-2.5">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            handleQuickStatusChange(task._id, e.target.value)
                          }
                          className={`text-xs font-semibold px-2 py-0.5 rounded-md border focus:outline-none cursor-pointer ${statusColor} bg-black`}
                        >
                          {activeStatuses.map((s) => (
                            <option
                              key={s}
                              value={s}
                              className="bg-black text-zinc-200"
                            >
                              {s.toUpperCase()}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Hours breakdown */}
                      <td className="py-2 px-2.5 text-center font-mono">
                        <div className="flex items-center justify-center gap-1 text-[10px]">
                          <span
                            className="text-orange-400 font-bold"
                            title="Allocated Hours"
                          >
                            {task.bill?.allocatedHours || 0}h
                          </span>
                          <span className="text-zinc-700">/</span>
                          <span
                            className="text-amber-400 font-bold"
                            title="Billed Hours"
                          >
                            {task.bill?.billedHours || 0}h
                          </span>
                          <span className="text-zinc-700">/</span>
                          <span
                            className="text-yellow-500 font-bold"
                            title="Actual Hours"
                          >
                            {task.bill?.actualHours || 0}h
                          </span>
                        </div>
                      </td>

                      {customCols.map((col) => {
                        const val =
                          task.dynamicValues?.[col.name] ??
                          task[col.name] ??
                          "N/A";
                        const displayVal =
                          typeof val === "boolean"
                            ? val
                              ? "Yes"
                              : "No"
                            : String(val);
                        return (
                          <td
                            key={col.name}
                            className="py-2 px-2.5 text-center"
                          >
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md font-semibold text-[9px] ${
                                col.name === "source"
                                  ? val === "fluent"
                                    ? "bg-amber-500/10 text-amber-300 border border-amber-500/20"
                                    : "bg-orange-500/10 text-orange-300 border border-orange-500/20"
                                  : col.name === "typeOfWork"
                                    ? val === "qa"
                                      ? "bg-amber-500/10 text-amber-300 border border-amber-500/20"
                                      : "bg-zinc-900 text-zinc-350 border border-zinc-800"
                                    : "bg-zinc-900 text-zinc-300 border border-zinc-800"
                              }`}
                            >
                              {displayVal}
                            </span>
                          </td>
                        );
                      })}

                      {/* Action buttons */}
                      <td className="py-2 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(task)}
                            className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white p-1 rounded-md border border-zinc-800 transition flex items-center justify-center"
                            title="Edit task"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDelete(task._id)}
                            disabled={deletingId === task._id}
                            className="bg-zinc-900 hover:bg-red-500/20 text-zinc-300 hover:text-red-400 p-1 rounded-md border border-zinc-800 transition flex items-center justify-center disabled:opacity-50"
                            title="Delete task"
                          >
                            {deletingId === task._id ? <Loader className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
