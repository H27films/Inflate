import {
  CarId,
  CarProfile,
  FuelLogEntry,
  PurchaseLogEntry,
  TyreContact,
  TyreCorner,
  TYRE_CORNERS,
} from '../types';

export const INITIAL_CONTACTS: TyreContact[] = [
  {
    id: 'contact-1',
    company: 'Car Speed Auto Service',
    website: 'https://goo.gl/maps/sRztvexUCejXzo2o6',
    notes: '34G Jalan Awan Hijau, OUG 58200 KL · Klinicar',
  },
  {
    id: 'contact-2',
    company: 'Wan Hing Motorsports SB',
    website: 'https://goo.gl/maps/4Y6noWsijamvn6b66',
    notes: 'No. 538 Jalan Tuanku Hishamuddin, Kajang',
  },
  {
    id: 'contact-3',
    company: 'Speed Racing Tyres Auto Services',
    phone: '+60 3-8735 0008',
    notes: 'Taman Putra Kajang, 43000 Kajang',
  },
  {
    id: 'contact-4',
    company: 'Lam Racing Auto Service',
    phone: '03-8733 6666',
    notes: 'Kajang, Selangor · Also known as Lam b Gate Garage',
  },
  {
    id: 'contact-5',
    company: 'DSH Specialist Car Centre',
    phone: '+60 3-6201 7512',
    notes: '19, Jalan 22a/70a, 50480 Kuala Lumpur',
  },
];

