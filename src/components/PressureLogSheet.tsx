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
  Fuel,
} from 'lucide-react';
import { WheelIcon } from './BottomNav';
import {
  CarProfile,
  CORNER_LABELS,
  CornerPressures,
  FuelLogEntry,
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
  getFuelEstimatedRangeMap,
  getTodayIso,
} from '../data/initialGarage';
import { ArcDatePicker } from './ArcDatePicker';

export type LogSheetMode = 'pressure' | 'fuel';

interface PressureLogSheetProps {
  car: CarProfile;
  expanded: boolean;
  mode: LogSheetMode;
  onChangeMode: (mode: LogSheetMode) => void;
  onToggleExpanded: (next: boolean) => void;
  onAddLog: (entry: Omit<PressureLogEntry, 'id'>) => void;
  onEditLog: (id: string, entry: Omit<PressureLogEntry, 'id'>) => void;
  onDeleteLog: (id: string) => void;
  onAddFuelLog: (
    entry: Omit<FuelLogEntry, 'id'>,
    previousEntryRangeUpdate?: { id: string; rangeKm: number }
  ) => void;
  onEditFuelLog: (id: string, entry: Omit<FuelLogEntry, 'id'>) => void;
  onDeleteFuelLog: (id: string) => void;
}

const PREVIEW_LIMIT = 5;

const GLASS_WELL_CLASS =
  'bg-gradient-to-b from-[#D4D7D3]/50 via-[#E2E4E1]/48 to-[#F5F6F4]/62 backdrop-blur-md shadow-[inset_0_1.5px_3px_rgba(17,19,21,0.06),inset_0_-1px_1.5px_rgba(255,255,255,0.9)]';

const DARK_GLASS_WELL_CLASS =
  'bg-gradient-to-b from-white/[0.10] via-white/[0.06] to-white/[0.04] backdrop-blur-md border border-white/[0.11] shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.42),inset_0_-1px_1px_rgba(255,255,255,0.08)]';

const GLASS_ICON_BTN_CLASS =
  'w-9 h-9 rounded-full bg-gradient-to-b from-[#D7DAD6]/52 to-white/68 backdrop-blur-md shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.9),0_2px_6px_rgba(17,19,21,0.05)] flex items-center justify-center text-[#111315] hover:from-white/80 hover:to-white/90 transition-all shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25';

const DARK_GLASS_ICON_BTN_CLASS =
  'w-9 h-9 rounded-full bg-gradient-to-b from-white/[0.14] to-white/[0.06] backdrop-blur-md border border-white/[0.14] shadow-[inset_0_1px_1px_rgba(255,255,255,0.18),0_2px_8px_rgba(0,0,0,0.28)] flex items-center justify-center text-white/90 hover:from-white/[0.22] hover:to-white/[0.12] transition-all shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30';

