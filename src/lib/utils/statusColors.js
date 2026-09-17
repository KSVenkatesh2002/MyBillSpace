export const COLOR_STYLES_MAP = {
  'bg-zinc-500':    { bg: 'bg-zinc-500/20', text: 'text-zinc-400', border: 'border-zinc-500/30', hoverBg: 'hover:bg-zinc-500/30', dot: 'bg-zinc-500' },
  'bg-slate-500':   { bg: 'bg-slate-500/20', text: 'text-slate-400', border: 'border-slate-500/30', hoverBg: 'hover:bg-slate-500/30', dot: 'bg-slate-500' },
  'bg-red-500':     { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30', hoverBg: 'hover:bg-red-500/30', dot: 'bg-red-500' },
  'bg-rose-500':    { bg: 'bg-rose-500/20', text: 'text-rose-400', border: 'border-rose-500/30', hoverBg: 'hover:bg-rose-500/30', dot: 'bg-rose-500' },
  'bg-orange-500':  { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/30', hoverBg: 'hover:bg-orange-500/30', dot: 'bg-orange-500' },
  'bg-amber-500':   { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30', hoverBg: 'hover:bg-amber-500/30', dot: 'bg-amber-500' },
  'bg-yellow-500':  { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30', hoverBg: 'hover:bg-yellow-500/30', dot: 'bg-yellow-500' },
  'bg-emerald-500': { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30', hoverBg: 'hover:bg-emerald-500/30', dot: 'bg-emerald-500' },
  'bg-teal-500':    { bg: 'bg-teal-500/20', text: 'text-teal-400', border: 'border-teal-500/30', hoverBg: 'hover:bg-teal-500/30', dot: 'bg-teal-500' },
  'bg-cyan-500':    { bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/30', hoverBg: 'hover:bg-cyan-500/30', dot: 'bg-cyan-500' },
  'bg-sky-500':     { bg: 'bg-sky-500/20', text: 'text-sky-400', border: 'border-sky-500/30', hoverBg: 'hover:bg-sky-500/30', dot: 'bg-sky-500' },
  'bg-blue-500':    { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30', hoverBg: 'hover:bg-blue-500/30', dot: 'bg-blue-500' },
  'bg-indigo-500':  { bg: 'bg-indigo-500/20', text: 'text-indigo-400', border: 'border-indigo-500/30', hoverBg: 'hover:bg-indigo-500/30', dot: 'bg-indigo-500' },
  'bg-violet-500':  { bg: 'bg-violet-500/20', text: 'text-violet-400', border: 'border-violet-500/30', hoverBg: 'hover:bg-violet-500/30', dot: 'bg-violet-500' },
  'bg-purple-500':  { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30', hoverBg: 'hover:bg-purple-500/30', dot: 'bg-purple-500' },
  'bg-fuchsia-500': { bg: 'bg-fuchsia-500/20', text: 'text-fuchsia-400', border: 'border-fuchsia-500/30', hoverBg: 'hover:bg-fuchsia-500/30', dot: 'bg-fuchsia-500' },
  'bg-pink-500':    { bg: 'bg-pink-500/20', text: 'text-pink-400', border: 'border-pink-500/30', hoverBg: 'hover:bg-pink-500/30', dot: 'bg-pink-500' }
};

export const DEFAULT_STATUS_COLORS = {
  inprocess:               { bg: 'bg-amber-500/20',   text: 'text-amber-400',   border: 'border-amber-500/30',   hoverBg: 'hover:bg-amber-500/30',   dot: 'bg-amber-500'   },
  dev:                     { bg: 'bg-cyan-500/20',    text: 'text-cyan-400',    border: 'border-cyan-500/30',    hoverBg: 'hover:bg-cyan-500/30',    dot: 'bg-cyan-500'    },
  'ready for dev':         { bg: 'bg-cyan-500/20',    text: 'text-cyan-400',    border: 'border-cyan-500/30',    hoverBg: 'hover:bg-cyan-500/30',    dot: 'bg-cyan-500'    },
  'ready for qa':          { bg: 'bg-blue-500/20',    text: 'text-blue-400',    border: 'border-blue-500/30',    hoverBg: 'hover:bg-blue-500/30',    dot: 'bg-blue-500'    },
  'qa done':               { bg: 'bg-zinc-500/20',    text: 'text-zinc-400',    border: 'border-zinc-500/30',    hoverBg: 'hover:bg-zinc-500/30',    dot: 'bg-zinc-500'    },
  'qa complete':           { bg: 'bg-zinc-500/20',    text: 'text-zinc-400',    border: 'border-zinc-500/30',    hoverBg: 'hover:bg-zinc-500/30',    dot: 'bg-zinc-500'    },
  'ready for code review': { bg: 'bg-purple-500/20',  text: 'text-purple-400',  border: 'border-purple-500/30',  hoverBg: 'hover:bg-purple-500/30',  dot: 'bg-purple-500'  },
  'code review done':      { bg: 'bg-zinc-500/20',    text: 'text-zinc-400',    border: 'border-zinc-500/30',    hoverBg: 'hover:bg-zinc-500/30',    dot: 'bg-zinc-500'    },
  'code review complete':  { bg: 'bg-zinc-500/20',    text: 'text-zinc-400',    border: 'border-zinc-500/30',    hoverBg: 'hover:bg-zinc-500/30',    dot: 'bg-zinc-500'    },
  complete:                { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30', hoverBg: 'hover:bg-emerald-500/30', dot: 'bg-emerald-500' },
  completed:               { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30', hoverBg: 'hover:bg-emerald-500/30', dot: 'bg-emerald-500' },
  done:                    { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30', hoverBg: 'hover:bg-emerald-500/30', dot: 'bg-emerald-500' },
  'need approval':         { bg: 'bg-rose-500/20',    text: 'text-rose-400',    border: 'border-rose-500/30',    hoverBg: 'hover:bg-rose-500/30',    dot: 'bg-rose-500'    },
  blocked:                 { bg: 'bg-red-500/20',     text: 'text-red-400',     border: 'border-red-500/30',     hoverBg: 'hover:bg-red-500/30',     dot: 'bg-red-500'     },
  pending:                 { bg: 'bg-orange-500/20',  text: 'text-orange-400',  border: 'border-orange-500/30',  hoverBg: 'hover:bg-orange-500/30',  dot: 'bg-orange-500'  },
  backlog:                 { bg: 'bg-zinc-500/20',    text: 'text-zinc-400',    border: 'border-zinc-500/30',    hoverBg: 'hover:bg-zinc-500/30',    dot: 'bg-zinc-500'    },
  'not started':           { bg: 'bg-zinc-500/20',    text: 'text-zinc-400',    border: 'border-zinc-500/30',    hoverBg: 'hover:bg-zinc-500/30',    dot: 'bg-zinc-500'    }
};

/**
 * Looks up color configuration for status, falling back to defaults.
 * @param {string} status 
 * @param {Object} customMap 
 * @returns {Object}
 */
export function getStatusColor(status, customMap) {
  const normalized = (status || '').toLowerCase().trim();
  
  if (customMap) {
    let customVal = customMap[normalized];
    if (!customVal) {
      const foundKey = Object.keys(customMap).find(k => k.toLowerCase().trim() === normalized);
      if (foundKey) {
        customVal = customMap[foundKey];
      }
    }

    if (customVal) {
      if (typeof customVal === 'string' && COLOR_STYLES_MAP[customVal]) {
        return COLOR_STYLES_MAP[customVal];
      }
      if (typeof customVal === 'object' && customVal.bg) {
        return customVal;
      }
      if (typeof customVal === 'string' && customVal.startsWith('bg-')) {
        const colorName = customVal.replace('bg-', '').replace('-500', '');
        return {
          bg: `bg-${colorName}-500/20`,
          text: `text-${colorName}-400`,
          border: `border-${colorName}-500/30`,
          hoverBg: `hover:bg-${colorName}-500/30`,
          dot: `bg-${colorName}-500`
        };
      }
    }
  }
  
  return DEFAULT_STATUS_COLORS[normalized] || {
    bg: 'bg-zinc-800/50',
    text: 'text-zinc-400',
    border: 'border-zinc-700/50',
    hoverBg: 'hover:bg-zinc-700/50',
    dot: 'bg-zinc-500'
  };
}