export const INITIAL_GARAGE: Record<CarId, CarProfile> = {
  slk250: {
    id: 'slk250',
    displayTitle: 'Mercedes Benz SLK',
    make: 'Mercedes-Benz',
    model: 'SLK350',
    trim: 'WCD 428D',
    year: 2014,
    bodyStyle: 'roadster',
    paintHex: '#2C3137',
    accentLabel: 'Obsidian Black',
    odometerKm: 220000,
    tankCapacityLitres: 52,
    acquiredDate: '2015-06-01',
    recommendedKpa: {
      FL: 250,
      FR: 250,
      RL: 270,
      RR: 270,
    },
    defaultSizes: {
      front: '225/40 R18 92Y',
      rear: '245/35 R18 92Y',
    },
    renewals: {
      insurance: '2027-01-10',
      cartax: '2027-01-10',
      coolant: '2026-11-16',
    },
    pressureLogs: [
      {
        id: 'slk-p-2026-11-22',
        date: '2026-11-22',
        pressures: { FL: 250, FR: 250, RL: 270, RR: 270 },
        beforePressures: { FL: 220, FR: 220, RL: 210, RR: 240 },
        source: 'manual',
        lowTyre: { corner: 'RL', beforeKpa: 210 },
        note: 'Rear Left Low',
      },
      {
        id: 'slk-p-2026-11-18',
        date: '2026-11-18',
        pressures: { FL: 250, FR: 250, RL: 270, RR: 270 },
        beforePressures: { FL: 230, FR: 230, RL: 250, RR: 250 },
        source: 'manual',
      },
      {
        id: 'slk-p-2026-11-11',
        date: '2026-11-11',
        pressures: { FL: 250, FR: 250, RL: 270, RR: 270 },
        beforePressures: { FL: 230, FR: 230, RL: 250, RR: 250 },
        source: 'manual',
      },
      {
        id: 'slk-p-2026-11-01',
        date: '2026-11-01',
        pressures: { FL: 250, FR: 250, RL: 270, RR: 270 },
        beforePressures: { FL: 230, FR: 230, RL: 250, RR: 250 },
        source: 'manual',
      },
      {
        id: 'slk-p-2026-10-24',
        date: '2026-10-24',
        pressures: { FL: 250, FR: 250, RL: 270, RR: 270 },
        beforePressures: { FL: 230, FR: 230, RL: 250, RR: 250 },
        source: 'manual',
      },
      {
        id: 'slk-p-1',
        date: '2026-08-21',
        pressures: { FL: 250, FR: 250, RL: 270, RR: 270 },
        source: 'manual',
        station: 'Car Speed Auto Service, OUG KL',
        note: 'Set after front Prinx Aquila REV fitment & alignment',
      },
      {
        id: 'slk-p-2',
        date: '2025-11-07',
        pressures: { FL: 250, FR: 250, RL: 270, RR: 270 },
        source: 'manual',
        station: 'Wan Hing Motorsports, Kajang',
        note: 'Set after rear Powertrac EcoSport X77 fitment',
      },
    ],
    purchaseLogs: [
      {
        id: 'slk-buy-1',
        date: '2026-08-21',
        vendor: 'Car Speed Auto Service, OUG KL',
        brandModel: 'Prinx Aquila REV',
        tyreSize: '225/40 R18 92Y',
        corners: ['FL', 'FR'],
        totalCost: 567.5,
        notes: 'Klinicar · Tyres RM517.50 + Alignment RM50.00 · Balancing & rubber valves',
      },
      {
        id: 'slk-buy-2',
        date: '2025-11-07',
        vendor: 'Wan Hing Motorsports SB, Kajang',
        brandModel: 'Powertrac EcoSport X77',
        tyreSize: '245/35 R18 92Y',
        corners: ['RL', 'RR'],
        totalCost: 714.0,
        notes: 'RM357 × 2 · Installation, wheel balancing & rubber valves',
      },
    ],
    savedTyres: [
      {
        id: 'slk-tyre-1',
        brandModel: 'Prinx Aquila REV',
        price: 259,
        axle: 'Front',
        tyreSize: '225/40 R18 92Y',
        wheelImageKey: 'sport-5spoke',
        imageFileName: 'slk350-front-prinx.png',
        imageUrl: '/assets/tyres/slk350-front-prinx.png',
      },
      {
        id: 'slk-tyre-3',
        brandModel: 'Michelin Pilot Sport 5',
        price: 620,
        axle: 'Front',
        tyreSize: '225/40 R18 92Y',
        wheelImageKey: 'sport-5spoke',
      },
      {
        id: 'slk-tyre-2',
        brandModel: 'Powertrac EcoSport X77',
        price: 357,
        axle: 'Back',
        tyreSize: '245/35 R18 92Y',
        wheelImageKey: 'mesh-split',
        imageFileName: 'slk350-back-powertrac.png',
        imageUrl: '/assets/tyres/slk350-back-powertrac.png',
      },
      {
        id: 'slk-tyre-4',
        brandModel: 'Continental MaxContact MC7',
        price: 580,
        axle: 'Back',
        tyreSize: '245/35 R18 92Y',
        wheelImageKey: 'turbine-dark',
      },
    ],
    repairLogs: [
      {
        id: 'slk-rep-5',
        date: '2026-09-14',
        area: 'engine-bay',
        pinX: 50,
        pinY: 27,
        headline: 'Ignition Coil & Right Headlamp LED',
        cost: 428,
        garage: 'Lam Racing Auto Service',
        notes: 'Ignition coil: RM380.00\nRight headlamp LED: RM48.00',
      },
      {
        id: 'slk-rep-4',
        date: '2026-01-08',
        area: 'front-right',
        pinX: 75,
        pinY: 36,
        headline: 'Battery, Door Lock, Lights & Rim Repair',
        cost: 1948,
        garage: 'Lam Racing Auto Service',
        notes:
          'Battery AGM (OEM): RM890.00\nHeadlamp bulb, left: RM68.00\nService door lock, right: RM350.00\nLabour, specialist door open: RM450.00\nSport rim repair, right: RM190.00\nSST 8% on labour: RM33.33',
      },
      {
        id: 'slk-rep-3',
        date: '2025-09-12',
        area: 'service-center',
        pinX: 50,
        pinY: 52,
        headline: 'Engine Oil Change',
        cost: 671,
        garage: 'Lam Racing Auto Service',
        notes:
          'Castrol Edge Fully Synthetic 5W40 4L (×2 cans): RM578.00\nOil filter: RM68.00\nLabour to change engine oil: RM25.00 (plus SST RM1.85)',
      },
      {
        id: 'slk-rep-2',
        date: '2024-07-09',
        area: 'rear-right',
        pinX: 75,
        pinY: 74,
        headline: 'Rear Brake Pads & Sensor',
        cost: 460,
        garage: 'Lam Racing Auto Service',
        notes:
          'Brake pad RR (OEM): RM350.00\nBrake pad sensor: RM90.00\nLabour: RM20.00 (plus SST RM1.48)',
      },
      {
        id: 'slk-rep-6',
        date: '2024-06-11',
        area: 'front-right',
        pinX: 64,
        pinY: 42,
        headline: 'Steering Wheel Parts',
        cost: 3255,
        garage: 'DSH Specialist Car Centre, Sri Hartamas',
        notes:
          'Battery 58014 Vega: RM580.00\nRemote battery: RM15.00\nV-belt: RM460.00\nIdle pulley: RM350.00\nRepair steering lock: RM1,500.00\nLabour charges: RM350.00',
      },
      {
        id: 'slk-rep-1',
        date: '2023-09-04',
        area: 'service-center',
        pinX: 50,
        pinY: 52,
        headline: 'Transmission & Engine Service',
        cost: 1776,
        garage: 'Lam Racing Auto Service',
        notes:
          'Castrol Edge Fully Synthetic 5W40 4L (×2 cans): RM578.00\nOil filter: RM68.00\nLabour to change engine oil: RM30.00\nTransmission filter: RM380.00\nTransmission oil pan gasket: RM90.00\nTransmission fluid 1L (×5 units): RM450.00\nLabour to change auto filter & auto fluid: RM180.00',
      },
    ],
    fuelLogs: [
      {
        id: 'slk-fuel-5',
        date: '2026-12-02',
        station: 'PETRONAS Jalan Maar, Kuala Lumpur',
        cost: 40,
        pricePerLitre: 3.46,
      },
      {
        id: 'slk-fuel-4',
        date: '2026-11-29',
        station: 'Shell, Malaysia',
        cost: 50,
        pricePerLitre: 3.46,
        rangeKm: 95,
      },
      {
        id: 'slk-fuel-3',
        date: '2026-11-26',
        station: 'Shell, Malaysia',
        cost: 40,
        pricePerLitre: 3.46,
        rangeKm: 76,
      },
      {
        id: 'slk-fuel-2',
        date: '2026-11-22',
        station: 'BHPETROL Jalan Maar, Kuala Lumpur',
        cost: 50,
        pricePerLitre: 3.46,
        rangeKm: 110,
      },
      {
        id: 'slk-fuel-1',
        date: '2026-11-20',
        station: 'PETRON SG Besi East, Kuala Lumpur',
        cost: 30,
        pricePerLitre: 3.46,
        rangeKm: 48,
      },
    ],
  },
  fortuner: {
    id: 'fortuner',
    displayTitle: 'Toyota Fortuner',
    make: 'Toyota',
    model: 'Fortuner',
    trim: 'WSE 4751',
    year: 2021,
    bodyStyle: 'suv',
    paintHex: '#465047',
    accentLabel: 'Pearl White',
    tankCapacityLitres: 80,
    recommendedKpa: {
      FL: 220,
      FR: 220,
      RL: 220,
      RR: 220,
    },
    defaultSizes: {
      front: '265/65 R17',
      rear: '265/65 R17',
    },
    renewals: {
      insurance: '2027-01-10',
      cartax: '2027-01-10',
    },
    pressureLogs: [
      {
        id: 'fort-p-1',
        date: '2026-01-20',
        pressures: { FL: 220, FR: 220, RL: 220, RR: 220 },
        source: 'manual',
        station: 'Speed Racing Tyres, Kajang',
        note: 'Set after front Fortune A/T fitment & alignment',
      },
    ],
    purchaseLogs: [
      {
        id: 'fort-buy-1',
        date: '2026-01-20',
        vendor: 'Speed Racing Tyres Auto Services, Kajang',
        brandModel: 'Fortune A/T',
        tyreSize: '265/65 R17',
        corners: ['FL', 'FR'],
        totalCost: 1093.2,
        notes: 'Tyres RM900 (2×RM450) · Steel valves RM30 · Alignment & camber nut RM160',
      },
    ],
    savedTyres: [
      {
        id: 'fort-tyre-1',
        brandModel: 'Fortune A/T',
        price: 450,
        axle: 'Front',
        tyreSize: '265/65 R17',
        wheelImageKey: 'all-terrain',
        imageFileName: 'fortuner-front-fortune.png',
        imageUrl: '/assets/tyres/fortuner-front-fortune.png',
      },
      {
        id: 'fort-tyre-3',
        brandModel: 'Toyo Open Country A/T III',
        price: 640,
        axle: 'Front & Back',
        tyreSize: '265/65 R17',
        wheelImageKey: 'all-terrain',
      },
      {
        id: 'fort-tyre-4',
        brandModel: 'Toyo Opa34',
        price: 560,
        axle: 'Front & Back',
        tyreSize: '265/65 R17',
        wheelImageKey: 'all-terrain',
        imageFileName: 'fortuner-front-toyoopa34.png',
        imageUrl: '/assets/tyres/fortuner-front-toyoopa34.png',
      },
      {
        id: 'fort-tyre-2',
        brandModel: 'BFGoodrich Trail-Terrain',
        price: 790,
        axle: 'Front & Back',
        tyreSize: '265/65 R17',
        wheelImageKey: 'turbine-dark',
      },
    ],
    repairLogs: [
      {
        id: 'fort-rep-2',
        date: '2026-01-10',
        area: 'engine-bay',
        pinX: 39,
        pinY: 24,
        headline: 'Air Conditioning Compressor',
        cost: 950,
        garage: 'Lam Racing Auto Service',
        notes: 'Air conditioning compressor (used): RM950.00',
      },
      {
        id: 'fort-rep-1',
        date: '2025-03-13',
        area: 'engine-bay',
        pinX: 60,
        pinY: 27,
        headline: 'Century NS70L Battery',
        cost: 350,
        garage: 'Lam Racing Auto Service',
        notes: 'Century NS70L battery (1-year warranty): RM350.00',
      },
    ],
  },
};

