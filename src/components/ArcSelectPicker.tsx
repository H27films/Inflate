import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown, Plus } from 'lucide-react';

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

interface DropdownPosition {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  placement: 'bottom' | 'top';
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
  const listboxId = useId();
  const prefersReducedMotion = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<DropdownPosition | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const displayLabel = selectedOption?.label ?? (value || placeholder);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;

    const minMenuWidth = mono ? 176 : 200;
    const desiredWidth = Math.min(Math.max(rect.width, minMenuWidth), viewportW - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, viewportW - desiredWidth - margin));

    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const estimatedHeight = Math.min(options.length * 40 + 16, 232);
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    if (openUpward) {
      setPosition({
        left,
        width: desiredWidth,
        bottom: viewportH - rect.top + 6,
        placement: 'top',
      });
    } else {
      setPosition({
        left,
        width: desiredWidth,
        top: rect.bottom + 6,
        placement: 'bottom',
      });
    }
  }, [mono, options.length]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  const closePicker = useCallback(() => {
    setIsOpen(false);
  }, []);

  const togglePicker = useCallback(() => {
    setIsOpen((prev) => {
      if (!prev) {
        updatePosition();
      }
      return !prev;
    });
  }, [updatePosition]);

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

    const onViewportChange = (e: Event) => {
      if (
        e.type === 'scroll' &&
        menuRef.current &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
      ) {
        return;
      }
      updatePosition();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [closePicker, isOpen, updatePosition]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={togglePicker}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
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
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#5E646A] shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && position && (
              <div
                key="anchored-select-layer"
                onClick={(e) => {
                  e.stopPropagation();
                  closePicker();
                }}
                className="fixed inset-0 z-[80]"
              >
                <motion.div
                  ref={menuRef}
                  id={listboxId}
                  role="listbox"
                  aria-label={label || 'Options'}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          scale: 0.97,
                          y: position.placement === 'top' ? 4 : -4,
                        }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 1, scale: 1, y: 0 }
                  }
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          scale: 0.97,
                          y: position.placement === 'top' ? 4 : -4,
                        }
                  }
                  transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    position: 'fixed',
                    left: position.left,
                    width: position.width,
                    ...(position.top !== undefined ? { top: position.top } : {}),
                    ...(position.bottom !== undefined ? { bottom: position.bottom } : {}),
                    transformOrigin:
                      position.placement === 'top' ? 'bottom center' : 'top center',
                  }}
                  className="rounded-2xl bg-[#F2F1EE] text-[#111315] p-1.5 border border-black/8 shadow-[0_14px_32px_rgba(17,19,21,0.16)] select-none"
                >
                  <div className="space-y-1 max-h-[220px] overflow-y-auto no-scrollbar">
                    {options.map((opt) => {
                      const isSelected = opt.value === value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelect(opt.value)}
                          className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-[9px] flex items-center justify-between gap-2 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] ${
                            isSelected
                              ? 'bg-[#191A1C] text-white shadow-[0_2px_6px_rgba(17,19,21,0.18)]'
                              : opt.isAction
                                ? 'bg-white/70 text-[#111315] hover:bg-white shadow-[0_1px_2px_rgba(17,19,21,0.03)] active:scale-[0.985]'
                                : 'bg-white text-[#111315] hover:bg-white/80 shadow-[0_1px_2px_rgba(17,19,21,0.03)] active:scale-[0.985]'
                          }`}
                        >
                          <span
                            className={`text-[12px] leading-tight truncate ${
                              opt.isAction ? 'font-semibold' : 'font-medium'
                            } ${mono && !opt.isAction ? 'font-mono tabular-nums' : ''}`}
                          >
                            {opt.label}
                          </span>
                          {isSelected ? (
                            <Check className="w-3 h-3 text-white shrink-0" />
                          ) : opt.isAction ? (
                            <Plus className="w-3 h-3 text-[#5E646A] shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
