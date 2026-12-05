import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowLeftRight, Check, Plus, RotateCw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signInWithPopup, type User } from 'firebase/auth';
import {
  CarId,
  CarProfile,
  CarRenewals,
  CarWashLogEntry,
  CORNER_LABELS,
  FuelLogEntry,
  PressureLogEntry,
  PurchaseLogEntry,
  RepairLogEntry,
  SavedTyreOption,
  TYRE_CORNERS,
  TyreContact,
  TyreCorner,
} from './types';
import {
  formatTyreAgeMonths,
  formatWeekdayMonthDay,
  getCornerPurchaseInfo,
  getDaysSince,
  getFuelEstimatedRangeMap,
  INITIAL_GARAGE,
  parseLocalDate,
} from './data/initialGarage';
import { auth, googleProvider } from './firebase';
import {
  addCarWashLogRecord,
  addContactRecord,
  addFuelLogRecord,
  addPressureLogRecord,
  addPurchaseLogRecord,
  addRepairLogRecord,
  addSavedTyreRecord,
  deleteCarWashLogRecord,
  deleteContactRecord,
  deleteFuelLogRecord,
  deletePressureLogRecord,
  deletePurchaseLogRecord,
  deleteRepairLogRecord,
  deleteSavedTyreRecord,
  ensureUserGarageSeeded,
  subscribeToUserGarage,
  updateCarOdometerRecord,
  updateCarRenewalsRecord,
  updateContactRecord,
  updateFuelLogRecord,
  updatePressureLogRecord,
  updateRepairLogRecord,
  updateSavedTyreRecord,
} from './services/garageFirestore';
import { CarBirdsEyeView } from './components/CarBirdsEyeView';
import { LogSheetMode, PressureLogSheet } from './components/PressureLogSheet';
import { PurchasesView } from './components/PurchasesView';
import { RepairsView } from './components/RepairsView';
import { QuickLogModal, type LogModalStep } from './components/QuickLogModal';
import { ActiveTab, BottomNav } from './components/BottomNav';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SplashScreen } from './components/SplashScreen';
import { SignInScreen } from './components/SignInScreen';

