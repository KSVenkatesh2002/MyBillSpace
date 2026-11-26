'use client';

import { useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RotateCcw } from 'lucide-react';
import FilterToggle from './FilterToggle';
import Select from './Select';
import {
  setFilterSource,
  setFilterType,
  setFilterProject,
  setFilterTimeframe,
  updateCustomFilter,
  resetFilters
} from '@/lib/store/taskSlice';

export default function FilterControls(props) {
  const dispatch = useDispatch();

  const storeDynamicFields = useSelector((state) => state.org.dynamicFields);
  const storeTasks = useSelector((state) => state.tasks.tasks);
  const storeFilterSource = useSelector((state) => state.tasks.filterSource);
  const storeFilterType = useSelector((state) => state.tasks.filterType);
  const storeFilterProject = useSelector((state) => state.tasks.filterProject);
  const storeFilterTimeframe = useSelector((state) => state.tasks.filterTimeframe);
  const storeCustomFilters = useSelector((state) => state.tasks.customFilters);

  const dynamicFields = props.dynamicFields || storeDynamicFields || [];
  const filterSource = props.filterSource ?? storeFilterSource;
  const filterType = props.filterType ?? storeFilterType;
  const filterProject = props.filterProject ?? storeFilterProject;
  const filterTimeframe = props.filterTimeframe ?? storeFilterTimeframe;
  const customFilters = props.customFilters || storeCustomFilters || {};
  const tasksLength = props.tasksLength ?? storeTasks.length;

  const handleProjectChange = (val) => {
    if (props.setFilterProject) props.setFilterProject(val);
    else dispatch(setFilterProject(val));
  };

  const handleTimeframeChange = (val) => {
    if (props.setFilterTimeframe) props.setFilterTimeframe(val);
    else dispatch(setFilterTimeframe(val));
  };

  const handleCustomFilterChange = (key, val) => {
    if (props.setCustomFilters) {
      props.setCustomFilters((prev) => ({ ...prev, [key]: val }));
    } else {
      dispatch(updateCustomFilter({ key, value: val }));
      if (key === 'source') dispatch(setFilterSource(val || 'all'));
      if (key === 'typeOfWork') dispatch(setFilterType(val || 'all'));
    }
  };

  const projectField = dynamicFields.find((f) => f.name === 'project');

  const projectOptions = useMemo(() => {
    const opts = new Set(props.uniqueProjects || storeTasks.map((t) => t.project).filter(Boolean));
    if (projectField?.options) {
      projectField.options.forEach((opt) => opts.add(opt));
    }
    return Array.from(opts);
  }, [props.uniqueProjects, storeTasks, projectField]);

  const hasActiveSidebarFilters = useMemo(() => {
    if (filterProject && filterProject !== 'all') return true;
    if (filterTimeframe && filterTimeframe !== 'all') return true;
    if (filterSource && filterSource !== 'all') return true;
    if (filterType && filterType !== 'all') return true;
    return Object.entries(customFilters || {}).some(
      ([k, v]) => k !== 'startDate' && k !== 'endDate' && v && v !== 'all'
    );
  }, [filterProject, filterTimeframe, filterSource, filterType, customFilters]);

  return (
    <div className={`${props.isSidebar ? 'flex flex-col gap-3' : 'bg-[#0b0b0b] p-3 rounded-xl border border-zinc-800/80 mb-4 flex flex-wrap items-center justify-between gap-3'} transition-opacity ${props.loading ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
      <div className={`flex gap-2.5 ${props.isSidebar ? 'flex-col items-stretch w-full' : 'flex-wrap items-center'}`}>
        {/* Dynamic Custom Filters */}
        {dynamicFields
          .filter((f) => {
            if (f.name === 'project') return false;
            return !f.displayLocation || f.displayLocation === 'filter_only' || f.displayLocation === 'both_and_filter';
          })
          .map((field) => {
            const value = customFilters[field.name] || 'all';
            const onChange = (val) => handleCustomFilterChange(field.name, val);

            if (field.type === 'text') {
              return (
                <div key={field.name} className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider ml-1">
                    {field.label}
                  </span>
                  <input
                    type="text"
                    placeholder={`Search ${field.label}...`}
                    value={value === 'all' ? '' : value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`bg-black border border-zinc-800 text-xs text-white px-3 py-1.5 rounded-lg focus:outline-none focus:border-orange-500 placeholder-zinc-700 ${props.isSidebar ? 'w-full' : 'w-48'}`}
                  />
                </div>
              );
            }

            if (field.type === 'dropdown') {
              const options = [
                { value: 'all', label: 'All' },
                ...Array.from(new Set(field.options || [])).map(opt => ({
                  value: opt,
                  label: opt.charAt(0).toUpperCase() + opt.slice(1)
                }))
              ];

              return (
                <Select
                  key={field.name}
                  label={field.label}
                  value={value}
                  options={options}
                  onChange={(e) => onChange(e.target.value)}
                />
              );
            }

            if (field.type === 'toggle' || field.type === 'checkbox') {
              const options = [
                { value: 'all', label: 'Any' },
                { value: 'true', label: 'Yes / Checked' },
                { value: 'false', label: 'No / Unchecked' }
              ];

              return (
                <Select
                  key={field.name}
                  label={field.label}
                  value={value}
                  options={options}
                  onChange={(e) => onChange(e.target.value)}
                />
              );
            }

            const options = [
              { id: 'all', label: 'All' },
              ...(field.options || []).map((opt) => ({
                id: opt,
                label: opt.charAt(0).toUpperCase() + opt.slice(1)
              }))
            ];

            return (
              <FilterToggle
                key={field.name}
                label={field.label}
                value={value}
                options={options}
                onChange={onChange}
              />
            );
          })}

        {/* Project Filter */}
        <Select
          label="Project"
          value={filterProject}
          onChange={(e) => handleProjectChange(e.target.value)}
          options={[
            { value: 'all', label: 'All Projects' },
            ...projectOptions.map(p => ({ value: p, label: p }))
          ]}
        />

        {/* Timeframe Filter */}
        <Select
          label="Timeframe"
          value={filterTimeframe}
          onChange={(e) => handleTimeframeChange(e.target.value)}
          options={[
            { value: 'all', label: 'All Time' },
            { value: '1w', label: 'Past 1 Week' },
            { value: '1m', label: 'Past 1 Month' }
          ]}
        />
      </div>

      {!props.isSidebar && (
        <div className="text-xs text-zinc-400 font-medium">
          Showing <span className="text-white font-bold">{tasksLength}</span> tasks
        </div>
      )}

      {props.isSidebar && hasActiveSidebarFilters && (
        <button
          type="button"
          onClick={() => dispatch(resetFilters())}
          className="mt-2 w-full flex items-center justify-center gap-2 text-[11px] font-bold text-orange-400 bg-orange-500/10 border border-orange-500/20 hover:bg-orange-500/20 hover:text-orange-300 px-3 py-2 rounded-xl transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      )}
    </div>
  );
}
