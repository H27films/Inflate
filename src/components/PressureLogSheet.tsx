import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Plus,
  ChevronUp,
  ChevronDown,
  MapPin,
  Trash2,
  X,
  AlertTriangle,
  Maximize2,
  Minimize2,
  LocateFixed,
  Loader2,
  Check,
} from 'lucide-react';
import {
  CarProfile,
  CORNER_LABELS,
  CornerPressures,
  PressureLogEntry,
  TYRE_CORNERS,
  TyreCorner,
} from '../types';
import {
  detectCurrentLocationName,
  formatCompactMonthDay,
  formatDaysAgoLabel,
  formatDaysBetween,
  formatDisplayDate,
  formatRelativeDays,
  getTodayIso,
} from '../data/initialGarage';
import { ArcDatePicker } from './ArcDatePicker';

interface PressureLogSheetProps {
  car: CarProfile;
  expanded: boolean;
  onToggleExpanded: (next: boolean) => void;
  onAddLog: (entry: Omit<PressureLogEntry, 'id'>) => void;
  onEditLog: (id: string, entry: Omit<PressureLogEntry, 'id'>) => void;
  onDeleteLog: (id: string) => void;
}

const PREVIEW_LIMIT = 5;

const GLASS_WELL_CLASS =
  'bg-gradient-to-b from-[#D4D7D3]/50 via-[#E2E4E1]/48 to-[#F5F6F4]/62 backdrop-blur-md shadow-[inset_0_1.5px_3px_rgba(17,19,21,0.06),inset_0_-1px_1.5px_rgba(255,255,255,0.9)]';

const GLASS_ICON_BTN_CLASS =
  'w-9 h-9 rounded-full bg-gradient-to-b from-[#D7DAD6]/52 to-white/68 backdrop-blur-md shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.9),0_2px_6px_rgba(17,19,21,0.05)] flex items-center justify-center text-[#111315] hover:from-white/80 hover:to-white/90 transition-all shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25';

