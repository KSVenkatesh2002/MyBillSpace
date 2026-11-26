"use client";

import { useState, useEffect } from "react";
import { Settings, RefreshCw, Trash2, Plus } from "lucide-react";
import SectionCard from "@/components/SectionCard";
import Select from "@/components/Select";
import { CONFIG } from "@/lib/config";
import { COLOR_STYLES_MAP } from "@/lib/utils/statusColors";

export default function StatusConfig({ statuses = [], statusColors = {}, onSave, saving }) {
  const [statusList, setStatusList] = useState([]);
  const [colors, setColors] = useState({});
  const [newStatus, setNewStatus] = useState('');

  useEffect(() => {
    setStatusList(statuses);
  }, [statuses]);

  useEffect(() => {
    setColors(statusColors);
  }, [statusColors]);

  const handleColorChange = (status, colorValue) => {
    setColors(prev => ({ ...prev, [status]: colorValue }));
  };

  const handleAddStatus = (e) => {
    e.preventDefault();
    const val = newStatus.trim().toLowerCase();
    if (!val) return;
    if (statusList.some(s => s.toLowerCase() === val)) return;
    setStatusList(prev => [...prev, val]);
    setColors(prev => ({ ...prev, [val]: 'bg-zinc-500' }));
    setNewStatus('');
  };

  const handleRemoveStatus = (statusToRemove) => {
    setStatusList(prev => prev.filter(s => s !== statusToRemove));
  };

  const handleSave = () => {
    onSave(colors, statusList);
  };

  const colorOptions = CONFIG.COLOR_OPTIONS.map(opt => {
    const style = COLOR_STYLES_MAP[opt.value] || {
      bg: 'bg-zinc-500/20',
      text: 'text-zinc-300',
      border: 'border-zinc-500/30',
      dot: opt.value
    };
    return {
      value: opt.value,
      label: opt.label,
      dot: opt.value,
      bg: style.bg,
      text: style.text,
      border: style.border
    };
  });

  return (
    <SectionCard>
      <div>
        <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-3 border-b border-zinc-800 flex items-center gap-2">
          <Settings className="w-4 h-4 text-orange-500" />
          <span>Status & Color Configuration</span>
        </h3>
        <p className="text-[10.5px] text-zinc-400 mt-1">
          Add custom statuses and assign distinct colors for your organization.
        </p>
      </div>

      <div className="space-y-3 mt-3">
        {/* Add custom status form */}
        <form onSubmit={handleAddStatus} className="flex gap-2">
          <input
            type="text"
            placeholder="New custom status name..."
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            className="flex-1 bg-black border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-orange-500 transition"
          />
          <button
            type="submit"
            disabled={!newStatus.trim()}
            className="bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50 flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5 text-orange-400" />
            Add Status
          </button>
        </form>

        <div className="max-h-80 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
          {statusList.length === 0 ? (
            <div className="text-center py-6 text-zinc-500 text-xs">
              No statuses available.
            </div>
          ) : (
            statusList.map((status) => {
              const currentColor = colors[status] || 'bg-zinc-500';
              const style = COLOR_STYLES_MAP[currentColor] || {
                bg: 'bg-zinc-500/20',
                text: 'text-zinc-300',
                border: 'border-zinc-500/30',
                dot: currentColor
              };

              return (
                <div key={status} className="p-2 bg-black border border-zinc-800 rounded-lg flex items-center justify-between gap-2.5 group transition hover:border-zinc-700">
                  <div className="flex items-center gap-2 truncate">
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider border flex items-center gap-1.5 ${style.bg} ${style.text} ${style.border}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${style.dot} shrink-0`} />
                      <span className="truncate">{status}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Select
                      value={currentColor}
                      onChange={(e) => handleColorChange(status, e.target.value)}
                      options={colorOptions}
                      className="min-w-[125px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveStatus(status)}
                      className="p-1 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition"
                      title="Remove Status"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs py-2 rounded-lg transition shadow-md shadow-orange-600/20 disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
        >
          {saving ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Statuses & Colors"
          )}
        </button>
      </div>
    </SectionCard>
  );
}
