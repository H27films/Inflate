import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';

export interface ArcSelectOption {
  value: string;
  label: string;
  isAction?: boolean;
}

interface ArcSelectPickerProps {
  value: string;
  options: ArcSelectOption[];
  onChange: (nextValue: string) => void;
  label?: string;
  placeholder?: string;
  buttonClassName?: string;
  ariaLabel?: string;
  mono?: boolean;
}

export const ArcSelectPicker: React.FC<ArcSelectPickerProps> = ({
  value,
  options,
  onChange,
  label,
  placeholder = 'Select...',
  buttonClassName,
  ariaLabel,
  mono = false,
}) => {
  const headingId = useId();
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const displayLabel = selectedOption?.label ?? (value || placeholder);

  const openPicker = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closePicker = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleSelect = useCallback(
    (nextValue: string) => {
      onChange(nextValue);
      closePicker();
    },
    [closePicker, onChange]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePicker();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closePicker, isOpen]);

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={
          ariaLabel || (label ? `${label}: ${displayLabel}` : `Select: ${displayLabel}`)
        }
        className={
          buttonClassName ||
          `mt-1 w-full h-11 px-3 rounded-xl bg-[#F3F4F2] border border-black/8 text-xs ${
            mono ? 'font-mono' : ''
          } text-[#111315] flex items-center justify-between gap-2 hover:border-black/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] transition-colors cursor-pointer`
        }
      >
        <span className={`truncate font-medium ${mono ? 'tabular-nums' : ''}`}>
          {displayLabel}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[#5E646A] shrink-0" />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                key="compact-select-picker-backdrop"
                role="dialog"
                aria-modal="true"
                aria-labelledby={headingId}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                onClick={(e) => {
                  e.stopPropagation();
                  closePicker();
                }}
                className="fixed inset-0 z-[80] flex items-center justify-center px-4 py-6 bg-[#111315]/28 backdrop-blur-[3px]"
              >
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.96, y: 6 }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 1, scale: 1, y: 0 }
                  }
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.96, y: 6 }
                  }
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[312px] rounded-2xl bg-[#F2F1EE] text-[#111315] p-3.5 border border-black/8 shadow-[0_18px_42px_rgba(17,19,21,0.18)] select-none"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5">
                    <span
                      id={headingId}
                      className="px-1 font-display text-[15px] font-medium tracking-tight text-[#111315] truncate"
                    >
                      {label || 'Select option'}
                    </span>

                    <button
                      type="button"
                      onClick={closePicker}
                      aria-label="Close selector"
                      className="w-7 h-7 rounded-lg bg-white/85 hover:bg-white text-[#111315] shadow-[0_1px_2px_rgba(17,19,21,0.04)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div
                    role="listbox"
                    aria-labelledby={headingId}
                    className="space-y-1.5 max-h-[52dvh] overflow-y-auto no-scrollbar"
                  >
                    {options.map((opt) => {
                      const isSelected = opt.value === value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelect(opt.value)}
                          className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-[10px] flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] ${
                            isSelected
                              ? 'bg-[#191A1C] text-white shadow-[0_4px_10px_rgba(17,19,21,0.2)]'
                              : opt.isAction
                                ? 'bg-white/65 text-[#111315] hover:bg-white shadow-[0_1px_2px_rgba(17,19,21,0.03)] active:scale-[0.985]'
                                : 'bg-white text-[#111315] hover:bg-white/80 shadow-[0_1px_2px_rgba(17,19,21,0.03)] active:scale-[0.985]'
                          }`}
                        >
                          <span
                            className={`text-[13px] leading-snug ${
                              opt.isAction ? 'font-semibold' : 'font-medium'
                            } ${mono && !opt.isAction ? 'font-mono tabular-nums' : ''}`}
                          >
                            {opt.label}
                          </span>
                          {isSelected ? (
                            <Check className="w-3.5 h-3.5 text-white shrink-0" />
                          ) : opt.isAction ? (
                            <Plus className="w-3.5 h-3.5 text-[#5E646A] shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