export function getCarTyreSizingOptions(car: CarProfile): string[] {
  const unique = new Set<string>();
  if (car.defaultSizes.front?.trim()) unique.add(car.defaultSizes.front.trim());
  if (car.defaultSizes.rear?.trim()) unique.add(car.defaultSizes.rear.trim());
  return Array.from(unique);
}

export function matchCarTyreSizeOption(
  rawSize: string | undefined,
  car: CarProfile
): string | undefined {
  if (!rawSize) return undefined;
  const options = getCarTyreSizingOptions(car);
  const compactRaw = rawSize.replace(/\s+/g, '').toLowerCase();
  const exact = options.find((opt) => opt.replace(/\s+/g, '').toLowerCase() === compactRaw);
  if (exact) return exact;
  const prefixMatch = options.find((opt) => {
    const compactOpt = opt.replace(/\s+/g, '').toLowerCase();
    return compactOpt.startsWith(compactRaw) || compactRaw.startsWith(compactOpt.slice(0, 8));
  });
  return prefixMatch;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRenewalDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  const day = dt.getDate();
  const suffix =
    day % 10 === 1 && day !== 11
      ? 'st'
      : day % 10 === 2 && day !== 12
        ? 'nd'
        : day % 10 === 3 && day !== 13
          ? 'rd'
          : 'th';
  const month = dt.toLocaleDateString('en-US', { month: 'short' });
  const year = dt.getFullYear();
  return `${day}${suffix} ${month} ${year}`;
}

