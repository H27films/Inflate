import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  MapPin,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  CarProfile,
  REPAIR_AREA_LABELS,
  RepairArea,
  RepairLogEntry,
  TyreContact,
} from '../types';
import {
  formatDisplayDate,
  formatRelativeDays,
  formatRenewalDate,
  getTodayIso,
  parseLocalDate,
} from '../data/initialGarage';
import {
  FORTUNER_REPAIR_DRAWING_IMAGE,
  FORTUNER_REPAIR_LAYERED_IMAGE,
  FORTUNER_REPAIR_SEE_THROUGH_IMAGE,
  SLK_REPAIR_DRAWING_IMAGE,
  SLK_REPAIR_LAYERED_IMAGE,
  SLK_REPAIR_ROOF_DOWN_IMAGE,
  SLK_REPAIR_ROOF_UP_IMAGE,
} from '../utils/carCutout';
import { ArcDatePicker } from './ArcDatePicker';
import { ArcSelectPicker, type ArcSelectOption } from './ArcSelectPicker';

interface RepairsViewProps {
  car: CarProfile;
  contacts: TyreContact[];
  addModalOpen: boolean;
  onCloseAddModal: () => void;
  onAddRepair: (entry: Omit<RepairLogEntry, 'id'>) => void;
  onUpdateRepair: (id: string, entry: Omit<RepairLogEntry, 'id'>) => void;
  onDeleteRepair: (id: string) => void;
  onExpandedChange?: (expanded: boolean) => void;
  slkRoofDown?: boolean;
  onToggleSlkRoofDown?: () => void;
  onNavigateToContact?: (garageName: string) => void;
}

type RepairViewMode = 1 | 2 | 3;

const SLK_ROOF_DOWN_STORAGE_KEY = 'inflate_slk_roof_down';
const REPAIR_MODE_STORAGE_KEY = 'inflate_repair_mode';
const PREVIEW_LIMIT = 5;

const SLK_LAYERED_AREA_COORDS: Record<RepairArea, { x: number; y: number }> = {
  'service-center': { x: 54, y: 42 },
  'front-bumper': { x: 24, y: 37 },
  'engine-bay': { x: 37, y: 61 },
  'front-left': { x: 22, y: 79 },
  'front-right': { x: 52, y: 74 },
  'rear-left': { x: 75, y: 34 },
  'rear-right': { x: 80, y: 76 },
  'rear-trunk': { x: 81, y: 45 },
};

const FORTUNER_LAYERED_AREA_COORDS: Record<RepairArea, { x: number; y: number }> = {
  'service-center': { x: 56, y: 42 },
  'front-bumper': { x: 21, y: 39 },
  'engine-bay': { x: 37, y: 58 },
  'front-left': { x: 27, y: 78 },
  'front-right': { x: 51, y: 72 },
  'rear-left': { x: 78, y: 76 },
  'rear-right': { x: 88, y: 70 },
  'rear-trunk': { x: 85, y: 43 },
};

const GLASS_WELL_CLASS =
  'bg-gradient-to-b from-[#D4D7D3]/50 via-[#E2E4E1]/48 to-[#F5F6F4]/62 backdrop-blur-md shadow-[inset_0_1.5px_3px_rgba(17,19,21,0.06),inset_0_-1px_1.5px_rgba(255,255,255,0.9)]';

const GLASS_ICON_BTN_CLASS =
  'w-9 h-9 rounded-full bg-gradient-to-b from-[#D7DAD6]/52 to-white/68 backdrop-blur-md shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.9),0_2px_6px_rgba(17,19,21,0.05)] flex items-center justify-center text-[#111315] hover:from-white/80 hover:to-white/90 transition-all shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25';

const AREA_DEFAULT_COORDS: Record<RepairArea, { x: number; y: number }> = {
  'service-center': { x: 50, y: 52 },
  'front-bumper': { x: 50, y: 14 },
  'engine-bay': { x: 50, y: 27 },
  'front-left': { x: 25, y: 29 },
  'front-right': { x: 75, y: 29 },
  'rear-left': { x: 25, y: 74 },
  'rear-right': { x: 75, y: 74 },
  'rear-trunk': { x: 50, y: 86 },
};

const AREA_OPTIONS: ArcSelectOption[] = [
  { value: 'service-center', label: 'Servicing (Center)' },
  { value: 'engine-bay', label: 'Engine Bay' },
  { value: 'front-bumper', label: 'Front Bumper' },
  { value: 'front-left', label: 'Front Left' },
  { value: 'front-right', label: 'Front Right' },
  { value: 'rear-left', label: 'Rear Left' },
  { value: 'rear-right', label: 'Rear Right' },
  { value: 'rear-trunk', label: 'Rear / Exhaust' },
];

