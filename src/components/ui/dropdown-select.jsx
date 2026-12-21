import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function DropdownSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Pilih opsi',
  className = '',
  triggerClassName = '',
  contentClassName = '',
  align = 'left',
  placement = 'bottom',
  disabled = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const selectedItemRef = useRef(null);

  // Normalize options: allow either primitives or objects { value, label, icon, badge }
  const normalizedOptions = options.map((opt) => {
    if (typeof opt === 'object' && opt !== null) {
      return {
        value: opt.value,
        label: opt.label !== undefined ? opt.label : opt.value,
        icon: opt.icon,
        badge: opt.badge
      };
    }
    return { value: opt, label: String(opt) };
  });

  const selectedOption = normalizedOptions.find(
    (opt) => String(opt.value) === String(value)
  );

  // Auto-scroll to selected item when opened
  useEffect(() => {
    if (isOpen && selectedItemRef.current) {
      selectedItemRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen]);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (val) => {
    onChange(val);
    setIsOpen(false);
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full min-h-[42px] bg-slate-50 hover:bg-white border rounded-xl pl-3.5 pr-4 py-2.5 text-xs font-semibold tracking-normal text-slate-800 flex items-center justify-between gap-3 transition shadow-2xs active:scale-[0.99] ${
          isOpen
            ? 'border-red-400 ring-2 ring-red-500/15 bg-white'
            : 'border-slate-200 hover:border-slate-300'
        } focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-400 ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        } ${triggerClassName}`}
      >
        <span className="truncate flex items-center gap-2 text-left min-w-0">
          {selectedOption ? (
            <>
              {selectedOption.icon && <span>{selectedOption.icon}</span>}
              <span className="tracking-tight truncate">{selectedOption.label}</span>
              {selectedOption.badge && (
                <span className="text-[10px] tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold tabular-nums">
                  {selectedOption.badge}
                </span>
              )}
            </>
          ) : (
            <span className="text-slate-400 font-normal tracking-normal">{placeholder}</span>
          )}
        </span>

        <ChevronDown
          className={`w-4 h-4 shrink-0 mr-0.5 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-red-600' : 'text-slate-400'
          }`}
        />
      </button>

      {/* Floating Popover Menu */}
      {isOpen && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${
            placement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } z-50 min-w-full w-full bg-white rounded-2xl p-1.5 shadow-xl border border-slate-200/90 animate-in fade-in zoom-in-95 duration-150 select-none max-h-64 overflow-y-auto ${contentClassName}`}
        >
          {normalizedOptions.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-slate-400 text-center font-medium">
              Tidak ada pilihan
            </div>
          ) : (
            <div className="space-y-0.5">
              {normalizedOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);

                return (
                  <button
                    key={String(opt.value)}
                    ref={isSelected ? selectedItemRef : null}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full min-h-[40px] px-3.5 py-2.5 rounded-xl text-xs font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer active:scale-[0.99] ${
                      isSelected
                        ? 'bg-slate-900 text-white font-bold shadow-2xs'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {opt.icon && <span>{opt.icon}</span>}
                      <span className="truncate tracking-tight">{opt.label}</span>
                      {opt.badge && (
                        <span className={`text-[10px] tracking-wider px-2 py-0.5 rounded-md font-bold tabular-nums ${
                          isSelected ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {opt.badge}
                        </span>
                      )}
                    </span>

                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-white shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
