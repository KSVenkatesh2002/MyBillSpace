'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { Folder, Clock, CheckCircle, ArrowLeft, User } from 'lucide-react';
import Link from 'next/link';
import { useSelector } from 'react-redux';

function ProjectTaskList({ projectName }) {
  const { data: orgConfigData } = useQuery({
    queryKey: ['orgConfig'],
    queryFn: async () => {
      const res = await apiClient.getOrganizationConfig();
      return res?.organization?.enabledFields?.statusColors || {};
    }
  });
  const statusColors = orgConfigData || {};

  const currentUser = useSelector((state) => state.auth?.currentUser);
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';

  const getStatusColor = (st) => {
    if (statusColors && statusColors[st]) return `${statusColors[st]} text-white border-transparent`;
    const s = (st || "").toLowerCase();
    if (statusColors && statusColors[s]) return `${statusColors[s]} text-white border-transparent`;
    if (s === "complete" || s === "completed" || s === "qa complete")
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
    if (s === "inprocess" || s === "dev")
      return "bg-orange-500/10 text-orange-400 border-orange-500/30";
    return "bg-zinc-900 text-zinc-400 border-zinc-800";
  };

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status } = useInfiniteQuery({
    queryKey: ['tasks', projectName],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await apiClient.getTasks({ project: projectName, scope: 'org', page: pageParam, limit: 5 });
      return response;
    },
    getNextPageParam: (lastPage, allPages) => {
      return lastPage?.hasMore ? allPages.length + 1 : undefined;
    },
  });

  if (status === 'pending') {
    return <div className="p-6 text-center text-zinc-500 text-xs">Loading organization tasks for &quot;{projectName}&quot;...</div>;
  }

  if (status === 'error') {
    return <div className="p-6 text-center text-rose-500 text-xs">Error loading tasks for this project.</div>;
  }

  const tasks = data?.pages?.flatMap(page => page.tasks || []) || [];

  if (tasks.length === 0) {
    return <div className="p-6 text-center text-zinc-500 text-xs">No tasks found for &quot;{projectName}&quot;.</div>;
  }

  return (
    <div className="space-y-2">
      {tasks.map(task => (
        <div key={task._id} className="p-2.5 bg-zinc-950 border border-zinc-800 rounded-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {task.status === 'completed' || task.status === 'complete' || task.status === 'done' ? (
              <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-150 truncate">{task.name}</p>
              <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${getStatusColor(task.status)}`}>
                  {task.status}
                </span>
                {isAdmin && (
                  <span className="text-zinc-400 flex items-center gap-1 font-medium">
                    <User className="w-3 h-3 text-orange-400" />
                    <span>Worked by: <strong className="text-zinc-200">{task.user || task.author_name || task.email || 'Unknown User'}</strong></span>
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="text-right font-mono text-[11px] text-zinc-400 shrink-0">
            <span className="text-orange-400 font-bold">{task.bill?.billedHours || 0}h</span> billed
          </div>
        </div>
      ))}
      
      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="mt-2 w-full py-1.5 text-xs font-semibold text-orange-400 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 rounded-lg transition"
        >
          {isFetchingNextPage ? 'Loading more...' : 'Load More (5)'}
        </button>
      )}
    </div>
  );
}

export default function ProjectsPage() {
  const { orgId, userId } = useParams();
  const [selectedProject, setSelectedProject] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await apiClient.getProjects();
      if (!response.success) throw new Error('Failed to load projects');
      return response.projects;
    }
  });

  const projectsList = Array.isArray(data) ? data : (data?.projects || []);

  useEffect(() => {
    if (projectsList.length > 0 && !selectedProject) {
      setSelectedProject(projectsList[0]);
    }
  }, [projectsList, selectedProject]);

  return (
    <div className="flex flex-col gap-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="p-3.5 border border-zinc-800 bg-zinc-950/60 rounded-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={`/${orgId}/${userId}`}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400">
            <Folder className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-bold flex items-center gap-2 text-white">
              Organization Projects
            </h1>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Select a project from the dropdown to view organization-wide tasks & user assignments
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12 text-zinc-500 text-xs">Loading projects list...</div>
        ) : isError ? (
          <div className="text-center py-12 text-rose-500 text-xs">Error loading projects.</div>
        ) : projectsList.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-xs">No organization projects found.</div>
        ) : (
          <div className="space-y-4">
            {/* Project Selection Dropdown */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 shadow-md space-y-1.5">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                Select Project
              </label>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs font-semibold text-orange-400 focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                {projectsList.map((proj) => (
                  <option key={proj} value={proj} className="bg-black text-zinc-200">
                    📂 {proj}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Project Tasks */}
            {selectedProject && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 shadow-md space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
                  <h2 className="text-xs font-bold text-white flex items-center gap-2">
                    <Folder className="w-3.5 h-3.5 text-orange-400" />
                    <span>Project: {selectedProject}</span>
                  </h2>
                  <span className="text-[10px] font-mono text-zinc-500">Org View</span>
                </div>

                <ProjectTaskList projectName={selectedProject} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