function formatRM(amount: number): string {
  return `RM${amount.toLocaleString('en-MY', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDurationSince(dateStr: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = parseLocalDate(dateStr);
  start.setHours(0, 0, 0, 0);

  let months =
    (today.getFullYear() - start.getFullYear()) * 12 +
    (today.getMonth() - start.getMonth());
  if (today.getDate() < start.getDate()) {
    months -= 1;
  }

  if (months <= 0) {
    const diffDays = Math.max(
      0,
      Math.round((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    );
    if (diffDays === 0) return 'Today';
    return diffDays === 1 ? '1 day' : `${diffDays} days`;
  }

  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  const yearPart = years > 0 ? `${years} ${years === 1 ? 'year' : 'years'}` : '';
  const monthPart =
    remMonths > 0 ? `${remMonths} ${remMonths === 1 ? 'month' : 'months'}` : '';

  if (yearPart && monthPart) return `${yearPart} ${monthPart}`;
  return yearPart || monthPart;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function inferAreaFromCoords(x: number, y: number): RepairArea {
  // Center roof zone reserved specifically for Servicing
  if (Math.hypot(x - 50, y - 52) <= 13) {
    return 'service-center';
  }
  if (y < 20 && x >= 34 && x <= 66) return 'front-bumper';
  if (y < 41) {
    if (x < 39) return 'front-left';
    if (x > 61) return 'front-right';
    return 'engine-bay';
  }
  if (y > 78 && x >= 34 && x <= 66) return 'rear-trunk';
  if (x < 50) return 'rear-left';
  if (x > 50) return 'rear-right';
  return 'rear-trunk';
}

interface PositionedRepairPin {
  entry: RepairLogEntry;
  x: number;
  y: number;
}

/**
 * Resolves interactive marker positions for non-servicing repairs so entries in
 * nearby areas stay visually separated for clear single-tap selection, while
 * keeping them clear of the dedicated center Servicing hotspot (50%, 52%).
 */
function resolveSeparatedPins(
  repairs: RepairLogEntry[],
  layeredCoords?: Record<RepairArea, { x: number; y: number }>
): PositionedRepairPin[] {
  const areaTable = layeredCoords ?? AREA_DEFAULT_COORDS;
  const centerSpot = layeredCoords ? layeredCoords['service-center'] : { x: 50, y: 52 };
  const isLayered = Boolean(layeredCoords);
  const nonService = repairs.filter((r) => r.area !== 'service-center');
  const nodes = nonService.map((entry, idx) => {
    const fallback = areaTable[entry.area] ?? { x: 50, y: 28 };
    const useCustomCoords = !isLayered && entry.pinX !== undefined && entry.pinY !== undefined;
    const baseX = useCustomCoords ? entry.pinX! : fallback.x;
    const baseY = useCustomCoords ? entry.pinY! : fallback.y;
    // Slight deterministic spiral nudge so identical raw coords break symmetry cleanly
    const angle = idx * 2.39996;
    const tiny = !useCustomCoords ? 0.6 : 0.25;
    return {
      entry,
      anchorX: baseX,
      anchorY: baseY,
      x: clamp(baseX + Math.cos(angle) * tiny, 14, 86),
      y: clamp(baseY + Math.sin(angle) * tiny, 11, 89),
    };
  });

  const minPinDist = 11.5;
  const centerKeepout = 13.5;

  for (let iter = 0; iter < 36; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      // Gentle pull toward intended area anchor
      nodes[i].x += (nodes[i].anchorX - nodes[i].x) * 0.08;
      nodes[i].y += (nodes[i].anchorY - nodes[i].y) * 0.08;

      // Pairwise repulsion between repair markers
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.hypot(dx, dy) || 0.01;
        if (dist < minPinDist) {
          const push = ((minPinDist - dist) / dist) * 0.52;
          nodes[i].x -= dx * push;
          nodes[i].y -= dy * push;
          nodes[j].x += dx * push;
          nodes[j].y += dy * push;
        }
      }

      // Keep clear of center Servicing hotspot
      const cx = nodes[i].x - centerSpot.x;
      const cy = nodes[i].y - centerSpot.y;
      const cDist = Math.hypot(cx, cy) || 0.01;
      if (cDist < centerKeepout) {
        const push = (centerKeepout - cDist) / cDist;
        nodes[i].x += cx * push;
        nodes[i].y += cy * push;
      }

      nodes[i].x = clamp(nodes[i].x, 14, 86);
      nodes[i].y = clamp(nodes[i].y, 11, 89);
    }
  }

  return nodes.map((n) => ({
    entry: n.entry,
    x: Math.round(n.x * 10) / 10,
    y: Math.round(n.y * 10) / 10,
  }));
}

export function RepairsView({
  car,
  contacts,
  addModalOpen,
  onCloseAddModal,
  onAddRepair,
  onUpdateRepair,
  onDeleteRepair,
  onExpandedChange,
  slkRoofDown: controlledSlkRoofDown,
  onToggleSlkRoofDown,
  onNavigateToContact,
}: RepairsViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [internalSlkRoofDown, setInternalSlkRoofDown] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(SLK_ROOF_DOWN_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const slkRoofDown = controlledSlkRoofDown ?? internalSlkRoofDown;
  const [viewMode, setViewMode] = useState<RepairViewMode>(() => {
    if (typeof window === 'undefined') return 1;
    try {
      const saved = Number(
        window.localStorage.getItem(REPAIR_MODE_STORAGE_KEY) ??
          window.localStorage.getItem('inflate_slk_repair_mode')
      );
      if (saved === 2 || saved === 3) return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 1;
  });

  const isLayeredMode = viewMode === 2;
  const isDrawingMode = viewMode === 3;
  const isInteractiveMapMode = !isDrawingMode;
  const activeLayeredCoords =
    car.id === 'fortuner' ? FORTUNER_LAYERED_AREA_COORDS : SLK_LAYERED_AREA_COORDS;

  const toggleSlkRoofDown = () => {
    if (onToggleSlkRoofDown) {
      onToggleSlkRoofDown();
      return;
    }
    setInternalSlkRoofDown((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SLK_ROOF_DOWN_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const handleChangeViewMode = (mode: RepairViewMode) => {
    setViewMode(mode);
    if (mode === 3) {
      setSelectedRepairId(null);
      setServiceFocused(false);
      setHoveredRepairId(null);
      setHoveredService(false);
    }
    try {
      window.localStorage.setItem(REPAIR_MODE_STORAGE_KEY, String(mode));
    } catch {
      // Ignore storage restrictions
    }
  };

  const repairs = useMemo(
    () =>
      [...(car.repairLogs ?? [])].sort((a, b) => b.date.localeCompare(a.date)),
    [car.repairLogs]
  );
  const serviceRepairs = useMemo(
    () => repairs.filter((r) => r.area === 'service-center'),
    [repairs]
  );
  const positionedPins = useMemo(
    () => resolveSeparatedPins(repairs, isLayeredMode ? activeLayeredCoords : undefined),
    [activeLayeredCoords, isLayeredMode, repairs]
  );

  // Selection & hover preview state on interactive car
  const [selectedRepairId, setSelectedRepairId] = useState<string | null>(null);
  const [serviceFocused, setServiceFocused] = useState(false);
  const [hoveredRepairId, setHoveredRepairId] = useState<string | null>(null);
  const [hoveredService, setHoveredService] = useState(false);
  const [keepClipped, setKeepClipped] = useState(false);

  // Bottom Past Repairs sheet, single-entry detail popup, & Add/Edit form state
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [showAllEntries, setShowAllEntries] = useState(false);
  const [expandedNoteIds, setExpandedNoteIds] = useState<Record<string, boolean>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  // Form fields
  const [headline, setHeadline] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [costInput, setCostInput] = useState('');
  const [garage, setGarage] = useState('');
  const [useCustomGarage, setUseCustomGarage] = useState(false);
  const [area, setArea] = useState<RepairArea>('service-center');
  const [pinX, setPinX] = useState<number>(50);
  const [pinY, setPinY] = useState<number>(52);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const sources =
      car.id === 'slk250'
        ? [
            SLK_REPAIR_ROOF_UP_IMAGE,
            SLK_REPAIR_ROOF_DOWN_IMAGE,
            SLK_REPAIR_LAYERED_IMAGE,
            SLK_REPAIR_DRAWING_IMAGE,
          ]
        : [
            FORTUNER_REPAIR_SEE_THROUGH_IMAGE,
            FORTUNER_REPAIR_LAYERED_IMAGE,
            FORTUNER_REPAIR_DRAWING_IMAGE,
          ];
    sources.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [car.id]);

  // Reset per-car selection when switching vehicles
  useEffect(() => {
    setSelectedRepairId(null);
    setServiceFocused(false);
    setHoveredRepairId(null);
    setHoveredService(false);
    setSheetExpanded(false);
    setDetailModalOpen(false);
    setShowAllEntries(false);
    setExpandedNoteIds({});
    setShowAddForm(false);
    setEditingId(null);
  }, [car.id]);

  useEffect(() => {
    if (!sheetExpanded) {
      setShowAllEntries(false);
      setExpandedNoteIds({});
      setShowAddForm(false);
      setEditingId(null);
    }
    onExpandedChange?.(sheetExpanded || detailModalOpen);
  }, [sheetExpanded, detailModalOpen, onExpandedChange]);

  // Respond to top-left + trigger from App header
  useEffect(() => {
    if (!addModalOpen) return;
    handleOpenAdd(serviceFocused ? 'service-center' : 'engine-bay');
    onCloseAddModal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addModalOpen]);

  // Keep selectedRepairId valid if items are deleted
  useEffect(() => {
    if (selectedRepairId && !repairs.some((r) => r.id === selectedRepairId)) {
      setSelectedRepairId(null);
    }
  }, [repairs, selectedRepairId]);

  const garageSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const c of contacts) {
      const name = c.company.trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        list.push(name);
      }
    }
    for (const r of repairs) {
      const name = r.garage.trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        list.push(name);
      }
    }
    return list;
  }, [contacts, repairs]);

  const handleOpenAdd = (presetArea: RepairArea = 'service-center') => {
    const defaultPos = AREA_DEFAULT_COORDS[presetArea];
    setEditingId(null);
    setHeadline('');
    setDate(getTodayIso());
    setCostInput('');
    setGarage('');
    setUseCustomGarage(false);
    setArea(presetArea);
    setPinX(defaultPos.x);
    setPinY(defaultPos.y);
    setNotes('');
    setDetailModalOpen(false);
    setSheetExpanded(true);
    setShowAddForm(true);
    window.setTimeout(() => {
      scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 60);
  };

  const handleOpenEdit = (entry: RepairLogEntry) => {
    const defaultPos = AREA_DEFAULT_COORDS[entry.area] ?? { x: 50, y: 52 };
    const trimmedGarage = (entry.garage ?? '').trim();
    const matchedGarage = garageSuggestions.find(
      (g) => g.toLowerCase() === trimmedGarage.toLowerCase()
    );
    setEditingId(entry.id);
    setHeadline(entry.headline);
    setDate(entry.date);
    setCostInput(entry.cost > 0 ? String(entry.cost) : '0');
    if (matchedGarage) {
      setGarage(matchedGarage);
      setUseCustomGarage(false);
    } else if (trimmedGarage) {
      setGarage(entry.garage);
      setUseCustomGarage(true);
    } else {
      setGarage('');
      setUseCustomGarage(false);
    }
    setArea(entry.area);
    setPinX(entry.pinX ?? defaultPos.x);
    setPinY(entry.pinY ?? defaultPos.y);
    setNotes(entry.notes ?? '');
    setDetailModalOpen(false);
    setSheetExpanded(true);
    setShowAddForm(true);
    window.setTimeout(() => {
      scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 60);
  };

  const handleAreaChange = (nextVal: string) => {
    const nextArea = nextVal as RepairArea;
    setArea(nextArea);
    const coords = AREA_DEFAULT_COORDS[nextArea] ?? { x: 50, y: 52 };
    setPinX(coords.x);
    setPinY(coords.y);
  };

  const handleMiniCarTap = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const nextX = Math.round(clamp(rawX, 16, 84) * 10) / 10;
    const nextY = Math.round(clamp(rawY, 10, 90) * 10) / 10;
    const detectedArea = inferAreaFromCoords(nextX, nextY);
    setArea(detectedArea);
    if (detectedArea === 'service-center') {
      setPinX(50);
      setPinY(52);
    } else {
      setPinX(nextX);
      setPinY(nextY);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanHeadline = headline.trim();
    if (!cleanHeadline) return;

    const parsedCost = Number(costInput.replace(/[^0-9.]/g, ''));
    const cleanCost = Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0;

    const payload: Omit<RepairLogEntry, 'id'> = {
      date,
      area,
      ...(area !== 'service-center' ? { pinX, pinY } : { pinX: 50, pinY: 52 }),
      headline: cleanHeadline,
      cost: Math.round(cleanCost * 100) / 100,
      garage: garage.trim() || 'Workshop',
      notes: notes.trim() || undefined,
    };

    if (editingId) {
      onUpdateRepair(editingId, payload);
    } else {
      onAddRepair(payload);
    }
    setEditingId(null);
    setShowAddForm(false);
  };

  const latestRepair = repairs[0] ?? null;
  const earliestRepair = repairs[repairs.length - 1] ?? null;
  const sinceFirstEntryLabel = earliestRepair
    ? formatDurationSince(earliestRepair.date)
    : null;
  const totalSpend = useMemo(
    () => repairs.reduce((sum, r) => sum + (Number(r.cost) || 0), 0),
    [repairs]
  );

  const isServiceLocked = serviceFocused;

  // Click-locked repair (drives the grey detail box & View 1 zoom; never changed by hover)
  const lockedRepair: RepairLogEntry | null = useMemo(() => {
    if (selectedRepairId) {
      return repairs.find((r) => r.id === selectedRepairId) ?? null;
    }
    if (serviceFocused && serviceRepairs.length > 0) {
      return serviceRepairs[0];
    }
    return null;
  }, [repairs, selectedRepairId, serviceFocused, serviceRepairs]);

  // Hover preview or locked repair (drives the floating 3-row callout next to the car)
  const isCalloutService = hoveredService || (!hoveredRepairId && serviceFocused);
  const calloutRepair: RepairLogEntry | null = useMemo(() => {
    if (hoveredRepairId) {
      return repairs.find((r) => r.id === hoveredRepairId) ?? null;
    }
    if (hoveredService) {
      return serviceRepairs[0] ?? null;
    }
    return lockedRepair;
  }, [hoveredRepairId, hoveredService, lockedRepair, repairs, serviceRepairs]);

  const activeServiceIndex = useMemo(() => {
    if (!isServiceLocked || serviceRepairs.length === 0) return -1;
    if (!lockedRepair) return 0;
    return serviceRepairs.findIndex((r) => r.id === lockedRepair.id);
  }, [isServiceLocked, serviceRepairs, lockedRepair]);

  const cycleServiceRepair = (delta: number) => {
    if (serviceRepairs.length <= 1) return;
    const curr = activeServiceIndex >= 0 ? activeServiceIndex : 0;
    const nextIdx = (curr + delta + serviceRepairs.length) % serviceRepairs.length;
    setSelectedRepairId(serviceRepairs[nextIdx].id);
  };

  const serviceCenterCoords = isLayeredMode
    ? activeLayeredCoords['service-center']
    : { x: 50, y: 52 };

  const resolveCoordsForRepair = (
    entry: RepairLogEntry | null,
    isService: boolean
  ): { x: number; y: number } | null => {
    if (!isInteractiveMapMode) return null;
    if (isService || entry?.area === 'service-center') {
      return serviceCenterCoords;
    }
    if (!entry) return null;
    const found = positionedPins.find((p) => p.entry.id === entry.id);
    if (found) return { x: found.x, y: found.y };
    return (isLayeredMode ? activeLayeredCoords : AREA_DEFAULT_COORDS)[entry.area] ?? {
      x: 50,
      y: 28,
    };
  };

  const calloutPinCoords = useMemo(
    () => resolveCoordsForRepair(calloutRepair, isCalloutService),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLayeredCoords, calloutRepair, isCalloutService, isInteractiveMapMode, isLayeredMode, positionedPins]
  );

  // View 1 zooms into the clicked repair/servicing area; View 2 does not zoom
  const isView1Zoomed =
    viewMode === 1 && (lockedRepair !== null || serviceFocused);

  const zoomPinCoords = useMemo(() => {
    if (!isView1Zoomed) return null;
    return resolveCoordsForRepair(lockedRepair, serviceFocused);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isView1Zoomed, lockedRepair, positionedPins, serviceFocused]);

  useEffect(() => {
    if (isView1Zoomed) {
      setKeepClipped(true);
    }
  }, [isView1Zoomed]);

  const zoomMeta = useMemo(() => {
    if (!isView1Zoomed || !zoomPinCoords) {
      return {
        scale: 1,
        x: '0%',
        y: '0%',
        calloutSide: 'right' as const,
        calloutTopPct: 50,
      };
    }
    const zoomScale = 1.65;
    const isLeftSide = zoomPinCoords.x < 45;
    const isRightSide = zoomPinCoords.x > 55;
    const zoomX = isLeftSide
      ? clamp(-(zoomPinCoords.x - 50) * zoomScale + 32, 20, 72)
      : isRightSide
        ? clamp(-(zoomPinCoords.x - 50) * zoomScale - 32, -72, -20)
        : -46;
    const zoomY = clamp(-(zoomPinCoords.y - 50) * zoomScale, -38, 38);
    const calloutTopPct = clamp(
      50 + zoomY + (zoomPinCoords.y - 50) * zoomScale,
      20,
      80
    );
    return {
      scale: zoomScale,
      x: `${zoomX}%`,
      y: `${zoomY}%`,
      calloutSide: isLeftSide ? ('left' as const) : ('right' as const),
      calloutTopPct,
    };
  }, [isView1Zoomed, zoomPinCoords]);

  const miniPinSrc =
    car.id === 'slk250'
      ? slkRoofDown
        ? SLK_REPAIR_ROOF_DOWN_IMAGE
        : SLK_REPAIR_ROOF_UP_IMAGE
      : FORTUNER_REPAIR_SEE_THROUGH_IMAGE;

  const activeSrc =
    car.id === 'slk250'
      ? viewMode === 3
        ? SLK_REPAIR_DRAWING_IMAGE
        : viewMode === 2
          ? SLK_REPAIR_LAYERED_IMAGE
          : slkRoofDown
            ? SLK_REPAIR_ROOF_DOWN_IMAGE
            : SLK_REPAIR_ROOF_UP_IMAGE
      : viewMode === 3
        ? FORTUNER_REPAIR_DRAWING_IMAGE
        : viewMode === 2
          ? FORTUNER_REPAIR_LAYERED_IMAGE
          : FORTUNER_REPAIR_SEE_THROUGH_IMAGE;
  const baseCarScale = car.id === 'fortuner' ? 0.94 : 1;
  const widthFactor = 1;

  const hasMoreThanLimit = repairs.length > PREVIEW_LIMIT;
  const visibleRepairs =
    showAllEntries || !hasMoreThanLimit ? repairs : repairs.slice(0, PREVIEW_LIMIT);
  const remainingCount = Math.max(0, repairs.length - PREVIEW_LIMIT);

  const isCalloutLeft = calloutPinCoords ? calloutPinCoords.x < 50 : false;
  const calloutTopPct = calloutPinCoords ? clamp(calloutPinCoords.y, 18, 82) : 52;

  const expandedModal = (
    <AnimatePresence>
      {sheetExpanded && (
        <motion.div
          key="repairs-log-modal"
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
          onClick={() => setSheetExpanded(false)}
          className="fixed inset-0 z-50 bg-[#E9EBE7]/45 backdrop-blur-md flex items-end sm:items-center justify-center px-3.5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-4"
        >
          <motion.section
            key="repairs-sheet"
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
            aria-label="Past repairs history"
            className={`w-full max-w-[396px] rounded-[28px] bg-gradient-to-b from-white/82 via-[#F2F3F0]/74 to-[#E7E9E6]/70 backdrop-blur-2xl shadow-[0_20px_50px_rgba(17,19,21,0.16),inset_0_1.5px_1.5px_rgba(255,255,255,0.95),inset_0_-1px_2px_rgba(17,19,21,0.05)] flex flex-col overflow-hidden ${
              showAllEntries ? 'max-h-[88dvh]' : 'max-h-[84dvh]'
            }`}
          >
            {/* Modal Header */}
            <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setSheetExpanded(false)}
                className="flex items-baseline gap-2 min-w-0 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 rounded-lg"
              >
                <h2 className="font-display text-[16px] font-semibold tracking-tight text-[#111315] truncate">
                  Past Repairs
                </h2>
                {latestRepair && (
                  <span className="text-[11px] font-medium text-[#5E646A] tabular-nums whitespace-nowrap shrink-0">
                    · {formatRelativeDays(latestRepair.date)}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenAdd('service-center')}
                  aria-label="Add repair entry"
                  title="Add repair entry"
                  className="w-9 h-9 rounded-full bg-[#111315] text-white hover:bg-black/85 active:scale-[0.96] shadow-[0_4px_12px_rgba(17,19,21,0.18)] transition-all flex items-center justify-center shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSheetExpanded(false)}
                  aria-label="Collapse past repairs"
                  title="Collapse past repairs"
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
                      {editingId ? 'Edit repair' : 'New repair / service'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(false);
                        setEditingId(null);
                      }}
                      aria-label="Close repair form"
                      className="w-7 h-7 rounded-full bg-gradient-to-b from-[#D7DAD6]/52 to-white/68 backdrop-blur-md shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.9)] flex items-center justify-center text-[#5E646A] hover:text-[#111315] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Headline */}
                  <div>
                    <label
                      htmlFor="repair-headline"
                      className="text-[11px] font-medium text-[#5E646A] px-0.5 block"
                    >
                      Headline
                    </label>
                    <input
                      id="repair-headline"
                      type="text"
                      required
                      maxLength={140}
                      placeholder="e.g. Major B Service, Brake Pads, Alternator"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      className={`mt-1 w-full h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs text-[#111315] placeholder:text-[#7E848A] hover:from-[#CFD3CE]/58 hover:to-white/72 focus:from-[#E5E7E4]/75 focus:to-white/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all`}
                    />
                  </div>

                  {/* Date & Cost */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="text-[11px] font-medium text-[#5E646A] px-0.5 block">
                        Date
                      </span>
                      <ArcDatePicker
                        label="Repair date"
                        value={date}
                        onChange={setDate}
                        buttonClassName={`mt-1 w-full h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs font-mono text-[#111315] flex items-center justify-between gap-1.5 hover:from-[#CFD3CE]/58 hover:to-white/72 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all cursor-pointer`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="repair-cost"
                        className="text-[11px] font-medium text-[#5E646A] px-0.5 block"
                      >
                        Cost (RM)
                      </label>
                      <input
                        id="repair-cost"
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={costInput}
                        onChange={(e) => {
                          const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                          setCostInput(cleaned);
                        }}
                        className={`mt-1 w-full h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs font-mono font-semibold tabular-nums text-[#111315] placeholder:text-[#7E848A] hover:from-[#CFD3CE]/58 hover:to-white/72 focus:from-[#E5E7E4]/75 focus:to-white/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all`}
                      />
                    </div>
                  </div>

                  {/* Garage */}
                  <div>
                    <span className="text-[11px] font-medium text-[#5E646A] px-0.5 block">
                      Garage
                    </span>
                    {garageSuggestions.length > 0 && (
                      <ArcSelectPicker
                        label="Garage"
                        placeholder="Select garage..."
                        value={useCustomGarage ? '__new__' : garage}
                        onChange={(val) => {
                          if (val === '__new__') {
                            setUseCustomGarage(true);
                            setGarage('');
                          } else {
                            setUseCustomGarage(false);
                            setGarage(val);
                          }
                        }}
                        options={[
                          ...garageSuggestions.map((gName) => ({
                            value: gName,
                            label: gName,
                          })),
                          {
                            value: '__new__',
                            label: 'Add New',
                            isAction: true,
                          },
                        ]}
                        buttonClassName={`mt-1 w-full h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs text-[#111315] flex items-center justify-between gap-2 hover:from-[#CFD3CE]/58 hover:to-white/72 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all cursor-pointer`}
                      />
                    )}
                    {(useCustomGarage || garageSuggestions.length === 0) && (
                      <input
                        id="repair-garage"
                        type="text"
                        required
                        autoFocus={useCustomGarage && garageSuggestions.length > 0}
                        maxLength={160}
                        placeholder="Enter new garage name..."
                        value={garage}
                        onChange={(e) => setGarage(e.target.value)}
                        className={`${
                          garageSuggestions.length > 0 ? 'mt-2' : 'mt-1'
                        } w-full h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs text-[#111315] placeholder:text-[#7E848A] hover:from-[#CFD3CE]/58 hover:to-white/72 focus:from-[#E5E7E4]/75 focus:to-white/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all`}
                      />
                    )}
                  </div>

                  {/* Area + Interactive Tap-to-Pin Mini Car */}
                  <div className="grid grid-cols-[1fr_92px] gap-2.5 items-center">
                    <div className="space-y-2">
                      <div>
                        <span className="text-[11px] font-medium text-[#5E646A] px-0.5 block">
                          Area on car
                        </span>
                        <ArcSelectPicker
                          label="Repair area"
                          value={area}
                          options={AREA_OPTIONS}
                          onChange={handleAreaChange}
                          buttonClassName={`mt-1 w-full h-10 px-3 rounded-xl ${GLASS_WELL_CLASS} text-xs text-[#111315] flex items-center justify-between gap-1.5 hover:from-[#CFD3CE]/58 hover:to-white/72 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all cursor-pointer`}
                        />
                      </div>
                      <p className="text-[10.5px] text-[#5E646A] leading-snug px-0.5">
                        Tap anywhere on the car preview to place the pin. Center is reserved for Servicing.
                      </p>
                    </div>

                    <div
                      onClick={handleMiniCarTap}
                      role="button"
                      tabIndex={0}
                      aria-label="Tap car silhouette to place repair marker"
                      className={`relative h-[132px] w-[92px] rounded-2xl ${GLASS_WELL_CLASS} p-1.5 flex items-center justify-center overflow-hidden cursor-crosshair select-none`}
                    >
                      <img
                        src={miniPinSrc}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain pointer-events-none opacity-85"
                      />
                      {/* Center Service Guide */}
                      <span
                        style={{ left: '50%', top: '52%' }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-7 rounded-lg border pointer-events-none transition-colors ${
                          area === 'service-center'
                            ? 'border-[#5C769D] bg-[#5C769D]/30'
                            : 'border-black/15 border-dashed bg-transparent'
                        }`}
                      />
                      {/* Placed Pin */}
                      <span
                        style={{
                          left: `${area === 'service-center' ? 50 : pinX}%`,
                          top: `${area === 'service-center' ? 52 : pinY}%`,
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_2px_6px_rgba(17,19,21,0.35)] pointer-events-none transition-all ${
                          area === 'service-center' ? 'bg-[#5C769D]' : 'bg-[#FF5A1F]'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Notes (Parts & Prices) */}
                  <div>
                    <label
                      htmlFor="repair-notes"
                      className="text-[11px] font-medium text-[#5E646A] px-0.5 block"
                    >
                      Notes (parts &amp; prices breakdown)
                    </label>
                    <textarea
                      id="repair-notes"
                      rows={3}
                      maxLength={1500}
                      placeholder="e.g. Liqui Moly 5W-40 6L RM340 · Oil filter RM65 · Spark plugs x4 RM220 · Labour RM120"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className={`mt-1 w-full p-3 rounded-xl ${GLASS_WELL_CLASS} text-xs text-[#111315] placeholder:text-[#7E848A] hover:from-[#CFD3CE]/58 hover:to-white/72 focus:from-[#E5E7E4]/75 focus:to-white/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 transition-all resize-none`}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 rounded-full bg-[#111315] text-white text-[13px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(17,19,21,0.18)] hover:bg-black/85 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{editingId ? 'Update repair' : 'Save repair'}</span>
                  </button>
                </form>
              )}

              {repairs.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#5E646A]">
                  No repairs logged yet for {car.displayTitle}. Tap + above to add a repair or service.
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-black/[0.06]">
                    {visibleRepairs.map((entry) => {
                      const isEditingRow = editingId === entry.id && showAddForm;
                      const isService = entry.area === 'service-center';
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
                            aria-label={`Edit repair ${entry.headline}`}
                            className={`flex flex-col px-2.5 py-2.5 -mx-2.5 rounded-2xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 ${
                              isEditingRow
                                ? 'bg-white/60 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.9)]'
                                : 'hover:bg-white/35'
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-display font-semibold text-sm text-[#111315] truncate">
                                {entry.headline}
                              </span>
                              <span className="font-mono text-xs font-bold text-[#111315] tabular-nums shrink-0">
                                {formatRM(entry.cost)}
                              </span>
                            </div>

                            <div className="mt-0.5 flex items-end justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap text-xs text-[#5E646A]">
                                  <span className="tabular-nums">
                                    {formatDisplayDate(entry.date)}
                                  </span>
                                  <span aria-hidden="true" className="text-[#8C9298]">
                                    ·
                                  </span>
                                  <span
                                    className={
                                      isService
                                        ? 'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold text-[#3B5782] bg-gradient-to-b from-[#6B88B4]/22 via-[#8CA6CC]/16 to-white/75 backdrop-blur-md border border-[#5C769D]/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_1px_3px_rgba(78,106,148,0.1)]'
                                        : 'font-medium text-[#D9480F]'
                                    }
                                  >
                                    {REPAIR_AREA_LABELS[entry.area]}
                                  </span>
                                  {entry.garage && (
                                    <>
                                      <span aria-hidden="true" className="text-[#8C9298]">
                                        ·
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[#111315] font-medium truncate">
                                        <MapPin className="w-3 h-3 text-[#5E646A] shrink-0" />
                                        <span className="truncate">{entry.garage}</span>
                                      </span>
                                    </>
                                  )}
                                </div>

                                {entry.notes && (
                                  <div className="mt-1.5">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setExpandedNoteIds((prev) => ({
                                          ...prev,
                                          [entry.id]: !prev[entry.id],
                                        }));
                                      }}
                                      aria-expanded={Boolean(expandedNoteIds[entry.id])}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/65 hover:bg-white/90 text-[10.5px] font-medium text-[#4F555B] hover:text-[#111315] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] transition-colors cursor-pointer"
                                    >
                                      <span>
                                        {expandedNoteIds[entry.id] ? 'Hide parts & prices' : 'Parts & prices'}
                                      </span>
                                      <ChevronDown
                                        className={`w-3 h-3 transition-transform duration-150 ${
                                          expandedNoteIds[entry.id] ? 'rotate-180' : ''
                                        }`}
                                      />
                                    </button>
                                    {expandedNoteIds[entry.id] && (
                                      <p className="mt-1.5 text-xs text-[#5E646A] leading-relaxed whitespace-pre-line break-words">
                                        {entry.notes}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteRepair(entry.id);
                                }}
                                aria-label={`Delete repair ${entry.headline}`}
                                className="w-8 h-8 -mr-1.5 -mb-1 rounded-full flex items-center justify-center text-[#7E848A] hover:text-red-600 hover:bg-white/70 transition-colors shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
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

  const selectedDetailModal = (
    <AnimatePresence>
      {detailModalOpen && lockedRepair && (
        <motion.div
          key="selected-repair-detail-modal"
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
          onClick={() => setDetailModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#E9EBE7]/45 backdrop-blur-md flex items-end sm:items-center justify-center px-3.5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-4"
        >
          <motion.section
            key={`selected-detail-sheet-${lockedRepair.id}`}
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
            aria-label={`Details for ${lockedRepair.headline}`}
            className="w-full max-w-[396px] max-h-[84dvh] rounded-[28px] bg-gradient-to-b from-white/82 via-[#F2F3F0]/74 to-[#E7E9E6]/70 backdrop-blur-2xl shadow-[0_20px_50px_rgba(17,19,21,0.16),inset_0_1.5px_1.5px_rgba(255,255,255,0.95),inset_0_-1px_2px_rgba(17,19,21,0.05)] flex flex-col overflow-hidden"
          >
            {/* Modal Header: Title + Top-Right Collapse Icon */}
            <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-3 shrink-0">
              <h2 className="font-display text-[17px] font-semibold tracking-tight text-[#111315] leading-snug min-w-0">
                {lockedRepair.headline}
              </h2>

              <button
                type="button"
                onClick={() => setDetailModalOpen(false)}
                aria-label="Collapse repair details"
                title="Collapse"
                className={GLASS_ICON_BTN_CLASS}
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Body: Price Left + Date Right, Location + Area & Notes */}
            <div className="border-t border-black/[0.05] flex-1 overflow-y-auto no-scrollbar px-4 py-3.5 space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-xl font-bold text-[#111315] tabular-nums shrink-0">
                  {formatRM(lockedRepair.cost)}
                </span>
                <span className="text-sm font-medium text-[#5E646A] tabular-nums shrink-0">
                  {formatDisplayDate(lockedRepair.date)}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap text-xs text-[#5E646A]">
                {lockedRepair.garage && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDetailModalOpen(false);
                        onNavigateToContact?.(lockedRepair.garage);
                      }}
                      aria-label={`View ${lockedRepair.garage} in contacts`}
                      className="inline-flex items-center gap-1 text-[#111315] hover:text-[#4E6A94] font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 rounded-md"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#5E646A] shrink-0" />
                      <span className="text-left">{lockedRepair.garage}</span>
                    </button>
                    <span aria-hidden="true" className="text-[#8C9298]">
                      ·
                    </span>
                  </>
                )}

                <span
                  className={
                    lockedRepair.area === 'service-center'
                      ? 'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold text-[#3B5782] bg-gradient-to-b from-[#6B88B4]/22 via-[#8CA6CC]/16 to-white/75 backdrop-blur-md border border-[#5C769D]/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_1px_3px_rgba(78,106,148,0.1)]'
                      : 'font-medium text-[#D9480F]'
                  }
                >
                  {REPAIR_AREA_LABELS[lockedRepair.area]}
                </span>
              </div>

              {lockedRepair.notes && (
                <div className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_1px_4px_rgba(17,19,21,0.04)] px-3.5 py-3">
                  <p className="text-xs text-[#111315] leading-relaxed whitespace-pre-line break-words">
                    {lockedRepair.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Bottom Row: See other entries (left) + Edit Circle (right) */}
            <div className="px-4 pb-4 pt-1 shrink-0 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setDetailModalOpen(false);
                  setSheetExpanded(true);
                }}
                className={`flex-1 min-h-[44px] rounded-2xl ${GLASS_WELL_CLASS} hover:from-[#CFD3CE]/58 hover:to-white/75 active:scale-[0.99] text-xs font-semibold text-[#111315] flex items-center justify-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25`}
              >
                <span>See other entries</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenEdit(lockedRepair)}
                aria-label="Edit selected repair"
                title="Edit"
                className="w-11 h-11 rounded-full bg-gradient-to-b from-[#D7DAD6]/52 to-white/75 backdrop-blur-md shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.92),0_2px_6px_rgba(17,19,21,0.06)] flex items-center justify-center text-[#111315] hover:from-white/85 hover:to-white/95 active:scale-[0.96] transition-all shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <main className="relative z-10 flex-1 min-h-0 max-w-5xl lg:max-w-[540px] w-full mx-auto pt-2.5 pb-[calc(4.7rem+env(safe-area-inset-bottom))] flex flex-col justify-between gap-2 lg:gap-4">
      {/* Top Section: Vehicle Title + Bird's-Eye Car + Repair Detail Box */}
      <section className="relative flex-1 min-h-0 px-4 flex flex-col justify-between gap-2 lg:gap-3">
        {/* Vehicle Header Row */}
        <div className="shrink-0 px-0.5 pr-10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-medium tracking-tight text-[#111315] leading-tight truncate">
                {car.displayTitle}
              </h1>
              {car.id === 'slk250' && viewMode === 1 && (
                <button
                  type="button"
                  onClick={toggleSlkRoofDown}
                  aria-label={
                    slkRoofDown
                      ? 'Switch Mercedes SLK to roof up view'
                      : 'Switch Mercedes SLK to roof down view'
                  }
                  aria-pressed={slkRoofDown}
                  title={slkRoofDown ? 'Roof up view' : 'Roof down view'}
                  className={`w-6 h-6 rounded-full border shadow-[0_2px_8px_rgba(17,19,21,0.06)] flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/30 ${
                    slkRoofDown
                      ? 'bg-[#111315] border-[#111315] text-white'
                      : 'bg-white/80 border-black/10 text-[#111315] hover:bg-white'
                  }`}
                >
                  <RotateCw
                    className={`w-3 h-3 transition-transform duration-300 ${
                      slkRoofDown ? 'rotate-180' : 'rotate-0'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Vertical 1 / 2 / 3 View Mode Switcher on Right Side */}
        <div
          role="group"
          aria-label={`${car.displayTitle} repair view mode`}
          className="absolute top-0 right-4 z-30 inline-flex flex-col items-center p-0.5 rounded-full bg-gradient-to-b from-[#CFD3CE]/75 via-[#DDE0DC]/70 to-[#ECEDEA]/80 backdrop-blur-md shadow-[inset_0_1.5px_3px_rgba(17,19,21,0.09),inset_0_-1px_1.5px_rgba(255,255,255,0.92)]"
        >
          {([1, 2, 3] as const).map((mode) => {
            const isActive = viewMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleChangeViewMode(mode)}
                aria-label={
                  mode === 1
                    ? 'Top view'
                    : mode === 2
                      ? 'Layered exploded view'
                      : 'Technical drawing view'
                }
                aria-pressed={isActive}
                className={`relative w-7 h-7 rounded-full text-[11px] font-mono font-semibold tabular-nums flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25 ${
                  isActive
                    ? 'text-[#111315]'
                    : 'text-[#6A7077] hover:text-[#111315]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="repair-mode-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-b from-white to-[#F7F8F6] shadow-[0_2px_7px_rgba(17,19,21,0.12),inset_0_1px_1px_rgba(255,255,255,1)]"
                  />
                )}
                <span className="relative z-10">{mode}</span>
              </button>
            );
          })}
        </div>

        {/* Bird's-Eye Car Image Container (matches Home outer/inner structure for identical sizing & centering) */}
        <div className="flex-1 min-h-[160px] max-h-[330px] md:max-h-[255px] lg:max-h-[310px] my-auto py-2 md:py-0 relative">
          <div
            className={`w-full h-full flex items-center justify-center relative select-none ${
              isView1Zoomed || keepClipped ? 'overflow-hidden rounded-2xl' : ''
            }`}
          >
            {isInteractiveMapMode && (selectedRepairId || serviceFocused) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRepairId(null);
                  setServiceFocused(false);
                  setHoveredRepairId(null);
                  setHoveredService(false);
                }}
                aria-label="Clear selected repair"
                className="absolute inset-0 z-0 cursor-pointer focus:outline-none"
              />
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={car.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  scale: zoomMeta.scale,
                  x: zoomMeta.x,
                  y: zoomMeta.y,
                }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 280, damping: 30 }}
                onAnimationComplete={() => {
                  if (!isView1Zoomed) setKeepClipped(false);
                }}
                className={`pointer-events-none relative h-full max-w-full flex items-center justify-center origin-center will-change-transform ${
                  isDrawingMode
                    ? 'w-full max-w-[390px]'
                    : isLayeredMode
                      ? car.id === 'fortuner'
                        ? 'aspect-[688/1088]'
                        : 'aspect-[626/1015]'
                      : 'aspect-[4/7]'
                }`}
              >
                {/* Scaled Car Cutout + Interactive Repair Pins */}
                <motion.div
                  animate={{
                    scaleX:
                      isLayeredMode || isDrawingMode || isView1Zoomed
                        ? 1
                        : baseCarScale * widthFactor,
                    scaleY:
                      isLayeredMode || isDrawingMode || isView1Zoomed
                        ? 1
                        : baseCarScale,
                    y:
                      car.id === 'fortuner' && viewMode === 1 && !isView1Zoomed
                        ? 6
                        : 0,
                  }}
                  transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                  className="pointer-events-none relative w-full h-full flex items-center justify-center origin-center will-change-transform"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={
                        car.id === 'slk250'
                          ? viewMode === 3
                            ? 'slk-repair-drawing'
                            : viewMode === 2
                              ? 'slk-repair-layered'
                              : slkRoofDown
                                ? 'slk-repair-open'
                                : 'slk-repair-closed'
                          : viewMode === 3
                            ? 'fortuner-repair-drawing'
                            : viewMode === 2
                              ? 'fortuner-repair-layered'
                              : 'fortuner-repair-top'
                      }
                      src={activeSrc}
                      alt={
                        viewMode === 3
                          ? `${car.displayTitle} technical drawing`
                          : viewMode === 2
                            ? `${car.displayTitle} layered exploded repair map`
                            : `${car.displayTitle} top-down repair map${
                                car.id === 'slk250' && slkRoofDown ? ' (roof down)' : ''
                              }`
                      }
                      referrerPolicy="no-referrer"
                      initial={prefersReducedMotion ? false : { opacity: 0.35, scale: 0.99 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.25, scale: 0.99 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className={`w-full h-full object-contain pointer-events-none ${
                        isDrawingMode
                          ? ''
                          : 'drop-shadow-[0_10px_18px_rgba(17,19,21,0.12)]'
                      }`}
                    />
                  </AnimatePresence>

                  {/* Interactive Pins (Modes 1 & 2) */}
                  {isInteractiveMapMode && (
                    <>

                      {/* Center Roof Servicing Hotspot (iconless; shows bluish circle on hover or press) */}
                      <button
                        type="button"
                        onPointerEnter={(e) => {
                          if (e.pointerType !== 'touch') setHoveredService(true);
                        }}
                        onPointerLeave={(e) => {
                          if (e.pointerType !== 'touch') setHoveredService(false);
                        }}
                        onClick={() => {
                          if (serviceFocused) {
                            setServiceFocused(false);
                            setSelectedRepairId(null);
                          } else {
                            setServiceFocused(true);
                            setSelectedRepairId(serviceRepairs[0]?.id ?? null);
                          }
                        }}
                        aria-label={
                          serviceRepairs.length > 0
                            ? `Servicing (${serviceRepairs.length} records)`
                            : 'Servicing area (center)'
                        }
                        aria-pressed={serviceFocused}
                        style={{
                          left: `${serviceCenterCoords.x}%`,
                          top: `${serviceCenterCoords.y}%`,
                        }}
                        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 z-10 w-14 h-20 flex items-center justify-center cursor-pointer focus:outline-none group"
                      >
                        <span
                          className={`w-10 h-10 rounded-full transition-all duration-150 ${
                            serviceFocused
                              ? 'bg-[#5C769D]/30 ring-2 ring-[#5C769D] shadow-[0_0_18px_rgba(92,118,157,0.52)] scale-105'
                              : 'bg-transparent group-hover:bg-[#5C769D]/26 group-hover:ring-2 group-hover:ring-[#5C769D]/80 group-hover:shadow-[0_0_16px_rgba(92,118,157,0.45)] group-hover:scale-105'
                          }`}
                        />
                      </button>

                      {/* Non-Servicing Area Repair Pins (Collision-Separated) */}
                      {positionedPins.map(({ entry, x, y }) => {
                        const isSelected = selectedRepairId === entry.id && !serviceFocused;
                        const isActive = hoveredRepairId === entry.id || isSelected;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onPointerEnter={(e) => {
                              if (e.pointerType !== 'touch') setHoveredRepairId(entry.id);
                            }}
                            onPointerLeave={(e) => {
                              if (e.pointerType !== 'touch') {
                                setHoveredRepairId((prev) => (prev === entry.id ? null : prev));
                              }
                            }}
                            onClick={() => {
                              setServiceFocused(false);
                              setSelectedRepairId(isSelected ? null : entry.id);
                            }}
                            aria-label={`Select repair ${entry.headline}`}
                            aria-pressed={isSelected}
                            style={{ left: `${x}%`, top: `${y}%` }}
                            className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center cursor-pointer focus:outline-none group"
                          >
                            <span
                              className={`rounded-full transition-all duration-150 flex items-center justify-center ${
                                isActive
                                  ? 'w-5 h-5 bg-[#FF5A1F] ring-4 ring-[#FF5A1F]/28 border-2 border-white shadow-[0_4px_14px_rgba(255,90,31,0.45)] scale-110'
                                  : 'w-3.5 h-3.5 bg-[#111315] border-2 border-white shadow-[0_2px_8px_rgba(17,19,21,0.3)] group-hover:scale-125'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </>
                  )}
                </motion.div>

                {/* Hover / Non-Zoomed Floating Callout moved to outer stage below so it never clips off mobile viewports */}
              </motion.div>
            </AnimatePresence>

            {/* Unzoomed Floating Callout Next to Car (Header + Price, plus Date on 3rd line for non-servicing repairs) */}
            <AnimatePresence>
              {!isView1Zoomed && calloutRepair && calloutPinCoords && (
                <motion.div
                  key={calloutRepair.id}
                  initial={{ opacity: 0, x: isCalloutLeft ? 6 : -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: isCalloutLeft ? 4 : -4 }}
                  transition={{ duration: 0.18 }}
                  style={{ top: `${calloutTopPct}%` }}
                  className={`pointer-events-none absolute -translate-y-1/2 z-20 ${
                    isCalloutLeft
                      ? isLayeredMode
                        ? 'left-0 right-[calc(50%+96px)] sm:right-[calc(50%+114px)] text-right'
                        : 'left-0 right-[calc(50%+88px)] sm:right-[calc(50%+104px)] text-right'
                      : isLayeredMode
                        ? 'left-[calc(50%+96px)] sm:left-[calc(50%+114px)] right-0 text-left'
                        : 'left-[calc(50%+88px)] sm:left-[calc(50%+104px)] right-0 text-left'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(calloutRepair)}
                    aria-label={`View or edit ${calloutRepair.headline}`}
                    className={`pointer-events-auto group inline-block max-w-full space-y-0.5 cursor-pointer focus:outline-none ${
                      isCalloutLeft ? 'text-right' : 'text-left'
                    }`}
                  >
                    <p className="font-display text-[11.5px] sm:text-sm font-medium text-[#2A2E33] leading-tight line-clamp-2 break-words">
                      {calloutRepair.headline}
                    </p>
                    <p className="font-display text-[17px] sm:text-xl font-light text-[#111315] tabular-nums whitespace-nowrap leading-none pt-0.5">
                      {formatRM(calloutRepair.cost)}
                    </p>
                    {!isCalloutService && calloutRepair.area !== 'service-center' && (
                      <p className="font-sans text-[11px] sm:text-xs font-normal text-[#5E646A] whitespace-nowrap leading-tight pt-0.5">
                        {formatRenewalDate(calloutRepair.date)}
                      </p>
                    )}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* View 1 Zoomed Floating Callout Next to Selected Area (Header + Price, plus Date on 3rd line for non-servicing repairs) */}
            <AnimatePresence mode="wait">
              {isView1Zoomed && lockedRepair && (
                <motion.div
                  key={`zoom-callout-${lockedRepair.id}`}
                  initial={{
                    opacity: 0,
                    x: zoomMeta.calloutSide === 'left' ? -10 : 10,
                  }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{
                    opacity: 0,
                    x: zoomMeta.calloutSide === 'left' ? -8 : 8,
                    transition: { duration: 0.14 },
                  }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                  style={{ top: `${zoomMeta.calloutTopPct}%` }}
                  className={`pointer-events-auto absolute -translate-y-1/2 z-20 max-w-[118px] sm:max-w-[165px] ${
                    zoomMeta.calloutSide === 'left'
                      ? 'left-2 sm:left-3 text-left'
                      : 'right-2 sm:right-3 text-right'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(lockedRepair)}
                    aria-label={`View or edit ${lockedRepair.headline}`}
                    className={`group space-y-0.5 max-w-full cursor-pointer focus:outline-none ${
                      zoomMeta.calloutSide === 'left' ? 'text-left' : 'text-right'
                    }`}
                  >
                    <p className="font-display text-[12px] sm:text-sm font-medium text-[#2A2E33] leading-tight line-clamp-2 break-words">
                      {lockedRepair.headline}
                    </p>
                    <p className="font-display text-[17px] sm:text-xl font-light text-[#111315] tabular-nums whitespace-nowrap leading-none pt-0.5">
                      {formatRM(lockedRepair.cost)}
                    </p>
                    {!serviceFocused && lockedRepair.area !== 'service-center' && (
                      <p className="font-sans text-[11px] sm:text-xs font-normal text-[#5E646A] whitespace-nowrap leading-tight pt-0.5">
                        {formatRenewalDate(lockedRepair.date)}
                      </p>
                    )}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Single Repair Detail Box at Bottom (normal-flow 114px slot prevents overlap and car shift; notes capped at 2 lines) */}
        <div className="shrink-0 h-[114px] flex flex-col justify-end">
          <AnimatePresence mode="wait">
          {lockedRepair ? (
            <motion.div
              key={`detail-${lockedRepair.id}`}
              role="button"
              tabIndex={0}
              onClick={() => setDetailModalOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setDetailModalOpen(true);
                }
              }}
              aria-label={`View full details for ${lockedRepair.headline}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16 }}
              className="px-4 py-2.5 rounded-2xl bg-[#E6E8E4] hover:bg-[#DFE2DD] active:scale-[0.995] text-[#111315] shadow-[0_0_8px_1px_rgba(17,19,21,0.07)] transition-colors flex flex-col justify-between cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h2 className="font-display text-[17px] font-bold tracking-tight text-[#111315] leading-snug truncate">
                      {lockedRepair.headline}
                    </h2>
                    {isServiceLocked && serviceRepairs.length > 1 && (
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            cycleServiceRepair(1);
                          }}
                          aria-label="Older service entry"
                          className="w-5 h-5 rounded-full bg-white/75 hover:bg-white text-[#111315] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            cycleServiceRepair(-1);
                          }}
                          aria-label="Newer service entry"
                          className="w-5 h-5 rounded-full bg-white/75 hover:bg-white text-[#111315] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="font-display text-[17px] font-bold tabular-nums text-[#111315] shrink-0">
                    {formatRM(lockedRepair.cost)}
                  </span>
                </div>

                {lockedRepair.notes && (
                  <p className="mt-1 text-xs text-[#4F555B] leading-snug line-clamp-2 break-words">
                    {lockedRepair.notes}
                  </p>
                )}
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#111315] min-w-0">
                  {lockedRepair.garage && (
                    <>
                      <MapPin className="w-3.5 h-3.5 text-[#5E646A] shrink-0" />
                      <span className="truncate">{lockedRepair.garage}</span>
                    </>
                  )}
                </span>

                <span className="font-display text-[12px] font-semibold tracking-tight tabular-nums text-[#111315] whitespace-nowrap shrink-0">
                  {formatRenewalDate(lockedRepair.date)}
                </span>
              </div>
            </motion.div>
          ) : isServiceLocked ? (
            <motion.div
              key="service-empty-box"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16 }}
              className="min-h-[76px] px-4 py-2.5 rounded-2xl bg-[#E6E8E4] text-[#111315] shadow-[0_0_8px_1px_rgba(17,19,21,0.07)] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-semibold text-[#4E6A94] block">
                  SERVICING
                </span>
                <p className="mt-1 font-display text-[16px] font-semibold text-[#111315] truncate">
                  No servicing logged yet
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenAdd('service-center')}
                aria-label="Log servicing"
                title="Log servicing"
                className="w-10 h-10 rounded-full bg-[#111315] text-white flex items-center justify-center hover:bg-black/85 active:scale-[0.96] transition-all shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25"
              >
                <Plus className="w-4 h-4" />
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="all-repairs-summary"
              type="button"
              onClick={() => setSheetExpanded(true)}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16 }}
              aria-label="Open past repairs"
              className="w-full min-h-[76px] text-left px-4 py-2.5 rounded-2xl bg-[#E6E8E4] hover:bg-[#DFE2DD] active:scale-[0.995] text-[#111315] shadow-[0_0_8px_1px_rgba(17,19,21,0.07)] transition-colors flex flex-col justify-start cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-mono text-[11px] font-semibold text-[#5E646A]">
                  ALL REPAIRS
                </span>
                <span className="w-6 h-6 rounded-full bg-white/75 flex items-center justify-center text-[#111315] shrink-0">
                  <ChevronUp className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="mt-1.5 flex items-baseline justify-between gap-2 w-full">
                <span className="font-display text-2xl font-bold tabular-nums leading-none text-[#111315]">
                  {formatRM(totalSpend)}
                </span>
                {sinceFirstEntryLabel && (
                  <span className="font-display text-[12px] font-medium text-[#5E646A] tabular-nums whitespace-nowrap shrink-0">
                    {sinceFirstEntryLabel}
                  </span>
                )}
              </div>
            </motion.button>
          )}
          </AnimatePresence>
        </div>
      </section>


      {typeof document !== 'undefined'
        ? createPortal(
            <>
              {expandedModal}
              {selectedDetailModal}
            </>,
            document.body
          )
        : (
          <>
            {expandedModal}
            {selectedDetailModal}
          </>
        )}
    </main>
  );
}