export function PressureLogSheet({
  car,
  expanded,
  onToggleExpanded,
  onAddLog,
  onEditLog,
  onDeleteLog,
}: PressureLogSheetProps) {
  const prefersReducedMotion = useReducedMotion();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAllEntries, setShowAllEntries] = useState(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const latestLog = car.pressureLogs[0] ?? null;

  const [date, setDate] = useState(getTodayIso());
  const [station, setStation] = useState('');
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [beforeInputs, setBeforeInputs] = useState<Record<TyreCorner, string>>({
    FL: '',
    FR: '',
    RL: '',
    RR: '',
  });
  const [lowCorner, setLowCorner] = useState<TyreCorner | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!expanded) {
      setShowAllEntries(false);
      setShowAddForm(false);
      setEditingId(null);
    }
  }, [expanded]);

  useEffect(() => {
    setShowAllEntries(false);
    setShowAddForm(false);
    setEditingId(null);
  }, [car.id]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setDate(getTodayIso());
    setStation('');
    setLocError(null);
    setDetectingLoc(false);
    setBeforeInputs({ FL: '', FR: '', RL: '', RR: '' });
    setLowCorner(null);
    setNote('');
    setShowAddForm(true);
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEdit = (entry: PressureLogEntry) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setStation(entry.station ?? '');
    setLocError(null);
    setDetectingLoc(false);
    const lowFallbackCorner = entry.lowTyre?.corner;
    const lowFallbackVal = entry.lowTyre?.beforeKpa;
    setBeforeInputs({
      FL:
        entry.beforePressures?.FL !== undefined
          ? String(entry.beforePressures.FL)
          : lowFallbackCorner === 'FL' && lowFallbackVal !== undefined
            ? String(lowFallbackVal)
            : '',
      FR:
        entry.beforePressures?.FR !== undefined
          ? String(entry.beforePressures.FR)
          : lowFallbackCorner === 'FR' && lowFallbackVal !== undefined
            ? String(lowFallbackVal)
            : '',
      RL:
        entry.beforePressures?.RL !== undefined
          ? String(entry.beforePressures.RL)
          : lowFallbackCorner === 'RL' && lowFallbackVal !== undefined
            ? String(lowFallbackVal)
            : '',
      RR:
        entry.beforePressures?.RR !== undefined
          ? String(entry.beforePressures.RR)
          : lowFallbackCorner === 'RR' && lowFallbackVal !== undefined
            ? String(lowFallbackVal)
            : '',
    });
    setLowCorner(entry.lowTyre?.corner ?? null);
    setNote(entry.note ?? '');
    setShowAddForm(true);
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestLocation = async () => {
    if (detectingLoc) return;
    setLocError(null);
    setDetectingLoc(true);
    try {
      const place = await detectCurrentLocationName();
      setStation(place);
    } catch (err) {
      setLocError(err instanceof Error ? err.message : 'Unable to detect location.');
    } finally {
      setDetectingLoc(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const beforePressures: Partial<CornerPressures> = {};
    TYRE_CORNERS.forEach((corner) => {
      const parsed = Number(beforeInputs[corner]);
      if (Number.isFinite(parsed) && parsed > 0) {
        beforePressures[corner] = Math.round(parsed);
      }
    });

    const resolvedLowBefore = lowCorner ? beforePressures[lowCorner] : undefined;

    const payload: Omit<PressureLogEntry, 'id'> = {
      date,
      pressures: { ...car.recommendedKpa },
      beforePressures:
        Object.keys(beforePressures).length > 0 ? beforePressures : undefined,
      source: 'manual',
      station: station.trim() || undefined,
      lowTyre:
        lowCorner !== null
          ? resolvedLowBefore !== undefined
            ? { corner: lowCorner, beforeKpa: resolvedLowBefore }
            : { corner: lowCorner }
          : undefined,
      note: note.trim() || undefined,
    };

    if (editingId) {
      onEditLog(editingId, payload);
    } else {
      onAddLog(payload);
    }
    setEditingId(null);
    setShowAddForm(false);
  };

  const hasMoreThanLimit = car.pressureLogs.length > PREVIEW_LIMIT;
  const visibleLogs =
    showAllEntries || !hasMoreThanLimit
      ? car.pressureLogs
      : car.pressureLogs.slice(0, PREVIEW_LIMIT);
  const remainingCount = Math.max(0, car.pressureLogs.length - PREVIEW_LIMIT);

  const expandedModal = (
    <AnimatePresence>
      {expanded && (
        <motion.div
          key="pressure-log-modal"
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: {
              duration: prefersReducedMotion ? 0.14 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          exit={{
            opacity: 0,
            transition: {
              duration: prefersReducedMotion ? 0.12 : 0.22,
              ease: [0.4, 0, 1, 1],
            },
          }}
          onClick={() => onToggleExpanded(false)}
          className="fixed inset-0 z-50 bg-[#E9EBE7]/45 backdrop-blur-md flex items-end sm:items-center justify-center px-3.5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-4"
        >
          <motion.section
            key="log-sheet"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { y: 44, opacity: 0, scale: 0.985 }
            }
            animate={{
              y: 0,
              opacity: 1,
              scale: 1,
              transition: {
                duration: prefersReducedMotion ? 0.14 : 0.34,
                ease: [0.22, 1, 0.36, 1],
              },
            }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    y: 36,
                    opacity: 0,
                    scale: 0.985,
                    transition: {
                      duration: 0.22,
                      ease: [0.4, 0, 1, 1],
                    },
                  }
            }
            onClick={(e) => e.stopPropagation()}
            aria-label="Tyre pressure log history"
            className={`w-full max-w-[396px] rounded-[28px] bg-gradient-to-b from-white/82 via-[#F2F3F0]/74 to-[#E7E9E6]/70 backdrop-blur-2xl shadow-[0_20px_50px_rgba(17,19,21,0.16),inset_0_1.5px_1.5px_rgba(255,255,255,0.95),inset_0_-1px_2px_rgba(17,19,21,0.05)] flex flex-col overflow-hidden ${
              showAllEntries ? 'max-h-[88dvh]' : 'max-h-[82dvh]'
            }`}
          >
            {/* Header: Pressure Log left, + & collapse down-arrow right */}
            <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onToggleExpanded(false)}
                className="flex items-baseline gap-2 min-w-0 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 rounded-lg"
              >
                <h2 className="font-display text-[16px] font-semibold tracking-tight text-[#111315] truncate">
                  Pressure Log
                </h2>
                {latestLog && (
                  <span className="text-[11px] font-medium text-[#5E646A] tabular-nums whitespace-nowrap shrink-0">
                    · {formatRelativeDays(latestLog.date)}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  aria-label="Add pressure entry"
                  title="Add pressure entry"
                  className="w-9 h-9 rounded-full bg-[#111315] text-white hover:bg-black/85 active:scale-[0.96] shadow-[0_4px_12px_rgba(17,19,21,0.18)] transition-all flex items-center justify-center shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleExpanded(false)}
                  aria-label="Collapse pressure log"
                  title="Collapse pressure log"
                  className={GLASS_ICON_BTN_CLASS}
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Form + History List */}
            <div
              ref={scrollBodyRef}
              className="border-t border-black/[0.05] flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-3"
            >
              {showAddForm && (
                <form
                  onSubmit={handleSubmit}
                  className="pb-3.5 border-b border-black/[0.06] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111315]">
                      {editingId
                        ? 'Edit pressure entry'
                        : `New pressure entry (${car.recommendedKpa.FL}/${car.recommendedKpa.RL} kPa)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(false);
                        setEditingId(null);
                      }}
                      aria-label="Close entry form"
                      className="w-7 h-7 rounded-full bg-gradient-to-b from-[#D7DAD6]/52 to-white/68 backdrop-blur-md shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.9)] flex items-center justify-center text-[#5E646A] hover:text-[#111315] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="text-[11px] font-medium text-[#5E646A] px-0.5 block">
                        Date
                      </span>
                      <ArcDatePicker
                        label="Top-up date"
                        value={date}
                        onChange={setDate}
                        buttonClassName={`mt-1 w-full h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs font-mono text-[#111315] flex items-center justify-between gap-1.5 hover:from-[#CFD3CE]/58 hover:to-white/72 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all cursor-pointer`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sheet-log-location"
                        className="text-[11px] font-medium text-[#5E646A] px-0.5 block"
                      >
                        Location
                      </label>
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          id="sheet-log-location"
                          type="text"
                          placeholder="e.g. Shell Air"
                          value={station}
                          onChange={(e) => setStation(e.target.value)}
                          className={`flex-1 min-w-0 h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs text-[#111315] placeholder:text-[#7E848A] hover:from-[#CFD3CE]/58 hover:to-white/72 focus:from-[#E5E7E4]/75 focus:to-white/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all`}
                        />
                        <button
                          type="button"
                          onClick={handleRequestLocation}
                          disabled={detectingLoc}
                          aria-label="Use current location"
                          title="Use current location"
                          className="w-10 h-10 rounded-xl bg-[#111315] text-white hover:bg-black/85 disabled:opacity-60 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          {detectingLoc ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <LocateFixed className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      {locError && (
                        <p className="mt-1 text-[10px] text-[#D9480F] leading-snug px-0.5">
                          {locError}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-[#5E646A] px-0.5 block">
                      Previous readings before top-up (kPa, optional)
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {TYRE_CORNERS.map((corner) => (
                        <label key={corner} className="block">
                          <span className="text-[10px] font-mono text-[#767C82] block text-center mb-0.5">
                            {corner}
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={3}
                            placeholder="—"
                            aria-label={`${CORNER_LABELS[corner]} previous reading kPa`}
                            value={beforeInputs[corner]}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                              setBeforeInputs((prev) => ({
                                ...prev,
                                [corner]: digits,
                              }));
                            }}
                            className={`w-full h-10 px-2 rounded-xl ${GLASS_WELL_CLASS} text-sm font-mono font-semibold tabular-nums text-[#111315] text-center placeholder:text-[#7E848A] hover:from-[#CFD3CE]/58 hover:to-white/72 focus:from-[#E5E7E4]/75 focus:to-white/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all`}
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <span className="text-[11px] font-medium text-[#5E646A]">
                        Low tyre (optional)
                      </span>
                      {lowCorner && (
                        <button
                          type="button"
                          onClick={() => setLowCorner(null)}
                          className="text-[11px] font-medium text-[#5E646A] hover:text-[#111315] cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {TYRE_CORNERS.map((corner) => {
                        const selected = lowCorner === corner;
                        return (
                          <button
                            key={corner}
                            type="button"
                            onClick={() => setLowCorner(selected ? null : corner)}
                            className={`h-9 rounded-xl font-mono text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 ${
                              selected
                                ? 'bg-[#FF5A1F] text-white shadow-[0_4px_12px_rgba(255,90,31,0.3)]'
                                : `${GLASS_WELL_CLASS} text-[#5E646A] hover:from-[#CFD3CE]/58 hover:to-white/72 hover:text-[#111315]`
                            }`}
                          >
                            {corner}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Note (optional)"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className={`w-full h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs text-[#111315] placeholder:text-[#7E848A] hover:from-[#CFD3CE]/58 hover:to-white/72 focus:from-[#E5E7E4]/75 focus:to-white/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all`}
                  />

                  <button
                    type="submit"
                    className="w-full h-11 rounded-full bg-[#111315] text-white text-[13px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(17,19,21,0.18)] hover:bg-black/85 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{editingId ? 'Update entry' : 'Save entry'}</span>
                  </button>
                </form>
              )}

              {car.pressureLogs.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#5E646A]">
                  No pressure logs yet. Tap + above or Log below to record your top-up.
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-black/[0.06]">
                    {visibleLogs.map((entry, idx) => {
                      const trimmedNote = entry.note?.trim();
                      const isRedundantLowNote =
                        trimmedNote?.toLowerCase() === 'back left low';
                      const effectiveNote =
                        entry.lowTyre && isRedundantLowNote ? undefined : trimmedNote;

                      let lowWarningText: string | null = null;
                      if (entry.lowTyre) {
                        const baseText =
                          entry.lowTyre.beforeKpa !== undefined
                            ? `${CORNER_LABELS[entry.lowTyre.corner]} was ${entry.lowTyre.beforeKpa} kPa`
                            : `${CORNER_LABELS[entry.lowTyre.corner]} was low`;
                        lowWarningText = effectiveNote
                          ? `${baseText} - ${effectiveNote}`
                          : baseText;
                      }

                      const olderEntry = car.pressureLogs[idx + 1];
                      const intervalLabel =
                        idx === 0
                          ? formatRelativeDays(entry.date)
                          : olderEntry
                            ? formatDaysBetween(entry.date, olderEntry.date)
                            : formatRelativeDays(entry.date);

                      const isEditingRow = editingId === entry.id && showAddForm;

                      const prevByCorner: Partial<Record<TyreCorner, number>> = {
                        ...(entry.beforePressures ?? {}),
                      };
                      if (
                        entry.lowTyre?.corner &&
                        entry.lowTyre.beforeKpa !== undefined &&
                        prevByCorner[entry.lowTyre.corner] === undefined
                      ) {
                        prevByCorner[entry.lowTyre.corner] = entry.lowTyre.beforeKpa;
                      }
                      const hasPrevValues = TYRE_CORNERS.some(
                        (c) => prevByCorner[c] !== undefined
                      );

                      return (
                        <li key={entry.id} className="py-1 first:pt-0 last:pb-0">
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => handleOpenEdit(entry)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleOpenEdit(entry);
                              }
                            }}
                            aria-label={`Edit entry from ${formatDisplayDate(entry.date)}`}
                            className={`flex items-start justify-between gap-2.5 px-2.5 py-2.5 -mx-2.5 rounded-2xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 ${
                              isEditingRow
                                ? 'bg-white/60 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.9)]'
                                : 'hover:bg-white/35'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-display font-semibold text-sm text-[#111315]">
                                  {formatDisplayDate(entry.date)}
                                </span>
                                <span aria-hidden="true" className="text-[#8C9298]">
                                  ·
                                </span>
                                <span className="text-xs text-[#5E646A] tabular-nums">
                                  {intervalLabel}
                                </span>
                                {entry.station && (
                                  <>
                                    <span aria-hidden="true" className="text-[#8C9298]">
                                      ·
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-xs text-[#111315] font-medium">
                                      <MapPin className="w-3 h-3 text-[#5E646A]" />
                                      {entry.station}
                                    </span>
                                  </>
                                )}
                              </div>

                              {hasPrevValues && (
                                <div className="mt-1 flex items-center gap-3 font-mono text-xs tabular-nums text-[#111315]">
                                  {TYRE_CORNERS.map((c) => {
                                    const isLowCorner = entry.lowTyre?.corner === c;
                                    return (
                                      <span
                                        key={c}
                                        className={
                                          isLowCorner
                                            ? 'text-[#B91C1C] font-bold'
                                            : undefined
                                        }
                                      >
                                        {c} {prevByCorner[c] ?? '—'}
                                      </span>
                                    );
                                  })}
                                  <span className="text-[#5E646A]">kPa</span>
                                </div>
                              )}

                              {lowWarningText && (
                                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#D9480F]">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{lowWarningText}</span>
                                </p>
                              )}

                              {!entry.lowTyre && trimmedNote && (
                                <p className="mt-1 text-xs text-[#5E646A] break-words">
                                  {trimmedNote}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteLog(entry.id);
                              }}
                              aria-label={`Delete entry from ${entry.date}`}
                              className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-[#7E848A] hover:text-red-600 hover:bg-white/70 transition-colors shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {hasMoreThanLimit && (
                    <button
                      type="button"
                      onClick={() => setShowAllEntries((prev) => !prev)}
                      className={`w-full min-h-[42px] rounded-full ${GLASS_WELL_CLASS} hover:from-[#CFD3CE]/58 hover:to-white/75 text-xs font-semibold text-[#111315] flex items-center justify-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25`}
                    >
                      {showAllEntries ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Show less</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>
                            See more ({remainingCount}{' '}
                            {remainingCount === 1 ? 'more entry' : 'more entries'})
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </>
              )}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* Compact Modern Rounded Gradient Summary Card */}
      <section
        aria-label="Tyre pressure log summary"
        className="relative w-full bg-gradient-to-br from-[#272B33] via-[#1B1E24] to-[#121418] text-white rounded-3xl ring-1 ring-inset ring-white/12 shadow-[0_12px_28px_-6px_rgba(17,19,21,0.32),0_2px_8px_rgba(17,19,21,0.14)] overflow-hidden shrink-0"
      >
        <button
          type="button"
          onClick={() => onToggleExpanded(true)}
          className="w-full text-left px-4 py-2.5 cursor-pointer hover:bg-white/[0.04] active:scale-[0.995] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 shrink-0"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="font-display text-[15px] font-[450] tracking-tight text-white leading-none shrink-0">
                Pressure Log
              </h2>
              {latestLog && (
                <span className="font-sans text-xs font-light text-white/60 tabular-nums truncate">
                  {formatDaysAgoLabel(latestLog.date)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-medium text-white/75 tabular-nums">
                {latestLog ? formatCompactMonthDay(latestLog.date) : 'No entries'}
              </span>
              <span className="w-7 h-7 rounded-full bg-white/[0.12] ring-1 ring-inset ring-white/15 flex items-center justify-center text-white/90 shrink-0">
                <ChevronUp className="w-4 h-4" />
              </span>
            </div>
          </div>
        </button>
      </section>

      {typeof document !== 'undefined'
        ? createPortal(expandedModal, document.body)
        : expandedModal}
    </>
  );
}
