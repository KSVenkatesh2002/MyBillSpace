import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function Select({
  label,
  value,
  onChange,
  options = [],
  children,
  className = '',
  containerClassName = '',
  placeholder = 'Select...'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = () => {
    if (!isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      if (spaceBelow < 220 && rect.top > spaceBelow) {
        setOpenUpward(true);
      } else {
        setOpenUpward(false);
      }
    }
    setIsOpen(!isOpen);
  };

  // Parse options from children if passed as React <option> elements
  const parsedOptions = useMemo(() => {
    if (options && options.length > 0) return options;
    if (children) {
      return React.Children.map(children, (child) => {
        if (!child || !child.props) return null;
        if (child.type === 'option') {
          return {
            value: child.props.value,
            label: child.props.children,
            className: child.props.className,
            disabled: child.props.disabled
          };
        }
        return null;
      }).filter(Boolean);
    }
    return [];
  }, [options, children]);

  const handleSelect = (optValue, disabled) => {
    if (disabled) return;
    if (onChange) {
      onChange({ target: { value: optValue } });
    }
    setIsOpen(false);
  };

  const selectedOption = parsedOptions?.find(
    (opt) => String(opt.value ?? '').toLowerCase().trim() === String(value ?? '').toLowerCase().trim()
  );

  return (
    <div className={`relative ${containerClassName}`} ref={dropdownRef}>
      {label && (
        <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        {/* Trigger Button */}
        <button
          type="button"
          onClick={handleToggle}
          className={`w-full text-left rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-orange-500 cursor-pointer flex justify-between items-center transition-all ${
            selectedOption && (selectedOption.bg || selectedOption.dot)
              ? `${selectedOption.bg || 'bg-black'} ${selectedOption.text || 'text-zinc-200'} border ${selectedOption.border || 'border-zinc-800'} font-semibold`
              : 'bg-black border border-zinc-800 text-zinc-200 hover:border-zinc-700'
          } ${className}`}
        >
          <div className="flex items-center gap-2 truncate">
            {selectedOption?.dot && (
              <span className={`w-2 h-2 rounded-full shrink-0 ${selectedOption.dot}`} />
            )}
            <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
          </div>
          <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 shrink-0 ml-2 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className={`absolute z-50 ${openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'} w-full min-w-[160px] bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl max-h-52 overflow-y-auto p-1.5 animate-in fade-in zoom-in-95 duration-100 space-y-1 custom-scrollbar`}>
            {parsedOptions.length === 0 ? (
              <div className="px-2.5 py-1.5 text-xs text-zinc-500 text-center">No options</div>
            ) : (
              parsedOptions.map((opt, idx) => {
                const isSelected = String(value ?? '').toLowerCase().trim() === String(opt.value ?? '').toLowerCase().trim();
                const hasCustomColor = opt.bg || opt.text || opt.border;

                return (
                  <div
                    key={opt.id ?? `${opt.value}-${idx}`}
                    onClick={() => handleSelect(opt.value, opt.disabled)}
                    className={`px-2.5 py-1.5 text-xs cursor-pointer flex items-center justify-between rounded-lg transition-all border ${
                      opt.disabled
                        ? 'opacity-40 cursor-not-allowed border-transparent'
                        : hasCustomColor
                        ? `${opt.bg || 'bg-zinc-900'} ${opt.text || 'text-zinc-200'} ${opt.border || 'border-zinc-800'} ${
                            isSelected ? 'ring-1 ring-white/30 font-bold shadow-sm' : 'hover:brightness-125'
                          }`
                        : isSelected
                        ? 'bg-zinc-800 text-white border-zinc-700 font-semibold'
                        : 'bg-zinc-900/60 text-zinc-300 border-transparent hover:bg-zinc-800/80 hover:text-white'
                    } ${opt.className || ''}`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {opt.dot && (
                        <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dot} shadow-sm`} />
                      )}
                      <span className="truncate">{opt.label}</span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0 ml-2 opacity-90" />}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