const FUEL_CARD_SWAP_VARIANTS = {
  enter: (goingForward: boolean) => ({
    opacity: 0,
    y: goingForward ? 12 : -12,
    scale: 0.98,
  }),
  center: {
    opacity: 1,
    y: 0,
    scale: 1,
  },
  exit: (goingForward: boolean) => ({
    opacity: 0,
    y: goingForward ? -12 : 12,
    scale: 0.98,
  }),
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [hydratingData, setHydratingData] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [carsMeta, setCarsMeta] = useState<
    Partial<Record<CarId, Omit<CarProfile, 'pressureLogs' | 'purchaseLogs'>>>
  >({});
  const [pressureLogsByCar, setPressureLogsByCar] = useState<Record<CarId, PressureLogEntry[]>>({
    slk250: [],
    fortuner: [],
  });
  const [purchaseLogsByCar, setPurchaseLogsByCar] = useState<Record<CarId, PurchaseLogEntry[]>>({
    slk250: [],
    fortuner: [],
  });
  const [carWashLogsByCar, setCarWashLogsByCar] = useState<Record<CarId, CarWashLogEntry[]>>({
    slk250: [],
    fortuner: [],
  });
  const [repairLogsByCar, setRepairLogsByCar] = useState<Record<CarId, RepairLogEntry[]>>({
    slk250: [],
    fortuner: [],
  });
  const [fuelLogsByCar, setFuelLogsByCar] = useState<Record<CarId, FuelLogEntry[]>>({
    slk250: [],
    fortuner: [],
  });
  const [savedTyresByCar, setSavedTyresByCar] = useState<Record<CarId, SavedTyreOption[]>>({
    slk250: [],
    fortuner: [],
  });
  const [savedTyresSynced, setSavedTyresSynced] = useState(false);
  const [savedTyresRulesPending, setSavedTyresRulesPending] = useState(false);
  const [contacts, setContacts] = useState<TyreContact[]>([]);

  const [activeCarId, setActiveCarId] = useState<CarId>('slk250');
  const [activeTab, setActiveTab] = useState<ActiveTab>('garage');
  const [selectedCorner, setSelectedCorner] = useState<TyreCorner | null>(null);
  const [roofSelected, setRoofSelected] = useState(false);
  const [fuelViewActive, setFuelViewActive] = useState(false);
  const [showRecentTopUpBox, setShowRecentTopUpBox] = useState(false);
  const [showAllFuelBox, setShowAllFuelBox] = useState(false);
  const carStageRef = useRef<HTMLDivElement | null>(null);
  const carSwipeStartRef = useRef<{
    x: number;
    y: number;
    pointerId: number;
    triggered: boolean;
  } | null>(null);
  const carSwipeConsumedRef = useRef(false);
  const [carStageBounds, setCarStageBounds] = useState<{
    padTop: number;
    innerHeight: number;
  }>({ padTop: 8, innerHeight: 0 });
  const [carVerticalBounds, setCarVerticalBounds] = useState<{
    topFrac: number;
    bottomFrac: number;
  }>({ topFrac: 0.05, bottomFrac: 0.96 });
  const handleCarVerticalBoundsChange = useCallback(
    (bounds: { topFrac: number; bottomFrac: number }) => {
      setCarVerticalBounds((prev) =>
        Math.abs(prev.topFrac - bounds.topFrac) < 0.002 &&
        Math.abs(prev.bottomFrac - bounds.bottomFrac) < 0.002
          ? prev
          : bounds
      );
    },
    []
  );
  const [odometerModalOpen, setOdometerModalOpen] = useState(false);
  const [draftOdometerKm, setDraftOdometerKm] = useState('');
  const [logExpanded, setLogExpanded] = useState(false);
  const [logSheetMode, setLogSheetMode] = useState<LogSheetMode>('pressure');
  const [purchasesExpanded, setPurchasesExpanded] = useState(false);
  const [repairsExpanded, setRepairsExpanded] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logModalInitialStep, setLogModalInitialStep] = useState<LogModalStep>('choose');
  const [addPurchaseOpen, setAddPurchaseOpen] = useState(false);
  const [addRepairOpen, setAddRepairOpen] = useState(false);
  const [pendingContactQuery, setPendingContactQuery] = useState<{
    name: string;
    ts: number;
  } | null>(null);
  const [slkRoofDown, setSlkRoofDown] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('inflate_slk_roof_down') === '1';
    } catch {
      return false;
    }
  });

  const toggleSlkRoofDown = () => {
    setSlkRoofDown((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('inflate_slk_roof_down', next ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };
  const [shouldSkipBootSplash] = useState(() => {
    if (typeof window === 'undefined') return false;
    const now = Date.now();
    try {
      const skipSession = window.sessionStorage.getItem('inflate_skip_boot_splash');
      const skipLocal = window.localStorage.getItem('inflate_skip_boot_splash');
      if (skipSession === '1' || skipLocal === '1') {
        window.sessionStorage.removeItem('inflate_skip_boot_splash');
        window.localStorage.removeItem('inflate_skip_boot_splash');
        return true;
      }

      const lastSessionRaw = window.sessionStorage.getItem('inflate_boot_splash_at');
      if (lastSessionRaw) {
        const elapsed = now - Number(lastSessionRaw);
        if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < 15000) {
          return true;
        }
      }

      const lastLocalRaw = window.localStorage.getItem('inflate_boot_splash_at');
      if (lastLocalRaw) {
        const elapsed = now - Number(lastLocalRaw);
        if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < 6500) {
          return true;
        }
      }

      window.sessionStorage.setItem('inflate_boot_splash_at', String(now));
      window.localStorage.setItem('inflate_boot_splash_at', String(now));
    } catch {
      // Ignore storage restrictions
    }
    return false;
  });

  const [introComplete, setIntroComplete] = useState(shouldSkipBootSplash);
  const [manualSplashOpen, setManualSplashOpen] = useState(false);
  const [hasShownSignIn, setHasShownSignIn] = useState(false);
  const [bootSplashFinished, setBootSplashFinished] = useState(shouldSkipBootSplash);

  useEffect(() => {
    if (shouldSkipBootSplash) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      setIntroComplete(true);
    }, prefersReduced ? 320 : 2900);
    return () => window.clearTimeout(timer);
  }, [shouldSkipBootSplash]);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 3000);
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      window.clearTimeout(fallbackTimer);
      setUser(nextUser);
      setAuthReady(true);
      setAuthError(null);
      if (!nextUser) {
        setHasShownSignIn(true);
      }
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setCarsMeta({});
      setPressureLogsByCar({ slk250: [], fortuner: [] });
      setPurchaseLogsByCar({ slk250: [], fortuner: [] });
      setCarWashLogsByCar({ slk250: [], fortuner: [] });
      setRepairLogsByCar({ slk250: [], fortuner: [] });
      setFuelLogsByCar({ slk250: [], fortuner: [] });
      setSavedTyresByCar({ slk250: [], fortuner: [] });
      setSavedTyresSynced(false);
      setSavedTyresRulesPending(false);
      setContacts([]);
      setHydratingData(false);
      return;
    }

    let cancelled = false;
    setHydratingData(true);

    let carsLoaded = false;
    let hasCarDocs = false;
    let pressureLoaded = false;
    let purchasesLoaded = false;
    let contactsLoaded = false;
    let seedingDone = false;

    const hydrationCapTimer = window.setTimeout(() => {
      if (!cancelled) {
        setHydratingData(false);
      }
    }, 1800);

    const markLoaded = () => {
      if (
        !cancelled &&
        carsLoaded &&
        pressureLoaded &&
        purchasesLoaded &&
        contactsLoaded &&
        (hasCarDocs || seedingDone)
      ) {
        window.clearTimeout(hydrationCapTimer);
        setHydratingData(false);
      }
    };

    const unsubscribeData = subscribeToUserGarage(user.uid, {
      onCars: (nextCars) => {
        setCarsMeta(nextCars);
        carsLoaded = true;
        hasCarDocs = Object.keys(nextCars).length > 0;
        markLoaded();
      },
      onPressureLogs: (grouped) => {
        setPressureLogsByCar(grouped);
        pressureLoaded = true;
        markLoaded();
      },
      onPurchaseLogs: (grouped) => {
        setPurchaseLogsByCar(grouped);
        purchasesLoaded = true;
        markLoaded();
      },
      onCarWashLogs: (grouped) => {
        setCarWashLogsByCar(grouped);
      },
      onRepairLogs: (grouped) => {
        setRepairLogsByCar(grouped);
      },
      onFuelLogs: (grouped) => {
        setFuelLogsByCar(grouped);
      },
      onContacts: (list) => {
        setContacts(list);
        contactsLoaded = true;
        markLoaded();
      },
      onSavedTyres: (grouped, hasDocs) => {
        setSavedTyresByCar(grouped);
        setSavedTyresSynced(hasDocs);
      },
      onSavedTyresRulesPending: (pending) => {
        setSavedTyresRulesPending(pending);
      },
      onError: (err) => {
        setFatalError(err);
      },
    });

    ensureUserGarageSeeded(user.uid)
      .then(() => {
        seedingDone = true;
        markLoaded();
      })
      .catch((err) => {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(hydrationCapTimer);
      unsubscribeData();
    };
  }, [user?.uid]);

  const garage = useMemo<Record<CarId, CarProfile>>(() => {
    const buildCar = (carId: CarId): CarProfile => {
      const fallback = INITIAL_GARAGE[carId];
      const meta = carsMeta[carId];
      return {
        ...(meta ?? {
          id: fallback.id,
          displayTitle: fallback.displayTitle,
          make: fallback.make,
          model: fallback.model,
          trim: fallback.trim,
          year: fallback.year,
          bodyStyle: fallback.bodyStyle,
          paintHex: fallback.paintHex,
          accentLabel: fallback.accentLabel,
          recommendedKpa: fallback.recommendedKpa,
          defaultSizes: fallback.defaultSizes,
          renewals: fallback.renewals,
          odometerKm: fallback.odometerKm,
          tankCapacityLitres: fallback.tankCapacityLitres,
          acquiredDate: fallback.acquiredDate,
        }),
        pressureLogs: pressureLogsByCar[carId],
        purchaseLogs: purchaseLogsByCar[carId],
        carWashLogs: carWashLogsByCar[carId],
        repairLogs: repairLogsByCar[carId],
        fuelLogs: fuelLogsByCar[carId],
        savedTyres: savedTyresSynced
          ? savedTyresByCar[carId]
          : savedTyresRulesPending
            ? fallback.savedTyres ?? []
            : savedTyresByCar[carId],
      };
    };

    return {
      slk250: buildCar('slk250'),
      fortuner: buildCar('fortuner'),
    };
  }, [carsMeta, pressureLogsByCar, purchaseLogsByCar, carWashLogsByCar, repairLogsByCar, fuelLogsByCar, savedTyresByCar, savedTyresSynced, savedTyresRulesPending]);

  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const rawMessage =
        error instanceof Error ? error.message : 'Unable to sign in with Google.';
      const isUnauthorizedDomain =
        rawMessage.includes('auth/unauthorized-domain') ||
        (typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          (error as { code?: unknown }).code === 'auth/unauthorized-domain');
      setAuthError(
        isUnauthorizedDomain
          ? `Unauthorized domain (${window.location.hostname}). Add this domain in Firebase Console → Authentication → Settings → Authorized domains.`
          : rawMessage
      );
    } finally {
      setSigningIn(false);
    }
  };

  const isBootHydrating =
    !bootSplashFinished &&
    (!authReady || (Boolean(user) && hydratingData && !hasShownSignIn));
  const isInteractiveSyncing = Boolean(user) && hydratingData && hasShownSignIn;
  const showSplash =
    (!bootSplashFinished && (!introComplete || isBootHydrating)) ||
    manualSplashOpen;

  useEffect(() => {
    if (!bootSplashFinished && introComplete && !isBootHydrating) {
      setBootSplashFinished(true);
    }
  }, [bootSplashFinished, introComplete, isBootHydrating]);

  useEffect(() => {
    const el = carStageRef.current;
    if (!el) return;
    const measure = () => {
      const rectHeight = el.getBoundingClientRect().height;
      const cs = window.getComputedStyle(el);
      const padTop = parseFloat(cs.paddingTop) || 0;
      const padBottom = parseFloat(cs.paddingBottom) || 0;
      const innerHeight = Math.max(0, Math.round(rectHeight - padTop - padBottom));
      if (innerHeight > 0) {
        setCarStageBounds((prev) =>
          prev.padTop === Math.round(padTop) && prev.innerHeight === innerHeight
            ? prev
            : { padTop: Math.round(padTop), innerHeight }
        );
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [user, isBootHydrating, isInteractiveSyncing, activeTab, activeCarId]);

  if (fatalError) {
    throw fatalError;
  }

  const renderContent = () => {
    if (isBootHydrating) {
      return <div className="min-h-dvh bg-[#F3F4F2] text-[#111315]" />;
    }

    if (!user || isInteractiveSyncing) {
      return (
        <SignInScreen
          signingIn={signingIn}
          syncing={isInteractiveSyncing}
          authError={authError}
          onSignIn={handleGoogleSignIn}
        />
      );
    }

    const activeCar = garage[activeCarId];
  const otherCarId: CarId = activeCarId === 'slk250' ? 'fortuner' : 'slk250';
  const otherCar = garage[otherCarId];

  const handleSwapCar = () => {
    setAddPurchaseOpen(false);
    setAddRepairOpen(false);
    setActiveCarId(otherCarId);
    setSelectedCorner(null);
    setRoofSelected(false);
    setFuelViewActive(false);
    setShowRecentTopUpBox(false);
    setShowAllFuelBox(false);
    setLogSheetMode('pressure');
    setOdometerModalOpen(false);
  };

  const sortedPressureLogs = [...activeCar.pressureLogs].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const sortedCarWashLogs = [...(activeCar.carWashLogs ?? [])].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const sortedFuelLogs = [...(activeCar.fuelLogs ?? [])].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const carWithSortedLogs: CarProfile = {
    ...activeCar,
    pressureLogs: sortedPressureLogs,
    carWashLogs: sortedCarWashLogs,
    fuelLogs: sortedFuelLogs,
  };

  const latestPressure = sortedPressureLogs[0] ?? null;
  const latestFuel = sortedFuelLogs[0] ?? null;
  const activeTopUpDate = fuelViewActive
    ? latestFuel?.date ?? null
    : latestPressure?.date ?? null;
  const activeDaysSinceTopUp = activeTopUpDate ? getDaysSince(activeTopUpDate) : null;
  const tankCapacityLitres = activeCar.tankCapacityLitres ?? 52;
  const latestFuelLitres =
    latestFuel && latestFuel.pricePerLitre > 0
      ? latestFuel.cost / latestFuel.pricePerLitre
      : 0;
  const petrolMeterFillPct =
    latestFuel && latestFuelLitres > 0
      ? Math.max(4, Math.min(100, Math.round((latestFuelLitres / tankCapacityLitres) * 100)))
      : 0;
  const isPetrolLow = latestFuel ? petrolMeterFillPct <= 18 : false;
  const formatRmCompact = (amount: number) =>
    `RM${(Math.round(amount * 100) / 100).toLocaleString('en-MY', {
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  const estimatedFuelRanges = getFuelEstimatedRangeMap(sortedFuelLogs);
  const getEffectiveRangeKm = (entry: FuelLogEntry): number | null => {
    if (entry.rangeKm !== undefined && entry.rangeKm > 0) return entry.rangeKm;
    const est = estimatedFuelRanges[entry.id];
    return est !== undefined && est > 0 ? est : null;
  };
  const latestEffectiveRangeKm = latestFuel ? getEffectiveRangeKm(latestFuel) : null;
  const latestRangeIsEstimated = Boolean(
    latestFuel && latestFuel.rangeKm === undefined && latestEffectiveRangeKm !== null
  );
  const latestFuelDateShort = latestFuel
    ? parseLocalDate(latestFuel.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '—';
  const allRangeKm =
    Math.round(
      sortedFuelLogs.reduce((sum, entry) => {
        const km = getEffectiveRangeKm(entry);
        return km !== null ? sum + km : sum;
      }, 0) * 10
    ) / 10;
  const allSpentRm =
    Math.round(
      sortedFuelLogs.reduce((sum, entry) => sum + (entry.cost > 0 ? entry.cost : 0), 0) * 100
    ) / 100;
  const allMeasuredTotals = sortedFuelLogs.reduce(
    (acc, entry) => {
      if (entry.rangeKm !== undefined && entry.rangeKm > 0 && entry.cost > 0) {
        acc.km += entry.rangeKm;
        acc.rm += entry.cost;
      }
      return acc;
    },
    { km: 0, rm: 0 }
  );
  const allKmPer10Rm =
    allMeasuredTotals.rm > 0
      ? ((allMeasuredTotals.km / allMeasuredTotals.rm) * 10).toFixed(1)
      : null;

  const weekRangeKm =
    Math.round(
      sortedFuelLogs.reduce((sum, entry) => {
        const km = getEffectiveRangeKm(entry);
        if (km === null) return sum;
        const diff = getDaysSince(entry.date);
        return diff >= 0 && diff < 7 ? sum + km : sum;
      }, 0) * 10
    ) / 10;
  const weekSpentRm =
    Math.round(
      sortedFuelLogs.reduce((sum, entry) => {
        if (entry.cost <= 0) return sum;
        const diff = getDaysSince(entry.date);
        return diff >= 0 && diff < 7 ? sum + entry.cost : sum;
      }, 0) * 100
    ) / 100;
  const weekMeasuredTotals = sortedFuelLogs.reduce(
    (acc, entry) => {
      if (entry.rangeKm === undefined || entry.rangeKm <= 0 || entry.cost <= 0) return acc;
      const diff = getDaysSince(entry.date);
      if (diff >= 0 && diff < 7) {
        acc.km += entry.rangeKm;
        acc.rm += entry.cost;
      }
      return acc;
    },
    { km: 0, rm: 0 }
  );
  const weekKmPer10Rm =
    weekMeasuredTotals.rm > 0
      ? ((weekMeasuredTotals.km / weekMeasuredTotals.rm) * 10).toFixed(1)
      : null;

  const monthRangeKm =
    Math.round(
      sortedFuelLogs.reduce((sum, entry) => {
        const km = getEffectiveRangeKm(entry);
        if (km === null) return sum;
        const diff = getDaysSince(entry.date);
        return diff >= 0 && diff < 30 ? sum + km : sum;
      }, 0) * 10
    ) / 10;
  const monthSpentRm =
    Math.round(
      sortedFuelLogs.reduce((sum, entry) => {
        if (entry.cost <= 0) return sum;
        const diff = getDaysSince(entry.date);
        return diff >= 0 && diff < 30 ? sum + entry.cost : sum;
      }, 0) * 100
    ) / 100;
  const monthMeasuredTotals = sortedFuelLogs.reduce(
    (acc, entry) => {
      if (entry.rangeKm === undefined || entry.rangeKm <= 0 || entry.cost <= 0) return acc;
      const diff = getDaysSince(entry.date);
      if (diff >= 0 && diff < 30) {
        acc.km += entry.rangeKm;
        acc.rm += entry.cost;
      }
      return acc;
    },
    { km: 0, rm: 0 }
  );
  const monthKmPer10Rm =
    monthMeasuredTotals.rm > 0
      ? ((monthMeasuredTotals.km / monthMeasuredTotals.rm) * 10).toFixed(1)
      : null;
  const expandedFuelBarTop =
    carStageBounds.innerHeight > 0
      ? Math.round(
          carStageBounds.padTop + carVerticalBounds.topFrac * carStageBounds.innerHeight
        )
      : 14;
  const expandedFuelBarHeight =
    carStageBounds.innerHeight > 0
      ? Math.max(
          100,
          Math.round(
            (carVerticalBounds.bottomFrac - carVerticalBounds.topFrac) *
              carStageBounds.innerHeight
          )
        )
      : 220;
  const isCarFocused = selectedCorner !== null || roofSelected;

  const runFirestoreAction = (promise: Promise<void>) => {
    promise.catch((err) => {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    });
  };

  const handleAddPressureLog = (entry: Omit<PressureLogEntry, 'id'>) => {
    runFirestoreAction(addPressureLogRecord(user.uid, activeCarId, entry));
  };

  const handleEditPressureLog = (id: string, entry: Omit<PressureLogEntry, 'id'>) => {
    runFirestoreAction(updatePressureLogRecord(id, entry));
  };

  const handleDeletePressureLog = (id: string) => {
    runFirestoreAction(deletePressureLogRecord(id));
  };

  const handleAddPurchase = (entry: Omit<PurchaseLogEntry, 'id'>) => {
    runFirestoreAction(addPurchaseLogRecord(user.uid, activeCarId, entry));
  };

  const handleDeletePurchase = (id: string) => {
    runFirestoreAction(deletePurchaseLogRecord(id));
  };

  const handleAddContact = (entry: Omit<TyreContact, 'id'>) => {
    runFirestoreAction(addContactRecord(user.uid, entry));
  };

  const handleUpdateContact = (id: string, entry: Omit<TyreContact, 'id'>) => {
    runFirestoreAction(updateContactRecord(id, entry));
  };

  const handleDeleteContact = (id: string) => {
    runFirestoreAction(deleteContactRecord(id));
  };

  const handleAddSavedTyre = (entry: Omit<SavedTyreOption, 'id'>) =>
    addSavedTyreRecord(user.uid, activeCarId, entry);

  const handleUpdateSavedTyre = (id: string, entry: Omit<SavedTyreOption, 'id'>) =>
    updateSavedTyreRecord(id, activeCarId, entry);

  const handleDeleteSavedTyre = (id: string) => deleteSavedTyreRecord(id);

  const handleUpdateRenewal = (field: keyof CarRenewals, date: string) => {
    const fallbackRenewals = INITIAL_GARAGE[activeCarId].renewals ?? {
      insurance: '2027-01-10',
      cartax: '2027-01-10',
    };
    const current = activeCar.renewals ?? fallbackRenewals;
    const nextRenewals: CarRenewals = {
      insurance: current.insurance,
      cartax: current.cartax,
      ...(activeCarId === 'slk250'
        ? { coolant: current.coolant ?? fallbackRenewals.coolant ?? '2026-11-16' }
        : {}),
      ...(current.carWash ? { carWash: current.carWash } : {}),
      [field]: date,
    };
    runFirestoreAction(updateCarRenewalsRecord(user.uid, activeCarId, nextRenewals));
  };

  const handleAddCarWashLog = (entry: Omit<CarWashLogEntry, 'id'>) => {
    runFirestoreAction(addCarWashLogRecord(user.uid, activeCarId, entry));
  };

  const handleDeleteCarWashLog = (id: string) => {
    runFirestoreAction(deleteCarWashLogRecord(id));
  };

  const handleAddRepairLog = (entry: Omit<RepairLogEntry, 'id'>) => {
    runFirestoreAction(addRepairLogRecord(user.uid, activeCarId, entry));
  };

  const handleUpdateRepairLog = (id: string, entry: Omit<RepairLogEntry, 'id'>) => {
    runFirestoreAction(updateRepairLogRecord(id, entry));
  };

  const handleDeleteRepairLog = (id: string) => {
    runFirestoreAction(deleteRepairLogRecord(id));
  };

  const handleAddFuelLog = (
    entry: Omit<FuelLogEntry, 'id'>,
    previousEntryRangeUpdate?: { id: string; rangeKm: number }
  ) => {
    let nextOdometerKm: number | undefined;
    if (
      previousEntryRangeUpdate &&
      activeCar.odometerKm !== undefined &&
      previousEntryRangeUpdate.rangeKm > 0
    ) {
      const prevEntry = sortedFuelLogs.find((f) => f.id === previousEntryRangeUpdate.id);
      const prevStoredRange = prevEntry?.rangeKm ?? 0;
      const delta = previousEntryRangeUpdate.rangeKm - prevStoredRange;
      if (delta !== 0) {
        nextOdometerKm = Math.max(0, activeCar.odometerKm + delta);
      }
    }
    runFirestoreAction(
      addFuelLogRecord(
        user.uid,
        activeCarId,
        entry,
        previousEntryRangeUpdate,
        nextOdometerKm
      )
    );
  };

  const handleSaveOdometer = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(draftOdometerKm.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10000000) return;
    runFirestoreAction(updateCarOdometerRecord(user.uid, activeCarId, Math.round(parsed)));
    setOdometerModalOpen(false);
  };

  const handleEditFuelLog = (id: string, entry: Omit<FuelLogEntry, 'id'>) => {
    runFirestoreAction(updateFuelLogRecord(id, entry));
  };

  const handleDeleteFuelLog = (id: string) => {
    runFirestoreAction(deleteFuelLogRecord(id));
  };

  return (
      <div
        className={
          activeTab === 'garage' || activeTab === 'repairs'
            ? 'h-dvh overflow-hidden bg-[#F3F4F2] text-[#111315] flex flex-col'
            : 'min-h-dvh bg-[#F3F4F2] text-[#111315] flex flex-col'
        }
      >
        <OfflineIndicator />
      {/* Top Bar: Left Add Action (Purchases/Repairs) or PWA Install (Home) · Centered INFLATE · Top-Right Switch Cars */}
      <header
        className={`shrink-0 bg-[#F3F4F2] border-b border-black/6 pt-[calc(0.75rem+env(safe-area-inset-top))] ${
          addPurchaseOpen ? 'relative z-40' : 'z-20'
        }`}
      >
        <div className="max-w-5xl lg:max-w-[540px] mx-auto px-4 h-13 pb-0.5 relative flex items-center justify-center">

          {activeTab === 'purchases' ? (
            <button
              type="button"
              onClick={() => setAddPurchaseOpen((prev) => !prev)}
              aria-label="Add tyre purchase"
              title="Add tyre purchase"
              className="absolute left-3.5 w-8 h-8 rounded-full bg-[#111315] text-white border border-black/8 shadow-[0_2px_8px_rgba(17,19,21,0.04)] hover:bg-black/85 active:scale-[0.96] transition-all flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-white" />
            </button>
          ) : activeTab === 'repairs' ? (
            <button
              type="button"
              onClick={() => setAddRepairOpen(true)}
              aria-label="Add repair entry"
              title="Add repair entry"
              className="absolute left-3.5 w-8 h-8 rounded-full bg-[#111315] text-white border border-black/8 shadow-[0_2px_8px_rgba(17,19,21,0.04)] hover:bg-black/85 active:scale-[0.96] transition-all flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-white" />
            </button>
          ) : (
            <div className="absolute left-3.5">
              <PWAInstallButton />
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setLogExpanded(false);
              if (activeTab === 'garage') {
                setManualSplashOpen(true);
              } else {
                setActiveTab('garage');
              }
            }}
            aria-label={activeTab === 'garage' ? 'View Inflate intro screen' : 'Go to Home'}
            title={activeTab === 'garage' ? 'View Inflate intro screen' : 'Go to Home'}
            className="font-brand text-sm sm:text-[15px] tracking-[0.42em] pl-[0.42em] uppercase text-[#111315] hover:opacity-70 active:scale-[0.98] transition-all cursor-pointer py-2"
          >
            INFLATE
          </button>

          <button
            type="button"
            onClick={handleSwapCar}
            aria-label={`Switch car to ${otherCar.displayTitle}`}
            title={`Switch to ${otherCar.displayTitle}`}
            className="absolute right-3.5 w-8 h-8 rounded-full bg-white border border-black/8 shadow-[0_2px_8px_rgba(17,19,21,0.04)] hover:bg-black/[0.02] active:scale-[0.96] transition-all flex items-center justify-center cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#111315]" />
          </button>
        </div>
      </header>

      {activeTab === 'purchases' ? (
        <>
          {!purchasesExpanded && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 bottom-0 h-52 z-0 bg-gradient-to-b from-transparent via-[#E5E8E2]/80 to-[#CFD4CC]"
            />
          )}
          <main className="relative z-10 flex-1 flex flex-col w-full pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
            <PurchasesView
              car={carWithSortedLogs}
              contacts={contacts}
              addModalOpen={addPurchaseOpen}
              onOpenAddModal={() => setAddPurchaseOpen(true)}
              onCloseAddModal={() => setAddPurchaseOpen(false)}
              onAddPurchase={handleAddPurchase}
              onDeletePurchase={handleDeletePurchase}
              onAddContact={handleAddContact}
              onUpdateContact={handleUpdateContact}
              onDeleteContact={handleDeleteContact}
              savedTyresRulesPending={savedTyresRulesPending}
              onAddSavedTyre={handleAddSavedTyre}
              onUpdateSavedTyre={handleUpdateSavedTyre}
              onDeleteSavedTyre={handleDeleteSavedTyre}
              onExpandedChange={setPurchasesExpanded}
              initialContactQuery={pendingContactQuery}
              onClearInitialContactQuery={() => setPendingContactQuery(null)}
            />
          </main>
        </>
      ) : activeTab === 'repairs' ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 h-44 z-0 bg-gradient-to-b from-transparent via-[#E8EAE6]/75 to-[#D6DAD3]"
          />
          <RepairsView
            car={carWithSortedLogs}
            contacts={contacts}
            addModalOpen={addRepairOpen}
            onCloseAddModal={() => setAddRepairOpen(false)}
            onAddRepair={handleAddRepairLog}
            onUpdateRepair={handleUpdateRepairLog}
            onDeleteRepair={handleDeleteRepairLog}
            onExpandedChange={setRepairsExpanded}
            slkRoofDown={slkRoofDown}
            onToggleSlkRoofDown={toggleSlkRoofDown}
            onNavigateToContact={(garageName) => {
              setLogExpanded(false);
              setRepairsExpanded(false);
              setPendingContactQuery({ name: garageName, ts: Date.now() });
              setActiveTab('purchases');
            }}
          />
        </>
      ) : (
        /* Single-page zero-scroll Home layout */
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 h-44 z-0 bg-gradient-to-b from-transparent via-[#E8EAE6]/75 to-[#D6DAD3]"
          />
          <main className="relative z-10 flex-1 min-h-0 max-w-5xl lg:max-w-[540px] w-full mx-auto pt-2.5 pb-[calc(4.7rem+env(safe-area-inset-bottom))] flex flex-col justify-between lg:justify-center gap-2 lg:gap-4">
          {/* Top Section: Vehicle Title + Last Top-Up + Bird's-Eye Image + FL/FR/RL/RR Boxes */}
          <section className="flex-1 lg:flex-initial min-h-0 px-4 flex flex-col gap-2 lg:gap-3">
            <div className="shrink-0 px-0.5 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="font-display text-xl sm:text-2xl font-medium tracking-tight text-[#111315] leading-tight truncate">
                    {activeCar.displayTitle}
                  </h1>
                  {activeCar.id === 'slk250' && (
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
                <AnimatePresence mode="popLayout" initial={false}>
                  {activeDaysSinceTopUp !== null && (
                    <motion.span
                      key={`${fuelViewActive ? 'fuel' : 'pressure'}-days-${activeDaysSinceTopUp}`}
                      initial={{ opacity: 0, y: fuelViewActive ? 3 : -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: fuelViewActive ? -3 : 3 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="font-display text-xl sm:text-2xl font-light tracking-tight text-[#5E646A] tabular-nums leading-tight shrink-0"
                    >
                      {activeDaysSinceTopUp === 0
                        ? 'Today'
                        : activeDaysSinceTopUp === 1
                          ? '1 day'
                          : `${activeDaysSinceTopUp} days`}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs text-[#5E646A] tabular-nums inline-flex items-baseline gap-1 overflow-hidden">
                  <span>Last Top Up:</span>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`${fuelViewActive ? 'fuel' : 'pressure'}-date-${activeTopUpDate ?? 'none'}`}
                      initial={{ opacity: 0, y: fuelViewActive ? 3 : -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: fuelViewActive ? -3 : 3 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block"
                    >
                      {activeTopUpDate ? formatWeekdayMonthDay(activeTopUpDate) : '—'}
                    </motion.span>
                  </AnimatePresence>
                </p>
                {selectedCorner && (
                  <span className="text-xs font-medium text-[#FF5A1F] shrink-0">
                    {CORNER_LABELS[selectedCorner]}
                  </span>
                )}
              </div>
            </div>

            {/* Bird's-Eye Car Image without box (supports swipe right -> fuel mode, swipe left -> pressure mode) */}
            <div
              ref={carStageRef}
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                carSwipeConsumedRef.current = false;
                carSwipeStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  pointerId: e.pointerId,
                  triggered: false,
                };
              }}
              onPointerMove={(e) => {
                const start = carSwipeStartRef.current;
                if (!start || start.pointerId !== e.pointerId || start.triggered) return;
                const dx = e.clientX - start.x;
                const dy = e.clientY - start.y;
                if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                  start.triggered = true;
                  carSwipeConsumedRef.current = true;
                  if (dx > 0 && !fuelViewActive) {
                    setSelectedCorner(null);
                    setRoofSelected(false);
                    setFuelViewActive(true);
                    setShowRecentTopUpBox(false);
                    setShowAllFuelBox(false);
                    setLogSheetMode('fuel');
                  } else if (dx < 0 && fuelViewActive) {
                    setSelectedCorner(null);
                    setRoofSelected(false);
                    setFuelViewActive(false);
                    setShowRecentTopUpBox(false);
                    setShowAllFuelBox(false);
                    setLogSheetMode('pressure');
                  }
                }
              }}
              onPointerUp={(e) => {
                const start = carSwipeStartRef.current;
                if (start && start.pointerId === e.pointerId && !start.triggered) {
                  const dx = e.clientX - start.x;
                  const dy = e.clientY - start.y;
                  if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    carSwipeConsumedRef.current = true;
                    if (dx > 0 && !fuelViewActive) {
                      setSelectedCorner(null);
                      setRoofSelected(false);
                      setFuelViewActive(true);
                      setShowRecentTopUpBox(false);
                      setShowAllFuelBox(false);
                      setLogSheetMode('fuel');
                    } else if (dx < 0 && fuelViewActive) {
                      setSelectedCorner(null);
                      setRoofSelected(false);
                      setFuelViewActive(false);
                      setShowRecentTopUpBox(false);
                      setShowAllFuelBox(false);
                      setLogSheetMode('pressure');
                    }
                  }
                }
                carSwipeStartRef.current = null;
              }}
              onPointerCancel={() => {
                carSwipeStartRef.current = null;
              }}
              onClickCapture={(e) => {
                if (carSwipeConsumedRef.current) {
                  carSwipeConsumedRef.current = false;
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              className="flex-1 lg:flex-none min-h-[160px] max-h-[330px] md:max-h-[255px] lg:h-[clamp(180px,31dvh,310px)] lg:max-h-[310px] py-2 md:py-0 relative touch-pan-y select-none"
            >
              {/* Minimalist Vertical Glassmorphism Petrol Bar below Top-Right Days Counter */}
              <motion.button
                type="button"
                onClick={() => {
                  const nextFuelView = !fuelViewActive;
                  setSelectedCorner(null);
                  setRoofSelected(false);
                  setFuelViewActive(nextFuelView);
                  setShowRecentTopUpBox(false);
                  setShowAllFuelBox(false);
                  setLogSheetMode(nextFuelView ? 'fuel' : 'pressure');
                }}
                initial={false}
                animate={{
                  top: fuelViewActive ? expandedFuelBarTop : 2,
                  height: fuelViewActive
                    ? expandedFuelBarHeight
                    : isCarFocused
                      ? 46
                      : 104,
                }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                aria-pressed={fuelViewActive}
                aria-label={
                  fuelViewActive
                    ? 'Switch back to tyre pressure view'
                    : `Show fuel summary (${latestFuelLitres.toFixed(1)} of ${tankCapacityLitres} L)`
                }
                title={fuelViewActive ? 'Back to Tyre View' : 'Fuel Summary'}
                className="group absolute -right-2 z-40 px-2 flex items-stretch justify-end cursor-pointer focus:outline-none"
              >
                <span
                  className={`relative w-[11px] h-full rounded-full bg-gradient-to-b from-white/55 via-[#E6E9E5]/45 to-[#D9DDD8]/55 backdrop-blur-xl shadow-[0_6px_18px_rgba(17,19,21,0.08),inset_0_1px_1.5px_rgba(255,255,255,0.92),inset_0_-1px_2px_rgba(17,19,21,0.06)] group-active:scale-[0.95] transition-all overflow-hidden flex flex-col justify-end ${
                    fuelViewActive
                      ? 'ring-1 ring-[#111315]/15'
                      : 'ring-1 ring-white/85 group-hover:ring-white'
                  }`}
                >
                  <motion.span
                    initial={false}
                    animate={{ height: `${petrolMeterFillPct}%` }}
                    transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                    className={`w-full rounded-full ${
                      isPetrolLow
                        ? 'bg-gradient-to-t from-[#B45309]/85 via-[#D97706]/80 to-[#F59E0B]/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)]'
                        : 'bg-gradient-to-t from-black via-[#08090B] to-[#111315] shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]'
                    }`}
                  />
                  <AnimatePresence>
                    {fuelViewActive && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="pointer-events-none absolute inset-0 z-10"
                      >
                        {[25, 50, 75].map((pct) => {
                          const isCoveredByFill = petrolMeterFillPct >= pct;
                          return (
                            <span
                              key={pct}
                              style={{ bottom: `${pct}%` }}
                              className={`absolute inset-x-[1.5px] h-[1px] transition-colors duration-200 ${
                                isCoveredByFill ? 'bg-white/70' : 'bg-[#111315]/40'
                              }`}
                            />
                          );
                        })}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-[45%] bg-gradient-to-r from-white/35 to-transparent"
                  />
                </span>
              </motion.button>

              <CarBirdsEyeView
                car={carWithSortedLogs}
                selectedCorner={selectedCorner}
                onSelectCorner={(corner) => {
                  if (corner !== null) {
                    setFuelViewActive(false);
                    setShowRecentTopUpBox(false);
                    setShowAllFuelBox(false);
                    setLogSheetMode('pressure');
                  }
                  setSelectedCorner(corner);
                }}
                onUpdateRenewal={handleUpdateRenewal}
                onDeleteCarWashLog={handleDeleteCarWashLog}
                slkRoofDown={slkRoofDown}
                onRoofSelectedChange={(sel) => {
                  if (sel) {
                    setFuelViewActive(false);
                    setShowRecentTopUpBox(false);
                    setShowAllFuelBox(false);
                    setLogSheetMode('pressure');
                  }
                  setRoofSelected(sel);
                }}
                fuelViewActive={fuelViewActive}
                onExitFuelView={() => {
                  setFuelViewActive(false);
                  setShowRecentTopUpBox(false);
                  setShowAllFuelBox(false);
                  setLogSheetMode('pressure');
                }}
                onCarVerticalBoundsChange={handleCarVerticalBoundsChange}
                onEditOdometer={() => {
                  setDraftOdometerKm(
                    activeCar.odometerKm !== undefined ? String(activeCar.odometerKm) : ''
                  );
                  setOdometerModalOpen(true);
                }}
                onOpenLogWash={() => {
                  setLogExpanded(false);
                  setAddPurchaseOpen(false);
                  setLogModalInitialStep('wash');
                  setLogModalOpen(true);
                }}
              />
            </div>

            {/* Bottom Boxes: Layered in same grid cell so expanding/collapsing fuel mode never shifts layout */}
            <div className="shrink-0 mt-auto md:mt-0 pb-1.5 md:pb-0 grid">
              <motion.div
                initial={false}
                animate={{
                  opacity: fuelViewActive ? 1 : 0,
                  y: fuelViewActive ? 0 : 10,
                  scale: fuelViewActive ? 1 : 0.98,
                }}
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden={!fuelViewActive}
                className={`col-start-1 row-start-1 self-end grid grid-cols-2 gap-2.5 will-change-transform ${
                  fuelViewActive ? 'pointer-events-auto z-10' : 'pointer-events-none'
                }`}
              >
                {/* Bottom-Left: 7 days <-> Last Top Up */}
                <button
                  type="button"
                  tabIndex={fuelViewActive ? 0 : -1}
                  onClick={() => setShowRecentTopUpBox((prev) => !prev)}
                  className="px-3 py-2.5 rounded-2xl text-left transition-colors cursor-pointer bg-[#E6E8E4] text-[#111315] shadow-[0_0_8px_1px_rgba(17,19,21,0.07)] hover:bg-[#DFE2DD] active:scale-[0.98]"
                >
                  <div className="relative overflow-hidden">
                    <AnimatePresence mode="popLayout" initial={false} custom={showRecentTopUpBox}>
                      {showRecentTopUpBox ? (
                        <motion.div
                          key="last-top-up"
                          custom={showRecentTopUpBox}
                          variants={FUEL_CARD_SWAP_VARIANTS}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="w-full"
                        >
                          <div className="flex items-center justify-between gap-1 whitespace-nowrap">
                            <span className="font-display text-[12px] font-medium text-[#5E646A] shrink-0">
                              Last Top Up
                            </span>
                            <span className="font-mono text-[10.5px] sm:text-[11px] tracking-tight text-[#5E646A] tabular-nums whitespace-nowrap">
                              {latestFuelDateShort}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-1">
                              <span className="font-display text-xl font-bold tabular-nums leading-none">
                                {latestEffectiveRangeKm !== null
                                  ? `${latestRangeIsEstimated ? '~' : ''}${latestEffectiveRangeKm}`
                                  : '—'}
                              </span>
                              {latestEffectiveRangeKm !== null && (
                                <span className="text-[11px] font-mono text-[#5E646A]">km</span>
                              )}
                            </div>
                            <span className="font-display text-[12px] font-semibold tracking-tight text-[#111315] tabular-nums whitespace-nowrap">
                              {latestFuel ? formatRmCompact(latestFuel.cost) : '—'}
                            </span>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="seven-days"
                          custom={showRecentTopUpBox}
                          variants={FUEL_CARD_SWAP_VARIANTS}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="w-full"
                        >
                          <div className="flex items-center justify-between gap-1 whitespace-nowrap">
                            <span className="font-display text-[12px] font-medium text-[#5E646A] shrink-0">
                              7 days
                            </span>
                            <span className="font-mono text-[10.5px] sm:text-[11px] tracking-tight text-[#5E646A] tabular-nums whitespace-nowrap">
                              {weekKmPer10Rm !== null ? `${weekKmPer10Rm}/10rm` : '—'}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-1">
                              <span className="font-display text-xl font-bold tabular-nums leading-none">
                                {weekRangeKm}
                              </span>
                              <span className="text-[11px] font-mono text-[#5E646A]">km</span>
                            </div>
                            <span className="font-display text-[12px] font-semibold tracking-tight text-[#111315] tabular-nums whitespace-nowrap">
                              {formatRmCompact(weekSpentRm)}
                            </span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </button>

                {/* Bottom-Right: 30 days <-> All */}
                <button
                  type="button"
                  tabIndex={fuelViewActive ? 0 : -1}
                  onClick={() => setShowAllFuelBox((prev) => !prev)}
                  className="px-3 py-2.5 rounded-2xl text-left transition-colors cursor-pointer bg-[#E6E8E4] text-[#111315] shadow-[0_0_8px_1px_rgba(17,19,21,0.07)] hover:bg-[#DFE2DD] active:scale-[0.98]"
                >
                  <div className="relative overflow-hidden">
                    <AnimatePresence mode="popLayout" initial={false} custom={showAllFuelBox}>
                      {showAllFuelBox ? (
                        <motion.div
                          key="all-fuel"
                          custom={showAllFuelBox}
                          variants={FUEL_CARD_SWAP_VARIANTS}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="w-full"
                        >
                          <div className="flex items-center justify-between gap-1 whitespace-nowrap">
                            <span className="font-display text-[12px] font-medium text-[#5E646A] shrink-0">
                              All
                            </span>
                            <span className="font-mono text-[10.5px] sm:text-[11px] tracking-tight text-[#5E646A] tabular-nums whitespace-nowrap">
                              {allKmPer10Rm !== null ? `${allKmPer10Rm}/10rm` : '—'}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-1">
                              <span className="font-display text-xl font-bold tabular-nums leading-none">
                                {allRangeKm}
                              </span>
                              <span className="text-[11px] font-mono text-[#5E646A]">km</span>
                            </div>
                            <span className="font-display text-[12px] font-semibold tracking-tight text-[#111315] tabular-nums whitespace-nowrap">
                              {formatRmCompact(allSpentRm)}
                            </span>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="thirty-days"
                          custom={showAllFuelBox}
                          variants={FUEL_CARD_SWAP_VARIANTS}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="w-full"
                        >
                          <div className="flex items-center justify-between gap-1 whitespace-nowrap">
                            <span className="font-display text-[12px] font-medium text-[#5E646A] shrink-0">
                              30 days
                            </span>
                            <span className="font-mono text-[10.5px] sm:text-[11px] tracking-tight text-[#5E646A] tabular-nums whitespace-nowrap">
                              {monthKmPer10Rm !== null ? `${monthKmPer10Rm}/10rm` : '—'}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-1">
                              <span className="font-display text-xl font-bold tabular-nums leading-none">
                                {monthRangeKm}
                              </span>
                              <span className="text-[11px] font-mono text-[#5E646A]">km</span>
                            </div>
                            <span className="font-display text-[12px] font-semibold tracking-tight text-[#111315] tabular-nums whitespace-nowrap">
                              {formatRmCompact(monthSpentRm)}
                            </span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </button>
              </motion.div>

              <motion.div
                initial={false}
                animate={{
                  opacity: fuelViewActive ? 0 : 1,
                  y: fuelViewActive ? 10 : 0,
                  scale: fuelViewActive ? 0.98 : 1,
                }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden={fuelViewActive}
                className={`col-start-1 row-start-1 grid grid-cols-2 gap-2.5 will-change-transform ${
                  fuelViewActive ? 'pointer-events-none' : 'pointer-events-auto z-10'
                }`}
              >
                {TYRE_CORNERS.map((corner) => {
                  const setKpa = activeCar.recommendedKpa[corner];
                  const psiApprox = Math.round(setKpa * 0.145);
                  const purchaseInfo = getCornerPurchaseInfo(activeCar.purchaseLogs, corner);
                  const tyreAge = purchaseInfo ? formatTyreAgeMonths(purchaseInfo.date) : null;
                  const isSelected = selectedCorner === corner;

                  let lastPrevKpa: number | null = null;
                  for (const entry of sortedPressureLogs) {
                    const beforeVal = entry.beforePressures?.[corner];
                    const lowBeforeVal =
                      entry.lowTyre?.corner === corner ? entry.lowTyre.beforeKpa : undefined;
                    const resolved = beforeVal ?? lowBeforeVal;
                    if (resolved !== undefined) {
                      lastPrevKpa = resolved;
                      break;
                    }
                  }

                  return (
                    <button
                      key={corner}
                      type="button"
                      tabIndex={fuelViewActive ? -1 : 0}
                      onClick={() => setSelectedCorner(isSelected ? null : corner)}
                      className={`px-3 py-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#111315] text-white shadow-[0_0_10px_1px_rgba(17,19,21,0.18)]'
                          : 'bg-[#E6E8E4] text-[#111315] shadow-[0_0_8px_1px_rgba(17,19,21,0.07)] hover:bg-[#DFE2DD]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 whitespace-nowrap">
                        <span
                          className={`font-mono text-xs font-semibold shrink-0 ${
                            isSelected ? 'text-[#FF5A1F]' : 'text-[#5E646A]'
                          }`}
                        >
                          {corner}
                        </span>
                        {tyreAge && (
                          <span
                            className={`font-display text-[13px] font-semibold tracking-tight tabular-nums whitespace-nowrap ${
                              isSelected ? 'text-white/95' : 'text-[#111315]'
                            }`}
                          >
                            {tyreAge}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-1">
                          <span className="font-display text-xl font-bold tabular-nums leading-none">
                            {setKpa}
                          </span>
                          <span
                            className={`text-[11px] font-mono ${
                              isSelected ? 'text-white/70' : 'text-[#5E646A]'
                            }`}
                          >
                            kPa
                          </span>
                        </div>
                        <span
                          className={`font-mono text-[10.5px] sm:text-[11px] tracking-tight tabular-nums whitespace-nowrap inline-flex items-center gap-1 ${
                            isSelected ? 'text-white/75' : 'text-[#5E646A]'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <ArrowLeft className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" aria-hidden="true" />
                              <span>{lastPrevKpa !== null ? `${lastPrevKpa} kPa` : '—'}</span>
                            </>
                          ) : (
                            `${psiApprox} PSI`
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            </div>
          </section>

          {/* Floating Rounded Pressure Log Card */}
          <div className="shrink-0 w-full px-4">
            <PressureLogSheet
              car={carWithSortedLogs}
              expanded={logExpanded}
              mode={logSheetMode}
              onChangeMode={setLogSheetMode}
              onToggleExpanded={(next) => {
                setLogExpanded(next);
                if (!next) {
                  setLogSheetMode(fuelViewActive ? 'fuel' : 'pressure');
                }
              }}
              onAddLog={handleAddPressureLog}
              onEditLog={handleEditPressureLog}
              onDeleteLog={handleDeletePressureLog}
              onAddFuelLog={handleAddFuelLog}
              onEditFuelLog={handleEditFuelLog}
              onDeleteFuelLog={handleDeleteFuelLog}
            />
          </div>
          </main>
        </>
      )}

      {/* Sticky Bottom Navigation Bar: Home · Past · Repairs · Log */}
      <BottomNav
        activeTab={activeTab}
        lightSurface={false}
        showBackdrop={
          activeTab === 'purchases'
            ? purchasesExpanded
            : activeTab === 'repairs'
              ? repairsExpanded
              : false
        }
        onSelectTab={(tab) => {
          setLogExpanded(false);
          setLogModalOpen(false);
          setAddPurchaseOpen(false);
          setAddRepairOpen(false);
          setPendingContactQuery(null);
          setRoofSelected(false);
          setFuelViewActive(false);
          setShowRecentTopUpBox(false);
          setShowAllFuelBox(false);
          setLogSheetMode('pressure');
          setActiveTab(tab);
        }}
        onOpenLog={() => {
          setLogExpanded(false);
          setAddPurchaseOpen(false);
          setAddRepairOpen(false);
          setLogModalInitialStep('choose');
          setLogModalOpen((prev) => !prev);
        }}
      />

      {/* Quick Log Modal (Air, Fuel, or Car Wash) */}
      <QuickLogModal
        open={logModalOpen}
        car={carWithSortedLogs}
        initialStep={logModalInitialStep}
        onClose={() => setLogModalOpen(false)}
        onLogCreated={handleAddPressureLog}
        onFuelLogCreated={handleAddFuelLog}
        onWashLogCreated={handleAddCarWashLog}
      />

      {/* Odometer Edit Modal */}
      <AnimatePresence>
        {odometerModalOpen && (
          <motion.div
            key="odometer-edit-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setOdometerModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#E9EBE7]/45 backdrop-blur-md flex items-center justify-center px-4"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveOdometer}
              className="w-full max-w-[320px] rounded-[26px] p-4 bg-gradient-to-b from-white/86 via-[#F2F3F0]/78 to-[#E7E9E6]/74 backdrop-blur-2xl text-[#111315] shadow-[0_20px_50px_rgba(17,19,21,0.16),inset_0_1.5px_1.5px_rgba(255,255,255,0.95)] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[15px] font-semibold tracking-tight text-[#111315]">
                  Total KM
                </h2>
                <button
                  type="button"
                  onClick={() => setOdometerModalOpen(false)}
                  aria-label="Close odometer editor"
                  className="w-8 h-8 rounded-full bg-white/75 flex items-center justify-center text-[#5E646A] hover:text-[#111315] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="220000"
                  value={draftOdometerKm}
                  onChange={(e) =>
                    setDraftOdometerKm(e.target.value.replace(/[^0-9]/g, ''))
                  }
                  className="w-full h-11 pl-3 pr-10 rounded-xl bg-gradient-to-b from-[#D4D7D3]/50 via-[#E2E4E1]/48 to-[#F5F6F4]/62 backdrop-blur-md shadow-[inset_0_1.5px_3px_rgba(17,19,21,0.06),inset_0_-1px_1.5px_rgba(255,255,255,0.9)] text-sm font-mono font-semibold tabular-nums text-[#111315] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]/25"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#5E646A]"
                >
                  km
                </span>
              </div>
              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#111315] text-white text-[13px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(17,19,21,0.18)] hover:bg-black/85 active:scale-[0.99] transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save KM</span>
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    );
  };

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <SplashScreen
            key="inflate-splash"
            stillLoading={!manualSplashOpen && introComplete && isBootHydrating}
            interactive={manualSplashOpen}
            onDismiss={() => setManualSplashOpen(false)}
          />
        )}
      </AnimatePresence>
      {renderContent()}
    </>
  );
}