function formatRM(amount: number): string {
  return `RM${amount.toLocaleString('en-MY', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PressureLogSheet({
  car,
  expanded,
  mode,
  onChangeMode,
  onToggleExpanded,
  onAddLog,
  onEditLog,
  onDeleteLog,
  onAddFuelLog,
  onEditFuelLog,
  onDeleteFuelLog,
}: PressureLogSheetProps) {
  const prefersReducedMotion = useReducedMotion();
  const isFuelMode = mode === 'fuel';

  // Shared sheet controls
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAllEntries, setShowAllEntries] = useState(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  // Latest logs
  const latestLog = car.pressureLogs[0] ?? null;
  const fuelLogs = car.fuelLogs ?? [];
  const latestFuel = fuelLogs[0] ?? null;
  const estimatedFuelRanges = getFuelEstimatedRangeMap(fuelLogs);

  // Pressure Log Form State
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

  // Fuel Log Form State
  const [fuelDate, setFuelDate] = useState(getTodayIso());
  const [fuelCostInput, setFuelCostInput] = useState('');
  const [fuelPricePerLitreInput, setFuelPricePerLitreInput] = useState('');
  const [fuelRangeInput, setFuelRangeInput] = useState('');
  const [fuelStation, setFuelStation] = useState('');
  const [detectingFuelLoc, setDetectingFuelLoc] = useState(false);
  const [fuelLocError, setFuelLocError] = useState<string | null>(null);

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

  // Reset form state cleanly when toggling between Pressure & Fuel modes
  useEffect(() => {
    setShowAddForm(false);
    setEditingId(null);
    setShowAllEntries(false);
    setLocError(null);
    setFuelLocError(null);
  }, [mode]);

  const handleOpenAdd = () => {
    setEditingId(null);
    if (isFuelMode) {
      setFuelDate(getTodayIso());
      setFuelCostInput('');
      setFuelPricePerLitreInput(
        latestFuel && latestFuel.pricePerLitre > 0
          ? latestFuel.pricePerLitre.toFixed(2)
          : ''
      );
      setFuelRangeInput('');
      setFuelStation('');
      setFuelLocError(null);
      setDetectingFuelLoc(false);
    } else {
      setDate(getTodayIso());
      setStation('');
      setLocError(null);
      setDetectingLoc(false);
      setBeforeInputs({ FL: '', FR: '', RL: '', RR: '' });
      setLowCorner(null);
      setNote('');
    }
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

  const handleOpenEditFuel = (entry: FuelLogEntry) => {
    setEditingId(entry.id);
    setFuelDate(entry.date);
    setFuelCostInput(String(entry.cost));
    setFuelPricePerLitreInput(entry.pricePerLitre.toFixed(2));
    setFuelRangeInput(
      entry.rangeKm !== undefined ? String(entry.rangeKm) : ''
    );
    setFuelStation(entry.station ?? '');
    setFuelLocError(null);
    setDetectingFuelLoc(false);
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

  const handleRequestFuelLocation = async () => {
    if (detectingFuelLoc) return;
    setFuelLocError(null);
    setDetectingFuelLoc(true);
    try {
      const place = await detectCurrentLocationName();
      setFuelStation(place);
    } catch (err) {
      setFuelLocError(err instanceof Error ? err.message : 'Unable to detect location.');
    } finally {
      setDetectingFuelLoc(false);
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

  const targetPreviousFuel =
    !editingId
      ? fuelLogs.find((entry) => entry.date <= fuelDate) ?? null
      : null;

  const handleFuelSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedCost = Number(fuelCostInput);
    const parsedPricePerLitre = Number(fuelPricePerLitreInput);
    if (!Number.isFinite(parsedCost) || parsedCost <= 0 || parsedCost > 100000) return;
    if (
      !Number.isFinite(parsedPricePerLitre) ||
      parsedPricePerLitre < 0.01 ||
      parsedPricePerLitre > 100
    ) {
      return;
    }

    const trimmedRange = fuelRangeInput.trim();
    const parsedRange = trimmedRange ? Number(trimmedRange) : undefined;
    const validRange =
      parsedRange !== undefined &&
      Number.isFinite(parsedRange) &&
      parsedRange >= 0 &&
      parsedRange <= 10000
        ? Math.round(parsedRange * 10) / 10
        : undefined;

    if (editingId) {
      onEditFuelLog(editingId, {
        date: fuelDate,
        cost: Math.round(parsedCost * 100) / 100,
        pricePerLitre: Math.round(parsedPricePerLitre * 100) / 100,
        rangeKm: validRange,
        station: fuelStation.trim().slice(0, 160) || undefined,
      });
    } else {
      const previousRangeUpdate =
        targetPreviousFuel && validRange !== undefined
          ? { id: targetPreviousFuel.id, rangeKm: validRange }
          : undefined;
      onAddFuelLog(
        {
          date: fuelDate,
          cost: Math.round(parsedCost * 100) / 100,
          pricePerLitre: Math.round(parsedPricePerLitre * 100) / 100,
          station: fuelStation.trim().slice(0, 160) || undefined,
        },
        previousRangeUpdate
      );
    }

    setEditingId(null);
    setShowAddForm(false);
  };

  // Pagination helpers
  const activeCount = isFuelMode ? fuelLogs.length : car.pressureLogs.length;
  const hasMoreThanLimit = activeCount > PREVIEW_LIMIT;
  const visibleLogs =
    showAllEntries || !hasMoreThanLimit
      ? car.pressureLogs
      : car.pressureLogs.slice(0, PREVIEW_LIMIT);
  const visibleFuelLogs =
    showAllEntries || !hasMoreThanLimit
      ? fuelLogs
      : fuelLogs.slice(0, PREVIEW_LIMIT);
  const remainingCount = Math.max(0, activeCount - PREVIEW_LIMIT);

  // Live fuel preview litres
  const previewCost = Number(fuelCostInput);
  const previewPpl = Number(fuelPricePerLitreInput);
  const previewLitres =
    Number.isFinite(previewCost) &&
    previewCost > 0 &&
    Number.isFinite(previewPpl) &&
    previewPpl > 0
      ? (previewCost / previewPpl).toFixed(2)
      : null;

  const activeHeaderLatest = isFuelMode ? latestFuel : latestLog;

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
          className={`fixed inset-0 z-50 backdrop-blur-md flex items-end sm:items-center justify-center px-3.5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-4 transition-colors duration-200 ${
            isFuelMode ? 'bg-[#0B0C0F]/55' : 'bg-[#E9EBE7]/45'
          }`}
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
            aria-label={isFuelMode ? 'Fuel log history' : 'Tyre pressure log history'}
            className={`w-full max-w-[396px] rounded-[28px] backdrop-blur-2xl flex flex-col overflow-hidden transition-colors duration-200 ${
              showAllEntries ? 'max-h-[88dvh]' : 'max-h-[82dvh]'
            } ${
              isFuelMode
                ? 'bg-gradient-to-b from-[#1E2127]/92 via-[#14161B]/90 to-[#0B0C0F]/92 text-white ring-1 ring-white/15 shadow-[0_24px_56px_rgba(0,0,0,0.5),inset_0_1.5px_1.5px_rgba(255,255,255,0.2),inset_0_-1px_2px_rgba(0,0,0,0.45)]'
                : 'bg-gradient-to-b from-white/82 via-[#F2F3F0]/74 to-[#E7E9E6]/70 text-[#111315] shadow-[0_20px_50px_rgba(17,19,21,0.16),inset_0_1.5px_1.5px_rgba(255,255,255,0.95),inset_0_-1px_2px_rgba(17,19,21,0.05)]'
            }`}
          >
            {/* Header: Title left, Fuel switch + + + collapse down-arrow right */}
            <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onToggleExpanded(false)}
                className={`flex items-baseline gap-2 min-w-0 text-left cursor-pointer focus:outline-none rounded-lg ${
                  isFuelMode
                    ? 'focus-visible:ring-2 focus-visible:ring-white/30'
                    : 'focus-visible:ring-2 focus-visible:ring-[#111315]/25'
                }`}
              >
                <h2
                  className={`font-display text-[16px] font-semibold tracking-tight truncate ${
                    isFuelMode ? 'text-white' : 'text-[#111315]'
                  }`}
                >
                  {isFuelMode ? 'Fuel Log' : 'Pressure Log'}
                </h2>
                {activeHeaderLatest && (
                  <span
                    className={`text-[11px] font-medium tabular-nums whitespace-nowrap shrink-0 ${
                      isFuelMode ? 'text-white/55' : 'text-[#5E646A]'
                    }`}
                  >
                    · {formatRelativeDays(activeHeaderLatest.date)}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeMode(isFuelMode ? 'pressure' : 'fuel')}
                  aria-label={isFuelMode ? 'Switch to Pressure Log' : 'Switch to Fuel Log'}
                  title={isFuelMode ? 'Switch to Pressure Log' : 'Switch to Fuel Log'}
                  aria-pressed={isFuelMode}
                  className={
                    isFuelMode
                      ? 'w-9 h-9 rounded-full bg-white/20 text-white border border-white/25 backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_2px_8px_rgba(0,0,0,0.3)] hover:bg-white/28 transition-all flex items-center justify-center shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30'
                      : GLASS_ICON_BTN_CLASS
                  }
                >
                  {isFuelMode ? (
                    <WheelIcon className="w-[19px] h-[19px]" />
                  ) : (
                    <Fuel className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  aria-label={isFuelMode ? 'Add fuel entry' : 'Add pressure entry'}
                  title={isFuelMode ? 'Add fuel entry' : 'Add pressure entry'}
                  className={`w-9 h-9 rounded-full active:scale-[0.96] transition-all flex items-center justify-center shrink-0 cursor-pointer focus:outline-none ${
                    isFuelMode
                      ? 'bg-white text-[#111315] hover:bg-white/90 shadow-[0_4px_14px_rgba(0,0,0,0.35)] focus-visible:ring-2 focus-visible:ring-white/35'
                      : 'bg-[#111315] text-white hover:bg-black/85 shadow-[0_4px_12px_rgba(17,19,21,0.18)] focus-visible:ring-2 focus-visible:ring-[#111315]/25'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleExpanded(false)}
                  aria-label={isFuelMode ? 'Collapse fuel log' : 'Collapse pressure log'}
                  title={isFuelMode ? 'Collapse fuel log' : 'Collapse pressure log'}
                  className={isFuelMode ? DARK_GLASS_ICON_BTN_CLASS : GLASS_ICON_BTN_CLASS}
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div
              ref={scrollBodyRef}
              className={`border-t flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-3 ${
                isFuelMode ? 'border-white/[0.08]' : 'border-black/[0.05]'
              }`}
            >
              {isFuelMode ? (
                /* ================= FUEL LOG BODY ================= */
                <>
                  {showAddForm && (
                    <form
                      onSubmit={handleFuelSubmit}
                      className="pb-3.5 border-b border-white/[0.09] space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">
                          {editingId ? 'Edit fuel entry' : 'New petrol fill-up'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddForm(false);
                            setEditingId(null);
                          }}
                          aria-label="Close fuel entry form"
                          className="w-7 h-7 rounded-full bg-white/12 border border-white/15 backdrop-blur-md flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {!editingId && (
                        <div className="rounded-2xl p-3 bg-white/[0.05] border border-white/[0.10] space-y-2">
                          <div className="flex items-baseline justify-between gap-2">
                            <label
                              htmlFor="fuel-range-km"
                              className="text-[11px] font-semibold text-white/90 shrink-0"
                            >
                              Previous range
                            </label>
                            <span className="text-[11px] text-white/60 tabular-nums truncate text-right">
                              {targetPreviousFuel
                                ? `Adds to ${formatDisplayDate(targetPreviousFuel.date)} · ${formatRM(targetPreviousFuel.cost)}`
                                : 'No earlier fill-up yet'}
                            </span>
                          </div>
                          <div className="relative">
                            <input
                              id="fuel-range-km"
                              type="text"
                              inputMode="decimal"
                              disabled={!targetPreviousFuel}
                              placeholder={
                                targetPreviousFuel
                                  ? targetPreviousFuel.rangeKm !== undefined
                                    ? `Saved: ${targetPreviousFuel.rangeKm} km`
                                    : 'e.g. 58'
                                  : 'Available on next fill-up'
                              }
                              value={fuelRangeInput}
                              onChange={(e) =>
                                setFuelRangeInput(e.target.value.replace(/[^0-9.]/g, ''))
                              }
                              className={`w-full h-10 pl-3 pr-10 rounded-xl ${DARK_GLASS_WELL_CLASS} text-xs font-mono font-semibold tabular-nums text-white placeholder:text-white/35 focus:bg-white/[0.12] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:opacity-45 disabled:cursor-not-allowed transition-all`}
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-white/45"
                            >
                              km
                            </span>
                          </div>
                          <p className="text-[10.5px] text-white/50 leading-snug">
                            {targetPreviousFuel
                              ? `Distance your ${formatRM(targetPreviousFuel.cost)} fill-up lasted before this one.`
                              : 'Your next entry will record how far this fill-up lasted.'}
                          </p>
                        </div>
                      )}

                      <div className="space-y-2.5">
                        {!editingId && (
                          <span className="text-[11px] font-medium text-white/55 px-0.5 block">
                            New fill-up
                          </span>
                        )}

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor="fuel-cost-rm"
                              className="text-[11px] font-medium text-white/65 px-0.5 block"
                            >
                              Amount (RM)
                            </label>
                            <input
                              id="fuel-cost-rm"
                              type="text"
                              inputMode="decimal"
                              required
                              placeholder="40.00"
                              value={fuelCostInput}
                              onChange={(e) =>
                                setFuelCostInput(e.target.value.replace(/[^0-9.]/g, ''))
                              }
                              className={`mt-1 w-full h-10 px-3 rounded-xl ${DARK_GLASS_WELL_CLASS} text-xs font-mono font-semibold tabular-nums text-white placeholder:text-white/35 focus:bg-white/[0.12] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 transition-all`}
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between gap-1 px-0.5">
                              <label
                                htmlFor="fuel-price-per-litre"
                                className="text-[11px] font-medium text-white/65 block"
                              >
                                RM / Litre
                              </label>
                              {previewLitres && (
                                <span className="text-[10.5px] font-mono text-white/75 tabular-nums">
                                  {previewLitres} L
                                </span>
                              )}
                            </div>
                            <input
                              id="fuel-price-per-litre"
                              type="text"
                              inputMode="decimal"
                              required
                              placeholder="3.46"
                              value={fuelPricePerLitreInput}
                              onChange={(e) =>
                                setFuelPricePerLitreInput(e.target.value.replace(/[^0-9.]/g, ''))
                              }
                              className={`mt-1 w-full h-10 px-3 rounded-xl ${DARK_GLASS_WELL_CLASS} text-xs font-mono font-semibold tabular-nums text-white placeholder:text-white/35 focus:bg-white/[0.12] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 transition-all`}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <span className="text-[11px] font-medium text-white/65 px-0.5 block">
                              Date
                            </span>
                            <ArcDatePicker
                              label="Fuel date"
                              value={fuelDate}
                              onChange={setFuelDate}
                              iconClassName="w-3.5 h-3.5 text-white/60 shrink-0"
                              buttonClassName={`mt-1 w-full h-10 px-3 rounded-xl ${DARK_GLASS_WELL_CLASS} text-xs font-mono text-white flex items-center justify-between gap-1.5 hover:bg-white/[0.12] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 transition-all cursor-pointer`}
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="fuel-station-location"
                              className="text-[11px] font-medium text-white/65 px-0.5 block"
                            >
                              Location
                            </label>
                            <div className="mt-1 flex items-center gap-1.5">
                              <input
                                id="fuel-station-location"
                                type="text"
                                maxLength={160}
                                placeholder="e.g. Shell"
                                value={fuelStation}
                                onChange={(e) => setFuelStation(e.target.value)}
                                className={`flex-1 min-w-0 h-10 px-3 rounded-xl ${DARK_GLASS_WELL_CLASS} text-xs text-white placeholder:text-white/35 focus:bg-white/[0.12] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 transition-all`}
                              />
                              <button
                                type="button"
                                onClick={handleRequestFuelLocation}
                                disabled={detectingFuelLoc}
                                aria-label="Use current location"
                                title="Use current location"
                                className="w-10 h-10 rounded-xl bg-white text-[#111315] hover:bg-white/90 disabled:opacity-60 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                {detectingFuelLoc ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <LocateFixed className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {fuelLocError && (
                        <p className="text-[10px] text-[#FF8A65] leading-snug px-0.5">
                          {fuelLocError}
                        </p>
                      )}

                      {editingId !== null && (
                        <div>
                          <label
                            htmlFor="fuel-range-km"
                            className="text-[11px] font-medium text-white/65 px-0.5 block"
                          >
                            Range achieved (km, optional)
                          </label>
                          <div className="relative mt-1">
                            <input
                              id="fuel-range-km"
                              type="text"
                              inputMode="decimal"
                              placeholder="e.g. 58"
                              value={fuelRangeInput}
                              onChange={(e) =>
                                setFuelRangeInput(e.target.value.replace(/[^0-9.]/g, ''))
                              }
                              className={`w-full h-10 pl-3 pr-10 rounded-xl ${DARK_GLASS_WELL_CLASS} text-xs font-mono font-semibold tabular-nums text-white placeholder:text-white/35 focus:bg-white/[0.12] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 transition-all`}
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-white/45"
                            >
                              km
                            </span>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full h-11 rounded-full bg-white text-[#111315] text-[13px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(0,0,0,0.35)] hover:bg-white/90 active:scale-[0.99] transition-all cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>{editingId ? 'Update entry' : 'Save entry'}</span>
                      </button>
                    </form>
                  )}

                  {fuelLogs.length === 0 ? (
                    <div className="py-8 text-center text-xs text-white/60">
                      No fuel entries yet. Tap + above to log your petrol fill-up.
                    </div>
                  ) : (
                    <>
                      <ul className="divide-y divide-white/[0.08]">
                        {visibleFuelLogs.map((entry) => {
                          const isEditingRow = editingId === entry.id && showAddForm;
                          const litresNumeric =
                            entry.pricePerLitre > 0 && entry.cost > 0
                              ? entry.cost / entry.pricePerLitre
                              : null;
                          const litresFilled =
                            litresNumeric !== null ? litresNumeric.toFixed(2) : null;
                          const kmPer10Rm =
                            entry.cost > 0 &&
                            entry.rangeKm !== undefined &&
                            entry.rangeKm > 0
                              ? ((entry.rangeKm / entry.cost) * 10).toFixed(1)
                              : null;
                          const estimatedRangeKm =
                            entry.rangeKm === undefined
                              ? estimatedFuelRanges[entry.id] ?? null
                              : null;

                          return (
                            <li key={entry.id} className="py-1 first:pt-0 last:pb-0">
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => handleOpenEditFuel(entry)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleOpenEditFuel(entry);
                                  }
                                }}
                                aria-label={`Edit fuel entry from ${formatDisplayDate(entry.date)}`}
                                className={`px-2.5 py-2.5 -mx-2.5 rounded-2xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
                                  isEditingRow
                                    ? 'bg-white/[0.12] shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]'
                                    : 'hover:bg-white/[0.06]'
                                }`}
                              >
                                {/* Top Row: Date + Range (or Estimated Range) pill on left, RM far right */}
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                                    <span className="font-display font-semibold text-sm text-white">
                                      {formatDisplayDate(entry.date)}
                                    </span>
                                    {entry.rangeKm !== undefined ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/[0.10] border border-white/[0.12] font-mono text-[11px] font-semibold tabular-nums text-white shrink-0">
                                        {entry.rangeKm} km
                                      </span>
                                    ) : (
                                      estimatedRangeKm !== null && (
                                        <span
                                          title="Estimated range from prior fill-ups"
                                          className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/[0.04] border border-dashed border-white/25 font-mono text-[11px] font-medium tabular-nums text-white/75 shrink-0"
                                        >
                                          ~{estimatedRangeKm} km
                                        </span>
                                      )
                                    )}
                                  </div>
                                  <span className="font-mono text-xs font-bold text-white tabular-nums shrink-0 pr-1">
                                    {formatRM(entry.cost)}
                                  </span>
                                </div>

                                {/* Line 2: Location + Litres Filled (with bin far-right if no km/10rm row below) */}
                                {(entry.station || litresFilled) && (
                                  <div className="mt-1.5 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 flex-wrap text-xs text-white/75 min-w-0">
                                      {entry.station && (
                                        <span className="inline-flex items-center gap-1 text-white/85 font-medium min-w-0 max-w-[215px]">
                                          <MapPin className="w-3 h-3 text-white/55 shrink-0" />
                                          <span className="truncate">{entry.station}</span>
                                        </span>
                                      )}
                                      {litresFilled && (
                                        <span className="font-mono text-[11.5px] tabular-nums text-white/75 shrink-0">
                                          {litresFilled} L
                                        </span>
                                      )}
                                    </div>
                                    {kmPer10Rm === null && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onDeleteFuelLog(entry.id);
                                        }}
                                        aria-label={`Delete fuel entry from ${entry.date}`}
                                        className="w-7 h-7 rounded-full flex items-center justify-center text-white/45 hover:text-red-400 hover:bg-white/[0.10] transition-colors shrink-0 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                )}

                                {/* Bottom Row: Glassmorphism blue km / 10 rm pill on left + Bin icon far right */}
                                {(kmPer10Rm !== null || (!entry.station && !litresFilled)) && (
                                  <div className="mt-1.5 flex items-center justify-between gap-2">
                                    {kmPer10Rm !== null ? (
                                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-gradient-to-b from-sky-400/28 via-blue-500/20 to-blue-600/14 backdrop-blur-md shadow-[inset_0_1px_1px_rgba(191,219,254,0.42),inset_0_-1px_1.5px_rgba(15,23,42,0.35),0_4px_12px_rgba(37,99,235,0.18)] font-mono text-[11px] font-semibold tabular-nums text-sky-100">
                                        {kmPer10Rm} km / 10 rm
                                      </span>
                                    ) : (
                                      <span />
                                    )}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onDeleteFuelLog(entry.id);
                                      }}
                                      aria-label={`Delete fuel entry from ${entry.date}`}
                                      className="w-7 h-7 rounded-full flex items-center justify-center text-white/45 hover:text-red-400 hover:bg-white/[0.10] transition-colors shrink-0 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>

                      {hasMoreThanLimit && (
                        <button
                          type="button"
                          onClick={() => setShowAllEntries((prev) => !prev)}
                          className={`w-full min-h-[42px] rounded-full ${DARK_GLASS_WELL_CLASS} hover:bg-white/[0.12] text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30`}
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
                </>
              ) : (
                /* ================= PRESSURE LOG BODY ================= */
                <>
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
        aria-label={isFuelMode ? 'Fuel log summary' : 'Tyre pressure log summary'}
        className="relative w-full bg-gradient-to-br from-[#272B33] via-[#1B1E24] to-[#121418] text-white rounded-3xl ring-1 ring-inset ring-white/12 shadow-[0_12px_28px_-6px_rgba(17,19,21,0.32),0_2px_8px_rgba(17,19,21,0.14)] overflow-hidden shrink-0"
      >
        <button
          type="button"
          onClick={() => {
            onToggleExpanded(true);
          }}
          className="w-full text-left px-4 py-2.5 cursor-pointer hover:bg-white/[0.04] active:scale-[0.995] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 shrink-0"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="font-display text-[15px] font-[450] tracking-tight text-white leading-none shrink-0">
                {isFuelMode ? 'Fuel Log' : 'Pressure Log'}
              </h2>
              {activeHeaderLatest && (
                <span className="font-sans text-xs font-light text-white/60 tabular-nums truncate">
                  {formatDaysAgoLabel(activeHeaderLatest.date)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-medium text-white/75 tabular-nums">
                {activeHeaderLatest
                  ? formatCompactMonthDay(activeHeaderLatest.date)
                  : 'No entries'}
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