export function formatCompactMonthDay(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  const month = dt.toLocaleDateString('en-US', { month: 'short' });
  const day = dt.getDate();
  return `${month}-${day}`;
}

export function formatShortWeekday(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatWeekdayMonthDay(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' });
  const month = dt.toLocaleDateString('en-US', { month: 'short' });
  const day = dt.getDate();
  return `${weekday} ${month} - ${day}`;
}

export function getDaysSince(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dt = parseLocalDate(dateStr);
  dt.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((today.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24)));
}

export function formatDaysBetween(newerDateStr: string, olderDateStr: string): string {
  const newer = parseLocalDate(newerDateStr);
  newer.setHours(0, 0, 0, 0);
  const older = parseLocalDate(olderDateStr);
  older.setHours(0, 0, 0, 0);
  const diffDays = Math.abs(
    Math.round((newer.getTime() - older.getTime()) / (1000 * 60 * 60 * 24))
  );
  return diffDays === 1 ? '1 day' : `${diffDays} days`;
}

export function formatRelativeDays(dateStr: string): string {
  const diffDays = getDaysSince(dateStr);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1d ago';
  if (diffDays < 30) return `${diffDays}d ago`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

export function formatDaysAgoLabel(dateStr: string): string {
  const diffDays = getDaysSince(dateStr);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  return `${diffDays} days ago`;
}

export function formatTyreAge(dateStr: string): string {
  const today = new Date();
  const bought = parseLocalDate(dateStr);
  let months =
    (today.getFullYear() - bought.getFullYear()) * 12 +
    (today.getMonth() - bought.getMonth());
  if (today.getDate() < bought.getDate()) {
    months -= 1;
  }
  if (months <= 0) {
    const diffDays = Math.max(
      0,
      Math.round((today.getTime() - bought.getTime()) / (1000 * 60 * 60 * 24))
    );
    return diffDays === 0 ? 'New' : `${diffDays}d`;
  }
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (years === 0) return `${remMonths}m`;
  if (remMonths === 0) return `${years}y`;
  return `${years}y ${remMonths}m`;
}

export function formatTyreAgeMonths(dateStr: string): string {
  const today = new Date();
  const bought = parseLocalDate(dateStr);
  let months =
    (today.getFullYear() - bought.getFullYear()) * 12 +
    (today.getMonth() - bought.getMonth());
  if (today.getDate() < bought.getDate()) {
    months -= 1;
  }
  if (months <= 0) {
    return '0months';
  }
  return months === 1 ? '1month' : `${months}months`;
}

export function formatTyreAgeMonthsOrWeeks(dateStr: string): string {
  const today = new Date();
  const bought = parseLocalDate(dateStr);
  let months =
    (today.getFullYear() - bought.getFullYear()) * 12 +
    (today.getMonth() - bought.getMonth());
  if (today.getDate() < bought.getDate()) {
    months -= 1;
  }
  if (months >= 1) {
    return `${months} ${months === 1 ? 'month' : 'months'}`;
  }
  const diffDays = getDaysSince(dateStr);
  if (diffDays <= 0) {
    return 'New';
  }
  const weeks = Math.max(1, Math.floor(diffDays / 7));
  return `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;
}

export function getCornerPurchaseInfo(
  purchaseLogs: PurchaseLogEntry[],
  corner: TyreCorner
): PurchaseLogEntry | null {
  const sorted = [...purchaseLogs].sort((a, b) => b.date.localeCompare(a.date));
  return sorted.find((entry) => entry.corners.includes(corner)) ?? null;
}

export function getOldestActiveTyreInfo(car: CarProfile): {
  oldestDate: string | null;
  newestDate: string | null;
  ageLabel: string;
} {
  const activeDates: string[] = [];
  for (const corner of TYRE_CORNERS) {
    const info = getCornerPurchaseInfo(car.purchaseLogs, corner);
    if (info) activeDates.push(info.date);
  }
  if (activeDates.length === 0) {
    return { oldestDate: null, newestDate: null, ageLabel: 'No record' };
  }
  activeDates.sort();
  const oldestDate = activeDates[0];
  const newestDate = activeDates[activeDates.length - 1];
  return {
    oldestDate,
    newestDate,
    ageLabel: formatTyreAge(oldestDate),
  };
}

export function detectCurrentLocationName(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location is not supported by this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
          );
          if (res.ok) {
            const data = (await res.json()) as {
              name?: string;
              address?: {
                road?: string;
                suburb?: string;
                city?: string;
                town?: string;
              };
            };
            const parts = [
              data.name,
              data.address?.road,
              data.address?.suburb || data.address?.city || data.address?.town,
            ].filter(Boolean);
            if (parts.length > 0) {
              resolve(parts.slice(0, 2).join(', '));
              return;
            }
          }
        } catch {
          // Fall back to coordinate label
        }
        resolve(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Enable it in browser settings or type manually.'));
        } else {
          reject(new Error('Unable to get current location. Please try again or type manually.'));
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}

export function getFuelEstimatedRangeMap(
  sortedLogsNewestFirst: FuelLogEntry[]
): Record<string, number> {
  const estimates: Record<string, number> = {};
  for (let i = 0; i < sortedLogsNewestFirst.length; i++) {
    const entry = sortedLogsNewestFirst[i];
    if (entry.rangeKm !== undefined || entry.cost <= 0) continue;

    let priorKm = 0;
    let priorRm = 0;
    for (let j = i + 1; j < sortedLogsNewestFirst.length; j++) {
      const prev = sortedLogsNewestFirst[j];
      if (prev.rangeKm !== undefined && prev.rangeKm > 0 && prev.cost > 0) {
        priorKm += prev.rangeKm;
        priorRm += prev.cost;
      }
    }
    if (priorRm > 0) {
      estimates[entry.id] = Math.round((priorKm / priorRm) * entry.cost);
    }
  }
  return estimates;
}

